import Image from 'next/image';
import Link from 'next/link';
import { FaTrophy } from 'react-icons/fa';
import { FaSackDollar } from 'react-icons/fa6';
import { HiOutlineCube } from 'react-icons/hi';
import { CopyText } from '@/components/ui/copy-text';
import type { ProductRank } from '@/lib/product-rankings';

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

interface ProductRankingsGridProps {
  topSelling: ProductRank[];
  topProfitable: ProductRank[];
}

export function ProductRankingsGrid({
  topSelling,
  topProfitable,
}: ProductRankingsGridProps) {
  return (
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
          {topSelling.length === 0 ? (
            <p className="p-6 text-sm text-subtitle">
              Sem dados de vendas ainda.
            </p>
          ) : (
            topSelling.map((product, index) => (
              <div
                key={product.item_id}
                className="flex items-center justify-between p-4 transition-colors hover:bg-btn-muted"
              >
                <div className="flex min-w-0 items-center gap-4">
                  <span className="w-4 shrink-0 text-sm font-black text-subtitle">
                    {rankLabel(index)}
                  </span>
                  <Link
                    href={`/products?product_ids=${product.item_id}`}
                    className="shrink-0"
                  >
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
                  </Link>
                  <div className="min-w-0">
                    <Link
                      href={`/products?product_ids=${product.item_id}`}
                      className="block max-w-45 truncate text-sm font-bold text-body hover:underline"
                    >
                      {product.name}
                    </Link>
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
          {topProfitable.length === 0 ? (
            <p className="p-6 text-sm text-subtitle">
              Sem dados de vendas ainda.
            </p>
          ) : (
            topProfitable.map((product, index) => (
              <div
                key={product.item_id}
                className="flex items-center justify-between p-4 transition-colors hover:bg-btn-muted"
              >
                <div className="flex min-w-0 items-center gap-4">
                  <span className="w-4 shrink-0 text-sm font-black text-subtitle">
                    {rankLabel(index)}
                  </span>
                  <Link
                    href={`/products?product_ids=${product.item_id}`}
                    className="shrink-0"
                  >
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
                  </Link>
                  <div className="min-w-0">
                    <Link
                      href={`/products?product_ids=${product.item_id}`}
                      className="block max-w-45 truncate text-sm font-bold text-body hover:underline"
                    >
                      {product.name}
                    </Link>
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
                    {formatBRL(unitValue(product.net_profit, product.quantity))}
                  </p>
                </div>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
