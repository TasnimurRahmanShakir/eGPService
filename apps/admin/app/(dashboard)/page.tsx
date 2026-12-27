import React from 'react';
import type { DashboardSummaryDto, TenderDto } from '@egp/api-client';
import { DashboardClientView } from '@/components/dashboard/DashboardClientView';
import { requirePermission, hasPermission } from '@/lib/auth-guard';
import { getAuthorizedApiClient } from '@/lib/api';

export const dynamic = 'force-dynamic';

const BD_TZ_OFFSET_MINUTES = 360;

export default async function AdminDashboardOverview() {
  const me = await requirePermission('menu.overview');
  const canSeeFinancialKpis = hasPermission(me, 'visibility.overview.financial_kpis');
  const canSeeTenders =
    hasPermission(me, 'action.tenders.view') || hasPermission(me, 'menu.tenders');
  const canSeeClients =
    hasPermission(me, 'action.clients.view') || hasPermission(me, 'menu.clients');
  const canSeeTenderers =
    hasPermission(me, 'action.tenderers.view') || hasPermission(me, 'menu.tenderers');
  const canSeeTenderSales =
    hasPermission(me, 'action.tender_sales.view') || hasPermission(me, 'menu.tender_sales');

  const bdNow = new Date(Date.now() + BD_TZ_OFFSET_MINUTES * 60 * 1000);
  const defaultDay = bdNow.toISOString().split('T')[0];
  const defaultMonth = defaultDay.slice(0, 7);
  const defaultYear = Number(defaultDay.slice(0, 4));

  const api = await getAuthorizedApiClient();

  let summary: DashboardSummaryDto | null = null;
  let recentTenders: TenderDto[] = [];
  let loadError: string | null = null;

  try {
    const [summaryRes, tendersRes] = await Promise.all([
      api.dashboard.getSummary(
        { period: 'month', month: defaultMonth, tzOffsetMinutes: BD_TZ_OFFSET_MINUTES },
        { cache: 'no-store' }
      ),
      canSeeTenders
        ? api.tenders.getAll({ pageSize: 5 }, undefined, { cache: 'no-store' }, BD_TZ_OFFSET_MINUTES)
        : Promise.resolve({ items: [] as TenderDto[], totalCount: 0 }),
    ]);
    summary = summaryRes;
    recentTenders = (tendersRes.items || []).slice(0, 5);
  } catch (err) {
    loadError = err instanceof Error ? err.message : 'Failed to load dashboard data from server.';
  }

  return (
    <div className="admin-page-container">
      <DashboardClientView
        initialSummary={summary}
        initialError={loadError}
        recentTenders={recentTenders}
        canSeeFinancialKpis={canSeeFinancialKpis}
        canSeeTenders={canSeeTenders}
        canSeeClients={canSeeClients}
        canSeeTenderers={canSeeTenderers}
        canSeeTenderSales={canSeeTenderSales}
        defaultDay={defaultDay}
        defaultMonth={defaultMonth}
        defaultYear={defaultYear}
      />
    </div>
  );
}
