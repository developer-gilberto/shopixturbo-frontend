import { ProductRankingsGrid } from '@/components/rankings/product-rankings-grid';
import { SubscriptionBlocked } from '@/components/subscription/subscription-blocked';
import { ConnectShopeeButton } from '@/components/ui/connect-shopee-button';
import { ORDER_STATUSES } from '@/components/ui/order-status-options';
import { verifySession } from '@/lib/dal';
import { fetchOrdersTotals } from '@/lib/orders-totals';
import { fetchProductImageMap } from '@/lib/product-images';
import { getShopIdFromCookie, getTokenFromCookie } from '@/lib/session';
import { getSubscriptionSnapshot } from '@/lib/subscription-data';

// Rankings fixos: sempre pedidos concluídos dos últimos 30 dias.
const RANKINGS_ORDER_STATUS = 'COMPLETED';
const RANKINGS_INTERVAL_DAYS = '30';

export default async function Rankings() {
  const { user } = await verifySession();

  const subscription = await getSubscriptionSnapshot();
  if (!subscription.has_access) {
    return (
      <SubscriptionBlocked
        snapshot={subscription}
        title="Rankings bloqueados"
      />
    );
  }

  const token = await getTokenFromCookie();
  const shopId = user.shop?.id ?? (await getShopIdFromCookie());

  const statusLabel =
    ORDER_STATUSES.find(({ value }) => value === RANKINGS_ORDER_STATUS)
      ?.label ?? RANKINGS_ORDER_STATUS;
  const periodLabel = 'Últimos 30 dias';

  if (!shopId) {
    return (
      <div className="space-y-6">
        <section className="rounded-card bg-card-bg p-6 text-center shadow-card">
          <p className="text-lg font-bold text-heading">
            Nenhuma loja vinculada à sua conta
          </p>
          <p className="mt-2 text-sm text-body">
            Vincule sua loja para acompanhar os rankings de produtos.
          </p>
          <div className="mt-6 flex justify-center">
            <ConnectShopeeButton highlight />
          </div>
        </section>
      </div>
    );
  }

  const renderMessage = (title: string, detail?: string | null) => (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 print:hidden">
        <h1 className="text-2xl font-extrabold text-heading">
          Rankings de produtos
        </h1>
      </div>
      <section className="rounded-card bg-card-bg p-6 shadow-card">
        <p className="font-bold text-heading">{title}</p>
        {detail ? <p className="mt-2 text-sm text-body">{detail}</p> : null}
      </section>
    </div>
  );

  let totals: Awaited<ReturnType<typeof fetchOrdersTotals>>;

  try {
    totals = await fetchOrdersTotals({
      shopId,
      token,
      orderStatus: RANKINGS_ORDER_STATUS,
      intervalDays: RANKINGS_INTERVAL_DAYS,
    });
  } catch {
    return renderMessage(
      'Não foi possível carregar os rankings.',
      'Tente novamente mais tarde.',
    );
  }

  if (!totals.ok) {
    return renderMessage(
      'Não foi possível carregar os rankings.',
      totals.status === 400 && totals.message
        ? totals.message
        : 'Tente novamente mais tarde.',
    );
  }

  if (totals.data.summary.total_orders === 0) {
    return renderMessage(
      'Sua loja não possui nenhum pedido concluído nos últimos 30 dias.',
      'É necessário ter pedidos concluídos para o ShopixTurbo calcular seus produtos mais vendidos/lucrativos.',
    );
  }

  const { topSelling, topProfitable } = totals.data.product_rankings;

  const rankedItemIds = [
    ...new Set([...topSelling, ...topProfitable].map((item) => item.item_id)),
  ];

  const productImageByItemId = await fetchProductImageMap({
    shopId,
    token,
    itemIds: rankedItemIds,
  });

  const topSellingWithImages = topSelling.map((item) => ({
    ...item,
    image_url: productImageByItemId.get(String(item.item_id)),
  }));
  const topProfitableWithImages = topProfitable.map((item) => ({
    ...item,
    image_url: productImageByItemId.get(String(item.item_id)),
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between print:hidden">
        <h1 className="text-2xl font-extrabold text-heading">
          Rankings de produtos
        </h1>
        <p className="text-sm text-subtitle">
          {statusLabel} — {periodLabel}
        </p>
      </div>

      <ProductRankingsGrid
        topSelling={topSellingWithImages}
        topProfitable={topProfitableWithImages}
      />
    </div>
  );
}
