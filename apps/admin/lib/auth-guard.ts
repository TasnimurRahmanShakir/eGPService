import { cache } from 'react';
import { redirect } from 'next/navigation';
import type { AuthMeResponse } from '@egp/api-client';
import { getAuthorizedApiClient } from './api';

export const getAuthMe = cache(async (): Promise<AuthMeResponse | null> => {
  try {
    const api = await getAuthorizedApiClient();
    return await api.auth.me();
  } catch {
    return null;
  }
});

export async function requireAuth(): Promise<AuthMeResponse> {
  const me = await getAuthMe();
  if (!me) {
    redirect('/login?reason=session_expired');
  }
  return me;
}

export function hasPermission(me: AuthMeResponse | null | undefined, key: string): boolean {
  if (!me) return false;
  if (me.isSystemAdmin) return true;
  return me.permissions.includes(key);
}

export function hasAnyPermission(me: AuthMeResponse | null | undefined, keys: string[]): boolean {
  if (!me) return false;
  if (me.isSystemAdmin) return true;
  return keys.some((k) => me.permissions.includes(k));
}

const ORDERED_LANDING_ROUTES: Array<{ permission: string; href: string }> = [
  { permission: 'menu.overview', href: '/' },
  { permission: 'menu.tenders', href: '/tenders' },
  { permission: 'menu.clients', href: '/clients' },
  { permission: 'menu.tenderers', href: '/tenderers' },
  { permission: 'menu.invoices', href: '/invoices' },
  { permission: 'menu.cash_collection', href: '/cash-collection' },
  { permission: 'menu.tender_sales', href: '/tender-sales' },
  { permission: 'menu.payment_accounts', href: '/payment-accounts' },
  { permission: 'menu.audit_logs', href: '/audit-logs' },
  { permission: 'menu.access_control', href: '/access-control' },
  { permission: 'menu.devices', href: '/devices' },
];

export function getFirstPermittedRoute(me: AuthMeResponse): string | null {
  if (me.isSystemAdmin) return '/';
  for (const item of ORDERED_LANDING_ROUTES) {
    if (me.permissions.includes(item.permission)) {
      return item.href;
    }
  }
  return null;
}

export async function requirePermission(permissionKey: string): Promise<AuthMeResponse> {
  const me = await requireAuth();
  if (!hasPermission(me, permissionKey)) {
    const fallback = getFirstPermittedRoute(me);
    if (fallback && fallback !== '/') {
      redirect(fallback);
    }
    if (fallback === '/' && permissionKey !== 'menu.overview') {
      redirect('/');
    }
  }
  return me;
}
