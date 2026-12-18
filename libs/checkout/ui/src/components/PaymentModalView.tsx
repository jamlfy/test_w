import './PaymentModalView.scss';
import { BrandBadge, ModalShell } from '@org/shared-ui';
import { formatCardNumber } from '@org/shared-utils';
import type { CheckoutUiState } from '../state/checkoutSlice';
import { CitySearchField } from './CitySearchField';
import { PhoneField } from './PhoneField';

export interface CardFormState {
  number: string;
  name: string;
  exp: string;
  cvc: string;
}

export function PaymentModalView({
  delivery,
  card,
  cardBrand,
  formError,
  submitting,
  onDeliveryChange,
  onCardChange,
  onClose,
  onSubmit,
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
  const [expMonth, expYear] = card.exp.split('/');
  const month = (expMonth ?? '').slice(0, 2);
  const year = (expYear ?? '').slice(0, 2);

  const onExpChange = (nextMonth: string, nextYear: string) => {
    const mm = nextMonth.replace(/\D/g, '').slice(0, 2);
    const yy = nextYear.replace(/\D/g, '').slice(0, 2);
    const nextExp = mm || yy ? `${mm}/${yy}` : '';
    onCardChange({ ...card, exp: nextExp });
  };

  return (
    <ModalShell ariaLabel="Payment and delivery">
      <div className="modal-head">
        <div>
          <p className="eyebrow">Checkout</p>
          <h2>Payment and delivery</h2>
        </div>
        <button className="btn ghost" onClick={onClose}>
          ✕
        </button>
      </div>

      <div className="form-grid">
        <label>
          Full name
          <input
            value={delivery.name}
            onChange={(e) =>
              onDeliveryChange({ ...delivery, name: e.target.value })
            }
            placeholder="Jane Doe"
            autoComplete="name"
          />
        </label>
        <label>
          Email
          <input
            value={delivery.email}
            onChange={(e) =>
              onDeliveryChange({ ...delivery, email: e.target.value })
            }
            placeholder="jane@mail.com"
            type="email"
            autoComplete="email"
          />
        </label>
        <PhoneField
          value={delivery.phone}
          onChange={(phone) => onDeliveryChange({ ...delivery, phone })}
        />
        <CitySearchField
          value={delivery.city}
          onChange={(city) => onDeliveryChange({ ...delivery, city })}
        />
        <label className="full">
          Address
          <input
            value={delivery.addressLine}
            onChange={(e) =>
              onDeliveryChange({ ...delivery, addressLine: e.target.value })
            }
            placeholder="123 Main St"
            autoComplete="street-address"
          />
        </label>
      </div>

      <div className="divider" />
      <p className="eyebrow">Card (test / sandbox)</p>
      <div className="form-grid">
        <label className="full">
          Card number
          <div className="input-with-badge">
            <input
              value={card.number}
              onChange={(e) =>
                onCardChange({
                  ...card,
                  number: formatCardNumber(e.target.value),
                })
              }
              placeholder="4242 4242 4242 4242"
              inputMode="numeric"
              autoComplete="cc-number"
              maxLength={19}
            />
            <BrandBadge brand={cardBrand} />
          </div>
        </label>
        <label className="full">
          Name on card
          <input
            value={card.name}
            onChange={(e) => onCardChange({ ...card, name: e.target.value })}
            placeholder="JANE DOE"
            autoComplete="cc-name"
          />
        </label>
        <label>
          Expiry
          <div className="expiry-field">
            <input
              aria-label="Expiry month"
              value={month}
              onChange={(e) => onExpChange(e.target.value, year)}
              placeholder="MM"
              inputMode="numeric"
              autoComplete="cc-exp-month"
              maxLength={2}
            />
            <span className="expiry-sep" aria-hidden="true">
              /
            </span>
            <input
              aria-label="Expiry year"
              value={year}
              onChange={(e) => onExpChange(month, e.target.value)}
              placeholder="YY"
              inputMode="numeric"
              autoComplete="cc-exp-year"
              maxLength={2}
            />
          </div>
        </label>
        <label>
          CVC
          <input
            value={card.cvc}
            onChange={(e) =>
              onCardChange({
                ...card,
                cvc: e.target.value.replace(/\D/g, '').slice(0, 4),
              })
            }
            placeholder="123"
            inputMode="numeric"
            autoComplete="cc-csc"
            maxLength={4}
          />
        </label>
      </div>

      {formError && <p className="error">{formError}</p>}

      <div className="actions">
        <button className="btn ghost" onClick={onClose}>
          Back
        </button>
        <button
          className="btn primary"
          onClick={onSubmit}
          disabled={submitting}
        >
          {submitting ? 'Creating transaction...' : 'Continue to summary'}
        </button>
      </div>
    </ModalShell>
  );
}
