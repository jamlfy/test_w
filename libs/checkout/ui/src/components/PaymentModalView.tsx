import { BrandBadge, ModalShell } from '@org/shared-ui';
import type { CheckoutUiState } from '../state/checkoutSlice';

export interface CardFormState { number: string; name: string; exp: string; cvc: string; }

export function PaymentModalView({
  delivery, card, cardBrand, formError, submitting,
  onDeliveryChange, onCardChange, onClose, onSubmit,
}: {
  delivery: CheckoutUiState['delivery'];
  card: CardFormState;
  cardBrand: string;
  formError: string | null;
  submitting: boolean;
  onDeliveryChange: (delivery: CheckoutUiState['delivery']) => void;
  onCardChange: (card: CardFormState) => void;
  onClose: () => void;
  onSubmit: () => void;
}) {
  return (
    <ModalShell ariaLabel="Pago y entrega">
      <div className="modal-head">
        <div>
          <p className="eyebrow">Checkout</p>
          <h2>Pago y entrega</h2>
        </div>
        <button className="btn ghost" onClick={onClose}>✕</button>
      </div>

      <div className="form-grid">
        <label>Nombre completo
          <input value={delivery.name} onChange={e => onDeliveryChange({ ...delivery, name: e.target.value })} placeholder="Jane Doe" />
        </label>
        <label>Email
          <input value={delivery.email} onChange={e => onDeliveryChange({ ...delivery, email: e.target.value })} placeholder="jane@mail.com" type="email" />
        </label>
        <label>Teléfono
          <input value={delivery.phone} onChange={e => onDeliveryChange({ ...delivery, phone: e.target.value })} placeholder="+573001234567" />
        </label>
        <label>Ciudad
          <input value={delivery.city} onChange={e => onDeliveryChange({ ...delivery, city: e.target.value })} placeholder="Bogotá" />
        </label>
        <label className="full">Dirección
          <input value={delivery.addressLine} onChange={e => onDeliveryChange({ ...delivery, addressLine: e.target.value })} placeholder="Calle 123 #45-67" />
        </label>
      </div>

      <div className="divider" />
      <p className="eyebrow">Tarjeta (prueba / sandbox)</p>
      <div className="form-grid">
        <label className="full">Número de tarjeta
          <div className="input-with-badge">
            <input value={card.number} onChange={e => onCardChange({ ...card, number: e.target.value.replace(/[^\d ]/g, '').slice(0, 19) })} placeholder="4242 4242 4242 4242" />
            <BrandBadge brand={cardBrand} />
          </div>
        </label>
        <label className="full">Nombre en la tarjeta
          <input value={card.name} onChange={e => onCardChange({ ...card, name: e.target.value })} placeholder="JANE DOE" />
        </label>
        <label>Expira (MM/YY)
          <input value={card.exp} onChange={e => onCardChange({ ...card, exp: e.target.value.replace(/[^\d/]/g, '').slice(0, 5) })} placeholder="12/29" />
        </label>
        <label>CVC
          <input value={card.cvc} onChange={e => onCardChange({ ...card, cvc: e.target.value.replace(/\D/g, '').slice(0, 4) })} placeholder="123" />
        </label>
      </div>

      {formError && <p className="error">{formError}</p>}

      <div className="actions">
        <button className="btn ghost" onClick={onClose}>Volver</button>
        <button className="btn primary" onClick={onSubmit} disabled={submitting}>
          {submitting ? 'Creando transacción...' : 'Continuar al resumen'}
        </button>
      </div>
    </ModalShell>
  );
}
