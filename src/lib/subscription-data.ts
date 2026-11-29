import 'server-only';
import { cache } from 'react';
import { getTokenFromCookie } from '@/lib/session';
import {
  INACTIVE_SUBSCRIPTION,
  parseSubscriptionSummary,
  type SubscriptionSnapshot,
  toSubscriptionSnapshot,
} from '@/lib/subscription';

/**
 * Busca o status da assinatura no backend, que é a fonte da verdade.
 * Em caso de qualquer falha, o acesso permanece bloqueado (fail closed).
 */
export const getSubscriptionSnapshot = cache(
  async (): Promise<SubscriptionSnapshot> => {
    const token = await getTokenFromCookie();

    if (!token) {
      return INACTIVE_SUBSCRIPTION;
    }

    try {
      const response = await fetch(
        `${process.env.BACKEND_URL}/subscriptions/me`,
        {
          headers: { Authorization: `Bearer ${token}` },
          cache: 'no-store',
        },
      );

      if (!response.ok) {
        return { ...INACTIVE_SUBSCRIPTION, unavailable: true };
      }

      const summary = parseSubscriptionSummary(
        await response.json().catch(() => null),
      );

      if (!summary) {
        return { ...INACTIVE_SUBSCRIPTION, unavailable: true };
      }

      return toSubscriptionSnapshot(summary);
    } catch {
      return { ...INACTIVE_SUBSCRIPTION, unavailable: true };
    }
  },
);
