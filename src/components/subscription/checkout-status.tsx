'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import {
  FaCheckCircle,
  FaExclamationTriangle,
  FaSpinner,
} from 'react-icons/fa';
import {
  hasSubscriptionAccess,
  parseSubscriptionSnapshot,
} from '@/lib/subscription';

const MAX_ATTEMPTS = 12;
const POLL_INTERVAL_MS = 1500;

type CheckoutState =
  | { kind: 'idle' }
  | { kind: 'processing' }
  | { kind: 'success' }
  | { kind: 'pending' }
  | { kind: 'canceled' };

function clearCheckoutParams(): void {
  window.history.replaceState(null, '', '/dashboard');
}

/**
 * O Checkout do Stripe retorna para /dashboard, mas o acesso só muda depois
 * que o backend confirma o evento. Enquanto isso, consultamos o status com
 * polling e atualizamos a página quando a assinatura ficar ativa.
 */
export function CheckoutStatus() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const checkout = searchParams.get('checkout');
  const sessionId = searchParams.get('session_id');
  const [state, setState] = useState<CheckoutState>({ kind: 'idle' });
  const startedRef = useRef(false);

  useEffect(() => {
    const outcome =
      checkout === 'canceled'
        ? 'canceled'
        : checkout === 'success' || sessionId
          ? 'success'
          : null;

    if (!outcome || startedRef.current) {
      return;
    }

    startedRef.current = true;

    if (outcome === 'canceled') {
      setState({ kind: 'canceled' });
      clearCheckoutParams();
      return;
    }

    let cancelled = false;
    const timers: ReturnType<typeof setTimeout>[] = [];

    async function checkStatus(attempt: number) {
      if (cancelled) return;

      try {
        const response = await fetch('/api/subscription/status', {
          cache: 'no-store',
        });

        if (response.ok) {
          const snapshot = parseSubscriptionSnapshot(
            await response.json().catch(() => null),
          );

          if (snapshot && hasSubscriptionAccess(snapshot.status)) {
            if (!cancelled) {
              setState({ kind: 'success' });
              router.refresh();
              clearCheckoutParams();
            }
            return;
          }
        }
      } catch {
        // Uma falha temporária não encerra o polling.
      }

      if (cancelled) return;

      if (attempt >= MAX_ATTEMPTS) {
        setState({ kind: 'pending' });
        clearCheckoutParams();
        return;
      }

      setState({ kind: 'processing' });
      timers.push(
        setTimeout(() => {
          void checkStatus(attempt + 1);
        }, POLL_INTERVAL_MS),
      );
    }

    void checkStatus(1);

    return () => {
      cancelled = true;
      for (const timer of timers) {
        clearTimeout(timer);
      }
    };
  }, [checkout, router, sessionId]);

  if (state.kind === 'idle') {
    return null;
  }

  const config = {
    processing: {
      icon: <FaSpinner className="animate-spin text-primary-base" />,
      title: 'Confirmando sua assinatura...',
      message:
        'Estamos aguardando a confirmação do pagamento. Aguarde um instante.',
    },
    success: {
      icon: <FaCheckCircle className="text-profit" />,
      title: 'Assinatura ativada!',
      message: 'Todos os recursos já estão liberados.',
    },
    pending: {
      icon: <FaExclamationTriangle className="text-alert-text" />,
      title: 'Pagamento recebido, confirmação pendente',
      message:
        'Assim que o pagamento for confirmado, o acesso será liberado automaticamente.',
    },
    canceled: {
      icon: <FaExclamationTriangle className="text-alert-text" />,
      title: 'Checkout cancelado',
      message:
        'Nenhuma cobrança foi realizada. Você pode assinar quando quiser.',
    },
  }[state.kind];

  return (
    <output
      aria-live="polite"
      className="flex items-start gap-3 rounded-card border-l-4 border-l-primary-pressed bg-card-bg p-4 shadow-card"
    >
      <span className="shrink-0 text-lg">{config.icon}</span>
      <div>
        <p className="text-sm font-bold text-heading">{config.title}</p>
        <p className="mt-1 text-sm text-body">{config.message}</p>
        {state.kind === 'pending' ? (
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-2 text-xs font-black uppercase text-primary-base underline decoration-2 underline-offset-4 hover:opacity-80"
          >
            Verificar novamente
          </button>
        ) : null}
      </div>
    </output>
  );
}
