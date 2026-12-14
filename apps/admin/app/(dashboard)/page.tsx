import React from 'react';
import Link from 'next/link';
import { apiClient, type ClientDto, type TenderDto } from '@egp/api-client';
import { Badge, MoneyDisplay } from '@egp/ui';
import {
  Users,
  FileSpreadsheet,
  ArrowUpRight,
  AlertCircle,
  CreditCard,
} from 'lucide-react';
import { RecentTendersTable } from '@/components/dashboard/RecentTendersTable';
import { LocalDateText } from '@/components/common/LocalDateText';
import { requirePermission, hasPermission } from '@/lib/auth-guard';
import { getAuthorizedApiClient } from '@/lib/api';

export const dynamic = 'force-dynamic';

async function getDashboardData(canViewAudit: boolean) {
  try {
    const api = await getAuthorizedApiClient();
    const [clientsRes, tendersRes, auditLogs] = await Promise.all([
      api.clients.getAll({ pageSize: 100 }, { next: { tags: ['clients'], revalidate: 0 } }).catch(() => ({ items: [] as ClientDto[], totalCount: 0 })),
      api.tenders.getAll({ pageSize: 100 }, undefined, { next: { tags: ['tenders'], revalidate: 0 } }).catch(() => ({ items: [] as TenderDto[], totalCount: 0 })),
      canViewAudit
        ? api.auditLogs.getLogs({ pageSize: 5 }, { next: { revalidate: 0 } }).catch(() => [])
        : Promise.resolve([]),
    ]);
    return {
      clients: clientsRes.items || [],
      tenders: tendersRes.items || [],
      auditLogs: Array.isArray(auditLogs) ? auditLogs : []
    };
  } catch {
    return { clients: [], tenders: [], auditLogs: [] };
  }
}

export default async function AdminDashboardOverview() {
  const me = await requirePermission('menu.overview');
  const canSeeFinancialKpis = hasPermission(me, 'visibility.overview.financial_kpis');
  const canSeeAuditStream = hasPermission(me, 'visibility.overview.audit_stream') && hasPermission(me, 'action.audit_logs.view');
  const { clients, tenders, auditLogs } = await getDashboardData(canSeeAuditStream);

  const totalClients = clients.length;
  const solutionSubscribers = clients.filter((c) => c.hasPurchasedSolution).length;
  const totalCharge = tenders.reduce((sum, t) => sum + t.chargeAmount, 0);
  const totalPayment = clients.reduce((sum, c) => sum + (c.totalPayment || 0), 0);
  const totalDue = clients.reduce((sum, c) => sum + (c.currentDue || 0), 0);

  const recentTenders = tenders.slice(0, 5);

  return (
    <div className="admin-page-container">
      {/* Top Banner */}
      <div className="page-header-banner">
        <div>
          <h1 style={{ fontSize: '1.85rem', fontWeight: 800, color: '#1F2937', letterSpacing: '-0.02em' }}>
            Procurement Dashboard
          </h1>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="kpi-cards-grid">
        <div style={{ padding: '0.7rem 0.95rem', backgroundColor: '#FFFFFF', borderRadius: '10px', border: '1px solid #E2E8F0', boxShadow: 'var(--shadow-sm)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.75rem', color: '#64748B', fontWeight: 600 }}>Active Clients</span>
            <Users size={15} style={{ color: '#0F766E' }} />
          </div>
          <div style={{ fontSize: '1.25rem', fontWeight: 700, color: '#1F2937', marginTop: '0.15rem', fontVariantNumeric: 'tabular-nums' }}>
            {totalClients}
          </div>
          <div style={{ fontSize: '0.7rem', color: '#047857', marginTop: '0.1rem', fontWeight: 500 }}>
            {solutionSubscribers} software subscribers
          </div>
        </div>

        <div style={{ padding: '0.7rem 0.95rem', backgroundColor: '#FFFFFF', borderRadius: '10px', border: '1px solid #E2E8F0', boxShadow: 'var(--shadow-sm)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.75rem', color: '#64748B', fontWeight: 600 }}>Total Tenders</span>
            <FileSpreadsheet size={15} style={{ color: '#0F766E' }} />
          </div>
          <div style={{ fontSize: '1.25rem', fontWeight: 700, color: '#1F2937', marginTop: '0.15rem', fontVariantNumeric: 'tabular-nums' }}>
            {tenders.length}
          </div>
          <div style={{ fontSize: '0.7rem', color: '#64748B', marginTop: '0.1rem' }}>
            Full spreadsheet matrix records
          </div>
        </div>

        {canSeeFinancialKpis && (
          <>
            <div style={{ padding: '0.7rem 0.95rem', backgroundColor: '#FFFFFF', borderRadius: '10px', border: '1px solid #E2E8F0', boxShadow: 'var(--shadow-sm)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '0.75rem', color: '#64748B', fontWeight: 600 }}>Collected Revenue</span>
                <CreditCard size={15} style={{ color: '#0F766E' }} />
              </div>
              <div style={{ marginTop: '0.15rem' }}>
                <MoneyDisplay amount={totalPayment} type="advance" size="md" />
              </div>
              <div style={{ fontSize: '0.7rem', color: '#64748B', marginTop: '0.1rem' }}>
                Total received across clients
              </div>
            </div>

            <div style={{ padding: '0.7rem 0.95rem', backgroundColor: '#FFFFFF', borderRadius: '10px', border: '1px solid #E2E8F0', boxShadow: 'var(--shadow-sm)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '0.75rem', color: '#64748B', fontWeight: 600 }}>Total Outstanding Due</span>
                <AlertCircle size={15} style={{ color: '#BE123C' }} />
              </div>
              <div style={{ marginTop: '0.15rem' }}>
                <MoneyDisplay amount={totalDue} type="due" size="md" />
              </div>
              <div style={{ fontSize: '0.7rem', color: '#BE123C', marginTop: '0.1rem', fontWeight: 500 }}>
                Receivable across clients
              </div>
            </div>
          </>
        )}
      </div>

      {/* Quick Access & Recent Section */}
      <div className="dashboard-quick-grid">
        {/* Recent Tenders Table */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 style={{ fontSize: '1.15rem', fontWeight: 700, color: '#1F2937' }}>Recent Tenders</h3>
            <Link href="/tenders" style={{ fontSize: '0.825rem', color: '#0F766E', textDecoration: 'none', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.2rem' }}>
              View Excel Matrix <ArrowUpRight size={14} />
            </Link>
          </div>

          <RecentTendersTable tenders={recentTenders} />
        </div>

        {/* Audit Stream Preview */}
        {canSeeAuditStream && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 style={{ fontSize: '1.15rem', fontWeight: 700, color: '#1F2937' }}>Live Audit Stream</h3>
            <Link href="/audit-logs" style={{ fontSize: '0.825rem', color: '#0F766E', textDecoration: 'none', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.2rem' }}>
              Full Trail <ArrowUpRight size={14} />
            </Link>
          </div>

          <div style={{ backgroundColor: '#FFFFFF', borderRadius: '10px', border: '1px solid #E2E8F0', boxShadow: 'var(--shadow-sm)', padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {auditLogs.length === 0 ? (
              <span style={{ color: '#64748B', fontSize: '0.85rem', textAlign: 'center', padding: '1.5rem 0' }}>
                No recent audit events
              </span>
            ) : (
              auditLogs.map((log) => (
                <div key={log.id} style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem', paddingBottom: '0.65rem', borderBottom: '1px solid #F1F5F9' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontWeight: 600, color: '#0F766E', fontSize: '0.8rem' }}>
                      {log.moduleName} #{log.recordId}
                    </span>
                    <Badge variant={log.actionType === 'CREATE' ? 'emerald' : log.actionType === 'UPDATE' ? 'sky' : 'rose'} size="sm">
                      {log.actionType}
                    </Badge>
                  </div>
                  <p style={{ fontSize: '0.785rem', color: '#334155', lineHeight: 1.3 }}>
                    {log.actionMessage}
                  </p>
                  <span style={{ fontSize: '0.7rem', color: '#64748B' }}>
                    By {log.performedBy} • <LocalDateText date={log.timestampUtc} format="time" />
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
        )}
      </div>
    </div>
  );
}
