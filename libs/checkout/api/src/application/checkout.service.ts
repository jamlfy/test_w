import { Inject, Injectable } from '@nestjs/common';
import { err, ok, Result } from 'neverthrow';
import { randomUUID } from 'crypto';
import * as bcrypt from 'bcryptjs';
import {
  DomainError,
  forbidden,
  invalidState,
  notFound,
  outOfStock,
  validation,
} from '@org/shared-api';
import { EVENT_BUS, EventBus } from '@org/shared-api';
import { makeEvent } from '@org/shared-api';
import { PRODUCT_REPOSITORY, ProductRepository } from '@org/catalog-api';
import { DELIVERY_REPOSITORY, DeliveryRepository } from '@org/delivery-api';
import { PAYMENT_GATEWAY, PaymentGateway } from '@org/payment-api';
import { AUTH_REPOSITORY, AuthRepository } from '../../../../auth/api/src/domain/user';
import {
  TRANSACTION_REPOSITORY,
  Transaction,
  TransactionRepository,
} from '../domain/transaction';

@Injectable()
export class CheckoutService {
  constructor(
    @Inject(TRANSACTION_REPOSITORY)
    private readonly txRepo: TransactionRepository,
    @Inject(PRODUCT_REPOSITORY) private readonly productRepo: ProductRepository,
    @Inject(DELIVERY_REPOSITORY)
    private readonly deliveryRepo: DeliveryRepository,
    @Inject(PAYMENT_GATEWAY) private readonly paymentGateway: PaymentGateway,
    @Inject(EVENT_BUS) private readonly eventBus: EventBus,
    @Inject(AUTH_REPOSITORY) private readonly authRepo: AuthRepository,
  ) {}

  async createPending(input: {
    productId: string;
    quantity: number;
    idempotencyKey: string;
    customerId: string;
    customerEmail: string;
    customerName: string;
    customerPhone: string;
    delivery: { addressLine: string; city: string };
  }): Promise<Result<Transaction, DomainError>> {
    const quantity = Number(input.quantity || 1);
    if (!input.productId || !input.idempotencyKey)
      return err(validation('Missing required fields'));
    if (quantity < 1) return err(validation('Quantity must be >= 1'));
    if (!input.delivery?.addressLine || !input.delivery?.city)
      return err(validation('Delivery info is required'));

    const existing = await this.txRepo.findByIdempotencyKey(
      input.idempotencyKey,
    );
    if (existing) return ok(existing);

    const product = await this.productRepo.findById(input.productId);
    if (!product) return err(notFound('Product not found'));

    let customerId = input.customerId;
    const customerEmail = input.customerEmail?.toLowerCase?.() || input.customerEmail;
    if (!customerId && customerEmail) {
      const existingUser = await this.authRepo.findByEmail(customerEmail);
      if (existingUser) {
        customerId = existingUser.customerId ?? existingUser.id;
      } else {
        const passwordHash = await bcrypt.hash(randomUUID(), 10);
        const created = await this.authRepo.createUser({
          email: customerEmail,
          passwordHash,
          name: input.customerName || 'Guest',
          role: 'CUSTOMER',
          customer: {
            name: input.customerName || 'Guest',
            email: customerEmail,
            phone: input.customerPhone || '',
            addressLine: input.delivery.addressLine,
            city: input.delivery.city,
          },
        });
        customerId = created.customerId ?? created.id;
      }
    }

    const baseFeeInCents = Number(process.env.BASE_FEE_CENTS || 500000);
    const deliveryFeeInCents = Number(process.env.DELIVERY_FEE_CENTS || 900000);
    const productAmountInCents = product.priceInCents * quantity;
    const totalInCents =
      productAmountInCents + baseFeeInCents + deliveryFeeInCents;

    const reserved = await this.productRepo.reserveStockAtomic(
      product.id,
      quantity,
    );
    if (!reserved) return err(outOfStock('Not enough stock available'));

    const reference = `tx_${randomUUID().replace(/-/g, '').slice(0, 16)}`;
    try {
      const tx = await this.txRepo.createPending({
        reference,
        productId: product.id,
        customerId,
        quantity,
        productAmountInCents,
        baseFeeInCents,
        deliveryFeeInCents,
        totalInCents,
        idempotencyKey: input.idempotencyKey,
        delivery: input.delivery,
        customerName: input.customerName,
        customerEmail,
        customerPhone: input.customerPhone,
      });
      await this.deliveryRepo.createPending({
        transactionId: tx.id,
        customerId,
        addressLine: input.delivery.addressLine,
        city: input.delivery.city,
      });
      await this.eventBus.publish(
        makeEvent('TransactionPendingCreated', 'Transaction', tx.id, {
          txId: tx.id,
          reference: tx.reference,
        }),
      );
      return ok(tx);
    } catch (e: unknown) {
      await this.productRepo.releaseStockAtomic(product.id, quantity);
      const code =
        typeof e === 'object' && e !== null && 'code' in e
          ? String((e as { code?: unknown }).code)
          : undefined;
      if (code === 'P2002') {
        const again = await this.txRepo.findByIdempotencyKey(
          input.idempotencyKey,
        );
        if (again) return ok(again);
      }
      const message = e instanceof Error ? e.message : 'Unknown error';
      return err(validation('Could not create transaction', message));
    }
  }

  async processPayment(input: {
    transactionId: string;
    customerId: string;
    customerEmail: string;
    cardToken: string;
    acceptanceToken: string;
    paymentBrand?: string;
    paymentLast4?: string;
  }): Promise<Result<Transaction, DomainError>> {
    if (!input.cardToken || !input.acceptanceToken)
      return err(validation('Missing payment token'));
    const tx = await this.txRepo.findById(input.transactionId);
    if (!tx) return err(notFound('Transaction not found'));
    if (input.customerId && tx.customerId !== input.customerId)
      return err(forbidden('You cannot access this transaction'));

    if (tx.status === 'APPROVED') return ok(tx);
    if (tx.status === 'DECLINED' || tx.status === 'VOIDED') {
      return err(
        invalidState('Transaction already finalized', { status: tx.status }),
      );
    }

    try {
      const charge = await this.paymentGateway.chargeCard({
        reference: tx.reference,
        amountInCents: tx.totalInCents,
        currency: 'COP',
        customerEmail: input.customerEmail || tx.customerEmail || 'guest@store.test',
        cardToken: input.cardToken,
        acceptanceToken: input.acceptanceToken,
      });

      // Wompi may return PENDING then APPROVED/DECLINED; poll briefly
      let final = charge;
      if (final.status === 'PENDING') {
        final = await this.pollWompi(final.id);
      }

      if (final.status === 'APPROVED') {
        const updated = await this.txRepo.updateResult(tx.id, {
          status: 'APPROVED',
          wompiTransactionId: final.id,
          wompiStatus: final.status,
          paymentBrand: input.paymentBrand ?? null,
          paymentLast4: input.paymentLast4 ?? null,
          errorMessage: null,
        });
        await this.deliveryRepo.assignByTransaction(tx.id);
        await this.eventBus.publish(
          makeEvent('PaymentApproved', 'Transaction', tx.id, {
            txId: tx.id,
            wompiId: final.id,
          }),
        );
        return ok(updated);
      }

      // DECLINED / ERROR / VOIDED
      const status: 'DECLINED' | 'VOIDED' | 'ERROR' =
        final.status === 'DECLINED'
          ? 'DECLINED'
          : final.status === 'VOIDED'
            ? 'VOIDED'
            : 'ERROR';
      const updated = await this.txRepo.updateResult(tx.id, {
        status,
        wompiTransactionId: final.id,
        wompiStatus: final.status,
        paymentBrand: input.paymentBrand ?? null,
        paymentLast4: input.paymentLast4 ?? null,
        errorMessage: `Payment ${final.status}`,
      });
      await this.productRepo.releaseStockAtomic(tx.productId, tx.quantity);
      await this.deliveryRepo.cancelByTransaction(tx.id);
      await this.eventBus.publish(
        makeEvent('PaymentFailed', 'Transaction', tx.id, {
          txId: tx.id,
          status: final.status,
        }),
      );
      return ok(updated);
    } catch (e: unknown) {
      const errObj = e as {
        response?: { data?: { error?: { reason?: string } } };
        message?: string;
      };
      const updated = await this.txRepo.updateResult(tx.id, {
        status: 'ERROR',
        errorMessage:
          errObj?.response?.data?.error?.reason ||
          errObj?.message ||
          'Payment provider error',
        paymentBrand: input.paymentBrand ?? null,
        paymentLast4: input.paymentLast4 ?? null,
      });
      await this.productRepo.releaseStockAtomic(tx.productId, tx.quantity);
      await this.deliveryRepo.cancelByTransaction(tx.id);
      await this.eventBus.publish(
        makeEvent('PaymentFailed', 'Transaction', tx.id, {
          txId: tx.id,
          error: updated.errorMessage,
        }),
      );
      return ok(updated);
    }
  }

  async getById(
    transactionId: string,
    requester: { id: string; role: string; customerId: string | null },
  ): Promise<Result<Transaction, DomainError>> {
    const tx = await this.txRepo.findById(transactionId);
    if (!tx) return err(notFound('Transaction not found'));
    if (
      requester.role !== 'ADMIN' &&
      requester.customerId &&
      tx.customerId !== requester.customerId
    ) {
      return err(forbidden('You cannot access this transaction'));
    }
    return ok(tx);
  }

  private async pollWompi(wompiId: string) {
    let result = await this.paymentGateway.getTransaction(wompiId);
    for (let i = 0; i < 6 && result.status === 'PENDING'; i++) {
      await new Promise((r) => setTimeout(r, 1500));
      result = await this.paymentGateway.getTransaction(wompiId);
    }
    return result;
  }
}
