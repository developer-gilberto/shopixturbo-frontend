import Link from 'next/link';
import { redirect } from 'next/navigation';
import { FaExclamationTriangle } from 'react-icons/fa';
import { FaSackDollar } from 'react-icons/fa6';
import { LiaFileInvoiceDollarSolid } from 'react-icons/lia';
import { LuClipboardList } from 'react-icons/lu';
import { TbDatabaseDollar } from 'react-icons/tb';
import { DashboardPagination } from '@/components/orders/dashboard-pagination';
import { OrderSearchForm } from '@/components/orders/order-search-form';
import { OrdersList } from '@/components/orders/orders-list';
import { SubscriptionBlocked } from '@/components/subscription/subscription-blocked';
import { ConnectShopeeButton } from '@/components/ui/connect-shopee-button';
import {
  INTERVAL_DAYS_OPTIONS,
  ORDER_STATUSES,
} from '@/components/ui/order-status-options';
import { PlainReport } from '@/components/ui/plain-report';
import { PrintReportButton } from '@/components/ui/print-report-button';
import { verifySession } from '@/lib/dal';
import {
  decodeCursorHistory,
  encodeCursorHistory,
} from '@/lib/dashboard-pagination';
import type { Order, OrdersPagination } from '@/lib/orders-data';
import { fetchOrdersTotals, type OrdersTotals } from '@/lib/orders-totals';
import { fetchProductImageMap } from '@/lib/product-images';
import {
  DASHBOARD_DEFAULT_INTERVAL_DAYS,
  DASHBOARD_DEFAULT_ORDER_STATUS,
} from '@/lib/report-filters';
import { generateReportText } from '@/lib/report-text';
import { getShopIdFromCookie, getTokenFromCookie } from '@/lib/session';
import { getSubscriptionSnapshot } from '@/lib/subscription-data';

interface OrdersResponse {
  orders: Order[];
  pagination: OrdersPagination;
}

const BRL = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
});

const INTEGER = new Intl.NumberFormat('pt-BR');

function formatBRL(value: number | null | undefined): string {
  if (value == null) return 'R$ 0,00';
  return BRL.format(value);
}

function formatNumber(value: number | null | undefined): string {
  if (value == null) return '0';
  return INTEGER.format(value);
}

function formatPercent(value: number | null | undefined): string {
  if (value == null) return '0%';
  return `${value.toFixed(1).replace('.', ',')}%`;
}

const DEFAULT_PAGE_SIZE = 50;
const DASHBOARD_PARAMS = new Set([
  'checkout',
  'session_id',
  'order_status',
  'interval_days',
  'cursor',
  'history',
]);

export default async function Dashboard({
  searchParams,
}: {
  searchParams: Promise<{
    interval_days?: string | string[];
    order_status?: string | string[];
    checkout?: string | string[];
    session_id?: string | string[];
    cursor?: string | string[];
    history?: string | string[];
  }>;
}) {
  const params = await searchParams;

  // Os parâmetros do Stripe precisam chegar ao CheckoutStatus (no layout),
  // que faz o polling até o backend confirmar a assinatura.
  const firstValue = (value?: string | string[]) =>
    Array.isArray(value) ? value[0] : value;
  const checkout = firstValue(params.checkout);
  const sessionId = firstValue(params.session_id);
  const rawStatus = firstValue(params.order_status);
  const rawInterval = firstValue(params.interval_days);
  const rawCursor = firstValue(params.cursor);
  const rawHistory = firstValue(params.history);

  const hasUnknownParams = Object.keys(params).some(
    (key) => !DASHBOARD_PARAMS.has(key),
  );

  if (hasUnknownParams) {
    const query = new URLSearchParams();
    if (checkout) query.set('checkout', checkout);
    if (sessionId) query.set('session_id', sessionId);
    if (rawStatus) query.set('order_status', rawStatus);
    if (rawInterval) query.set('interval_days', rawInterval);
    if (rawCursor) query.set('cursor', rawCursor);
    if (rawHistory) query.set('history', rawHistory);
    const search = query.toString();
    redirect(search ? `/dashboard?${search}` : '/dashboard');
  }

  const requestedStatus =
    typeof rawStatus === 'string' &&
    ORDER_STATUSES.some(({ value }) => value === rawStatus)
      ? rawStatus
      : undefined;
  const orderStatus = requestedStatus ?? DASHBOARD_DEFAULT_ORDER_STATUS;

  const intervalDays =
    typeof rawInterval === 'string' &&
    INTERVAL_DAYS_OPTIONS.some(({ value }) => value === rawInterval)
      ? rawInterval
      : DASHBOARD_DEFAULT_INTERVAL_DAYS;

  const cursor = rawCursor || undefined;
  // Cada item é o cursor usado para chegar a uma página anterior ('' = primeira).
  const cursorHistory = decodeCursorHistory(rawHistory);

  const buildPageHref = (page: { cursor?: string; history?: string[] }) => {
    const query = new URLSearchParams({
      order_status: orderStatus,
      interval_days: intervalDays,
    });
    if (page.cursor) query.set('cursor', page.cursor);
    if (page.history?.length) {
      query.set('history', encodeCursorHistory(page.history));
    }
    return `/dashboard?${query.toString()}`;
  };

  const { user } = await verifySession();

  // O bloqueio acontece antes de qualquer consulta à Shopee.
  const subscription = await getSubscriptionSnapshot();
  if (!subscription.has_access) {
    return <SubscriptionBlocked snapshot={subscription} />;
  }

  const token = await getTokenFromCookie();
  const shopId = user.shop?.id ?? (await getShopIdFromCookie());

  if (!shopId) {
    return (
      <div className="space-y-6">
        <section className="rounded-card bg-card-bg p-6 text-center shadow-card">
          <p className="text-lg font-bold text-heading">
            Nenhuma loja vinculada à sua conta
          </p>
          <p className="mt-2 text-sm text-body">
            Vincule sua loja para acompanhar pedidos, custos e lucros na
            dashboard.
          </p>
          <div className="mt-6 flex justify-center">
            <ConnectShopeeButton highlight />
          </div>
        </section>
      </div>
    );
  }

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
          Filtrar dashboard
        </h2>
        <p className="mt-1 text-sm text-subtitle">
          Escolha o status dos pedidos e o intervalo de dias para atualizar os
          resultados.
        </p>
      </div>
      <OrderSearchForm
        defaultValue={orderStatus}
        defaultIntervalDays={intervalDays}
        action="/dashboard"
        submitLabel="Aplicar filtros"
      />
    </section>
  );

  let data: OrdersResponse;
  let totals: OrdersTotals;

  try {
    const cursorParam = cursor ? `&cursor=${encodeURIComponent(cursor)}` : '';
    const url = `${process.env.BACKEND_URL}/report/orders/${shopId}?offset=0&page_size=${DEFAULT_PAGE_SIZE}&order_status=${orderStatus}&time_range_field=update_time&interval_days=${intervalDays}${cursorParam}`;

    const [response, totalsResult] = await Promise.all([
      fetch(url, {
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
      }),
      fetchOrdersTotals({ shopId, token, orderStatus, intervalDays }),
    ]);

    if (response.status === 404) {
      return (
        <div className="space-y-6">
          {filtersCard}
          <section className="rounded-card bg-card-bg p-6 shadow-card">
            <p className="font-bold text-heading">
              {cursor
                ? 'Não há mais pedidos nesta sequência.'
                : `Nenhum pedido encontrado ${periodLabel} com o status ${statusLabel}.`}
            </p>
            {cursor ? (
              <Link
                href={buildPageHref({})}
                className="mt-2 inline-block text-sm font-bold text-primary-base hover:underline"
              >
                Voltar à primeira página
              </Link>
            ) : null}
          </section>
        </div>
      );
    }

    if (!response.ok) {
      throw new Error(`Falha ao buscar pedidos da loja (${response.status})`);
    }

    if (!totalsResult.ok) {
      return (
        <div className="space-y-6">
          {filtersCard}
          <section className="rounded-card bg-card-bg p-6 shadow-card">
            <p className="font-bold text-heading">
              Não foi possível carregar os dados da dashboard.
            </p>
            <p className="mt-2 text-sm text-body">
              {totalsResult.status === 400 && totalsResult.message
                ? totalsResult.message
                : 'Tente novamente mais tarde.'}
            </p>
          </section>
        </div>
      );
    }

    data = (await response.json()) as OrdersResponse;
    totals = totalsResult.data;
  } catch {
    return (
      <div className="space-y-6">
        {filtersCard}
        <section className="rounded-card bg-card-bg p-6 shadow-card">
          <p className="font-bold text-heading">
            Não foi possível carregar os dados da dashboard.
          </p>
          <p className="mt-2 text-sm text-body">Tente novamente mais tarde.</p>
        </section>
      </div>
    );
  }

  const { orders, pagination } = data;
  const { summary, product_rankings: rankings } = totals;
  const { topSelling, topProfitable } = rankings;

  const orderItemIds = [
    ...new Set(
      orders.flatMap((order) =>
        order.items_breakdown.map((item) => item.item_id),
      ),
    ),
  ];

  const productImageByItemId = Object.fromEntries(
    await fetchProductImageMap({
      shopId,
      token,
      itemIds: orderItemIds,
    }),
  );

  const reportText = generateReportText({
    shopName: user.shop?.name ?? 'Sem loja',
    marketplace: user.shop?.marketplace ?? 'shopee',
    userName: user.name,
    intervalDays: Number(intervalDays),
    totalOrders: summary.total_orders,
    totalRevenue: summary.total_revenue,
    totalItemsCost: summary.total_items_cost ?? 0,
    totalGovernmentTaxes: summary.total_government_taxes,
    totalShopeeCommission: summary.total_shopee_commission,
    totalShipping: summary.total_shipping,
    totalCost: summary.total_cost ?? 0,
    totalNetProfit: summary.total_net_profit ?? 0,
    topSelling: topSelling[0] ?? null,
    topProfitable: topProfitable[0] ?? null,
    sellingRanking: topSelling.map((item) => ({
      itemId: item.item_id,
      name: item.name,
      sku: item.sku,
      quantity: item.quantity,
      revenue: item.revenue,
    })),
    profitableRanking: topProfitable.map((item) => ({
      itemId: item.item_id,
      name: item.name,
      sku: item.sku,
      quantity: item.quantity,
      net_profit: item.net_profit,
      revenue: item.revenue,
    })),
  });

  const missingProductsCount = (summary.products_with_missing_cost_data ?? [])
    .length;
  const missingSkusCount = summary.unmatched_item_skus.length;
  const showAlert = missingProductsCount > 0 || missingSkusCount > 0;

  const alertMessage =
    missingSkusCount > 0
      ? `${missingSkusCount} ${missingSkusCount === 1 ? 'produto sem' : 'produtos sem'} dados de custo cadastrado. Cadastre agora para ter precisão no lucro.`
      : `${missingProductsCount} ${missingProductsCount === 1 ? 'produto sem' : 'produtos sem'} dados de custo cadastrado. Cadastre os custos para ter precisão no lucro.`;

  const missingProductIds = summary.products_with_missing_cost_data ?? [];
  const cadastrarHref =
    missingProductIds.length > 0
      ? `/products?product_ids=${missingProductIds.join(',')}`
      : '/products';

  const totalRevenue = summary.total_revenue;

  const CHART_SEGMENTS = [
    {
      label: 'Preço de Custo',
      value:
        totalRevenue > 0
          ? ((summary.total_items_cost ?? 0) / totalRevenue) * 100
          : 0,
      amount: formatBRL(summary.total_items_cost),
      color: 'var(--color-graphic-cost)',
    },
    {
      label: 'Impostos',
      value:
        totalRevenue > 0
          ? (summary.total_government_taxes / totalRevenue) * 100
          : 0,
      amount: formatBRL(summary.total_government_taxes),
      color: 'var(--color-graphic-tax)',
    },
    {
      label: 'Tarifa Shopee',
      value:
        totalRevenue > 0
          ? (summary.total_shopee_commission / totalRevenue) * 100
          : 0,
      amount: formatBRL(summary.total_shopee_commission),
      color: 'var(--color-graphic-fee-shopee)',
    },
    {
      label: 'Frete',
      value:
        totalRevenue > 0 ? (summary.total_shipping / totalRevenue) * 100 : 0,
      amount: formatBRL(summary.total_shipping),
      color: 'var(--color-graphic-shipping)',
    },
    {
      label: 'Lucro Líquido',
      value:
        totalRevenue > 0
          ? ((summary.total_net_profit ?? 0) / totalRevenue) * 100
          : 0,
      amount: formatBRL(summary.total_net_profit),
      color: 'var(--color-graphic-profit)',
    },
  ];

  const VISIBLE_CHART_SEGMENTS = CHART_SEGMENTS.filter(
    (segment) => segment.value > 0,
  );

  const PIE_CHART_STOPS = VISIBLE_CHART_SEGMENTS.reduce<
    {
      label: string;
      amount: string;
      value: number;
      color: string;
      from: number;
      to: number;
    }[]
  >((acc, segment) => {
    const from = acc.length ? acc[acc.length - 1].to : 0;
    acc.push({
      label: segment.label,
      amount: segment.amount,
      value: segment.value,
      color: segment.color,
      from,
      to: from + Math.max(0, segment.value),
    });
    return acc;
  }, []);

  const PIE_CHART_BACKGROUND =
    PIE_CHART_STOPS.length > 0
      ? `conic-gradient(${PIE_CHART_STOPS.map(
          (stop) => `${stop.color} ${stop.from}% ${stop.to}%`,
        ).join(', ')})`
      : 'var(--color-card-border)';

  const STAT_CARDS = [
    {
      label: 'Total Pedidos',
      value: formatNumber(summary.total_orders),
      icon: <LuClipboardList className="text-3xl" />,
    },
    {
      label: 'Faturamento Bruto',
      value: formatBRL(summary.total_revenue),
      icon: <TbDatabaseDollar className="text-3xl" />,
    },
    {
      label: 'Total Custos',
      value: formatBRL(summary.total_cost),
      icon: <LiaFileInvoiceDollarSolid className="text-3xl" />,
    },
    {
      label: 'Lucro Líquido',
      value: formatBRL(summary.total_net_profit),
      margin: formatPercent(summary.overall_margin_percent),
      positive: (summary.total_net_profit ?? 0) >= 0,
      icon: <FaSackDollar className="text-3xl" />,
    },
  ];

  return (
    <div className="space-y-6 print:space-y-0">
      <PlainReport text={reportText} />
      <div className="flex items-center justify-between gap-4 print:hidden">
        <h1 className="text-2xl font-extrabold text-heading">Dashboard</h1>
        <PrintReportButton reportText={reportText} />
      </div>

      {filtersCard}

      {showAlert ? (
        <div className="flex items-center justify-between gap-4 rounded-card bg-alert-bg border-l-4 border-l-primary-pressed p-4">
          <div className="flex items-center gap-3">
            <FaExclamationTriangle className="text-alert-text shrink-0" />
            <p className="text-sm font-semibold text-alert-text">
              {alertMessage}
            </p>
          </div>
          <Link
            href={cadastrarHref}
            className="shrink-0 text-xs font-black uppercase text-alert-text underline decoration-2 underline-offset-4 hover:opacity-80 print:hidden"
          >
            Cadastrar
          </Link>
        </div>
      ) : null}

      {/* Visão Geral de Custos */}
      <section className="rounded-card bg-card-bg p-6 shadow-card md:p-8">
        <div className="mb-8 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="mb-1 text-xl font-bold uppercase tracking-widest text-label">
              Visão Geral de Custos
            </p>
            <h2 className="text-2xl font-extrabold text-heading md:text-3xl">
              {formatBRL(totalRevenue)}{' '}
              <span className="text-sm font-bold text-subtitle">
                Faturamento bruto
              </span>
            </h2>
          </div>
        </div>

        {/* Gráfico de pizza */}
        <div className="mb-6 flex flex-col items-center gap-6 md:flex-row md:justify-center md:gap-16">
          <div
            className="relative h-56 w-56 shrink-0 rounded-full shadow-card sm:h-64 sm:w-64"
            style={{ background: PIE_CHART_BACKGROUND }}
          >
            <div className="absolute inset-9 rounded-full bg-card-bg" />
            {PIE_CHART_STOPS.map((stop) => {
              const midPercent = (stop.from + stop.to) / 2;
              const angle = (midPercent / 100) * 360;
              const rad = (angle * Math.PI) / 180;
              const radius =
                (2 / 3) * ((50 ** 3 - 36 ** 3) / (50 ** 2 - 36 ** 2));
              const x = 50 + radius * Math.sin(rad);
              const y = 50 - radius * Math.cos(rad);
              return (
                <div
                  key={stop.from}
                  className="group absolute text-sm font-bold text-white hover:z-20 sm:text-base"
                  style={{
                    left: `${x}%`,
                    top: `${y}%`,
                    transform: 'translate(-50%, -50%)',
                    textShadow:
                      '0 0 4px rgba(0,0,0,0.4), 0 1px 3px rgba(0,0,0,0.6)',
                  }}
                >
                  {Math.round(stop.value)}%
                  <div
                    className="pointer-events-none invisible absolute left-1/2 top-full z-10 w-max -translate-x-1/2 rounded-card bg-card-bg p-3 text-left opacity-0 shadow-card transition-opacity group-hover:visible group-hover:opacity-100"
                    style={{ textShadow: 'none' }}
                  >
                    <p className="text-xs font-black uppercase tracking-widest text-label">
                      {stop.label}
                    </p>
                    <p className="mt-1 text-sm font-extrabold text-heading">
                      {stop.amount}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Legenda */}
          <div className="grid w-full grid-cols-2 gap-4 sm:grid-cols-3 lg:max-w-xl">
            {CHART_SEGMENTS.map((seg) => (
              <div key={seg.label} className="flex flex-col gap-1">
                <div className="flex items-center gap-2">
                  <div
                    className="h-5 w-5 shrink-0 rounded-full"
                    style={{ backgroundColor: seg.color }}
                  />
                  <p className="text-xl font-bold uppercase text-label">
                    {seg.label}
                  </p>
                </div>
                <p className="pl-7 text-xl font-bold text-heading">
                  {seg.amount}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Cards resumo */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {STAT_CARDS.map((card) => {
          const isLucro = card.margin !== undefined;

          return (
            <div
              key={card.label}
              className={`flex min-h-35 flex-col justify-between rounded-card p-6 text-white ${
                isLucro
                  ? `shadow-xl ${
                      card.positive !== false
                        ? 'bg-profit shadow-profit/10'
                        : 'bg-prejudice shadow-prejudice/10'
                    }`
                  : 'bg-card-bg text-inherit shadow-card'
              }`}
            >
              <div className="flex items-start justify-between">
                <span
                  className={`text-[20px] font-bold uppercase tracking-widest ${
                    isLucro ? 'text-white/80' : 'text-label'
                  }`}
                >
                  {card.label}
                </span>
                <span
                  className={`shrink-0 ${isLucro ? 'text-white' : 'text-label'}`}
                >
                  {card.icon}
                </span>
              </div>
              <div>
                <p
                  className={`text-2xl font-extrabold ${isLucro ? 'text-white text-3xl' : 'text-heading'}`}
                >
                  {card.value}
                </p>
                {card.margin ? (
                  <p
                    className={`text-xs font-medium ${
                      card.positive !== false
                        ? 'text-emerald-100'
                        : 'text-red-500'
                    }`}
                  >
                    Margem: {card.margin}
                  </p>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>

      <OrdersList
        orders={orders}
        productImageByItemId={productImageByItemId}
        orderStatus={orderStatus}
      />

      <DashboardPagination
        previousHref={
          cursorHistory.length > 0
            ? buildPageHref({
                cursor: cursorHistory[cursorHistory.length - 1] || undefined,
                history: cursorHistory.slice(0, -1),
              })
            : null
        }
        nextHref={
          pagination.more && pagination.next_cursor
            ? buildPageHref({
                cursor: pagination.next_cursor,
                history: [...cursorHistory, cursor ?? ''],
              })
            : null
        }
      />
    </div>
  );
}
