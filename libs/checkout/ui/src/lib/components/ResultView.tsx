import { formatCOP } from '@org/shared-utils';
import { ModalShell } from '@org/shared-ui';

export function ResultView({
  status, error, reference, totalInCents, onBack,
}: {
  status: string | null;
  error: string | null;
  reference: string | null;
  totalInCents: number;
  onBack: () => void;
}) {
  const ok = status === 'APPROVED';
  return (
    <ModalShell ariaLabel="Resultado de transacción">
      <div className="result">
        <div className={`result-icon ${ok ? 'ok' : 'fail'}`}>{ok ? '✓' : '!'}</div>
        <p className="eyebrow">Estado final</p>
        <h2>{ok ? 'Pago aprobado' : status === 'DECLINED' ? 'Pago rechazado' : 'Pago con error'}</h2>
        <p className="desc">
          {ok
            ? 'Tu transacción fue aprobada y el producto fue asignado para entrega.'
            : error || 'La transacción no pudo completarse. Puedes volver al producto e intentarlo de nuevo.'}
        </p>
        <div className="summary-rows compact">
          <div className="row"><span>Estado</span><strong>{status}</strong></div>
          {reference && <div className="row"><span>Referencia</span><strong>{reference}</strong></div>}
          <div className="row"><span>Total</span><strong>{formatCOP(totalInCents)}</strong></div>
        </div>
        <div className="actions">
          <button className="btn primary" onClick={onBack}>Volver al producto</button>
        </div>
      </div>
    </ModalShell>
  );
}
