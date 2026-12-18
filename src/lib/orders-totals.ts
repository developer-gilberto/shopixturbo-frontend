import 'server-only';

import type { OrdersSummary } from '@/lib/orders-data';
import type { ProductRankings } from '@/lib/product-rankings';

export interface OrdersTotals {
  summary: OrdersSummary;
  product_rankings: ProductRankings;
}

export type OrdersTotalsResult =
  | { ok: true; data: OrdersTotals }
  | { ok: false; status: number; message: string | null };

// Totais e rankings do período inteiro (todas as páginas), independentes da
// página de pedidos exibida.
export async function fetchOrdersTotals(params: {
  shopId: string;
  token: string | undefined;
  orderStatus: string;
  intervalDays: string;
  timeRangeField?: 'create_time' | 'update_time';
}): Promise<OrdersTotalsResult> {
  const query = new URLSearchParams({
    order_status: params.orderStatus,
    // Mesmo critério da listagem: aprovados no dia pela data de criação.
    time_range_field: params.timeRangeField ?? 'create_time',
    interval_days: params.intervalDays,
  });

  const response = await fetch(
    `${process.env.BACKEND_URL}/report/orders/totals/${params.shopId}?${query.toString()}`,
    {
      headers: { Authorization: `Bearer ${params.token}` },
      cache: 'no-store',
    },
  );

  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as {
      message?: unknown;
    } | null;

    return {
      ok: false,
      status: response.status,
      message: typeof body?.message === 'string' ? body.message : null,
    };
  }

  return { ok: true, data: (await response.json()) as OrdersTotals };
}
