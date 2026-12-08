import {
  DEFAULT_INTERVAL_DAYS,
  DEFAULT_ORDER_STATUS,
  INTERVAL_DAYS_OPTIONS,
  ORDER_STATUSES,
} from '@/components/ui/order-status-options';

export const REPORT_FILTER_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

/**
 * Versão do esquema de filtros persistidos. Ao subir a versão, cookies salvos
 * com o padrão antigo são migrados uma única vez para o novo padrão.
 */
export const REPORT_FILTERS_VERSION = '2';

/** Marca, por página, que os filtros já foram migrados para a versão atual. */
export function filterVersionCookie(statusCookie: string): string {
  return `${statusCookie}_version`;
}

/** Padrão antigo das telas (antes de "Fatura pendente"). */
export const LEGACY_DEFAULT_ORDER_STATUS = 'COMPLETED';

export const DASHBOARD_DEFAULT_ORDER_STATUS = DEFAULT_ORDER_STATUS;
export const DASHBOARD_DEFAULT_INTERVAL_DAYS = '1';

export const RANKINGS_DEFAULT_ORDER_STATUS = DEFAULT_ORDER_STATUS;
export const RANKINGS_DEFAULT_INTERVAL_DAYS = '1';

export interface ReportFilterConfig {
  route: string;
  statusCookie: string;
  intervalCookie: string;
  defaultStatus: string;
  defaultIntervalDays: string;
}

export const DASHBOARD_FILTER_CONFIG: ReportFilterConfig = {
  route: '/dashboard',
  statusCookie: 'dashboard_order_status',
  intervalCookie: 'dashboard_interval_days',
  defaultStatus: DASHBOARD_DEFAULT_ORDER_STATUS,
  defaultIntervalDays: DASHBOARD_DEFAULT_INTERVAL_DAYS,
};

export const ORDERS_FILTER_CONFIG: ReportFilterConfig = {
  route: '/orders',
  statusCookie: 'orders_order_status',
  intervalCookie: 'orders_interval_days',
  defaultStatus: DEFAULT_ORDER_STATUS,
  defaultIntervalDays: DEFAULT_INTERVAL_DAYS,
};

export const RANKINGS_FILTER_CONFIG: ReportFilterConfig = {
  route: '/rankings',
  statusCookie: 'rankings_order_status',
  intervalCookie: 'rankings_interval_days',
  defaultStatus: RANKINGS_DEFAULT_ORDER_STATUS,
  defaultIntervalDays: RANKINGS_DEFAULT_INTERVAL_DAYS,
};

export function isValidOrderStatus(
  value: string | null | undefined,
): value is string {
  return ORDER_STATUSES.some((option) => option.value === value);
}

export function isValidIntervalDays(
  value: string | null | undefined,
): value is string {
  return INTERVAL_DAYS_OPTIONS.some((option) => option.value === value);
}
