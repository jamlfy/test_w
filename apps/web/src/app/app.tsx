import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useDispatch, useSelector } from 'react-redux';
import { api, createTransaction, getPaymentConfig, getProduct, getTransaction, login, payTransaction } from './api';
import { RootState, setAuth, setCardMeta, setDelivery, setIdempotencyKey, setResult, setStep, setTx, resetCheckout } from './store';

const PRODUCT_ID = 'prod_demo_001';

function formatCOP(cents: number) {
  return new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(cents / 100);
}

function detectBrand(num: string) {
  const n = num.replace(/\s+/g, '');
  if (/^4/.test(n)) return 'VISA';
  if (/^(5[1-5]|2[2-7])/.test(n)) return 'MASTERCARD';
  return '';
}

function luhn(num: string) {
  const s = num.replace(/\D/g, '');
  if (s.length < 13) return false;
  let sum = 0; let dbl = false;
  for (let i = s.length - 1; i >= 0; i--) {
    let d = Number(s[i]);
    if (dbl) { d *= 2; if (d > 9) d -= 9; }
    sum += d; dbl = !dbl;
  }
  return sum % 10 === 0;
}

function validExpiry(v: string) {
  const m = v.match(/^(\d{2})\/?(\d{2})$/);
  if (!m) return false;
  const month = Number(m[1]); const year = Number('20' + m[2]);
  if (month < 1 || month > 12) return false;
  const now = new Date();
  const exp = new Date(year, month, 0);
  return exp >= new Date(now.getFullYear(), now.getMonth(), 1);
}

function maskCard(num: string) {
  const s = num.replace(/\D/g, '');
  return s.slice(-4);
}

export function App() {
  const dispatch = useDispatch();
  const queryClient = useQueryClient();
  const auth = useSelector((s: RootState) => s.auth);
  const checkout = useSelector((s: RootState) => s.checkout);

  const [card, setCard] = useState({ number: '', name: '', exp: '', cvc: '' });
  const [formError, setFormError] = useState<string | null>(null);
  const [localPayError, setLocalPayError] = useState<string | null>(null);

  // auto-login demo user for smooth demo (auth still exists and is enforced by API)
  useEffect(() => {
    if (!auth.token) {
      login('demo@store.test', 'password123')
        .then((res) => dispatch(setAuth({ token: res.accessToken, user: res.user })))
        .catch(() => {/* user can register via seed; ignore */});
    }
  }, [auth.token, dispatch]);

  const productQ = useQuery({
    queryKey: ['product', PRODUCT_ID],
    queryFn: () => getProduct(PRODUCT_ID),
  });

  const configQ = useQuery({
    queryKey: ['paymentConfig'],
    queryFn: getPaymentConfig,
    enabled: !!auth.token,
  });

  // recover transaction after refresh
  useEffect(() => {
    if (auth.token && checkout.txId && (checkout.step === 'PROCESSING' || checkout.step === 'RESULT' || checkout.step === 'SUMMARY')) {
      getTransaction(checkout.txId).then((tx) => {
        dispatch(setTx({ txId: tx.id, reference: tx.reference }));
        if (tx.status === 'APPROVED' || tx.status === 'DECLINED' || tx.status === 'ERROR' || tx.status === 'VOIDED') {
          dispatch(setResult({ status: tx.status, error: tx.errorMessage }));
          dispatch(setStep('RESULT'));
          queryClient.invalidateQueries({ queryKey: ['product', PRODUCT_ID] });
        } else if (tx.status === 'PENDING') {
          if (checkout.step === 'PROCESSING') dispatch(setStep('SUMMARY'));
        }
      }).catch(() => {});
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auth.token]);

  const createTx = useMutation({
    mutationFn: async () => {
      const key = checkout.idempotencyKey || crypto.randomUUID();
      dispatch(setIdempotencyKey(key));
      return createTransaction({
        productId: PRODUCT_ID,
        quantity: 1,
        idempotencyKey: key,
        delivery: { addressLine: checkout.delivery.addressLine, city: checkout.delivery.city },
        customer: { name: checkout.delivery.name, phone: checkout.delivery.phone },
      });
    },
    onSuccess: (tx) => {
      dispatch(setTx({ txId: tx.id, reference: tx.reference }));
      dispatch(setStep('SUMMARY'));
    },
    onError: (e: any) => setFormError(e.message),
  });

  const pay = useMutation({
    mutationFn: async () => {
      if (!checkout.txId) throw new Error('No transaction');
      const acceptanceToken = configQ.data?.acceptanceToken;
      // Tokenize card directly with Wompi (sandbox) from frontend
      const tokenRes = await fetch(`${configQ.data?.baseUrl || 'https://api-sandbox.co.uat.wompi.dev/v1'}/tokens/cards`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${configQ.data?.publicKey}`,
        },
        body: JSON.stringify({
          number: card.number.replace(/\s+/g, ''),
          cvc: card.cvc,
          exp_month: card.exp.split('/')[0],
          exp_year: card.exp.split('/')[1],
          card_holder: card.name,
        }),
      });
      const tokenData = await tokenRes.json();
      const cardToken = tokenData?.data?.id;
      if (!tokenRes.ok || !cardToken) {
        throw new Error(tokenData?.error?.reason || tokenData?.error?.messages?.number?.[0] || 'Card tokenization failed');
      }
      const brand = detectBrand(card.number) || tokenData?.data?.brand || 'CARD';
      const last4 = maskCard(card.number);
      dispatch(setCardMeta({ brand, last4 }));

      return payTransaction(checkout.txId, {
        cardToken,
        acceptanceToken,
        paymentBrand: brand,
        paymentLast4: last4,
      });
    },
    onSuccess: (tx) => {
      dispatch(setResult({ status: tx.status, error: tx.errorMessage }));
      dispatch(setStep('RESULT'));
      queryClient.invalidateQueries({ queryKey: ['product', PRODUCT_ID] });
      setCard({ number: '', name: '', exp: '', cvc: '' }); // never keep PAN/CVV
    },
    onError: (e: any) => {
      setLocalPayError(e.message);
      dispatch(setStep('SUMMARY'));
    },
  });

  const product = productQ.data;
  const baseFee = configQ.data?.baseFeeInCents ?? 500000;
  const deliveryFee = configQ.data?.deliveryFeeInCents ?? 900000;
  const total = (product?.priceInCents ?? 0) + baseFee + deliveryFee;

  const cardBrand = detectBrand(card.number);

  const validateForm = () => {
    const d = checkout.delivery;
    if (!d.name || !d.email || !d.phone || !d.addressLine || !d.city) return 'Completa todos los datos de entrega.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email)) return 'Email inválido.';
    const num = card.number.replace(/\s+/g, '');
    if (num.length < 13 || !luhn(num)) return 'Número de tarjeta inválido.';
    if (!detectBrand(num)) return 'Solo se aceptan VISA o MasterCard.';
    if (!validExpiry(card.exp)) return 'Fecha de expiración inválida (MM/YY).';
    if (!/^\d{3,4}$/.test(card.cvc)) return 'CVC inválido.';
    if (card.name.trim().length < 3) return 'Nombre del titular inválido.';
    return null;
  };

  const onContinueToSummary = () => {
    const err = validateForm();
    if (err) { setFormError(err); return; }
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
    queryClient.invalidateQueries({ queryKey: ['product', PRODUCT_ID] });
    setCard({ number: '', name: '', exp: '', cvc: '' });
    setFormError(null);
    setLocalPayError(null);
  };

  if (productQ.isLoading) return <div className="page"><div className="card">Cargando producto...</div></div>;
  if (productQ.isError || !product) return <div className="page"><div className="card">No se pudo cargar el producto. Verifica la API y la base de datos.</div></div>;

  return (
    <div className="page">
      <header className="topbar">
        <div className="brand">store<span>.</span></div>
        <div className="topbar-right">
          {auth.user ? <span className="user-pill">{auth.user.email}</span> : <span className="user-pill muted">Conectando...</span>}
        </div>
      </header>

      <main className="product-layout">
        <section className="product-media card">
          {product.imageUrl ? <img src={product.imageUrl} alt={product.name} className="product-img" /> : <div className="product-img placeholder" />}
        </section>
        <section className="product-info card">
          <p className="eyebrow">Producto</p>
          <h1>{product.name}</h1>
          <p className="desc">{product.description}</p>
          <div className="price-row">
            <span className="price">{formatCOP(product.priceInCents)}</span>
            <span className={`stock ${product.stock > 0 ? 'ok' : 'out'}`}>
              {product.stock > 0 ? `${product.stock} disponibles` : 'Sin stock'}
            </span>
          </div>

          <div className="meta">
            <div><span className="label">Base fee</span><strong>{formatCOP(baseFee)}</strong></div>
            <div><span className="label">Delivery</span><strong>{formatCOP(deliveryFee)}</strong></div>
          </div>

          <button
            className="btn primary"
            disabled={product.stock < 1 || !auth.token}
            onClick={() => { setFormError(null); dispatch(setStep('PAYMENT')); }}
          >
            Pay with credit card
          </button>
          {!auth.token && <p className="hint">Iniciando sesión demo...</p>}
        </section>
      </main>

      {/* Step 2: Payment Modal */}
      {checkout.step === 'PAYMENT' && (
        <div className="overlay" role="dialog" aria-modal="true">
          <div className="modal card">
            <div className="modal-head">
              <div>
                <p className="eyebrow">Checkout</p>
                <h2>Pago y entrega</h2>
              </div>
              <button className="btn ghost" onClick={() => dispatch(setStep('PRODUCT'))}>✕</button>
            </div>

            <div className="form-grid">
              <label>Nombre completo
                <input value={checkout.delivery.name} onChange={e => dispatch(setDelivery({ ...checkout.delivery, name: e.target.value }))} placeholder="Jane Doe" />
              </label>
              <label>Email
                <input value={checkout.delivery.email} onChange={e => dispatch(setDelivery({ ...checkout.delivery, email: e.target.value }))} placeholder="jane@mail.com" type="email" />
              </label>
              <label>Teléfono
                <input value={checkout.delivery.phone} onChange={e => dispatch(setDelivery({ ...checkout.delivery, phone: e.target.value }))} placeholder="+573001234567" />
              </label>
              <label>Ciudad
                <input value={checkout.delivery.city} onChange={e => dispatch(setDelivery({ ...checkout.delivery, city: e.target.value }))} placeholder="Bogotá" />
              </label>
              <label className="full">Dirección
                <input value={checkout.delivery.addressLine} onChange={e => dispatch(setDelivery({ ...checkout.delivery, addressLine: e.target.value }))} placeholder="Calle 123 #45-67" />
              </label>
            </div>

            <div className="divider" />
            <p className="eyebrow">Tarjeta (prueba / sandbox)</p>
            <div className="form-grid">
              <label className="full">Número de tarjeta
                <div className="input-with-badge">
                  <input value={card.number} onChange={e => setCard({ ...card, number: e.target.value.replace(/[^\d ]/g, '').slice(0, 19) })} placeholder="4242 4242 4242 4242" />
                  {cardBrand && <span className={`brand-badge ${cardBrand.toLowerCase()}`}>{cardBrand}</span>}
                </div>
              </label>
              <label className="full">Nombre en la tarjeta
                <input value={card.name} onChange={e => setCard({ ...card, name: e.target.value })} placeholder="JANE DOE" />
              </label>
              <label>Expira (MM/YY)
                <input value={card.exp} onChange={e => setCard({ ...card, exp: e.target.value.replace(/[^\d/]/g, '').slice(0,5) })} placeholder="12/29" />
              </label>
              <label>CVC
                <input value={card.cvc} onChange={e => setCard({ ...card, cvc: e.target.value.replace(/\D/g,'').slice(0,4) })} placeholder="123" />
              </label>
            </div>

            {formError && <p className="error">{formError}</p>}

            <div className="actions">
              <button className="btn ghost" onClick={() => dispatch(setStep('PRODUCT'))}>Volver</button>
              <button className="btn primary" onClick={onContinueToSummary} disabled={createTx.isPending}>
                {createTx.isPending ? 'Creando transacción...' : 'Continuar al resumen'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Step 3: Summary Backdrop */}
      {(checkout.step === 'SUMMARY' || checkout.step === 'PROCESSING') && (
        <div className="overlay" role="dialog" aria-modal="true">
          <div className="modal card summary">
            <div className="modal-head">
              <div>
                <p className="eyebrow">Resumen de pago</p>
                <h2>Confirma tu compra</h2>
              </div>
            </div>

            <div className="summary-rows">
              <div className="row"><span>Producto</span><span>{product.name}</span></div>
              <div className="row"><span>Product amount</span><strong>{formatCOP(product.priceInCents)}</strong></div>
              <div className="row"><span>Base fee</span><strong>{formatCOP(baseFee)}</strong></div>
              <div className="row"><span>Delivery fee</span><strong>{formatCOP(deliveryFee)}</strong></div>
              <div className="row total"><span>Total</span><strong>{formatCOP(total)}</strong></div>
            </div>

            <div className="summary-meta">
              <p><span className="label">Entrega:</span> {checkout.delivery.addressLine}, {checkout.delivery.city}</p>
              <p><span className="label">Cliente:</span> {checkout.delivery.name} ({checkout.delivery.email})</p>
              {checkout.cardMeta && <p><span className="label">Tarjeta:</span> {checkout.cardMeta.brand} •••• {checkout.cardMeta.last4}</p>}
              {!checkout.cardMeta && card.number && <p><span className="label">Tarjeta:</span> {detectBrand(card.number) || 'CARD'} •••• {maskCard(card.number)}</p>}
              {checkout.reference && <p className="muted small">Ref: {checkout.reference}</p>}
            </div>

            {(localPayError || pay.isError) && <p className="error">{localPayError || (pay.error as any)?.message}</p>}

            <div className="actions">
              <button className="btn ghost" onClick={() => dispatch(setStep('PAYMENT'))} disabled={checkout.step === 'PROCESSING' || pay.isPending}>Volver</button>
              <button className="btn primary" onClick={onPay} disabled={checkout.step === 'PROCESSING' || pay.isPending || !checkout.txId}>
                {(checkout.step === 'PROCESSING' || pay.isPending) ? 'Procesando pago...' : 'Pagar ahora'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Step 4: Result */}
      {checkout.step === 'RESULT' && (
        <div className="overlay" role="dialog" aria-modal="true">
          <div className="modal card result">
            <div className={`result-icon ${checkout.resultStatus === 'APPROVED' ? 'ok' : 'fail'}`}>
              {checkout.resultStatus === 'APPROVED' ? '✓' : '!'}
            </div>
            <p className="eyebrow">Estado final</p>
            <h2>{checkout.resultStatus === 'APPROVED' ? 'Pago aprobado' : checkout.resultStatus === 'DECLINED' ? 'Pago rechazado' : 'Pago con error'}</h2>
            <p className="desc">
              {checkout.resultStatus === 'APPROVED'
                ? 'Tu transacción fue aprobada y el producto fue asignado para entrega.'
                : checkout.error || 'La transacción no pudo completarse. Puedes volver al producto e intentarlo de nuevo.'}
            </p>
            <div className="summary-rows compact">
              <div className="row"><span>Estado</span><strong>{checkout.resultStatus}</strong></div>
              {checkout.reference && <div className="row"><span>Referencia</span><strong>{checkout.reference}</strong></div>}
              <div className="row"><span>Total</span><strong>{formatCOP(total)}</strong></div>
            </div>
            <div className="actions">
              <button className="btn primary" onClick={onBackToProduct}>Volver al producto</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
