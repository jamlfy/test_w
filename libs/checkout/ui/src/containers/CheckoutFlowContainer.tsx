import { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useDispatch, useSelector } from 'react-redux';
import { detectBrand, luhn, maskCard, validExpiry } from '@org/shared-utils';
import {
  PaymentModalView,
  CardFormState,
} from '../components/PaymentModalView';
import { SummaryView } from '../components/SummaryView';
import { ResultView } from '../components/ResultView';
import {
  resetCheckout,
  setCardMeta,
  setDelivery,
  setIdempotencyKey,
  setResult,
  setStep,
  setTx,
} from '../state/checkoutSlice';
import type { CheckoutUiState } from '../state/checkoutSlice';

export interface CreateTransactionBody {
  productId: string;
  quantity: number;
  idempotencyKey: string;
  delivery: { addressLine: string; city: string };
  customer: { name: string; phone: string };
}
export interface PayTransactionBody {
  cardToken: string;
  acceptanceToken: string;
  paymentBrand?: string;
  paymentLast4?: string;
}
export interface TransactionResult {
  id: string;
  reference: string;
  status: 'PENDING' | 'APPROVED' | 'DECLINED' | 'ERROR' | 'VOIDED';
  errorMessage: string | null;
}
export interface PaymentConfigData {
  baseFeeInCents: number;
  deliveryFeeInCents: number;
  acceptanceToken?: string;
  publicKey?: string;
  baseUrl?: string;
}

export interface CheckoutApi {
  createTransaction: (
    body: CreateTransactionBody,
  ) => Promise<TransactionResult>;
  payTransaction: (
    id: string,
    body: PayTransactionBody,
  ) => Promise<TransactionResult>;
  getTransaction: (id: string) => Promise<TransactionResult>;
  getPaymentConfig: () => Promise<PaymentConfigData>;
}

type RootLike = {
  checkout: CheckoutUiState;
  auth: {
    token: string | null;
    user: {
      id: string;
      email: string;
      name: string;
      customerId: string | null;
    } | null;
  };
};

export function CheckoutFlowContainer({
  product,
  api,
  config,
}: {
  product: { id: string; name: string; priceInCents: number };
  api: CheckoutApi;
  config: PaymentConfigData | undefined;
}) {
  const dispatch = useDispatch();
  const queryClient = useQueryClient();
  const checkout = useSelector((s: RootLike) => s.checkout);
  const auth = useSelector((s: RootLike) => s.auth);
  const [card, setCard] = useState<CardFormState>({
    number: '',
    name: '',
    exp: '',
    cvc: '',
  });
  const [formError, setFormError] = useState<string | null>(null);
  const [localPayError, setLocalPayError] = useState<string | null>(null);

  const baseFee = config?.baseFeeInCents ?? 500000;
  const deliveryFee = config?.deliveryFeeInCents ?? 900000;
  const total = product.priceInCents + baseFee + deliveryFee;

  // recovery after refresh
  useEffect(() => {
    if (
      auth.token &&
      checkout.txId &&
      (checkout.step === 'PROCESSING' ||
        checkout.step === 'RESULT' ||
        checkout.step === 'SUMMARY')
    ) {
      api
        .getTransaction(checkout.txId)
        .then((tx) => {
          dispatch(setTx({ txId: tx.id, reference: tx.reference }));
          if (['APPROVED', 'DECLINED', 'ERROR', 'VOIDED'].includes(tx.status)) {
            dispatch(setResult({ status: tx.status, error: tx.errorMessage }));
            dispatch(setStep('RESULT'));
            queryClient.invalidateQueries({
              queryKey: ['product', product.id],
            });
          } else if (
            tx.status === 'PENDING' &&
            checkout.step === 'PROCESSING'
          ) {
            dispatch(setStep('SUMMARY'));
          }
        })
        .catch(() => {});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auth.token]);

  const createTx = useMutation({
    mutationFn: async () => {
      const key =
        checkout.idempotencyKey ||
        (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `id_${Date.now()}_${Math.random().toString(16).slice(2)}`);
      dispatch(setIdempotencyKey(key));
      return api.createTransaction({
        productId: product.id,
        quantity: 1,
        idempotencyKey: key,
        delivery: {
          addressLine: checkout.delivery.addressLine,
          city: checkout.delivery.city,
        },
        customer: {
          name: checkout.delivery.name,
          phone: checkout.delivery.phone,
          email: checkout.delivery.email,
        },
      });
    },
    onSuccess: (tx) => {
      dispatch(setTx({ txId: tx.id, reference: tx.reference }));
      dispatch(setStep('SUMMARY'));
    },
    onError: (e: Error) => setFormError(e.message),
  });

  const pay = useMutation({
    mutationFn: async () => {
      if (!checkout.txId) throw new Error('No transaction');
      const tokenRes = await fetch(
        `${config?.baseUrl || 'https://api-sandbox.co.uat.wompi.dev/v1'}/tokens/cards`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${config?.publicKey}`,
          },
          body: JSON.stringify({
            number: card.number.replace(/\s+/g, ''),
            cvc: card.cvc,
            exp_month: card.exp.split('/')[0],
            exp_year: card.exp.split('/')[1],
            card_holder: card.name,
          }),
        },
      );
      const tokenData = (await tokenRes.json()) as {
        data?: { id?: string; brand?: string };
        error?: { reason?: string; messages?: { number?: string[] } };
      };
      const cardToken = tokenData?.data?.id;
      if (!tokenRes.ok || !cardToken)
        throw new Error(
          tokenData?.error?.reason ||
            tokenData?.error?.messages?.number?.[0] ||
            'Card tokenization failed',
        );
      const brand =
        detectBrand(card.number) || tokenData?.data?.brand || 'CARD';
      const last4 = maskCard(card.number);
      dispatch(setCardMeta({ brand, last4 }));
      return api.payTransaction(checkout.txId, {
        cardToken,
        acceptanceToken: config?.acceptanceToken,
        paymentBrand: brand,
        paymentLast4: last4,
      });
    },
    onSuccess: (tx) => {
      dispatch(setResult({ status: tx.status, error: tx.errorMessage }));
      dispatch(setStep('RESULT'));
      queryClient.invalidateQueries({ queryKey: ['product', product.id] });
      setCard({ number: '', name: '', exp: '', cvc: '' });
    },
    onError: (e: Error) => {
      setLocalPayError(e.message);
      dispatch(setStep('SUMMARY'));
    },
  });

  const validate = () => {
    const d = checkout.delivery;
    const phoneDigits = d.phone.replace(/\D/g, '');
    if (!d.name || !d.email || !d.phone || !d.addressLine || !d.city)
      return 'Complete all delivery fields.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email)) return 'Invalid email.';
    if (phoneDigits.length < 8 || phoneDigits.length > 15)
      return 'Invalid phone number.';
    const num = card.number.replace(/\s+/g, '');
    if (num.length < 13 || !luhn(num)) return 'Invalid card number.';
    if (!detectBrand(num)) return 'Only VISA or MasterCard are accepted.';
    if (!validExpiry(card.exp)) return 'Invalid expiry date (MM/YY).';
    if (!/^\d{3,4}$/.test(card.cvc)) return 'Invalid CVC.';
    if (card.name.trim().length < 3) return 'Invalid cardholder name.';
    return null;
  };

  const onSubmitPaymentForm = () => {
    const err = validate();
    if (err) {
      setFormError(err);
      return;
    }
    setFormError(null);
    createTx.mutate();
  };

  const onPay = () => {
    setLocalPayError(null);
    dispatch(setStep('PROCESSING'));
    pay.mutate();
  };
  const onBackToProduct = () => {
    dispatch(resetCheckout());
    queryClient.invalidateQueries({ queryKey: ['product', product.id] });
    setCard({ number: '', name: '', exp: '', cvc: '' });
    setFormError(null);
    setLocalPayError(null);
  };

  if (checkout.step === 'PAYMENT') {
    return (
      <PaymentModalView
        delivery={checkout.delivery}
        card={card}
        cardBrand={detectBrand(card.number)}
        formError={formError}
        submitting={createTx.isPending}
        onDeliveryChange={(d) => dispatch(setDelivery(d))}
        onCardChange={setCard}
        onClose={() => dispatch(setStep('PRODUCT'))}
        onSubmit={onSubmitPaymentForm}
      />
    );
  }

  if (checkout.step === 'SUMMARY' || checkout.step === 'PROCESSING') {
    return (
      <SummaryView
        productName={product.name}
        productAmountInCents={product.priceInCents}
        baseFeeInCents={baseFee}
        deliveryFeeInCents={deliveryFee}
        totalInCents={total}
        delivery={checkout.delivery}
        cardMeta={
          checkout.cardMeta ??
          (card.number
            ? {
                brand: detectBrand(card.number) || 'CARD',
                last4: maskCard(card.number),
              }
            : null)
        }
        reference={checkout.reference}
        processing={checkout.step === 'PROCESSING' || pay.isPending}
        error={
          localPayError ||
          (pay.error instanceof Error ? pay.error.message : null)
        }
        canPay={!!checkout.txId}
        onBack={() => dispatch(setStep('PAYMENT'))}
        onPay={onPay}
      />
    );
  }

  if (checkout.step === 'RESULT') {
    return (
      <ResultView
        status={checkout.resultStatus}
        error={checkout.error}
        reference={checkout.reference}
        totalInCents={total}
        onBack={onBackToProduct}
      />
    );
  }

  return null;
}
