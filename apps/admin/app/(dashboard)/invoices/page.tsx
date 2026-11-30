import React, { Suspense } from 'react';
import type { ClientDto, InvoiceDto, CursorPagedResult } from '@egp/api-client';
import { InvoicesClientView } from './InvoicesClientView';
import { requireAdminRole } from '@/lib/auth-guard';
import { getAuthorizedApiClient } from '@/lib/api';

export const dynamic = 'force-dynamic';

export default async function InvoicesPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  await requireAdminRole();
  const api = await getAuthorizedApiClient();
  const sp = await searchParams;

  const pageSize = Number(sp.pageSize) || 15;
  const cursor = sp.cursor ? Number(sp.cursor) : undefined;
  const invoiceType = typeof sp.type === 'string' ? sp.type : undefined;
  const status = typeof sp.status === 'string' ? sp.status : undefined;
  const clientId = sp.clientId ? Number(sp.clientId) : undefined;
  const search = typeof sp.search === 'string' ? sp.search : undefined;

  const [clientsResult, invoicesResult] = await Promise.all([
    api.clients.getAll({ pageSize: 100 }, { next: { tags: ['clients'] } }).catch(() => ({ items: [] as ClientDto[] } as CursorPagedResult<ClientDto>)),
    api.invoices.getAll({
      clientId,
      invoiceType,
      status,
      search,
      cursor,
      pageSize
    }, { cache: 'no-store' }).catch(() => ({
      items: [] as InvoiceDto[],
      nextCursor: null,
      prevCursor: null,
      hasNextPage: false,
      hasPreviousPage: false,
      totalCount: 0
    } as CursorPagedResult<InvoiceDto>)),
  ]);

  return (
    <div className="admin-page-container">
      {/* Page Header */}
      <div>
        <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#1F2937', letterSpacing: '-0.02em', margin: 0 }}>
          Client Invoices &amp; Billing
        </h1>
        <p style={{ fontSize: '0.875rem', color: '#64748B', marginTop: '4px' }}>
          টেন্ডার প্রতি লাইসেন্স চার্জ ও ওপেনিং ব্যালেন্সের স্বয়ংক্রিয় ইনভয়েস ট্র্যাকিং ও প্রিন্ট
        </p>
      </div>

      <Suspense fallback={<div style={{ color: '#94a3b8', padding: '2rem' }}>Loading invoices...</div>}>
        <InvoicesClientView clients={clientsResult.items} initialData={invoicesResult} />
      </Suspense>
    </div>
  );
}
