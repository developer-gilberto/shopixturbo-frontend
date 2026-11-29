'use client';

import { useActionState } from 'react';
import { FaArrowRight, FaCreditCard } from 'react-icons/fa';
import {
  type BillingActionState,
  openBillingPortal,
  startCheckout,
} from '@/actions/billing';

const INITIAL_STATE: BillingActionState = {};

interface ButtonProps {
  label: string;
}

export function CheckoutButton({ label }: ButtonProps) {
  const [state, formAction, pending] = useActionState(
    startCheckout,
    INITIAL_STATE,
  );

  return (
    <form action={formAction}>
      <button
        type="submit"
        disabled={pending}
        className="inline-flex items-center justify-center gap-2 rounded-btn-input bg-primary-base px-5 py-3 text-sm font-bold text-white hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
      >
        <FaCreditCard />
        {pending ? 'Abrindo pagamento...' : label}
        {!pending ? <FaArrowRight /> : null}
      </button>
      {state.error ? (
        <p className="mt-2 text-sm text-alert-text">{state.error}</p>
      ) : null}
    </form>
  );
}

export function PortalButton({ label }: ButtonProps) {
  const [state, formAction, pending] = useActionState(
    openBillingPortal,
    INITIAL_STATE,
  );

  return (
    <form action={formAction}>
      <button
        type="submit"
        disabled={pending}
        className="inline-flex items-center justify-center rounded-btn-input border border-card-border bg-card-bg px-5 py-3 text-sm font-bold text-heading hover:bg-btn-muted disabled:cursor-not-allowed disabled:opacity-50"
      >
        {pending ? 'Abrindo gerenciamento...' : label}
      </button>
      {state.error ? (
        <p className="mt-2 text-sm text-alert-text">{state.error}</p>
      ) : null}
    </form>
  );
}
