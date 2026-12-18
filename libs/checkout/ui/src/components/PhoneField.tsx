import { useMemo } from 'react';

export interface CountryOption {
  code: string;
  dialCode: string;
  label: string;
}

const COUNTRY_OPTIONS: CountryOption[] = [
  { code: 'CO', dialCode: '+57', label: 'Colombia (+57)' },
  { code: 'US', dialCode: '+1', label: 'United States (+1)' },
  { code: 'MX', dialCode: '+52', label: 'Mexico (+52)' },
  { code: 'PE', dialCode: '+51', label: 'Peru (+51)' },
  { code: 'CL', dialCode: '+56', label: 'Chile (+56)' },
  { code: 'EC', dialCode: '+593', label: 'Ecuador (+593)' },
  { code: 'AR', dialCode: '+54', label: 'Argentina (+54)' },
  { code: 'ES', dialCode: '+34', label: 'Spain (+34)' },
];

function parsePhone(value: string) {
  const trimmed = value.trim();
  const match = COUNTRY_OPTIONS.find((c) => trimmed.startsWith(c.dialCode));
  const dialCode = match?.dialCode ?? '+57';
  const number = trimmed.slice(dialCode.length).replace(/\D/g, '').slice(0, 15);
  return { dialCode, number };
}

function composePhone(dialCode: string, number: string) {
  const digits = number.replace(/\D/g, '').slice(0, 15);
  return `${dialCode} ${digits}`.trimEnd();
}

export function PhoneField({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  const { dialCode, number } = useMemo(() => parsePhone(value), [value]);

  return (
    <label>
      Phone
      <div className="phone-field">
        <select
          aria-label="Country code"
          value={dialCode}
          onChange={(e) => onChange(composePhone(e.target.value, number))}
        >
          {COUNTRY_OPTIONS.map((c) => (
            <option key={c.code} value={c.dialCode}>
              {c.label}
            </option>
          ))}
        </select>
        <input
          aria-label="Phone number"
          inputMode="tel"
          autoComplete="tel-national"
          value={number}
          onChange={(e) => onChange(composePhone(dialCode, e.target.value))}
          placeholder="3001234567"
          maxLength={15}
        />
      </div>
    </label>
  );
}
