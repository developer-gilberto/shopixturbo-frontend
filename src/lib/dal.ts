import 'server-only';
import { redirect } from 'next/navigation';
import { cache } from 'react';
import {
  getTokenFromCookie,
  type TokenPayload,
  verifyAuthToken,
} from '@/lib/session';

export interface SessionUser extends TokenPayload {}

export const verifySession = cache(async () => {
  const token = await getTokenFromCookie();
  const user = await verifyAuthToken(token);

  if (!user) {
    // Limpa cookies inválidos/expirados antes de voltar ao login para não
    // entrar em loop com o proxy, que redireciona usuários "autenticados" para /dashboard.
    redirect('/api/auth/logout');
  }

  return { isAuth: true, user } as const;
});

export type VerifySessionResult = Awaited<ReturnType<typeof verifySession>>;
