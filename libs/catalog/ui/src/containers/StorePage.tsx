import { useQuery } from '@tanstack/react-query';
import { ProductCardView } from '../components/ProductCardView';
import { useProductQuery } from '../hooks/useProduct';
import { CheckoutFlowContainer, setStep } from '@org/checkout-ui';
import { AppHeader, ErrorCard, LoadingCard } from '@org/shared-ui';
import {
  createTransaction,
  getPaymentConfig,
  getProduct,
  getTransaction,
  payTransaction,
  useAppDispatch,
  useBootstrapAuth,
} from '@org/shared-ui';

const PRODUCT_ID = 'prod_demo_001';

export function StorePage() {
  const dispatch = useAppDispatch();
  const auth = useBootstrapAuth();

  const productQ = useProductQuery(PRODUCT_ID, getProduct);
  const configQ = useQuery({
    queryKey: ['paymentConfig'],
    queryFn: getPaymentConfig,
    enabled: !!auth.token,
  });

  const product = productQ.data;
  const config = configQ.data;

  return (
    <div className="page">
      <AppHeader email={auth.user?.email ?? null} />

      {productQ.isLoading && <LoadingCard />}
      {productQ.isError && <ErrorCard />}

      {product && (
        <ProductCardView
          product={product}
          baseFeeInCents={config?.baseFeeInCents ?? 500000}
          deliveryFeeInCents={config?.deliveryFeeInCents ?? 900000}
          canPay={!!auth.token}
          onPay={() => dispatch(setStep('PAYMENT'))}
        />
      )}

      {product && (
        <CheckoutFlowContainer
          product={{
            id: product.id,
            name: product.name,
            priceInCents: product.priceInCents,
          }}
          config={config}
          api={{
            createTransaction,
            payTransaction,
            getTransaction,
            getPaymentConfig,
          }}
        />
      )}
    </div>
  );
}
