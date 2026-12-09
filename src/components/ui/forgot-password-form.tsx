'use client';

import Link from 'next/link';
import { useActionState } from 'react';
import {
  MdOutlineCheckCircleOutline,
  MdOutlineErrorOutline,
} from 'react-icons/md';
import { type ForgotPasswordFormState, forgotPassword } from '@/actions/auth';
import { Logo } from '@/components/ui/logo';
import { Notice } from '@/components/ui/notice';

const INITIAL_STATE: ForgotPasswordFormState = {};

export function ForgotPasswordForm() {
  const [state, formAction, pending] = useActionState(
    forgotPassword,
    INITIAL_STATE,
  );

  return (
    <form
      action={formAction}
      className="flex flex-col items-center justify-center gap-4 max-w-md bg-card-bg rounded-card border-card-border-strong shadow-card p-8 w-full"
    >
      <Logo logoFull width={250} />

      <h2 className="text-primary-base text-3xl font-extrabold mt-4 text-center">
        Esqueci minha senha
      </h2>

      <p className="text-body text-sm text-center">
        Informe o email da sua conta e enviaremos um link para você criar uma
        nova senha.
      </p>

      <input
        type="email"
        name="email"
        placeholder="Digite seu email"
        id="forgot-email-input"
        autoComplete="email"
        className="bg-btn-muted w-full rounded-btn-input p-2 mt-2"
        aria-invalid={Boolean(state.fieldErrors?.email)}
        disabled={pending}
      />
      {state.fieldErrors?.email ? (
        <p className="text-alert-text text-sm w-full">
          {state.fieldErrors.email}
        </p>
      ) : null}

      {state.generalError ? (
        <Notice text={state.generalError}>
          <MdOutlineErrorOutline className="text-xl" />
        </Notice>
      ) : null}

      {state.successMessage ? (
        <div className="bg-profit text-white font-bold flex gap-2 items-start rounded-card p-3 w-full">
          <MdOutlineCheckCircleOutline className="text-xl shrink-0" />
          <p className="text-sm">{state.successMessage}</p>
        </div>
      ) : null}

      <input
        type="submit"
        value={pending ? 'Enviando...' : 'Enviar link de redefinição'}
        disabled={pending}
        className="bg-primary-base text-white font-bold w-full p-2 rounded-btn-input hover:bg-primary-hover cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
      />

      <Link
        href="/"
        className="text-primary-base font-bold hover:text-primary-hover hover:underline cursor-pointer mt-2"
      >
        Voltar para o login
      </Link>
    </form>
  );
}
