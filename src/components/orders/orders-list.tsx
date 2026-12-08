'use client';

import Image from 'next/image';
import Link from 'next/link';
import { Fragment, useRef } from 'react';
import { FaExclamationTriangle } from 'react-icons/fa';
import { FaAngleLeft, FaAngleRight } from 'react-icons/fa6';
import { HiOutlineCube } from 'react-icons/hi';
import { CopyText } from '@/components/ui/copy-text';
import { Notice } from '@/components/ui/notice';
import { type Order, type OrderItem, statusLabel } from '@/lib/orders-data';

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

function formatPercent(value: number | null | undefined): string {
  if (value == null) return '—';
  return `${value.toFixed(1).replace('.', ',')}%`;
}

function formatOrderDate(epochSeconds: number | null | undefined): string {
  if (epochSeconds == null || epochSeconds <= 0) return '—';
  return new Date(epochSeconds * 1000).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

const ENTREGA_DIRETA_CHANNEL_ID = 90022;

function shippingCarrierLabel(order: Order): string | null {
  if (order.logistics_channel_id === ENTREGA_DIRETA_CHANNEL_ID) {
    return 'Entrega Direta';
  }

  const carrier = order.shipping_carrier?.trim();
  if (!carrier) return null;

  const labels = carrier.split(' / ').map((name) => {
    const normalized = name.toLowerCase();
    if (normalized.includes('entrega direta')) return 'Entrega Direta';
    if (normalized.includes('xpress') || normalized.includes('express')) {
      return 'Shopee Express';
    }
    return name;
  });

  return [...new Set(labels)].join(' / ');
}

function itemTaxPercent(item: OrderItem): number | null {
  if (item.total_government_taxes == null || item.revenue <= 0) return null;
  return (item.total_government_taxes / item.revenue) * 100;
}

function Cell({
  value,
  sub,
  className = 'text-heading',
}: {
  value: string;
  sub?: string;
  className?: string;
}) {
  return (
    <div className={`text-sm font-bold ${className}`}>
      {value}
      {sub ? <p className="text-[10px] font-medium text-label">{sub}</p> : null}
    </div>
  );
}

function MissingCell() {
  return (
    <div className="flex items-center justify-center text-alert-text">
      <FaExclamationTriangle className="text-sm" />
    </div>
  );
}

const COLUMN_HEADERS: Array<{
  label: string;
  center: boolean;
  width: string;
}> = [
  { label: 'Pedidos', center: false, width: 'w-72' },
  { label: 'Valor do pedido', center: true, width: 'w-32' },
  { label: 'Qtd', center: true, width: 'w-16' },
  { label: 'Preço de venda', center: true, width: 'w-32' },
  { label: 'Custo do produto', center: true, width: 'w-36' },
  { label: 'Imposto', center: true, width: 'w-32' },
  { label: 'Tarifa Shopee', center: true, width: 'w-32' },
  { label: 'Frete', center: true, width: 'w-28' },
  { label: 'Total custos', center: true, width: 'w-32' },
  { label: 'Lucro líquido', center: true, width: 'w-32' },
];

function TableHeaderRow() {
  return (
    <tr>
      {COLUMN_HEADERS.map(({ label, center, width }) => (
        <th
          key={label}
          className={`px-4 py-3 text-[10px] font-bold uppercase text-label ${width} ${
            center ? 'text-center' : ''
          }`}
        >
          {label}
        </th>
      ))}
    </tr>
  );
}

function OrderMobileCard({
  order,
  productImageByItemId,
}: {
  order: Order;
  productImageByItemId: Record<string, string>;
}) {
  const canCompute = order.items_cost != null;
  const itemCount = order.items_breakdown.length;
  const carrierLabel = shippingCarrierLabel(order);

  return (
    <li className="flex flex-col gap-3 rounded-card border border-card-border bg-card-bg p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <CopyText
            label="ID Pedido"
            value={order.order_sn}
            labelClassName="text-body font-bold"
          />
          <p className="mt-0.5 text-[10px] font-medium text-label">
            <span className="text-body font-bold">Data do pedido:</span>{' '}
            {formatOrderDate(order.create_time)}
          </p>
        </div>
        <div className="shrink-0 text-right">
          <p className="mb-0.5 text-[10px] font-bold uppercase text-label">
            Valor do pedido
          </p>
          <p className="text-sm font-bold text-heading">
            {formatBRL(order.total_amount)}
          </p>
        </div>
      </div>

      <ul className="overflow-hidden rounded-btn-input border border-card-border">
        {order.items_breakdown.map((item, index) => {
          const isLast = index === itemCount - 1;
          const imageUrl = productImageByItemId[String(item.item_id)];
          const missingCost =
            !item.is_matched_to_product ||
            item.unit_cost == null ||
            item.unit_government_taxes == null;
          const productHref = `/products?product_ids=${item.item_id}`;

          return (
            <li
              key={`${order.order_sn}-${item.item_id}`}
              className={isLast ? '' : 'border-b border-card-border'}
            >
              <div className="flex items-center gap-3 p-3">
                <Link href={productHref} className="shrink-0">
                  {imageUrl ? (
                    <Image
                      src={imageUrl}
                      alt={item.item_name}
                      width={40}
                      height={40}
                      className="h-10 w-10 shrink-0 rounded-btn-input object-cover"
                    />
                  ) : (
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-btn-input bg-btn-muted text-label">
                      <HiOutlineCube className="text-base" />
                    </div>
                  )}
                </Link>

                <div className="min-w-0 flex-1">
                  <Link
                    href={productHref}
                    className="block truncate text-sm font-bold text-body hover:underline"
                  >
                    {item.item_name}
                  </Link>
                  <CopyText
                    label="ID"
                    value={String(item.item_id)}
                    labelClassName="text-body font-bold"
                  />
                  <CopyText
                    label="SKU"
                    value={item.sku ?? '-'}
                    labelClassName="text-body font-bold"
                  />
                  {missingCost ? (
                    <Link
                      href={productHref}
                      className="mt-0.5 inline-block text-[10px] font-black uppercase text-alert-text underline decoration-2 underline-offset-4 hover:opacity-80"
                    >
                      Cadastrar
                    </Link>
                  ) : null}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 border-t border-card-border p-3 pt-2.5 sm:grid-cols-4">
                <div className="text-center">
                  <p className="mb-0.5 text-[10px] font-bold uppercase text-label">
                    Qtd
                  </p>
                  <p className="text-sm font-bold text-heading">
                    x{formatNumber(item.quantity)}
                  </p>
                </div>
                <div className="text-center">
                  <p className="mb-0.5 text-[10px] font-bold uppercase text-label">
                    Preço de venda
                  </p>
                  <p className="text-sm font-bold text-heading">
                    {formatBRL(item.unit_price)}
                  </p>
                </div>
                <div className="text-center">
                  <p className="mb-0.5 text-[10px] font-bold uppercase text-label">
                    Custo do produto
                  </p>
                  {item.unit_cost == null ? (
                    <MissingCell />
                  ) : (
                    <p className="text-sm font-bold text-graphic-cost">
                      {formatBRL(item.unit_cost)}
                    </p>
                  )}
                </div>
                <div className="text-center">
                  <p className="mb-0.5 text-[10px] font-bold uppercase text-label">
                    Imposto
                  </p>
                  {item.total_government_taxes == null ? (
                    <MissingCell />
                  ) : (
                    <div className="text-sm font-bold text-graphic-tax">
                      {formatBRL(item.total_government_taxes)}
                      <p className="text-[10px] font-medium text-label">
                        {formatPercent(itemTaxPercent(item))}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      <div className="grid grid-cols-2 gap-3 border-t border-card-border pt-3 sm:grid-cols-4">
        <div className="text-center">
          <p className="mb-0.5 text-[10px] font-bold uppercase text-label">
            Tarifa Shopee
          </p>
          <p className="text-sm font-bold text-graphic-fee-shopee">
            {formatBRL(order.shopee_commission)}
          </p>
        </div>
        <div className="text-center">
          <p className="mb-0.5 text-[10px] font-bold uppercase text-label">
            Frete
          </p>
          <p className="text-sm font-bold text-graphic-shipping">
            {formatBRL(order.shipping_paid_by_seller)}
          </p>
          {carrierLabel ? (
            <p className="text-[10px] font-medium text-label">{carrierLabel}</p>
          ) : null}
        </div>
        <div className="text-center">
          <p className="mb-0.5 text-[10px] font-bold uppercase text-label">
            Total custos
          </p>
          <p className="text-sm font-bold text-heading">
            {canCompute ? formatBRL(order.total_cost) : '—'}
          </p>
        </div>
        <div className="text-center">
          <p className="mb-0.5 text-[10px] font-bold uppercase text-label">
            Lucro líquido
          </p>
          {canCompute ? (
            <p
              className={`text-sm font-bold ${
                (order.net_profit_margin ?? 0) >= 0
                  ? 'text-profit'
                  : 'text-alert-text'
              }`}
            >
              {formatBRL(order.net_profit_margin)}
            </p>
          ) : (
            <p className="text-sm font-bold text-heading">—</p>
          )}
        </div>
      </div>
    </li>
  );
}

export interface OrdersListPagination {
  hasPrevious: boolean;
  more: boolean;
  nextCursor: string | null;
  navigating: 'next' | 'previous' | null;
  error: string | null;
  onPreviousPage: () => void;
  onNextPage: () => void;
}

export interface OrdersListProps {
  orders: Order[];
  productImageByItemId: Record<string, string>;
  orderStatus: string;
  pagination?: OrdersListPagination;
}

export function OrdersList({
  orders,
  productImageByItemId,
  orderStatus,
  pagination,
}: OrdersListProps) {
  const cloneHeaderRef = useRef<HTMLTableElement>(null);
  const statusLabelText = statusLabel(orderStatus);

  return (
    <>
      <section className="rounded-card bg-page-bg shadow-none md:bg-card-bg md:shadow-card">
        <div className="flex flex-col gap-2 border-b border-card-border p-6 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-lg font-bold uppercase tracking-widest text-heading">
            Pedidos — {statusLabelText}
          </h2>
          <span className="text-xs font-bold uppercase text-label">
            {formatNumber(orders.length)} pedidos
          </span>
        </div>

        <div className="relative hidden md:block">
          <div className="sticky top-0 z-20 overflow-hidden bg-card-bg shadow-[0_1px_0_0_var(--color-card-border)] print:hidden">
            <table
              ref={cloneHeaderRef}
              className="w-full min-w-350 table-fixed text-left"
            >
              <thead>
                <TableHeaderRow />
              </thead>
            </table>
          </div>
          <div
            className="overflow-x-auto print:hidden"
            onScroll={(e) => {
              const header = cloneHeaderRef.current;
              if (header) {
                header.style.transform = `translateX(${-e.currentTarget.scrollLeft}px)`;
              }
            }}
          >
            <table className="w-full min-w-350 table-fixed border-collapse text-left">
              <thead className="invisible print:visible">
                <TableHeaderRow />
              </thead>
              <tbody>
                {orders.map((order, orderIndex) => {
                  const canCompute = order.items_cost != null;
                  const itemCount = order.items_breakdown.length;

                  return (
                    <Fragment key={order.order_sn}>
                      {order.items_breakdown.map((item, index) => {
                        const isFirst = index === 0;
                        const isLast = index === itemCount - 1;
                        const isOnly = itemCount === 1;

                        const cardCellClass = isOnly
                          ? 'px-4 py-4'
                          : isFirst
                            ? 'px-4 pt-4 pb-0'
                            : isLast
                              ? 'px-4 pt-0 pb-4'
                              : 'px-4 py-0';

                        const cardClass = [
                          'border border-card-border bg-page-bg p-2',
                          isOnly
                            ? 'rounded-btn-input'
                            : isFirst
                              ? 'rounded-t-btn-input rounded-b-none border-b-0'
                              : isLast
                                ? 'rounded-b-btn-input rounded-t-none border-t-0'
                                : 'rounded-none border-y-0',
                        ].join(' ');

                        const imageUrl =
                          productImageByItemId[String(item.item_id)];
                        const productHref = `/products?product_ids=${item.item_id}`;

                        const productInfo = (
                          <>
                            <Link
                              href={productHref}
                              className="block max-w-64 truncate text-sm font-bold text-body hover:underline"
                            >
                              {item.item_name}
                            </Link>
                            <CopyText
                              label="ID"
                              value={String(item.item_id)}
                              labelClassName="text-body font-bold"
                            />
                            <CopyText
                              label="SKU"
                              value={item.sku ?? '-'}
                              labelClassName="text-body font-bold"
                            />
                            {!item.is_matched_to_product ||
                            item.unit_cost == null ||
                            item.unit_government_taxes == null ? (
                              <Link
                                href={productHref}
                                className="mt-0.5 inline-block text-[10px] font-black uppercase text-alert-text underline decoration-2 underline-offset-4 hover:opacity-80"
                              >
                                Cadastrar
                              </Link>
                            ) : null}
                            {isFirst ? (
                              <div className="mt-2 space-y-0.5">
                                <CopyText
                                  label="ID Pedido"
                                  value={order.order_sn}
                                  labelClassName="text-body font-bold"
                                />
                                <p className="text-[10px] font-medium text-label">
                                  <span className="text-body font-bold">
                                    Data do pedido:
                                  </span>{' '}
                                  {formatOrderDate(order.create_time)}
                                </p>
                              </div>
                            ) : null}
                          </>
                        );

                        const orderCell = (
                          <div className={cardClass}>
                            <div className="flex items-start gap-2">
                              <Link href={productHref} className="shrink-0">
                                {imageUrl ? (
                                  <Image
                                    src={imageUrl}
                                    alt={item.item_name}
                                    width={40}
                                    height={40}
                                    className="shrink-0 rounded-[0.35rem] object-cover"
                                  />
                                ) : (
                                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[0.35rem] bg-btn-muted text-label">
                                    <HiOutlineCube className="text-base" />
                                  </div>
                                )}
                              </Link>
                              <div className="min-w-0 flex-1">
                                {productInfo}
                              </div>
                            </div>
                          </div>
                        );

                        return (
                          <tr
                            key={`${order.order_sn}-${item.item_id}`}
                            className={`align-top ${
                              isFirst && orderIndex > 0
                                ? 'border-t border-card-border'
                                : ''
                            }`}
                          >
                            <td className={`min-w-72 ${cardCellClass}`}>
                              {orderCell}
                            </td>
                            {isFirst ? (
                              <td
                                className="px-4 py-4 align-middle text-center"
                                rowSpan={itemCount}
                              >
                                <Cell value={formatBRL(order.total_amount)} />
                              </td>
                            ) : null}
                            <td
                              className={`${cardCellClass} text-center ${
                                isOnly ? 'align-middle' : ''
                              }`}
                            >
                              <div
                                className={`text-sm font-bold text-heading ${
                                  isOnly ? '' : 'pt-2'
                                }`}
                              >
                                x{formatNumber(item.quantity)}
                              </div>
                            </td>
                            <td
                              className={`${cardCellClass} text-center ${
                                isOnly ? 'align-middle' : ''
                              }`}
                            >
                              <div
                                className={`text-sm font-bold text-heading ${
                                  isOnly ? '' : 'pt-2'
                                }`}
                              >
                                {formatBRL(item.unit_price)}
                              </div>
                            </td>
                            <td
                              className={`${cardCellClass} text-center ${
                                isOnly ? 'align-middle' : ''
                              }`}
                            >
                              <div
                                className={`text-sm font-bold text-graphic-cost ${
                                  isOnly ? '' : 'pt-2'
                                }`}
                              >
                                {item.unit_cost == null ? (
                                  <MissingCell />
                                ) : (
                                  formatBRL(item.unit_cost)
                                )}
                              </div>
                            </td>
                            <td
                              className={`${cardCellClass} text-center ${
                                isOnly ? 'align-middle' : ''
                              }`}
                            >
                              <div className={isOnly ? '' : 'pt-2'}>
                                {item.total_government_taxes == null ? (
                                  <MissingCell />
                                ) : (
                                  <Cell
                                    value={formatBRL(
                                      item.total_government_taxes,
                                    )}
                                    sub={formatPercent(itemTaxPercent(item))}
                                    className="text-graphic-tax"
                                  />
                                )}
                              </div>
                            </td>
                            {isFirst ? (
                              <>
                                <td
                                  className="px-4 py-4 align-middle text-center"
                                  rowSpan={itemCount}
                                >
                                  <Cell
                                    value={formatBRL(order.shopee_commission)}
                                    className="text-graphic-fee-shopee"
                                  />
                                </td>
                                <td
                                  className="px-4 py-4 align-middle text-center"
                                  rowSpan={itemCount}
                                >
                                  <Cell
                                    value={formatBRL(
                                      order.shipping_paid_by_seller,
                                    )}
                                    sub={
                                      shippingCarrierLabel(order) ?? undefined
                                    }
                                    className="text-graphic-shipping"
                                  />
                                </td>
                                <td
                                  className="px-4 py-4 align-middle text-center"
                                  rowSpan={itemCount}
                                >
                                  {canCompute ? (
                                    <Cell value={formatBRL(order.total_cost)} />
                                  ) : (
                                    <Cell value="—" />
                                  )}
                                </td>
                                <td
                                  className="px-4 py-4 align-middle text-center"
                                  rowSpan={itemCount}
                                >
                                  {canCompute ? (
                                    <Cell
                                      value={formatBRL(order.net_profit_margin)}
                                      className={
                                        (order.net_profit_margin ?? 0) >= 0
                                          ? 'text-profit'
                                          : 'text-alert-text'
                                      }
                                    />
                                  ) : (
                                    <Cell value="—" />
                                  )}
                                </td>
                              </>
                            ) : null}
                          </tr>
                        );
                      })}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <ul className="flex flex-col gap-4 md:hidden print:hidden">
          {orders.map((order) => (
            <OrderMobileCard
              key={order.order_sn}
              order={order}
              productImageByItemId={productImageByItemId}
            />
          ))}
        </ul>

        {pagination ? (
          <>
            <div className="flex items-center justify-center gap-4 border-t border-card-border p-4 print:hidden">
              {pagination.hasPrevious ? (
                <button
                  type="button"
                  onClick={pagination.onPreviousPage}
                  disabled={pagination.navigating !== null}
                  className="flex items-center gap-2 rounded-btn-input bg-btn-muted px-4 py-2 text-sm font-bold text-heading transition-colors hover:bg-card-border disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <FaAngleLeft />
                  {pagination.navigating === 'previous'
                    ? 'Carregando…'
                    : 'Anterior'}
                </button>
              ) : (
                <span className="px-4 py-2 text-sm font-bold text-label opacity-40">
                  <FaAngleLeft className="mr-2 inline" /> Anterior
                </span>
              )}

              {pagination.more && pagination.nextCursor ? (
                <button
                  type="button"
                  onClick={pagination.onNextPage}
                  disabled={pagination.navigating !== null}
                  className="flex items-center gap-2 rounded-btn-input bg-btn-muted px-4 py-2 text-sm font-bold text-heading transition-colors hover:bg-card-border disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {pagination.navigating === 'next' ? 'Carregando…' : 'Próxima'}
                  <FaAngleRight />
                </button>
              ) : (
                <span className="px-4 py-2 text-sm font-bold text-label opacity-40">
                  Próxima <FaAngleRight className="ml-2 inline" />
                </span>
              )}
            </div>
            {pagination.error ? (
              <div className="border-t border-card-border px-6 pb-4 print:hidden">
                <p className="text-sm font-semibold text-alert-text">
                  {pagination.error}
                </p>
              </div>
            ) : null}
          </>
        ) : null}
      </section>

      {orders.length === 0 ? (
        <Notice text={`Nenhum pedido com o status ${statusLabelText}.`}>
          <FaExclamationTriangle className="shrink-0 text-xl" />
        </Notice>
      ) : null}
    </>
  );
}
