'use client';

import React from 'react';
import { DataTable, MoneyDisplay, type Column } from '@egp/ui';
import type { TenderDto } from '@egp/api-client';

export function RecentTendersTable({ tenders }: { tenders: TenderDto[] }) {
  const columns: Column<TenderDto>[] = [
    {
      header: 'Tender ID',
      accessorKey: 'tenderId',
      cell: (t) => (
        <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, color: '#0F766E' }}>
          {t.tenderId}
        </span>
      ),
    },
    {
      header: 'Client',
      cell: (t) => {
        const names =
          t.clients
            ?.map((c) => c.clientName)
            .filter(Boolean)
            .join(', ') ||
          t.clientName ||
          '—';
        return <span style={{ color: '#111827', fontWeight: 600 }}>{names}</span>;
      },
    },
    {
      header: 'Department',
      accessorKey: 'department',
    },
    {
      header: 'Charge (৳)',
      align: 'right',
      cell: (t) => <MoneyDisplay amount={t.totalChargeAmount || t.chargeAmount} size="sm" />,
    },
  ];

  return (
    <DataTable
      data={tenders}
      columns={columns}
      emptyTitle="No recent tenders"
      emptySubtitle="Create a tender in the Excel Matrix view to start tracking submissions."
    />
  );
}
