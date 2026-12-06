export interface RankableOrderItem {
  item_id: number;
  item_name: string;
  sku: string | null;
  quantity: number;
  revenue: number;
  net_profit: number | null;
}

export interface RankableOrder {
  items_breakdown: RankableOrderItem[];
  /** Tarifa Shopee do pedido (comissão + taxa de serviço), em reais. */
  shopee_commission?: number | null;
  /** Frete pago pelo vendedor, em reais. Valores negativos não são custo. */
  shipping_paid_by_seller?: number | null;
}

export interface ProductRank {
  item_id: number;
  name: string;
  sku: string | null;
  quantity: number;
  revenue: number;
  net_profit: number;
  image_url?: string;
}

export interface ProductRankings {
  topSelling: ProductRank[];
  topProfitable: ProductRank[];
}

/**
 * Agrega os itens dos pedidos por produto e retorna os 10 mais vendidos
 * (quantidade) e os 10 mais lucrativos (lucro líquido).
 *
 * A tarifa Shopee (comissão + taxa de serviço) e o frete pago pelo vendedor
 * são custos do pedido, não de um item específico. Para que a margem por
 * produto reflita o lucro real, esses valores são rateados proporcionalmente
 * à receita de cada item antes de agregar o lucro do produto.
 */
export function buildProductRankings(
  orders: readonly RankableOrder[],
): ProductRankings {
  const byItem = new Map<number, ProductRank>();

  for (const order of orders) {
    const items = order.items_breakdown;
    const orderRevenue = items.reduce((total, item) => total + item.revenue, 0);
    const sharedCosts =
      Math.max(order.shopee_commission ?? 0, 0) +
      Math.max(order.shipping_paid_by_seller ?? 0, 0);

    for (const item of items) {
      const current = byItem.get(item.item_id) ?? {
        item_id: item.item_id,
        name: item.item_name,
        sku: item.sku,
        quantity: 0,
        revenue: 0,
        net_profit: 0,
      };

      const revenueShare =
        orderRevenue > 0 ? item.revenue / orderRevenue : 1 / items.length;

      current.quantity += item.quantity;
      current.revenue += item.revenue;
      current.net_profit += (item.net_profit ?? 0) - sharedCosts * revenueShare;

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
