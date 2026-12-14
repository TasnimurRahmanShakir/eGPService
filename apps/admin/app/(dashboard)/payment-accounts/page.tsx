import React, { Suspense } from 'react';
import type { PaymentAccountDto } from '@egp/api-client';
import { PaymentAccountsClientView } from './PaymentAccountsClientView';
import { requirePermission } from '@/lib/auth-guard';
import { getAuthorizedApiClient } from '@/lib/api';

export const dynamic = 'force-dynamic';

export default async function PaymentAccountsPage() {
  await requirePermission('menu.payment_accounts');
  const api = await getAuthorizedApiClient();

  let accounts: PaymentAccountDto[] = [];
  try {
    accounts = await api.paymentAccounts.getAll(false, { cache: 'no-store' });
  } catch (err) {
    console.warn('[PaymentAccountsPage] Backend API is unreachable:', err);
  }

  return (
    <div className="admin-page-container">
      <div style={{ marginBottom: '1rem' }}>
        <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#1F2937', letterSpacing: '-0.02em', margin: 0 }}>
          Bank &amp; MFS Accounts
        </h1>
        <p style={{ fontSize: '0.875rem', color: '#64748B', marginTop: '4px' }}>
          Manage official bank and mobile banking (bKash, Nagad, Rocket) accounts automatically displayed on invoices.
        </p>
      </div>

      <Suspense fallback={<div style={{ color: '#94a3b8', padding: '2rem' }}>Loading payment accounts...</div>}>
        <PaymentAccountsClientView initialAccounts={accounts} />
      </Suspense>
    </div>
  );
}
