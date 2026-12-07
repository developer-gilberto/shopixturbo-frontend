// Os rankings são calculados no backend sobre todo o período (ver
// GET /report/orders/totals). Aqui ficam apenas os tipos compartilhados.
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
