'use server';

import { decodeJwt } from 'jose';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { storeShopId, verifyAuthToken } from '@/lib/session';

export interface SignInFormState {
  fieldErrors?: {
    email?: string;
    password?: string;
  };
  generalError?: string;
}

export interface SignUpFormState {
  fieldErrors?: {
    name?: string;
    email?: string;
    password?: string;
  };
  generalError?: string;
  successMessage?: string;
}

export interface ResendVerificationEmailFormState {
  successMessage?: string;
  generalError?: string;
}

export interface ForgotPasswordFormState {
  fieldErrors?: {
    email?: string;
  };
  generalError?: string;
  successMessage?: string;
}

export interface ResetPasswordFormState {
  fieldErrors?: {
    password?: string;
    confirmPassword?: string;
  };
  generalError?: string;
  successMessage?: string;
  tokenInvalid?: boolean;
}

const BACKEND_URL = process.env.BACKEND_URL;

async function restoreLinkedShop(token: string) {
  const payload = await verifyAuthToken(token);
  if (payload?.shop?.id && !payload.shop.deleted_at) {
    await storeShopId(payload.shop.id);
  }
}

export async function signIn(
  _prevState: SignInFormState,
  formData: FormData,
): Promise<SignInFormState> {
  const email = String(formData.get('email') ?? '').trim();
  const password = String(formData.get('password') ?? '');

  const fieldErrors: SignInFormState['fieldErrors'] = {};

  if (!email) {
    fieldErrors.email = 'Informe seu email';
  }

  if (!password) {
    fieldErrors.password = 'Informe sua senha';
  }

  if (Object.keys(fieldErrors).length > 0) {
    return { fieldErrors };
  }

  if (!BACKEND_URL) {
    throw new Error('BACKEND_URL não configurada');
  }

  let response: Response;

  try {
    response = await fetch(`${BACKEND_URL}/auth/signin`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email, password }),
    });
  } catch {
    return {
      generalError: 'Não foi possível conectar ao servidor. Tente novamente.',
    };
  }

  if (response.ok) {
    const data = (await response.json()) as { user_auth_token?: string };

    if (!data.user_auth_token) {
      throw new Error('Resposta inesperada do servidor');
    }

    const cookieStore = await cookies();
    const { exp } = decodeJwt(data.user_auth_token);
    const maxAge =
      typeof exp === 'number'
        ? Math.max(1, Math.floor(exp - Date.now() / 1000))
        : 60 * 60 * 24;

    cookieStore.set('user_auth_token', data.user_auth_token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge,
    });

    await restoreLinkedShop(data.user_auth_token);

    redirect('/dashboard');
  }

  if (response.status === 400) {
    const body = (await response.json().catch(() => null)) as {
      message?: string | string[];
    } | null;

    const errors: string[] = Array.isArray(body?.message)
      ? body.message
      : body?.message
        ? [body.message]
        : [];

    const nextFieldErrors: SignInFormState['fieldErrors'] = {};

    for (const error of errors) {
      const lower = error.toLowerCase();

      if (lower.startsWith('email') && !nextFieldErrors.email) {
        nextFieldErrors.email = error;
      } else if (lower.startsWith('senha') && !nextFieldErrors.password) {
        nextFieldErrors.password = error;
      }
    }

    return {
      fieldErrors: nextFieldErrors,
      generalError:
        nextFieldErrors.email || nextFieldErrors.password
          ? undefined
          : 'Dados inválidos',
    };
  }

  let generalError = 'Não foi possível fazer login. Tente novamente.';

  try {
    const body = (await response.json()) as { message?: string } | null;
    if (body?.message) {
      generalError = body.message;
    }
  } catch {
    // mantém a mensagem padrão
  }

  return { generalError };
}

export async function signUp(
  _prevState: SignUpFormState,
  formData: FormData,
): Promise<SignUpFormState> {
  const name = String(formData.get('name') ?? '').trim();
  const email = String(formData.get('email') ?? '').trim();
  const password = String(formData.get('password') ?? '');

  const fieldErrors: SignUpFormState['fieldErrors'] = {};

  if (!name) {
    fieldErrors.name = 'Informe seu nome';
  }

  if (!email) {
    fieldErrors.email = 'Informe seu email';
  }

  if (!password) {
    fieldErrors.password = 'Informe sua senha';
  }

  if (Object.keys(fieldErrors).length > 0) {
    return { fieldErrors };
  }

  if (!BACKEND_URL) {
    throw new Error('BACKEND_URL não configurada');
  }

  let response: Response;

  try {
    response = await fetch(`${BACKEND_URL}/auth/signup`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ name, email, password }),
    });
  } catch {
    return {
      generalError: 'Não foi possível conectar ao servidor. Tente novamente.',
    };
  }

  if (response.status === 201) {
    const body = (await response.json().catch(() => null)) as {
      message?: string;
    } | null;

    return {
      successMessage:
        body?.message ??
        `Enviamos um email para '${email}'. Verifique sua caixa de entrada para ativar sua conta. Caso não esteja na caixa de entrada, verifique sua caixa de spam.`,
    };
  }

  if (response.status === 400) {
    const body = (await response.json().catch(() => null)) as {
      message?: string | string[];
    } | null;

    const errors: string[] = Array.isArray(body?.message)
      ? body.message
      : body?.message
        ? [body.message]
        : [];

    const nextFieldErrors: SignUpFormState['fieldErrors'] = {};

    for (const error of errors) {
      const lower = error.toLowerCase();

      if (lower.startsWith('nome') && !nextFieldErrors.name) {
        nextFieldErrors.name = error;
      } else if (lower.startsWith('email') && !nextFieldErrors.email) {
        nextFieldErrors.email = error;
      } else if (lower.startsWith('senha') && !nextFieldErrors.password) {
        nextFieldErrors.password = error;
      }
    }

    return {
      fieldErrors: nextFieldErrors,
      generalError:
        nextFieldErrors.name ||
        nextFieldErrors.email ||
        nextFieldErrors.password
          ? undefined
          : 'Dados inválidos',
    };
  }

  let generalError = 'Não foi possível criar sua conta. Tente novamente.';

  try {
    const body = (await response.json()) as { message?: string } | null;
    if (body?.message) {
      generalError = body.message;
    }
  } catch {
    // mantém a mensagem padrão
  }

  return { generalError };
}

export async function resendVerificationEmail(
  _prevState: ResendVerificationEmailFormState,
  formData: FormData,
): Promise<ResendVerificationEmailFormState> {
  const email = String(formData.get('email') ?? '').trim();

  if (!email) {
    return {
      generalError: 'Informe seu email para reenviar a verificação.',
    };
  }

  if (!BACKEND_URL) {
    throw new Error('BACKEND_URL não configurada');
  }

  let response: Response;

  try {
    response = await fetch(`${BACKEND_URL}/auth/resend-verification-email`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email }),
    });
  } catch {
    return {
      generalError: 'Não foi possível conectar ao servidor. Tente novamente.',
    };
  }

  if (response.status === 202) {
    const body = (await response.json().catch(() => null)) as {
      message?: string;
    } | null;

    return {
      successMessage:
        body?.message ??
        'Se o email estiver cadastrado, você receberá um novo link de verificação.',
    };
  }

  if (response.status === 400) {
    const body = (await response.json().catch(() => null)) as {
      message?: string | string[];
    } | null;

    const message = Array.isArray(body?.message)
      ? body.message[0]
      : body?.message;

    return {
      generalError: message ?? 'Email inválido',
    };
  }

  let generalError = 'Não foi possível reenviar o email. Tente novamente.';

  try {
    const body = (await response.json()) as { message?: string } | null;
    if (body?.message) {
      generalError = body.message;
    }
  } catch {
    // mantém a mensagem padrão
  }

  return { generalError };
}

export async function forgotPassword(
  _prevState: ForgotPasswordFormState,
  formData: FormData,
): Promise<ForgotPasswordFormState> {
  const email = String(formData.get('email') ?? '').trim();

  const fieldErrors: ForgotPasswordFormState['fieldErrors'] = {};

  if (!email) {
    fieldErrors.email = 'Informe seu email';
  }

  if (Object.keys(fieldErrors).length > 0) {
    return { fieldErrors };
  }

  if (!BACKEND_URL) {
    throw new Error('BACKEND_URL não configurada');
  }

  let response: Response;

  try {
    response = await fetch(`${BACKEND_URL}/auth/forgot-password`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email }),
    });
  } catch {
    return {
      generalError: 'Não foi possível conectar ao servidor. Tente novamente.',
    };
  }

  if (response.ok) {
    const body = (await response.json().catch(() => null)) as {
      message?: string;
    } | null;

    return {
      successMessage:
        body?.message ??
        'Se o email estiver cadastrado, você receberá um link para redefinir sua senha.',
    };
  }

  if (response.status === 400) {
    const body = (await response.json().catch(() => null)) as {
      message?: string | string[];
    } | null;

    const errors: string[] = Array.isArray(body?.message)
      ? body.message
      : body?.message
        ? [body.message]
        : [];

    const nextFieldErrors: ForgotPasswordFormState['fieldErrors'] = {};

    for (const error of errors) {
      const lower = error.toLowerCase();
      if (lower.startsWith('email') && !nextFieldErrors.email) {
        nextFieldErrors.email = error;
      }
    }

    return {
      fieldErrors: nextFieldErrors,
      generalError: nextFieldErrors.email ? undefined : 'Dados inválidos',
    };
  }

  let generalError =
    'Não foi possível solicitar a redefinição. Tente novamente.';

  try {
    const body = (await response.json()) as { message?: string } | null;
    if (body?.message) {
      generalError = body.message;
    }
  } catch {
    // mantém a mensagem padrão
  }

  return { generalError };
}

export async function resetPassword(
  _prevState: ResetPasswordFormState,
  formData: FormData,
): Promise<ResetPasswordFormState> {
  const token = String(formData.get('token') ?? '').trim();
  const password = String(formData.get('password') ?? '');
  const confirmPassword = String(formData.get('confirmPassword') ?? '');

  if (!token) {
    return {
      generalError:
        'Link de redefinição inválido. Solicite um novo link para continuar.',
      tokenInvalid: true,
    };
  }

  const fieldErrors: ResetPasswordFormState['fieldErrors'] = {};

  if (!password) {
    fieldErrors.password = 'Informe sua nova senha';
  }

  if (!confirmPassword) {
    fieldErrors.confirmPassword = 'Confirme sua nova senha';
  } else if (password && confirmPassword !== password) {
    fieldErrors.confirmPassword = 'As senhas não coincidem';
  }

  if (Object.keys(fieldErrors).length > 0) {
    return { fieldErrors };
  }

  if (!BACKEND_URL) {
    throw new Error('BACKEND_URL não configurada');
  }

  let response: Response;

  try {
    response = await fetch(`${BACKEND_URL}/auth/reset-password`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ token, password }),
    });
  } catch {
    return {
      generalError: 'Não foi possível conectar ao servidor. Tente novamente.',
    };
  }

  if (response.ok) {
    const body = (await response.json().catch(() => null)) as {
      message?: string;
    } | null;

    return {
      successMessage:
        body?.message ??
        'Senha redefinida com sucesso. Você já pode fazer login.',
    };
  }

  if (response.status === 400) {
    const body = (await response.json().catch(() => null)) as {
      message?: string | string[];
    } | null;

    const errors: string[] = Array.isArray(body?.message)
      ? body.message
      : body?.message
        ? [body.message]
        : [];

    const nextFieldErrors: ResetPasswordFormState['fieldErrors'] = {};
    const tokenMessages: string[] = [];

    for (const error of errors) {
      const lower = error.toLowerCase();

      if (lower.startsWith('senha') && !nextFieldErrors.password) {
        nextFieldErrors.password = error;
      } else if (
        lower.includes('token') ||
        lower.includes('link') ||
        lower.includes('expir')
      ) {
        tokenMessages.push(error);
      }
    }

    if (tokenMessages.length > 0) {
      return {
        generalError: tokenMessages[0],
        tokenInvalid: true,
      };
    }

    return {
      fieldErrors: nextFieldErrors,
      generalError:
        nextFieldErrors.password || nextFieldErrors.confirmPassword
          ? undefined
          : (errors[0] ?? 'Dados inválidos'),
    };
  }

  if (
    response.status === 401 ||
    response.status === 404 ||
    response.status === 410
  ) {
    const body = (await response.json().catch(() => null)) as {
      message?: string;
    } | null;

    return {
      generalError:
        body?.message ??
        'Este link de redefinição é inválido ou expirou. Solicite um novo link.',
      tokenInvalid: true,
    };
  }

  let generalError = 'Não foi possível redefinir sua senha. Tente novamente.';

  try {
    const body = (await response.json()) as { message?: string } | null;
    if (body?.message) {
      generalError = body.message;
    }
  } catch {
    // mantém a mensagem padrão
  }

  return { generalError };
}

export async function signOut() {
  const cookieStore = await cookies();
  cookieStore.delete('user_auth_token');
  cookieStore.delete('shop_id');
  redirect('/');
}
