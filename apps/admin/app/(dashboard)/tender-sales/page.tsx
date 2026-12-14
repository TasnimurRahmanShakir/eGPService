import React, { Suspense } from 'react';
import type { TenderSaleDto, TenderSaleSummaryDto } from '@egp/api-client';
import { TenderSalesClientView } from './TenderSalesClientView';
import { requirePermission } from '@/lib/auth-guard';
import { getAuthorizedApiClient } from '@/lib/api';

export const dynamic = 'force-dynamic';

export default async function TenderSalesPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  await requirePermission('menu.tender_sales');
  const api = await getAuthorizedApiClient();
  const sp = await searchParams;

  const pageSize = Number(sp.pageSize) || 15;
  const cursor = sp.cursor ? Number(sp.cursor) : undefined;
  const search = typeof sp.search === 'string' ? sp.search : undefined;
  const fromDate = typeof sp.fromDate === 'string' ? sp.fromDate : undefined;
  const toDate = typeof sp.toDate === 'string' ? sp.toDate : undefined;

  const defaultSummary: TenderSaleSummaryDto = {
    totalCount: 0,
    totalWorkValue: 0,
    totalSell: 0,
    totalInvest: 0,
    totalCommission: 0,
    totalPaid: 0,
    totalDiscount: 0,
    totalDue: 0,
  };

  const [salesRes, summary] = await Promise.all([
    api.tenderSales.getAll({
      search,
      fromDate,
      toDate,
      cursor,
      pageSize,
    }, { cache: 'no-store' }).catch(() => ({
      items: [] as TenderSaleDto[],
      nextCursor: null,
      prevCursor: null,
      hasNextPage: false,
      hasPreviousPage: false,
      totalCount: 0
    })),
    api.tenderSales.getSummary({ cache: 'no-store' }).catch(() => defaultSummary),
  ]);

  return (
    <div className="admin-page-container">
      {/* Page Header */}
      <div>
        <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#1F2937', letterSpacing: '-0.02em', margin: 0 }}>
          Tender Sales
        </h1>
        <p style={{ fontSize: '0.875rem', color: '#64748B', marginTop: '4px' }}>
          Tender purchase/sell transactions, investments, profits, and client receivables.
        </p>
      </div>

      <Suspense fallback={<div style={{ color: '#94a3b8', padding: '2rem' }}>Loading sales directory...</div>}>
        <TenderSalesClientView
          initialData={salesRes}
          initialSummary={summary}
        />
      </Suspense>
    </div>
  );
}
