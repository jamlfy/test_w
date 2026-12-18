import './ResultView.scss';
import { formatCOP } from '@org/shared-utils';
import { ModalShell } from '@org/shared-ui';

export function ResultView({
  status,
  error,
  reference,
  totalInCents,
  onBack,
}: {
  status: string | null;
  error: string | null;
  reference: string | null;
  totalInCents: number;
  onBack: () => void;
}) {
  const ok = status === 'APPROVED';
  return (
    <ModalShell ariaLabel="Transaction result">
      <div className="result">
        <div className={`result-icon ${ok ? 'ok' : 'fail'}`}>
          {ok ? '✓' : '!'}
        </div>
        <p className="eyebrow">Final status</p>
        <h2>
          {ok
            ? 'Payment approved'
            : status === 'DECLINED'
              ? 'Payment declined'
              : 'Payment error'}
        </h2>
        <p className="desc">
          {ok
            ? 'Your transaction was approved and the product was assigned for delivery.'
            : error ||
              'The transaction could not be completed. You can go back to the product and try again.'}
        </p>
        <div className="summary-rows compact">
          <div className="row">
            <span>Status</span>
            <strong>{status}</strong>
          </div>
          {reference && (
            <div className="row">
              <span>Reference</span>
              <strong>{reference}</strong>
            </div>
          )}
          <div className="row">
            <span>Total</span>
            <strong>{formatCOP(totalInCents)}</strong>
          </div>
        </div>
        <div className="actions">
          <button className="btn primary" onClick={onBack}>
            Back to product
          </button>
        </div>
      </div>
    </ModalShell>
  );
}
