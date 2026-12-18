import {
  checkoutReducer,
  hydrateCheckout,
  initialCheckout,
  loadCheckout,
  resetCheckout,
  setCardMeta,
  setDelivery,
  setIdempotencyKey,
  setResult,
  setStep,
  setTx,
} from './checkoutSlice';

describe('checkoutSlice', () => {
  const initial = checkoutReducer(undefined, { type: 'unknown' });

  beforeEach(() => {
    localStorage.clear();
  });

  it('initial state', () => {
    expect(initial.step).toBe('PRODUCT');
    expect(initial.txId).toBeNull();
    expect(initial.error).toBeNull();
  });

  it('setStep updates step', () => {
    const next = checkoutReducer(initial, setStep('SUMMARY'));
    expect(next.step).toBe('SUMMARY');
  });

  it('setTx sets txId and reference', () => {
    const next = checkoutReducer(
      initial,
      setTx({ txId: 't1', reference: 'ref1' }),
    );
    expect(next.txId).toBe('t1');
    expect(next.reference).toBe('ref1');
  });

  it('setDelivery sets delivery', () => {
    const delivery = {
      name: 'Jane',
      email: 'j@j.com',
      phone: '1',
      addressLine: 'St',
      city: 'Bogota',
    };
    const next = checkoutReducer(initial, setDelivery(delivery));
    expect(next.delivery).toEqual(delivery);
  });

  it('setCardMeta sets card meta', () => {
    const next = checkoutReducer(
      initial,
      setCardMeta({ brand: 'VISA', last4: '4242' }),
    );
    expect(next.cardMeta).toEqual({ brand: 'VISA', last4: '4242' });
  });

  it('setCardMeta clears card meta (null)', () => {
    const withMeta = checkoutReducer(
      initial,
      setCardMeta({ brand: 'VISA', last4: '4242' }),
    );
    const next = checkoutReducer(withMeta, setCardMeta(null));
    expect(next.cardMeta).toBeNull();
  });

  it('setResult sets status and error', () => {
    const next = checkoutReducer(
      initial,
      setResult({ status: 'DECLINED', error: 'nope' }),
    );
    expect(next.resultStatus).toBe('DECLINED');
    expect(next.error).toBe('nope');
  });

  it('setResult defaults error to null', () => {
    const next = checkoutReducer(initial, setResult({ status: 'APPROVED' }));
    expect(next.resultStatus).toBe('APPROVED');
    expect(next.error).toBeNull();
  });

  it('setIdempotencyKey sets key', () => {
    const next = checkoutReducer(initial, setIdempotencyKey('k1'));
    expect(next.idempotencyKey).toBe('k1');
  });

  it('resetCheckout returns initial state', () => {
    const changed = checkoutReducer(initial, setStep('RESULT'));
    const next = checkoutReducer(changed, resetCheckout());
    expect(next).toEqual(initialCheckout);
  });

  it('hydrateCheckout merges partial state', () => {
    const next = checkoutReducer(
      initial,
      hydrateCheckout({ step: 'SUMMARY', txId: 't1' }),
    );
    expect(next.step).toBe('SUMMARY');
    expect(next.txId).toBe('t1');
    expect(next.reference).toBeNull();
  });
});

describe('loadCheckout', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('initial state: returns initialCheckout when localStorage is empty', () => {
    expect(localStorage.getItem('checkout_ui')).toBeNull(); // initial state
    const result = loadCheckout();
    expect(result.step).toBe('PRODUCT');
    expect(result.txId).toBeNull();
  });

  it('action: loads and merges checkout from localStorage (try success)', () => {
    localStorage.setItem(
      'checkout_ui',
      JSON.stringify({ step: 'SUMMARY', txId: 't1', reference: 'ref1' }),
    );
    const result = loadCheckout();
    expect(result.step).toBe('SUMMARY');
    expect(result.txId).toBe('t1');
    expect(result.reference).toBe('ref1');
    // merged with initial defaults
    expect(result.delivery).toEqual({
      name: '',
      email: '',
      phone: '',
      addressLine: '',
      city: '',
    });
  });

  it('error: returns initialCheckout when localStorage JSON is invalid (catch)', () => {
    localStorage.setItem('checkout_ui', '{bad-json');
    const result = loadCheckout();
    expect(result.step).toBe('PRODUCT');
    expect(result.txId).toBeNull();
  });
});
