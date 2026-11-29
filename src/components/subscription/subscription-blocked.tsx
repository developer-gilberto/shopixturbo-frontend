import Link from 'next/link';
import { FaArrowRight, FaCheck, FaLock } from 'react-icons/fa';
import {
  getSubscriptionBlockMessage,
  getSubscriptionStatusLabel,
  type SubscriptionSnapshot,
} from '@/lib/subscription';

const DEFAULT_FEATURES = [
  'Dashboard de custos e lucros',
  'Sincronização de produtos',
  'Consulta de pedidos da Shopee',
];

const DATE_FORMATTER = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short' });

function formatDate(value: string | null): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return DATE_FORMATTER.format(date);
}

interface SubscriptionBlockedProps {
  snapshot: SubscriptionSnapshot;
  title?: string;
  features?: readonly string[];
}

/**
 * Bloqueio inline: a página continua acessível, mas a funcionalidade não é
 * renderizada e nenhum dado da Shopee é consultado.
 */
export function SubscriptionBlocked({
  snapshot,
  title = 'Assinatura necessária',
  features = DEFAULT_FEATURES,
}: SubscriptionBlockedProps) {
  const periodEnd = formatDate(snapshot.current_period_end);
  const trialEnd = formatDate(snapshot.trial_end);

  return (
    <section className="rounded-card bg-card-bg p-6 shadow-card md:p-8">
      <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
        <div className="max-w-2xl">
          <div className="mb-3 inline-flex items-center gap-2 rounded-btn-input bg-btn-muted px-3 py-1">
            <FaLock className="text-label" />
            <span className="text-xs font-black uppercase tracking-widest text-label">
              Recurso bloqueado
            </span>
          </div>

          <h1 className="text-2xl font-extrabold text-heading">{title}</h1>
          <p className="mt-2 text-sm text-body">
            {getSubscriptionBlockMessage(snapshot)}
          </p>

          {snapshot.status !== 'NONE' ? (
            <p className="mt-2 text-sm text-body">
              Status da assinatura:{' '}
              <strong className="text-heading">
                {getSubscriptionStatusLabel(snapshot.status)}
              </strong>
            </p>
          ) : null}

          {snapshot.cancel_at_period_end && periodEnd ? (
            <p className="mt-2 text-sm font-semibold text-heading">
              Seu acesso continua até {periodEnd}.
            </p>
          ) : null}

          {trialEnd ? (
            <p className="mt-2 text-sm text-body">
              Período de teste gratuito até {trialEnd}.
            </p>
          ) : null}

          <ul className="mt-5 grid gap-2 sm:grid-cols-2">
            {features.map((feature) => (
              <li
                key={feature}
                className="flex items-start gap-2 text-sm text-body"
              >
                <FaCheck className="mt-0.5 shrink-0 text-profit" />
                {feature}
              </li>
            ))}
          </ul>
        </div>

        <Link
          href="/my-account#subscription"
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-btn-input bg-primary-base px-5 py-3 text-sm font-bold text-white hover:bg-primary-hover"
        >
          {snapshot.status === 'NONE'
            ? 'Assinar agora'
            : 'Gerenciar assinatura'}
          <FaArrowRight />
        </Link>
      </div>
    </section>
  );
}
