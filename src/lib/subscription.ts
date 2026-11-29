/**
 * Helpers compartilhados entre Server Components, Route Handlers e Client
 * Components. Este arquivo não depende de APIs do servidor.
 */

export const SUBSCRIPTION_STATUSES = [
  'ACTIVE',
  'TRIALING',
  'PAST_DUE',
  'CANCELED',
  'UNPAID',
  'INCOMPLETE',
  'INCOMPLETE_EXPIRED',
  'PAUSED',
  'NONE',
] as const;

export type SubscriptionStatus = (typeof SUBSCRIPTION_STATUSES)[number];

export interface SubscriptionSummary {
  status: SubscriptionStatus;
  plan: 'monthly' | null;
  current_period_end: string | null;
  cancel_at_period_end: boolean;
  trial_end: string | null;
}

export interface SubscriptionSnapshot extends SubscriptionSummary {
  has_access: boolean;
  /** O backend não pôde ser consultado: o acesso permanece bloqueado. */
  unavailable: boolean;
}

export const ACCESS_GRANTING_STATUSES: readonly SubscriptionStatus[] = [
  'ACTIVE',
  'TRIALING',
];

export const INACTIVE_SUBSCRIPTION: SubscriptionSnapshot = {
  status: 'NONE',
  plan: null,
  current_period_end: null,
  cancel_at_period_end: false,
  trial_end: null,
  has_access: false,
  unavailable: false,
};

export function isSubscriptionStatus(
  value: unknown,
): value is SubscriptionStatus {
  return (
    typeof value === 'string' &&
    (SUBSCRIPTION_STATUSES as readonly string[]).includes(value)
  );
}

export function hasSubscriptionAccess(status: SubscriptionStatus): boolean {
  return (ACCESS_GRANTING_STATUSES as readonly string[]).includes(status);
}

export function parseSubscriptionSummary(
  value: unknown,
): SubscriptionSummary | null {
  if (typeof value !== 'object' || value === null) return null;

  const data = value as Record<string, unknown>;
  if (!isSubscriptionStatus(data.status)) return null;

  return {
    status: data.status,
    plan: data.plan === 'monthly' ? 'monthly' : null,
    current_period_end:
      typeof data.current_period_end === 'string'
        ? data.current_period_end
        : null,
    cancel_at_period_end: data.cancel_at_period_end === true,
    trial_end: typeof data.trial_end === 'string' ? data.trial_end : null,
  };
}

export function parseSubscriptionSnapshot(
  value: unknown,
): SubscriptionSnapshot | null {
  const summary = parseSubscriptionSummary(value);
  if (!summary) return null;

  const data = value as Record<string, unknown>;

  return {
    ...summary,
    has_access: hasSubscriptionAccess(summary.status),
    unavailable: data.unavailable === true,
  };
}

export function toSubscriptionSnapshot(
  summary: SubscriptionSummary,
  unavailable = false,
): SubscriptionSnapshot {
  return {
    ...summary,
    has_access: hasSubscriptionAccess(summary.status),
    unavailable,
  };
}

const STATUS_LABELS: Record<SubscriptionStatus, string> = {
  ACTIVE: 'Ativa',
  TRIALING: 'Em período de teste',
  PAST_DUE: 'Pagamento pendente',
  CANCELED: 'Cancelada',
  UNPAID: 'Não paga',
  INCOMPLETE: 'Pagamento incompleto',
  INCOMPLETE_EXPIRED: 'Pagamento expirado',
  PAUSED: 'Pausada',
  NONE: 'Sem assinatura',
};

export function getSubscriptionStatusLabel(status: SubscriptionStatus): string {
  return STATUS_LABELS[status];
}

export function getSubscriptionBlockMessage(
  snapshot: SubscriptionSnapshot,
): string {
  if (snapshot.unavailable) {
    return 'Não foi possível verificar sua assinatura no momento. Tente novamente em instantes.';
  }

  switch (snapshot.status) {
    case 'PAST_DUE':
    case 'UNPAID':
      return 'Seu pagamento está pendente. Regularize a assinatura para voltar a usar os recursos.';
    case 'CANCELED':
      return 'Sua assinatura foi cancelada. Assine novamente para liberar os recursos.';
    case 'PAUSED':
      return 'Sua assinatura está pausada. Reative-a para liberar os recursos.';
    case 'INCOMPLETE':
    case 'INCOMPLETE_EXPIRED':
      return 'A confirmação do seu pagamento não foi concluída. Finalize a assinatura para continuar.';
    default:
      return 'Assine o plano mensal para liberar todos os recursos.';
  }
}
