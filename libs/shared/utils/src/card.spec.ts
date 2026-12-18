import {
  detectBrand,
  formatCardNumber,
  luhn,
  maskCard,
  validExpiry,
} from './card';

describe('detectBrand', () => {
  it('detects VISA', () => {
    expect(detectBrand('4111111111111111')).toBe('VISA');
  });
  it('detects MASTERCARD', () => {
    expect(detectBrand('5105105105105100')).toBe('MASTERCARD');
    expect(detectBrand('2221000000000000')).toBe('MASTERCARD');
  });
  it('returns empty for unknown', () => {
    expect(detectBrand('9999999999999999')).toBe('');
  });
});

describe('luhn', () => {
  it('accepts valid card numbers', () => {
    expect(luhn('4111111111111111')).toBe(true);
    expect(luhn('4242424242424242')).toBe(true);
  });
  it('rejects invalid card numbers', () => {
    expect(luhn('4111111111111112')).toBe(false);
    expect(luhn('123')).toBe(false);
  });
});

describe('validExpiry', () => {
  it('rejects invalid format', () => {
    expect(validExpiry('1/2')).toBe(false);
    expect(validExpiry('1329')).toBe(false);
  });

  it('rejects invalid month range (if month < 1 || > 12)', () => {
    expect(validExpiry('13/29')).toBe(false);
    expect(validExpiry('00/29')).toBe(false);
  });
  it('rejects past date', () => {
    expect(validExpiry('01/20')).toBe(false);
  });
  it('accepts a future date', () => {
    expect(validExpiry('12/29')).toBe(true);
  });
});

describe('maskCard', () => {
  it('returns last 4 digits', () => {
    expect(maskCard('4111 1111 1111 4242')).toBe('4242');
  });
});

describe('formatCardNumber', () => {
  it('groups digits in blocks of 4', () => {
    expect(formatCardNumber('4242424242424242')).toBe('4242 4242 4242 4242');
  });

  it('keeps partial groups while typing', () => {
    expect(formatCardNumber('42424')).toBe('4242 4');
  });

  it('strips non-digits and limits to 16 digits', () => {
    expect(formatCardNumber('4242-4242-4242-4242-999')).toBe(
      '4242 4242 4242 4242',
    );
  });
});
