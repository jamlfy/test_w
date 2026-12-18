import './SummaryView.scss';
import { formatCOP } from '@org/shared-utils';
import { ModalShell } from '@org/shared-ui';
import type { CheckoutUiState } from '../state/checkoutSlice';

export function SummaryView({
  productName,
  productAmountInCents,
  baseFeeInCents,
  deliveryFeeInCents,
  totalInCents,
  delivery,
  cardMeta,
  reference,
  processing,
  error,
  canPay,
  onBack,
  onPay,
}: {
  productName: string;
  productAmountInCents: number;
  baseFeeInCents: number;
  deliveryFeeInCents: number;
  totalInCents: number;
  delivery: CheckoutUiState['delivery'];
  cardMeta: CheckoutUiState['cardMeta'];
  reference: string | null;
  processing: boolean;
  error: string | null;
  canPay: boolean;
  onBack: () => void;
  onPay: () => void;
}) {
  return (
    <ModalShell ariaLabel="Payment summary">
      <div className="modal-head">
        <div>
          <p className="eyebrow">Payment summary</p>
          <h2>Confirm your purchase</h2>
        </div>
      </div>
      <div className="summary-rows">
        <div className="row">
          <span>Product</span>
          <span>{productName}</span>
        </div>
        <div className="row">
          <span>Product amount</span>
          <strong>{formatCOP(productAmountInCents)}</strong>
        </div>
        <div className="row">
          <span>Base fee</span>
          <strong>{formatCOP(baseFeeInCents)}</strong>
        </div>
        <div className="row">
          <span>Delivery fee</span>
          <strong>{formatCOP(deliveryFeeInCents)}</strong>
        </div>
        <div className="row total">
          <span>Total</span>
          <strong>{formatCOP(totalInCents)}</strong>
        </div>
      </div>
      <div className="summary-meta">
        <p>
          <span className="label">Delivery:</span> {delivery.addressLine},{' '}
          {delivery.city}
        </p>
        <p>
          <span className="label">Customer:</span> {delivery.name} (
          {delivery.email})
        </p>
        {cardMeta && (
          <p>
            <span className="label">Card:</span> {cardMeta.brand} ••••{' '}
            {cardMeta.last4}
          </p>
        )}
        {reference && <p className="muted small">Ref: {reference}</p>}
      </div>
      {error && <p className="error">{error}</p>}
      <div className="actions">
        <button className="btn ghost" onClick={onBack} disabled={processing}>
          Back
        </button>
        <button
          className="btn primary"
          onClick={onPay}
          disabled={processing || !canPay}
        >
          {processing ? 'Processing payment...' : 'Pay now'}
        </button>
      </div>
    </ModalShell>
  );
}
