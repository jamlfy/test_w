export function detectBrand(num: string) {
  const n = num.replace(/\s+/g, '');
  if (/^4/.test(n)) return 'VISA';
  if (/^(5[1-5]|2[2-7])/.test(n)) return 'MASTERCARD';
  return '';
}

export function luhn(num: string) {
  const s = num.replace(/\D/g, '');
  if (s.length < 13) return false;
  let sum = 0;
  let dbl = false;
  for (let i = s.length - 1; i >= 0; i--) {
    let d = Number(s[i]);
    if (dbl) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
    dbl = !dbl;
  }
  return sum % 10 === 0;
}

export function validExpiry(v: string) {
  const m = v.match(/^(\d{2})\/?(\d{2})$/);
  if (!m) return false;
  const month = Number(m[1]);
  const year = Number('20' + m[2]);
  if (month < 1 || month > 12) return false;
  const now = new Date();
  const exp = new Date(year, month, 0);
  return exp >= new Date(now.getFullYear(), now.getMonth(), 1);
}

export function maskCard(num: string) {
  const s = num.replace(/\D/g, '');
  return s.slice(-4);
}

export function formatCardNumber(value: string) {
  const digits = value.replace(/\D/g, '').slice(0, 16);
  return digits.replace(/(.{4})/g, '$1 ').trim();
}
