'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { FaExclamationTriangle } from 'react-icons/fa';
import { FaSackDollar } from 'react-icons/fa6';
import { HiOutlineCube } from 'react-icons/hi';
import { LiaFileInvoiceDollarSolid } from 'react-icons/lia';
import { LuClipboardList } from 'react-icons/lu';
import { TbDatabaseDollar } from 'react-icons/tb';
import { OrdersList } from '@/components/orders/orders-list';
import { OrdersSkeleton } from '@/components/orders/orders-skeleton';
import { CopyText } from '@/components/ui/copy-text';
import { Notice } from '@/components/ui/notice';
import { PlainReport } from '@/components/ui/plain-report';
import { PrintReportButton } from '@/components/ui/print-report-button';
import {
  fetchOrdersData,
  getCachedOrdersData,
  type Order,
  type OrderDetail,
  type OrdersApiResponse,
  type OrdersPagination,
  type OrdersSummary,
  statusLabel,
} from '@/lib/orders-data';
import type { ProductRankings } from '@/lib/product-rankings';
import { generateReportText } from '@/lib/report-text';

const BRL = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
});

const INTEGER = new Intl.NumberFormat('pt-BR');

function formatBRL(value: number | null | undefined): string {
  if (value == null) return '—';
  return BRL.format(value);
}

function formatNumber(value: number | null | undefined): string {
  if (value == null) return '0';
  return INTEGER.format(value);
}

function formatTimestamp(epochSeconds: number | null | undefined): string {
  if (epochSeconds == null || epochSeconds <= 0) return '—';
  return new Date(epochSeconds * 1000).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

function SearchedOrderCard({ order }: { order: OrderDetail }) {
  return (
    <div className="overflow-hidden rounded-card border border-card-border">
      <div className="flex flex-col gap-3 border-b border-card-border p-4 sm:flex-row sm:items-center sm:justify-between">
        <CopyText label="ID Pedido" value={order.order_sn} />
        <div className="grid grid-cols-2 gap-x-6 gap-y-2 sm:grid-cols-3">
          <div>
            <p className="text-[10px] font-bold uppercase text-label">Status</p>
            <p className="text-sm font-bold text-heading">
              {statusLabel(order.order_status)}
            </p>
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase text-label">
              Pagamento
            </p>
            <p className="text-sm font-bold text-heading">
              {order.payment_method || '-'}
            </p>
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase text-label">Data</p>
            <p className="text-sm font-bold text-heading">
              {formatTimestamp(order.create_time)}
            </p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-[10px] font-bold uppercase text-label">Total</p>
          <p className="text-sm font-bold text-heading">
            {formatBRL(order.total_amount)}
          </p>
        </div>
      </div>

      <ul className="divide-y divide-card-border">
        {order.item_list.map((item) => (
          <li
            key={item.item_id}
            className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:gap-6"
          >
            <div className="flex min-w-0 items-center gap-3 sm:flex-1">
              <Link
                href={`/products?product_ids=${item.item_id}`}
                className="shrink-0"
              >
                {item.image_info?.image_url ? (
                  <Image
                    src={item.image_info.image_url}
                    alt={item.item_name}
                    width={48}
                    height={48}
                    className="h-12 w-12 shrink-0 rounded-btn-input object-cover"
                  />
                ) : (
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-btn-input bg-btn-muted text-label">
                    <HiOutlineCube className="text-xl" />
                  </div>
                )}
              </Link>

              <div className="min-w-0 flex-1">
                <Link
                  href={`/products?product_ids=${item.item_id}`}
                  className="block truncate text-sm font-bold text-body hover:underline"
                >
                  {item.item_name}
                </Link>
                <div className="mt-1 flex flex-col gap-1">
                  <CopyText label="ID Produto" value={String(item.item_id)} />
                  <CopyText label="SKU" value={item.item_sku || '-'} />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-6 border-t border-card-border pt-3 sm:shrink-0 sm:justify-end sm:border-0 sm:pt-0">
              <div className="shrink-0 text-center">
                <p className="text-[10px] font-bold uppercase text-label">
                  Qtd
                </p>
                <p className="text-sm font-bold text-heading">
                  {formatNumber(item.model_quantity_purchased)}
                </p>
              </div>

              <div className="w-28 shrink-0 text-right sm:w-32">
                <p className="text-[10px] font-bold uppercase text-label">
                  Preço unitário
                </p>
                <p className="text-sm font-bold text-heading">
                  {formatBRL(item.model_discounted_price)}
                </p>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ReportBody({
  orders,
  summary,
  productRankings,
  productImageByItemId,
  pagination,
  orderStatus,
  shopName,
  marketplace,
  userName,
  intervalDays,
  hasPrevious,
  navigating,
  navigationError,
  onPreviousPage,
  onNextPage,
}: {
  orders: Order[];
  summary: OrdersSummary;
  productRankings: ProductRankings;
  productImageByItemId: Record<string, string>;
  pagination: OrdersPagination;
  orderStatus: string;
  shopName: string;
  marketplace: string;
  userName: string;
  intervalDays: number;
  hasPrevious: boolean;
  navigating: 'next' | 'previous' | null;
  navigationError: string | null;
  onPreviousPage: () => void;
  onNextPage: () => void;
}) {
  const missingCostCount = summary.orders_with_missing_cost_data.length;
  const missingProductIds = summary.products_with_missing_cost_data ?? [];
  const cadastrarHref =
    missingProductIds.length > 0
      ? `/products?product_ids=${missingProductIds.join(',')}`
      : '/products';

  const summaryCards = [
    {
      key: 'total-orders',
      label: 'Total Pedidos',
      value: formatNumber(summary.total_orders),
      icon: <LuClipboardList className="text-3xl" />,
    },
    {
      key: 'gross-revenue',
      label: 'Faturamento Bruto',
      value: formatBRL(summary.total_revenue),
      icon: <TbDatabaseDollar className="text-3xl" />,
    },
    {
      key: 'total-costs',
      label: 'Total Custos',
      value: formatBRL(summary.total_cost),
      icon: <LiaFileInvoiceDollarSolid className="text-3xl" />,
    },
    {
      key: 'net-profit',
      label: 'Lucro Líquido',
      value: formatBRL(summary.total_net_profit),
      positive: (summary.total_net_profit ?? 0) >= 0,
      icon: <FaSackDollar className="text-3xl" />,
    },
  ];

  const { topSelling, topProfitable } = productRankings;

  const reportText = generateReportText({
    shopName,
    marketplace,
    userName,
    intervalDays,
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

  return (
    <>
      <PlainReport text={reportText} />
      <div className="flex flex-wrap items-center justify-between gap-4 print:hidden">
        <h1 className="text-2xl font-extrabold text-heading">Pedidos</h1>
        <PrintReportButton reportText={reportText} />
      </div>
      {missingCostCount > 0 ? (
        <div className="flex flex-col gap-3 rounded-card bg-alert-bg border-l-4 border-l-primary-pressed p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-3">
            <FaExclamationTriangle className="text-alert-text shrink-0" />
            <p className="text-sm font-semibold text-alert-text">
              {missingCostCount}{' '}
              {missingCostCount === 1 ? 'pedido possui' : 'pedidos possuem'}{' '}
              produtos sem dados de custo cadastrado. Cadastre os custos para
              ter precisão no lucro.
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

      {/* Cards resumo */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {summaryCards.map((card) => {
          const isLucro = card.positive !== undefined;

          return (
            <div
              key={card.key}
              className={`flex min-h-35 flex-col justify-between rounded-card p-6 text-white ${
                isLucro
                  ? `shadow-xl ${
                      card.positive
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
                  className={`text-2xl font-extrabold ${
                    isLucro ? 'text-white text-3xl' : 'text-heading'
                  }`}
                >
                  {card.value}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      <OrdersList
        orders={orders}
        productImageByItemId={productImageByItemId}
        orderStatus={orderStatus}
        pagination={{
          hasPrevious,
          more: pagination.more,
          nextCursor: pagination.next_cursor,
          navigating,
          error: navigationError,
          onPreviousPage,
          onNextPage,
        }}
      />
    </>
  );
}

interface OrdersContentProps {
  orderStatus: string;
  intervalDays: number;
  orderId?: string;
  shopName: string;
  marketplace: string;
  userName: string;
}

type ViewState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; data: OrdersApiResponse };

export function OrdersContent({
  orderStatus,
  intervalDays,
  orderId,
  shopName,
  marketplace,
  userName,
}: OrdersContentProps) {
  const [view, setView] = useState<ViewState>(() => {
    const cached = getCachedOrdersData({
      orderStatus,
      intervalDays: String(intervalDays),
      orderId,
    });
    return cached ? { status: 'ready', data: cached } : { status: 'loading' };
  });
  const [pageCursors, setPageCursors] = useState<(string | null)[]>([null]);
  const [navigating, setNavigating] = useState<'next' | 'previous' | null>(
    null,
  );
  const [navigationError, setNavigationError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    setPageCursors([null]);
    setNavigating(null);
    setNavigationError(null);

    setView((current) =>
      current.status === 'ready' ? current : { status: 'loading' },
    );

    fetchOrdersData({
      orderStatus,
      intervalDays: String(intervalDays),
      orderId,
    })
      .then((data) => {
        if (!cancelled) {
          setView({ status: 'ready', data });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setView({
            status: 'error',
            message:
              'Não foi possível carregar os pedidos. Tente novamente mais tarde.',
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [orderStatus, intervalDays, orderId]);

  async function handleNextPage() {
    if (view.status !== 'ready' || view.data.report.status !== 'ok') return;

    const nextCursor = view.data.report.pagination.next_cursor;
    if (!nextCursor || !view.data.report.pagination.more || navigating) return;

    setNavigating('next');
    setNavigationError(null);

    try {
      const data = await fetchOrdersData({
        orderStatus,
        intervalDays: String(intervalDays),
        orderId,
        cursor: nextCursor,
      });

      if (data.report.status === 'ok') {
        setView((current) =>
          current.status === 'ready'
            ? {
                status: 'ready',
                data: { ...current.data, report: data.report },
              }
            : current,
        );
        setPageCursors((current) => [...current, nextCursor]);
      } else {
        setNavigationError(data.report.message);
      }
    } catch {
      setNavigationError('Não foi possível carregar mais pedidos.');
    } finally {
      setNavigating(null);
    }
  }

  async function handlePreviousPage() {
    if (view.status !== 'ready' || view.data.report.status !== 'ok') return;
    if (pageCursors.length <= 1 || navigating) return;

    const previousCursor = pageCursors[pageCursors.length - 2];

    setNavigating('previous');
    setNavigationError(null);

    try {
      const data = await fetchOrdersData({
        orderStatus,
        intervalDays: String(intervalDays),
        orderId,
        cursor: previousCursor ?? undefined,
      });

      if (data.report.status === 'ok') {
        setView((current) =>
          current.status === 'ready'
            ? {
                status: 'ready',
                data: { ...current.data, report: data.report },
              }
            : current,
        );
        setPageCursors((current) => current.slice(0, -1));
      } else {
        setNavigationError(data.report.message);
      }
    } catch {
      setNavigationError('Não foi possível carregar a página anterior.');
    } finally {
      setNavigating(null);
    }
  }

  if (view.status === 'loading') {
    return <OrdersSkeleton />;
  }

  if (view.status === 'error') {
    return (
      <section className="rounded-card bg-card-bg p-6 shadow-card">
        <p className="font-bold text-heading">{view.message}</p>
      </section>
    );
  }

  const { report, orderSearchError, searchedOrders } = view.data;

  if (report.status === 'empty') {
    return (
      <section className="rounded-card bg-card-bg p-6 shadow-card">
        <p className="font-bold text-heading">{report.message}</p>
      </section>
    );
  }

  if (report.status === 'error') {
    return (
      <section className="rounded-card bg-card-bg p-6 shadow-card">
        <p className="font-bold text-heading">{report.message}</p>
        <p className="mt-2 text-sm text-body">Tente novamente mais tarde.</p>
      </section>
    );
  }

  return (
    <>
      {orderId ? (
        <section className="overflow-hidden rounded-card bg-card-bg shadow-card">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-card-border p-4 sm:p-6">
            <h2 className="text-lg font-bold uppercase tracking-widest text-heading">
              Resultado da busca
            </h2>
            <Link
              href="/orders"
              className="text-xs font-bold uppercase text-label underline decoration-2 underline-offset-4 hover:text-heading"
            >
              Limpar busca
            </Link>
          </div>
          <div className="p-4 sm:p-6">
            {orderSearchError ? (
              <Notice text={orderSearchError}>
                <FaExclamationTriangle className="shrink-0 text-xl" />
              </Notice>
            ) : null}
            {searchedOrders?.map((order) => (
              <div
                key={order.order_sn}
                className={searchedOrders.length > 1 ? '[&+&]:mt-6' : ''}
              >
                <SearchedOrderCard order={order} />
              </div>
            ))}
          </div>
        </section>
      ) : null}

      <ReportBody
        orders={report.orders}
        summary={report.summary}
        productRankings={report.productRankings}
        productImageByItemId={report.productImageByItemId}
        pagination={report.pagination}
        orderStatus={orderStatus}
        shopName={shopName}
        marketplace={marketplace}
        userName={userName}
        intervalDays={intervalDays}
        hasPrevious={pageCursors.length > 1}
        navigating={navigating}
        navigationError={navigationError}
        onPreviousPage={handlePreviousPage}
        onNextPage={handleNextPage}
      />
    </>
  );
}
