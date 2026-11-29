'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { verifySession } from '@/lib/dal';

export interface BillingActionState {
  error?: string;
}

const BACKEND_URL = process.env.BACKEND_URL;

async function createBillingRedirect(
  path: string,
  body?: Record<string, unknown>,
): Promise<string> {
  await verifySession();

  if (!BACKEND_URL) {
    throw new Error('BACKEND_URL não configurada');
  }

  const token = (await cookies()).get('user_auth_token')?.value;

  let response: Response;

  try {
    response = await fetch(`${BACKEND_URL}${path}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: body ? JSON.stringify(body) : undefined,
      cache: 'no-store',
    });
  } catch {
    throw new Error('Não foi possível conectar ao servidor. Tente novamente.');
  }

  if (!response.ok) {
    const payload = (await response.json().catch(() => null)) as {
      message?: string | string[];
    } | null;
    const message = Array.isArray(payload?.message)
      ? payload.message[0]
      : payload?.message;

    throw new Error(message ?? 'Não foi possível abrir o pagamento.');
  }

  const data = (await response.json().catch(() => null)) as {
    url?: string;
  } | null;

  if (!data?.url) {
    throw new Error('O servidor não retornou a URL de pagamento.');
  }

  return data.url;
}

function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback;
}

export async function startCheckout(
  _prevState: BillingActionState,
  _formData: FormData,
): Promise<BillingActionState> {
  let url: string;

  try {
    // idempotency_key evita sessões duplicadas se a action for reenviada.
    url = await createBillingRedirect('/subscriptions/checkout-session', {
      idempotency_key: crypto.randomUUID(),
    });
  } catch (error) {
    return {
      error: errorMessage(error, 'Não foi possível iniciar a assinatura.'),
    };
  }

  redirect(url);
}

export async function openBillingPortal(
  _prevState: BillingActionState,
  _formData: FormData,
): Promise<BillingActionState> {
  let url: string;

  try {
    url = await createBillingRedirect('/subscriptions/portal-session');
  } catch (error) {
    return {
      error: errorMessage(error, 'Não foi possível abrir o gerenciamento.'),
    };
  }

  redirect(url);
}
