import React, { Suspense } from 'react';
import type { InvoiceDto, CursorPagedResult } from '@egp/api-client';
import { InvoicesClientView } from './InvoicesClientView';
import { requirePermission } from '@/lib/auth-guard';
import { getAuthorizedApiClient } from '@/lib/api';

export const dynamic = 'force-dynamic';

export default async function InvoicesPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  await requirePermission('menu.invoices');
  const api = await getAuthorizedApiClient();
  const sp = await searchParams;

  const pageSize = Number(sp.pageSize) || 15;
  const cursor = sp.cursor ? Number(sp.cursor) : undefined;
  const invoiceType = typeof sp.type === 'string' ? sp.type : undefined;
  const status = typeof sp.status === 'string' ? sp.status : undefined;
  const clientId = sp.clientId ? Number(sp.clientId) : undefined;
  const search = typeof sp.search === 'string' ? sp.search : undefined;

  const invoicesResult = await api.invoices
    .getAll(
      {
        clientId,
        invoiceType,
        status,
        search,
        cursor,
        pageSize,
      },
      { cache: 'no-store' }
    )
    .catch(
      () =>
        ({
          items: [] as InvoiceDto[],
          nextCursor: null,
          prevCursor: null,
          hasNextPage: false,
          hasPreviousPage: false,
          totalCount: 0,
        }) as CursorPagedResult<InvoiceDto>
    );

  return (
    <div className="admin-page-container">
      <Suspense fallback={<div style={{ color: '#94a3b8', padding: '2rem' }}>Loading invoices...</div>}>
        <InvoicesClientView initialData={invoicesResult} />
      </Suspense>
    </div>
  );
}
