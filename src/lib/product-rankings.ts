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
 */
export function buildProductRankings(
  orders: readonly RankableOrder[],
): ProductRankings {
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
      current.net_profit += item.net_profit ?? 0;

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
