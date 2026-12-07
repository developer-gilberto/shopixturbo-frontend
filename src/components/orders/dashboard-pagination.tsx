import Link from 'next/link';
import { FaAngleLeft, FaAngleRight } from 'react-icons/fa6';

interface DashboardPaginationProps {
  previousHref: string | null;
  nextHref: string | null;
}

const BUTTON_CLASS =
  'flex items-center gap-2 rounded-btn-input bg-btn-muted px-4 py-2 text-sm font-bold text-heading transition-colors hover:bg-card-border';
const DISABLED_CLASS =
  'flex items-center gap-2 px-4 py-2 text-sm font-bold text-label opacity-40';

export function DashboardPagination({
  previousHref,
  nextHref,
}: DashboardPaginationProps) {
  return (
    <nav
      aria-label="Paginação dos pedidos"
      className="flex flex-col items-center gap-2 rounded-card bg-card-bg p-4 shadow-card print:hidden"
    >
      <div className="flex items-center justify-center gap-4">
        {previousHref ? (
          <Link href={previousHref} className={BUTTON_CLASS}>
            <FaAngleLeft />
            Anterior
          </Link>
        ) : (
          <span className={DISABLED_CLASS}>
            <FaAngleLeft />
            Anterior
          </span>
        )}

        {nextHref ? (
          <Link href={nextHref} className={BUTTON_CLASS}>
            Próxima
            <FaAngleRight />
          </Link>
        ) : (
          <span className={DISABLED_CLASS}>
            Próxima
            <FaAngleRight />
          </span>
        )}
      </div>
      <p className="text-center text-xs text-label">
        Os totais e gráficos acima consideram apenas os pedidos desta página.
      </p>
    </nav>
  );
}
