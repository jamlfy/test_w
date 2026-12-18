import { Injectable } from '@nestjs/common';
import axios from 'axios';
import { createHash } from 'crypto';
import {
  PaymentGateway,
  WompiCardChargeInput,
  WompiChargeResult,
} from '../domain/payment-gateway';

@Injectable()
export class WompiAdapter implements PaymentGateway {
  private readonly baseUrl =
    process.env.WOMPI_BASE_URL || 'https://api-sandbox.co.uat.wompi.dev/v1';
  private readonly publicKey = process.env.WOMPI_PUBLIC_KEY || '';
  private readonly privateKey = process.env.WOMPI_PRIVATE_KEY || '';
  private readonly integritySecret = process.env.WOMPI_INTEGRITY_SECRET || '';

  async getAcceptanceToken(): Promise<{
    acceptanceToken: string;
    personalAuthToken: string;
  }> {
    const res = await axios.get(`${this.baseUrl}/merchants/${this.publicKey}`);
    const presigned = res.data?.data?.presigned_acceptance;
    const personal = res.data?.data?.presigned_personal_data_auth;
    return {
      acceptanceToken: presigned?.acceptance_token,
      personalAuthToken: personal?.acceptance_token,
    };
  }

  async chargeCard(input: WompiCardChargeInput): Promise<WompiChargeResult> {
    const signature = this.sign(
      input.reference,
      input.amountInCents,
      input.currency,
    );
    const res = await axios.post(
      `${this.baseUrl}/transactions`,
      {
        acceptance_token: input.acceptanceToken,
        amount_in_cents: input.amountInCents,
        currency: input.currency,
        signature,
        customer_email: input.customerEmail,
        reference: input.reference,
        payment_method: {
          type: 'CARD',
          token: input.cardToken,
          installments: input.installments ?? 1,
        },
      },
      { headers: { Authorization: `Bearer ${this.privateKey}` } },
    );
    const data = res.data?.data;
    return {
      id: data?.id,
      status: data?.status,
      reference: data?.reference,
      raw: data,
    };
  }

  async getTransaction(id: string): Promise<WompiChargeResult> {
    const res = await axios.get(`${this.baseUrl}/transactions/${id}`, {
      headers: { Authorization: `Bearer ${this.privateKey}` },
    });
    const data = res.data?.data;
    return {
      id: data?.id,
      status: data?.status,
      reference: data?.reference,
      raw: data,
    };
  }

  private sign(
    reference: string,
    amountInCents: number,
    currency: string,
  ): string {
    const raw = `${reference}${amountInCents}${currency}${this.integritySecret}`;
    return createHash('sha256').update(raw).digest('hex');
  }
}
