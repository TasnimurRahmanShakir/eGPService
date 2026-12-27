import React, { Suspense } from 'react';
import type { TenderDto, TenderClosingIndexDto } from '@egp/api-client';
import { TendersClientView } from './TendersClientView';
import { requirePermission } from '@/lib/auth-guard';
import { getAuthorizedApiClient } from '@/lib/api';

export const dynamic = 'force-dynamic';

const BD_TZ_OFFSET_MINUTES = 360;

export default async function TendersPage() {
  await requirePermission('menu.tenders');
  const api = await getAuthorizedApiClient();

  const bdNow = new Date(Date.now() + BD_TZ_OFFSET_MINUTES * 60 * 1000);
  const todayStr = bdNow.toISOString().split('T')[0];

  // Zero full-pre-fetch: only fetch 30-day lightweight summary (~1.5KB) and today's tenders
  const [closingIndex, initialTenders] = await Promise.all([
    api.tenders.getClosingIndex(30, BD_TZ_OFFSET_MINUTES, { cache: 'no-store' }).catch((err) => {
      console.warn('[TendersPage] Failed to load closing index from backend:', err);
      return [] as TenderClosingIndexDto[];
    }),
    api.tenders.getAll(undefined, todayStr, { cache: 'no-store' }, BD_TZ_OFFSET_MINUTES).then((r) => r.items || []).catch((err) => {
      console.warn('[TendersPage] Backend API is unreachable for date tenders:', err);
      return [] as TenderDto[];
    }),
  ]);

  return (
    <div className="admin-page-container">
      <Suspense fallback={<div style={{ color: '#94a3b8', padding: '2rem' }}>Loading tender matrix...</div>}>
        <TendersClientView
          initialClosingIndex={closingIndex}
          initialTenders={initialTenders}
          defaultDate={todayStr}
        />
      </Suspense>
    </div>
  );
}
