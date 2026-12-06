import { OrderSearchForm } from '@/components/orders/order-search-form';
import { ProductRankingsGrid } from '@/components/rankings/product-rankings-grid';
import { SubscriptionBlocked } from '@/components/subscription/subscription-blocked';
import { ConnectShopeeButton } from '@/components/ui/connect-shopee-button';
import {
  INTERVAL_DAYS_OPTIONS,
  ORDER_STATUSES,
} from '@/components/ui/order-status-options';
import { verifySession } from '@/lib/dal';
import { fetchProductImageMap } from '@/lib/product-images';
import {
  buildProductRankings,
  type RankableOrder,
} from '@/lib/product-rankings';
import {
  RANKINGS_DEFAULT_INTERVAL_DAYS,
  RANKINGS_DEFAULT_ORDER_STATUS,
} from '@/lib/report-filters';
import { getShopIdFromCookie, getTokenFromCookie } from '@/lib/session';
import { getSubscriptionSnapshot } from '@/lib/subscription-data';

const DEFAULT_PAGE_SIZE = 50;

interface ReportResponse {
  orders: RankableOrder[];
}

export default async function Rankings({
  searchParams,
}: {
  searchParams: Promise<{
    order_status?: string | string[];
    interval_days?: string | string[];
  }>;
}) {
  const params = await searchParams;
  const firstValue = (value?: string | string[]) =>
    Array.isArray(value) ? value[0] : value;

  const rawStatus = firstValue(params.order_status);
  const rawInterval = firstValue(params.interval_days);

  const requestedStatus =
    typeof rawStatus === 'string' &&
    ORDER_STATUSES.some(({ value }) => value === rawStatus)
      ? rawStatus
      : undefined;
  const orderStatus = requestedStatus ?? RANKINGS_DEFAULT_ORDER_STATUS;

  const intervalDays =
    typeof rawInterval === 'string' &&
    INTERVAL_DAYS_OPTIONS.some(({ value }) => value === rawInterval)
      ? rawInterval
      : RANKINGS_DEFAULT_INTERVAL_DAYS;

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
    ORDER_STATUSES.find(({ value }) => value === orderStatus)?.label ??
    orderStatus;
  const intervalLabel =
    INTERVAL_DAYS_OPTIONS.find(({ value }) => value === intervalDays)?.label ??
    `${intervalDays} dias`;
  const periodLabel =
    intervalDays === '1' ? 'hoje' : `nos ${intervalLabel.toLowerCase()}`;

  const filtersCard = (
    <section className="rounded-card bg-card-bg p-6 shadow-card print:hidden">
      <div className="mb-4">
        <h2 className="text-sm font-bold uppercase tracking-widest text-label">
          Filtrar rankings
        </h2>
        <p className="mt-1 text-sm text-subtitle">
          Escolha o status dos pedidos e o intervalo de dias para atualizar os
          rankings.
        </p>
      </div>
      <OrderSearchForm
        defaultValue={orderStatus}
        defaultIntervalDays={intervalDays}
        action="/rankings"
        submitLabel="Aplicar filtros"
      />
    </section>
  );

  if (!shopId) {
    return (
      <div className="space-y-6">
        {filtersCard}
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

  let orders: RankableOrder[];

  try {
    const url = `${process.env.BACKEND_URL}/report/orders/${shopId}?offset=0&page_size=${DEFAULT_PAGE_SIZE}&order_status=${orderStatus}&time_range_field=update_time&interval_days=${intervalDays}`;

    const response = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    });

    if (response.status === 404) {
      return (
        <div className="space-y-6">
          <div className="flex items-center justify-between gap-4 print:hidden">
            <h1 className="text-2xl font-extrabold text-heading">
              Rankings de produtos
            </h1>
          </div>
          {filtersCard}
          <section className="rounded-card bg-card-bg p-6 shadow-card">
            <p className="font-bold text-heading">
              Nenhum pedido encontrado {periodLabel} com o status {statusLabel}.
            </p>
          </section>
        </div>
      );
    }

    if (!response.ok) {
      throw new Error(`Falha ao buscar pedidos da loja (${response.status})`);
    }

    const data = (await response.json()) as ReportResponse;
    orders = data.orders;
  } catch {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-4 print:hidden">
          <h1 className="text-2xl font-extrabold text-heading">
            Rankings de produtos
          </h1>
        </div>
        {filtersCard}
        <section className="rounded-card bg-card-bg p-6 shadow-card">
          <p className="font-bold text-heading">
            Não foi possível carregar os rankings.
          </p>
          <p className="mt-2 text-sm text-body">Tente novamente mais tarde.</p>
        </section>
      </div>
    );
  }

  const { topSelling, topProfitable } = buildProductRankings(orders);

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
          {statusLabel} — {intervalLabel}
        </p>
      </div>

      {filtersCard}

      <ProductRankingsGrid
        topSelling={topSellingWithImages}
        topProfitable={topProfitableWithImages}
      />
    </div>
  );
}
