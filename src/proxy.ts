import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import {
  DASHBOARD_FILTER_CONFIG,
  filterVersionCookie,
  isValidIntervalDays,
  isValidOrderStatus,
  LEGACY_DEFAULT_ORDER_STATUS,
  ORDERS_FILTER_CONFIG,
  RANKINGS_FILTER_CONFIG,
  REPORT_FILTER_COOKIE_MAX_AGE,
  REPORT_FILTERS_VERSION,
  type ReportFilterConfig,
} from '@/lib/report-filters';
import { AUTH_COOKIE } from '@/lib/session';

const PRIVATE_PATHS = [
  '/dashboard',
  '/products',
  '/orders',
  '/rankings',
  '/my-account',
  '/subscription',
];
const PUBLIC_PATHS = ['/signup', '/forgot-password', '/reset-password'];

const REPORT_FILTER_COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: 'lax' as const,
  secure: process.env.NODE_ENV === 'production',
  path: '/',
  maxAge: REPORT_FILTER_COOKIE_MAX_AGE,
};

function matchesPath(pathname: string, route: string): boolean {
  return pathname === route || pathname.startsWith(`${route}/`);
}

/**
 * Mantém o último status/intervalo escolhido nas páginas de relatório.
 *
 * A URL sempre carrega os dois filtros. Quando algum deles está ausente (por
 * exemplo, ao clicar no link do menu), reaplicamos o valor salvo em cookie —
 * ou o padrão de primeiro acesso — via redirect.
 */
function handleReportFilters(
  request: NextRequest,
  config: ReportFilterConfig,
): NextResponse {
  const searchParams = request.nextUrl.searchParams;
  const statusParam = searchParams.get('order_status');
  const intervalParam = searchParams.get('interval_days');

  const savedStatus = request.cookies.get(config.statusCookie)?.value;
  const savedInterval = request.cookies.get(config.intervalCookie)?.value;

  // Migração única: cookies antigos com o padrão "Concluídos" são ignorados
  // para que o novo padrão ("Fatura pendente") passe a valer. Depois disso,
  // "Concluídos" volta a ser respeitado se for escolhido manualmente.
  const versionCookie = filterVersionCookie(config.statusCookie);
  const isFiltersVersionCurrent =
    request.cookies.get(versionCookie)?.value === REPORT_FILTERS_VERSION;
  const effectiveSavedStatus =
    !isFiltersVersionCurrent && savedStatus === LEGACY_DEFAULT_ORDER_STATUS
      ? undefined
      : savedStatus;

  const orderStatus = isValidOrderStatus(statusParam)
    ? statusParam
    : isValidOrderStatus(effectiveSavedStatus)
      ? effectiveSavedStatus
      : config.defaultStatus;
  const intervalDays = isValidIntervalDays(intervalParam)
    ? intervalParam
    : isValidIntervalDays(savedInterval)
      ? savedInterval
      : config.defaultIntervalDays;

  const needsRedirect =
    orderStatus !== statusParam || intervalDays !== intervalParam;

  if (needsRedirect) {
    const url = request.nextUrl.clone();
    url.searchParams.set('order_status', orderStatus);
    url.searchParams.set('interval_days', intervalDays);

    const response = NextResponse.redirect(url);
    response.cookies.set(
      config.statusCookie,
      orderStatus,
      REPORT_FILTER_COOKIE_OPTIONS,
    );
    response.cookies.set(
      config.intervalCookie,
      intervalDays,
      REPORT_FILTER_COOKIE_OPTIONS,
    );
    if (!isFiltersVersionCurrent) {
      response.cookies.set(
        versionCookie,
        REPORT_FILTERS_VERSION,
        REPORT_FILTER_COOKIE_OPTIONS,
      );
    }
    return response;
  }

  const response = NextResponse.next();

  if (statusParam !== savedStatus) {
    response.cookies.set(
      config.statusCookie,
      orderStatus,
      REPORT_FILTER_COOKIE_OPTIONS,
    );
  }
  if (intervalParam !== savedInterval) {
    response.cookies.set(
      config.intervalCookie,
      intervalDays,
      REPORT_FILTER_COOKIE_OPTIONS,
    );
  }

  if (!isFiltersVersionCurrent) {
    response.cookies.set(
      versionCookie,
      REPORT_FILTERS_VERSION,
      REPORT_FILTER_COOKIE_OPTIONS,
    );
  }

  return response;
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isAuthenticated = request.cookies.has(AUTH_COOKIE);

  // Página inicial (login), signup e verificação são públicas
  const isPublicRoute =
    pathname === '/' ||
    PUBLIC_PATHS.some((route) => matchesPath(pathname, route));

  const isShopeeCallback =
    pathname === '/' &&
    request.nextUrl.searchParams.has('code') &&
    request.nextUrl.searchParams.has('shop_id');

  if (isPublicRoute && isAuthenticated && !isShopeeCallback) {
    return NextResponse.redirect(new URL('/dashboard', request.url));
  }

  const isPrivateRoute = PRIVATE_PATHS.some((route) =>
    matchesPath(pathname, route),
  );

  if (isPrivateRoute && !isAuthenticated) {
    return NextResponse.redirect(new URL('/', request.url));
  }

  if (pathname === DASHBOARD_FILTER_CONFIG.route) {
    return handleReportFilters(request, DASHBOARD_FILTER_CONFIG);
  }

  if (pathname === ORDERS_FILTER_CONFIG.route) {
    return handleReportFilters(request, ORDERS_FILTER_CONFIG);
  }

  if (pathname === RANKINGS_FILTER_CONFIG.route) {
    return handleReportFilters(request, RANKINGS_FILTER_CONFIG);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|svg|webp|gif|ico)$).*)',
  ],
};
