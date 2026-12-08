'use client';

import { type FormEvent, useEffect, useRef, useState } from 'react';
import { FaExclamationTriangle } from 'react-icons/fa';
import { FaMagnifyingGlass, FaXmark } from 'react-icons/fa6';
import {
  DEFAULT_INTERVAL_DAYS,
  DEFAULT_ORDER_STATUS,
  INTERVAL_DAYS_OPTIONS,
  ORDER_STATUSES,
} from '@/components/ui/order-status-options';

interface OrderSearchFormProps {
  defaultValue?: string;
  defaultIntervalDays?: string;
  action?: string;
  submitLabel?: string;
}

// Períodos longos exigem muitas consultas à Shopee na primeira busca.
const LONG_INTERVAL_DAYS = new Set(['15', '30']);

export function OrderSearchForm({
  defaultValue,
  defaultIntervalDays,
  action = '/orders',
  submitLabel = 'Buscar pedidos',
}: OrderSearchFormProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const confirmedRef = useRef(false);
  const confirmButtonRef = useRef<HTMLButtonElement>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);

  useEffect(() => {
    if (!confirmOpen) return;

    confirmButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setConfirmOpen(false);
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [confirmOpen]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    if (confirmedRef.current) return;

    const interval = new FormData(event.currentTarget).get('interval_days');
    if (typeof interval === 'string' && LONG_INTERVAL_DAYS.has(interval)) {
      event.preventDefault();
      setConfirmOpen(true);
    }
  };

  const handleConfirm = () => {
    setConfirmOpen(false);
    confirmedRef.current = true;
    // requestSubmit dispara o evento submit de forma síncrona, então o
    // handler já viu a flag antes de a liberarmos logo em seguida.
    formRef.current?.requestSubmit();
    confirmedRef.current = false;
  };

  return (
    <search>
      <form ref={formRef} action={action} method="get" onSubmit={handleSubmit}>
        <label htmlFor="order-status-search" className="sr-only">
          Status dos pedidos
        </label>
        <label htmlFor="order-interval-search" className="sr-only">
          Intervalo de dias
        </label>
        <div className="flex flex-col gap-3 sm:flex-row">
          <select
            id="order-status-search"
            name="order_status"
            defaultValue={defaultValue ?? DEFAULT_ORDER_STATUS}
            className="bg-btn-muted w-full rounded-btn-input px-4 py-2 text-sm font-semibold text-heading outline-none sm:max-w-md"
          >
            {ORDER_STATUSES.map(({ value, label }) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          <select
            id="order-interval-search"
            name="interval_days"
            defaultValue={defaultIntervalDays ?? DEFAULT_INTERVAL_DAYS}
            className="bg-btn-muted w-full rounded-btn-input px-4 py-2 text-sm font-semibold text-heading outline-none sm:max-w-40"
          >
            {INTERVAL_DAYS_OPTIONS.map(({ value, label }) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-btn-input bg-primary-base px-5 py-2 text-sm font-bold text-white transition-colors hover:bg-primary-hover"
          >
            <FaMagnifyingGlass className="shrink-0" />
            {submitLabel}
          </button>
        </div>
      </form>

      {confirmOpen ? (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={(event) => {
            if (event.target === event.currentTarget) setConfirmOpen(false);
          }}
        >
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="long-period-title"
            aria-describedby="long-period-description"
            className="w-full max-w-md rounded-card bg-card-bg p-6 shadow-card"
          >
            <div className="mb-4 flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <FaExclamationTriangle className="shrink-0 text-xl text-alert-text" />
                <h2
                  id="long-period-title"
                  className="text-xl font-extrabold text-heading"
                >
                  Atenção
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                aria-label="Fechar"
                className="cursor-pointer text-label transition-colors hover:text-heading"
              >
                <FaXmark className="text-xl" />
              </button>
            </div>

            <p id="long-period-description" className="text-sm text-body">
              Buscas de 15 ou 30 dias podem demorar bastante, dependendo da
              quantidade de pedidos da loja. Consultas repetidas em seguida
              tendem a ser mais rápidas.
            </p>

            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                className="cursor-pointer rounded-btn-input bg-btn-muted px-4 py-2 text-sm font-bold text-heading transition-colors hover:bg-card-border"
              >
                Cancelar
              </button>
              <button
                type="button"
                ref={confirmButtonRef}
                onClick={handleConfirm}
                className="cursor-pointer rounded-btn-input bg-primary-base px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-primary-hover"
              >
                Continuar
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </search>
  );
}
