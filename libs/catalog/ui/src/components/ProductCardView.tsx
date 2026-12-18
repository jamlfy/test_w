import './ProductCardView.scss';
import { formatCOP } from '@org/shared-utils';

export interface ProductViewModel {
  id: string;
  name: string;
  description: string;
  priceInCents: number;
  stock: number;
  imageUrl?: string | null;
}

export function ProductCardView({
  product,
  baseFeeInCents,
  deliveryFeeInCents,
  canPay,
  onPay,
}: {
  product: ProductViewModel;
  baseFeeInCents: number;
  deliveryFeeInCents: number;
  canPay: boolean;
  onPay: () => void;
}) {
  return (
    <main className="product-layout">
      <section className="product-media card">
        {product.imageUrl ? (
          <img
            src={product.imageUrl}
            alt={product.name}
            className="product-img"
            loading="lazy"
            decoding="async"
            width={640}
            height={640}
          />
        ) : (
          <div className="product-img placeholder" aria-hidden="true" />
        )}
      </section>
      <section className="product-info card">
        <p className="eyebrow">Product</p>
        <h1>{product.name}</h1>
        <p className="desc">{product.description}</p>
        <div className="price-row">
          <span className="price">{formatCOP(product.priceInCents)}</span>
          <span className={`stock ${product.stock > 0 ? 'ok' : 'out'}`}>
            {product.stock > 0 ? `${product.stock} available` : 'Out of stock'}
          </span>
        </div>
        <div className="meta">
          <div>
            <span className="label">Base fee</span>
            <strong>{formatCOP(baseFeeInCents)}</strong>
          </div>
          <div>
            <span className="label">Delivery</span>
            <strong>{formatCOP(deliveryFeeInCents)}</strong>
          </div>
        </div>
        <button
          className="btn primary"
          disabled={product.stock < 1 || !canPay}
          onClick={onPay}
        >
          Pay with credit card
        </button>
        {!canPay && <p className="hint">Signing in demo user...</p>}
      </section>
    </main>
  );
}
