import { useQuery } from '@tanstack/react-query';
import { ProductCardView } from '../components/ProductCardView';
import { CheckoutFlowContainer, setStep } from '@org/checkout-ui';
import { AppHeader, ErrorCard, LoadingCard } from '@org/shared-ui';
import {
  createTransaction,
  getPaymentConfig,
  getTransaction,
  listProducts,
  payTransaction,
  useAppDispatch,
  useBootstrapAuth,
} from '@org/shared-ui';

export function StorePage() {
  const dispatch = useAppDispatch();
  const auth = useBootstrapAuth();

  const productsQ = useQuery({
    queryKey: ['products'],
    queryFn: listProducts,
  });
  const configQ = useQuery({
    queryKey: ['paymentConfig'],
    queryFn: getPaymentConfig,
    enabled: !!auth.token,
  });

  const product = productsQ.data?.[0];
  const config = configQ.data;

  return (
    <div className="page">
      <AppHeader email={auth.user?.email ?? null} />

      {productsQ.isLoading && <LoadingCard />}
      {productsQ.isError && <ErrorCard />}
      {!productsQ.isLoading && !productsQ.isError && !product && <ErrorCard />}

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
