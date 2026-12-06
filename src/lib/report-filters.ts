import {
  DEFAULT_INTERVAL_DAYS,
  DEFAULT_ORDER_STATUS,
  INTERVAL_DAYS_OPTIONS,
  ORDER_STATUSES,
} from '@/components/ui/order-status-options';

export const REPORT_FILTER_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

export const DASHBOARD_DEFAULT_ORDER_STATUS = 'COMPLETED';
export const DASHBOARD_DEFAULT_INTERVAL_DAYS = '1';

export const RANKINGS_DEFAULT_ORDER_STATUS = 'COMPLETED';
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
