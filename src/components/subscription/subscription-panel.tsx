import {
  getSubscriptionBlockMessage,
  getSubscriptionStatusLabel,
  type SubscriptionSnapshot,
} from '@/lib/subscription';
import { CheckoutButton, PortalButton } from './subscription-actions';

const DATE_FORMATTER = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'long' });

function formatDate(value: string | null): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return DATE_FORMATTER.format(date);
}

interface SubscriptionPanelProps {
  snapshot: SubscriptionSnapshot;
}

/** Painel de assinatura em /subscription e /my-account, acessível mesmo com o plano inativo. */
export function SubscriptionPanel({ snapshot }: SubscriptionPanelProps) {
  const hasCustomer = snapshot.status !== 'NONE';
  const canCheckout =
    !snapshot.has_access &&
    (snapshot.status === 'NONE' ||
      snapshot.status === 'CANCELED' ||
      snapshot.status === 'INCOMPLETE' ||
      snapshot.status === 'INCOMPLETE_EXPIRED');

  const renewalDate = formatDate(snapshot.current_period_end);
  const trialEnd = formatDate(snapshot.trial_end);

  const portalLabel = snapshot.has_access
    ? 'Gerenciar assinatura'
    : snapshot.status === 'PAST_DUE' || snapshot.status === 'UNPAID'
      ? 'Regularizar pagamento'
      : 'Gerenciar no Stripe';

  const message = snapshot.has_access
    ? snapshot.cancel_at_period_end && renewalDate
      ? `Seu acesso continua até ${renewalDate}. Depois disso, a assinatura será encerrada.`
      : 'Todos os recursos estão liberados.'
    : getSubscriptionBlockMessage(snapshot);

  return (
    <section
      id="subscription"
      className="scroll-mt-6 rounded-card bg-card-bg p-6 shadow-card md:p-8"
    >
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <h2 className="text-xl font-extrabold text-heading">Assinatura</h2>
        <span
          className={`rounded-full px-3 py-1 text-[11px] font-bold uppercase ${
            snapshot.has_access
              ? 'bg-profit text-white'
              : 'bg-btn-muted text-heading'
          }`}
        >
          {getSubscriptionStatusLabel(snapshot.status)}
        </span>
      </div>

      <p className="text-sm text-body">{message}</p>

      <dl className="mt-5 grid gap-3 text-sm sm:grid-cols-2">
        <div className="flex justify-between gap-3 rounded-btn-input bg-btn-muted px-4 py-3">
          <dt className="text-subtitle">Plano</dt>
          <dd className="font-bold text-heading">
            {snapshot.plan === 'monthly' ? 'Mensal' : '—'}
          </dd>
        </div>
        {renewalDate ? (
          <div className="flex justify-between gap-3 rounded-btn-input bg-btn-muted px-4 py-3">
            <dt className="text-subtitle">Fim do período</dt>
            <dd className="font-bold text-heading">{renewalDate}</dd>
          </div>
        ) : null}
        {trialEnd ? (
          <div className="flex justify-between gap-3 rounded-btn-input bg-btn-muted px-4 py-3">
            <dt className="text-subtitle">Teste gratuito até</dt>
            <dd className="font-bold text-heading">{trialEnd}</dd>
          </div>
        ) : null}
      </dl>

      <div className="mt-6 flex flex-wrap items-start gap-4">
        {canCheckout ? (
          <CheckoutButton
            label={hasCustomer ? 'Assinar novamente' : 'Assinar agora'}
          />
        ) : null}
        {hasCustomer ? <PortalButton label={portalLabel} /> : null}
      </div>
    </section>
  );
}
