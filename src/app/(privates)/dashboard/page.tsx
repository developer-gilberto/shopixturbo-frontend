import Image from 'next/image';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { FaExclamationTriangle, FaTrophy } from 'react-icons/fa';
import { FaSackDollar } from 'react-icons/fa6';
import { HiOutlineCube } from 'react-icons/hi';
import { LiaFileInvoiceDollarSolid } from 'react-icons/lia';
import { LuClipboardList } from 'react-icons/lu';
import { TbDatabaseDollar } from 'react-icons/tb';
import { SubscriptionBlocked } from '@/components/subscription/subscription-blocked';
import { ConnectShopeeButton } from '@/components/ui/connect-shopee-button';
import { CopyText } from '@/components/ui/copy-text';
import { ORDER_STATUSES } from '@/components/ui/order-status-options';
import { PlainReport } from '@/components/ui/plain-report';
import { PrintReportButton } from '@/components/ui/print-report-button';
import { verifySession } from '@/lib/dal';
import { generateReportText } from '@/lib/report-text';
import { getShopIdFromCookie, getTokenFromCookie } from '@/lib/session';
import { getSubscriptionSnapshot } from '@/lib/subscription-data';

interface OrderItem {
  item_id: number;
  item_name: string;
  sku: string | null;
  quantity: number;
  unit_price: number;
  unit_cost: number;
  unit_government_taxes: number;
  total_government_taxes: number;
  revenue: number;
  total_cost: number;
  net_profit: number;
  is_matched_to_product: boolean;
}

interface Order {
  order_sn: string;
  payment_method: string;
  total_amount: number;
  shipping_paid_by_seller: number;
  shopee_commission: number;
  total_government_taxes: number;
  items_cost: number;
  total_cost: number;
  net_profit_margin: number;
  margin_percent: number;
  has_partial_cost_data: boolean;
  items_breakdown: OrderItem[];
}

interface OrdersSummary {
  total_orders: number;
  total_revenue: number;
  total_shipping: number;
  total_shopee_commission: number;
  total_items_cost: number;
  total_cost: number;
  total_government_taxes: number;
  total_net_profit: number;
  overall_margin_percent: number;
  orders_with_missing_cost_data: string[];
  products_with_missing_cost_data: number[];
  unmatched_item_skus: string[];
}

interface OrdersResponse {
  orders: Order[];
  summary: OrdersSummary;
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

interface ProductRank {
  item_id: number;
  name: string;
  sku: string | null;
  quantity: number;
  revenue: number;
  net_profit: number;
  image_url?: string;
}

function buildProductRankings(orders: Order[]) {
  const byItem = new Map<number, ProductRank>();

  for (const order of orders) {
    for (const item of order.items_breakdown) {
      const current = byItem.get(item.item_id) ?? {
        item_id: item.item_id,
        name: item.item_name,
        sku: item.sku,
        quantity: 0,
        revenue: 0,
        net_profit: 0,
      };

      current.quantity += item.quantity;
      current.revenue += item.revenue;
      current.net_profit += item.net_profit;

      byItem.set(item.item_id, current);
    }
  }

  const products = [...byItem.values()];

  return {
    topSelling: [...products]
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 10),
    topProfitable: [...products]
      .sort((a, b) => b.net_profit - a.net_profit)
      .slice(0, 10),
  };
}

function marginPercent(rank: ProductRank): string {
  return rank.revenue > 0
    ? formatPercent((rank.net_profit / rank.revenue) * 100)
    : formatPercent(0);
}

function unitValue(value: number, quantity: number): number {
  return quantity > 0 ? value / quantity : 0;
}

function rankLabel(index: number): string {
  return String(index + 1).padStart(2, '0');
}

const DEFAULT_ORDER_STATUS = 'SHIPPED';
const DEFAULT_INTERVAL_DAYS = 15;
const DEFAULT_PAGE_SIZE = 50;

export default async function Dashboard({
  searchParams,
}: {
  searchParams: Promise<{
    interval_days?: string | string[];
    order_status?: string | string[];
    checkout?: string | string[];
    session_id?: string | string[];
  }>;
}) {
  const params = await searchParams;

  // Os parâmetros do Stripe precisam chegar ao CheckoutStatus (no layout),
  // que faz o polling até o backend confirmar a assinatura.
  const firstValue = (value?: string | string[]) =>
    Array.isArray(value) ? value[0] : value;
  const checkout = firstValue(params.checkout);
  const sessionId = firstValue(params.session_id);
  const hasLegacyParams = Object.keys(params).some(
    (key) => key !== 'checkout' && key !== 'session_id',
  );

  if (hasLegacyParams) {
    const checkoutQuery = new URLSearchParams();
    if (checkout) checkoutQuery.set('checkout', checkout);
    if (sessionId) checkoutQuery.set('session_id', sessionId);
    const query = checkoutQuery.toString();
    redirect(query ? `/dashboard?${query}` : '/dashboard');
  }

  const intervalDays = DEFAULT_INTERVAL_DAYS;
  const orderStatus = DEFAULT_ORDER_STATUS;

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

  let data: OrdersResponse;

  try {
    const url = `${process.env.BACKEND_URL}/report/orders/${shopId}?offset=0&page_size=${DEFAULT_PAGE_SIZE}&order_status=${orderStatus}&time_range_field=update_time&interval_days=${intervalDays}`;

    const response = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    });

    if (response.status === 404) {
      const statusLabel =
        ORDER_STATUSES.find(({ value }) => value === orderStatus)?.label ??
        orderStatus;
      return (
        <div className="space-y-6">
          <section className="rounded-card bg-card-bg p-6 shadow-card">
            <p className="font-bold text-heading">
              Nenhum pedido encontrado nos últimos {intervalDays} dias com o
              status {statusLabel}.
            </p>
          </section>
        </div>
      );
    }

    if (!response.ok) {
      throw new Error(`Falha ao buscar pedidos da loja (${response.status})`);
    }

    data = (await response.json()) as OrdersResponse;
  } catch {
    return (
      <div className="space-y-6">
        <section className="rounded-card bg-card-bg p-6 shadow-card">
          <p className="font-bold text-heading">
            Não foi possível carregar os dados da dashboard.
          </p>
          <p className="mt-2 text-sm text-body">Tente novamente mais tarde.</p>
        </section>
      </div>
    );
  }

  const { orders, summary } = data;
  const { topSelling, topProfitable } = buildProductRankings(orders);

  const rankedItemIds = [
    ...new Set([...topSelling, ...topProfitable].map((item) => item.item_id)),
  ];

  const productImageByItemId = new Map<string, string>();

  if (rankedItemIds.length > 0) {
    const imageResults = await Promise.allSettled(
      rankedItemIds.map((itemId) =>
        fetch(
          `${process.env.BACKEND_URL}/products/${shopId}?product_id=${encodeURIComponent(String(itemId))}`,
          {
            headers: { Authorization: `Bearer ${token}` },
            cache: 'no-store',
          },
        ).then(async (response) => {
          if (!response.ok) return null;

          const data = (await response.json()) as unknown;
          const candidate = Array.isArray(data)
            ? data[0]
            : typeof data === 'object' && data !== null
              ? ((data as Record<string, unknown>).product ?? data)
              : null;

          if (typeof candidate !== 'object' || candidate === null) {
            return null;
          }

          const imageUrl = (candidate as { image_url?: unknown }).image_url;
          return {
            itemId: String(itemId),
            imageUrl:
              typeof imageUrl === 'string' && imageUrl !== '' ? imageUrl : null,
          };
        }),
      ),
    );

    for (const result of imageResults) {
      if (
        result.status === 'fulfilled' &&
        result.value?.imageUrl &&
        !productImageByItemId.has(result.value.itemId)
      ) {
        productImageByItemId.set(result.value.itemId, result.value.imageUrl);
      }
    }
  }

  const topSellingWithImages = topSelling.map((item) => ({
    ...item,
    image_url: productImageByItemId.get(String(item.item_id)),
  }));
  const topProfitableWithImages = topProfitable.map((item) => ({
    ...item,
    image_url: productImageByItemId.get(String(item.item_id)),
  }));

  const reportText = generateReportText({
    shopName: user.shop?.name ?? 'Sem loja',
    marketplace: user.shop?.marketplace ?? 'shopee',
    userName: user.name,
    intervalDays,
    totalOrders: summary.total_orders,
    totalRevenue: summary.total_revenue,
    totalItemsCost: summary.total_items_cost,
    totalGovernmentTaxes: summary.total_government_taxes,
    totalShopeeCommission: summary.total_shopee_commission,
    totalShipping: summary.total_shipping,
    totalCost: summary.total_cost,
    totalNetProfit: summary.total_net_profit,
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
        totalRevenue > 0 ? (summary.total_items_cost / totalRevenue) * 100 : 0,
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
        totalRevenue > 0 ? (summary.total_net_profit / totalRevenue) * 100 : 0,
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
      positive: summary.total_net_profit >= 0,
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

      {/* Rankings */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Produtos Mais Vendidos */}
        <section className="overflow-hidden rounded-card bg-card-bg shadow-card">
          <div className="flex items-center justify-between font-extrabold uppercase border-b border-card-border p-6">
            <h3 className="flex items-center gap-2 font-bold text-heading">
              <FaTrophy className="text-primary-base" />
              Produtos mais vendidos
            </h3>
            <span className="text-xs font-bold uppercase text-label">
              Qtd Vendida
            </span>
          </div>
          <div className="divide-y divide-card-border">
            {topSellingWithImages.length === 0 ? (
              <p className="p-6 text-sm text-subtitle">
                Sem dados de vendas ainda.
              </p>
            ) : (
              topSellingWithImages.map((product, index) => (
                <div
                  key={product.item_id}
                  className="flex items-center justify-between p-4 transition-colors hover:bg-btn-muted"
                >
                  <div className="flex min-w-0 items-center gap-4">
                    <span className="w-4 shrink-0 text-sm font-black text-subtitle">
                      {rankLabel(index)}
                    </span>
                    {product.image_url ? (
                      <Image
                        src={product.image_url}
                        alt={product.name}
                        width={48}
                        height={48}
                        className="h-12 w-12 shrink-0 rounded-btn-input object-cover"
                      />
                    ) : (
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-btn-input bg-btn-muted">
                        <HiOutlineCube className="h-6 w-6 text-subtitle" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="max-w-45 truncate text-sm font-bold text-body">
                        {product.name}
                      </p>
                      <CopyText label="ID" value={String(product.item_id)} />
                      <CopyText label="SKU" value={product.sku ?? '-'} />
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-heading">
                      {formatNumber(product.quantity)} unid
                    </p>
                    <p className="text-[10px] font-bold text-profit">
                      preço unid.{' '}
                      {formatBRL(unitValue(product.revenue, product.quantity))}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        {/* Produtos Mais Lucrativos */}
        <section className="overflow-hidden rounded-card bg-card-bg shadow-card">
          <div className="flex items-center justify-between font-extrabold uppercase border-b border-card-border p-6">
            <h3 className="flex items-center gap-2 font-bold text-heading">
              <FaSackDollar className="text-profit" />
              Produtos mais lucrativos
            </h3>
            <span className="text-xs font-bold uppercase text-label">
              Margem %
            </span>
          </div>
          <div className="divide-y divide-card-border">
            {topProfitableWithImages.length === 0 ? (
              <p className="p-6 text-sm text-subtitle">
                Sem dados de vendas ainda.
              </p>
            ) : (
              topProfitableWithImages.map((product, index) => (
                <div
                  key={product.item_id}
                  className="flex items-center justify-between p-4 transition-colors hover:bg-btn-muted"
                >
                  <div className="flex min-w-0 items-center gap-4">
                    <span className="w-4 shrink-0 text-sm font-black text-subtitle">
                      {rankLabel(index)}
                    </span>
                    {product.image_url ? (
                      <Image
                        src={product.image_url}
                        alt={product.name}
                        width={48}
                        height={48}
                        className="h-12 w-12 shrink-0 rounded-btn-input object-cover"
                      />
                    ) : (
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-btn-input bg-btn-muted">
                        <HiOutlineCube className="h-6 w-6 text-subtitle" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="max-w-45 truncate text-sm font-bold text-body">
                        {product.name}
                      </p>
                      <CopyText label="ID" value={String(product.item_id)} />
                      <CopyText label="SKU" value={product.sku ?? '-'} />
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-profit">
                      {marginPercent(product)} Margem
                    </p>
                    <p className="text-[10px] font-bold text-label">
                      Lucro unid.{' '}
                      {formatBRL(
                        unitValue(product.net_profit, product.quantity),
                      )}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
