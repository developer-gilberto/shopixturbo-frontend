import { Suspense } from 'react';
import { AppShell } from '@/components/layout/app-shell';
import { CheckoutStatus } from '@/components/subscription/checkout-status';
import { verifySession } from '@/lib/dal';
import { getShopIdFromCookie } from '@/lib/session';
import { getSubscriptionSnapshot } from '@/lib/subscription-data';

export default async function PrivateLayout({ children }: LayoutProps<'/'>) {
  const [{ user }, shopId, subscription] = await Promise.all([
    verifySession(),
    getShopIdFromCookie(),
    getSubscriptionSnapshot(),
  ]);

  const shopLogo =
    user.shop && !user.shop.deleted_at ? user.shop.shop_logo : null;

  return (
    <AppShell
      hasStore={Boolean(shopId)}
      hasActiveSubscription={subscription.has_access}
      shopLogo={shopLogo}
    >
      <Suspense fallback={null}>
        <CheckoutStatus />
      </Suspense>
      {children}
    </AppShell>
  );
}
