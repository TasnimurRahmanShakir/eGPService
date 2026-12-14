import React, { Suspense } from 'react';
import type { TendererDto, CursorPagedResult } from '@egp/api-client';
import { TenderersClientView } from './TenderersClientView';
import { getAuthorizedApiClient } from '@/lib/api';
import { requirePermission } from '@/lib/auth-guard';

export const dynamic = 'force-dynamic';

export default async function TenderersPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  await requirePermission('menu.tenderers');
  const api = await getAuthorizedApiClient();
  const sp = await searchParams;

  const pageSize = Number(sp.pageSize) || 15;
  const cursor = sp.cursor ? Number(sp.cursor) : undefined;
  const search = typeof sp.search === 'string' ? sp.search : undefined;

  let initialData: CursorPagedResult<TendererDto> = {
    items: [],
    nextCursor: null,
    prevCursor: null,
    hasNextPage: false,
    hasPreviousPage: false,
    totalCount: 0
  };
  try {
    initialData = await api.tenderers.getAll({ search, cursor, pageSize }, { cache: 'no-store' });
  } catch (err) {
    console.warn('[TenderersPage] Backend API is currently unreachable. Showing empty tenderers list:', err);
  }

  return (
    <div className="admin-page-container">
      <div>
        <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#1F2937', letterSpacing: '-0.02em' }}>
          e-GP License Accounts
        </h1>
      </div>

      <Suspense fallback={<div style={{ color: '#94a3b8', padding: '2rem' }}>Loading licenses...</div>}>
        <TenderersClientView initialData={initialData} />
      </Suspense>
    </div>
  );
}
