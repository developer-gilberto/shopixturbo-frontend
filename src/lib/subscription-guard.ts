import 'server-only';
import { getSubscriptionBlockMessage } from '@/lib/subscription';
import { getSubscriptionSnapshot } from '@/lib/subscription-data';

export class SubscriptionInactiveError extends Error {
  readonly unavailable: boolean;

  constructor(message: string, unavailable: boolean) {
    super(message);
    this.name = 'SubscriptionInactiveError';
    this.unavailable = unavailable;
  }
}

export function isSubscriptionInactiveError(
  error: unknown,
): error is SubscriptionInactiveError {
  return error instanceof SubscriptionInactiveError;
}

/**
 * Guarda para Server Actions de mutação. Chamada depois de `verifySession()`.
 * Páginas não devem usar esta função: o bloqueio é exibido inline.
 */
export async function requireActiveSubscription(): Promise<void> {
  const snapshot = await getSubscriptionSnapshot();

  if (!snapshot.has_access) {
    throw new SubscriptionInactiveError(
      getSubscriptionBlockMessage(snapshot),
      snapshot.unavailable,
    );
  }
}

/**
 * Variante para Server Actions que retornam `{ error }` em vez de lançar.
 * Chamada sempre depois de `verifySession()`.
 */
export async function checkSubscriptionForAction(): Promise<string | null> {
  try {
    await requireActiveSubscription();
    return null;
  } catch (error) {
    if (isSubscriptionInactiveError(error)) {
      return error.message;
    }
    throw error;
  }
}
