import React, { Suspense } from 'react';
import type { ClientDto, CashCollectionDto, CashCollectionSummaryDto } from '@egp/api-client';
import { CashCollectionClientView } from './CashCollectionClientView';
import { requirePermission } from '@/lib/auth-guard';
import { getAuthorizedApiClient } from '@/lib/api';

export const dynamic = 'force-dynamic';

export default async function CashCollectionPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  await requirePermission('menu.cash_collection');
  const api = await getAuthorizedApiClient();
  const sp = await searchParams;

  const pageSize = Number(sp.pageSize) || 15;
  const cursor = sp.cursor ? Number(sp.cursor) : undefined;
  const search = typeof sp.search === 'string' ? sp.search : undefined;
  const paymentMethod = typeof sp.method === 'string' ? sp.method : undefined;

  const defaultSummary: CashCollectionSummaryDto = {
    totalCollectedToday: 0,
    totalCollectedThisMonth: 0,
    totalCollectedAllTime: 0,
    totalMarketDue: 0,
    totalVouchersCount: 0,
  };

  const [clientsRes, collectionsRes, summary] = await Promise.all([
    api.clients.getAll({ pageSize: 100 }, { cache: 'no-store' }).catch(() => ({ items: [] as ClientDto[] })),
    api.cashCollections.getAll({
      paymentMethod,
      search,
      cursor,
      pageSize,
    }, { cache: 'no-store' }).catch(() => ({
      items: [] as CashCollectionDto[],
      nextCursor: null,
      prevCursor: null,
      hasNextPage: false,
      hasPreviousPage: false,
      totalCount: 0
    })),
    api.cashCollections.getSummary({ cache: 'no-store' }).catch(() => defaultSummary),
  ]);

  return (
    <div className="admin-page-container">
      {/* Page Header */}
      <div>
        <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#1F2937', letterSpacing: '-0.02em', margin: 0 }}>
          Cash Collection &amp; Due Settlement
        </h1>
        <p style={{ fontSize: '0.875rem', color: '#64748B', marginTop: '4px' }}>
          Voucher tracking and filtering for client payments and advance recoveries.
        </p>
      </div>

      <Suspense fallback={<div style={{ color: '#94a3b8', padding: '2rem' }}>Loading cash collection matrix...</div>}>
        <CashCollectionClientView
          clients={clientsRes.items || []}
          initialData={collectionsRes}
          initialSummary={summary}
        />
      </Suspense>
    </div>
  );
}
