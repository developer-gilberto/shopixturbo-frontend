'use client';

import Link from 'next/link';
import { useActionState } from 'react';
import {
  MdOutlineCheckCircleOutline,
  MdOutlineErrorOutline,
} from 'react-icons/md';
import { type ResetPasswordFormState, resetPassword } from '@/actions/auth';
import { Logo } from '@/components/ui/logo';
import { Notice } from '@/components/ui/notice';
import { PasswordInput } from '@/components/ui/password-input';

const INITIAL_STATE: ResetPasswordFormState = {};

export function ResetPasswordForm({ token }: { token: string }) {
  const [state, formAction, pending] = useActionState(
    resetPassword,
    INITIAL_STATE,
  );

  return (
    <form
      action={formAction}
      className="flex flex-col items-center justify-center gap-4 max-w-md bg-card-bg rounded-card border-card-border-strong shadow-card p-8 w-full"
    >
      <Logo logoFull width={250} />

      <h2 className="text-primary-base text-3xl font-extrabold mt-4 text-center">
        Criar nova senha
      </h2>

      <p className="text-body text-sm text-center">
        Digite sua nova senha abaixo.
      </p>

      <input type="hidden" name="token" value={token} />

      <PasswordInput
        name="password"
        id="new-password-input"
        placeholder="Digite sua nova senha"
        autoComplete="new-password"
        aria-invalid={Boolean(state.fieldErrors?.password)}
        errorMessage={state.fieldErrors?.password}
      />

      <PasswordInput
        name="confirmPassword"
        id="confirm-password-input"
        placeholder="Confirme sua nova senha"
        autoComplete="new-password"
        aria-invalid={Boolean(state.fieldErrors?.confirmPassword)}
        errorMessage={state.fieldErrors?.confirmPassword}
      />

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

      {!state.successMessage ? (
        <input
          type="submit"
          value={pending ? 'Salvando...' : 'Redefinir senha'}
          disabled={pending}
          className="bg-primary-base text-white font-bold w-full p-2 rounded-btn-input hover:bg-primary-hover cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
        />
      ) : null}

      <div className="flex flex-col items-center gap-2 mt-2 text-sm">
        {state.tokenInvalid ? (
          <Link
            href="/forgot-password"
            className="text-primary-base font-bold hover:text-primary-hover hover:underline cursor-pointer"
          >
            Solicitar novo link
          </Link>
        ) : null}

        <Link
          href="/"
          className="text-primary-base font-bold hover:text-primary-hover hover:underline cursor-pointer"
        >
          Voltar para o login
        </Link>
      </div>
    </form>
  );
}
