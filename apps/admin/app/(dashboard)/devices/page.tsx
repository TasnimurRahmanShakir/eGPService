import React from 'react';
import { requirePermission } from '@/lib/auth-guard';
import { fetchAllSessionsAction } from '@/app/actions/accessControlActions';
import { DevicesClientView } from './DevicesClientView';

export const dynamic = 'force-dynamic';

export default async function DevicesPage() {
  await requirePermission('menu.devices');
  const sessions = await fetchAllSessionsAction({ activeOnly: true });

  return (
    <div className="admin-page-container">
      <div>
        <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#1F2937', letterSpacing: '-0.02em', margin: 0 }}>
          Active Devices Monitor
        </h1>
        <p style={{ fontSize: '0.875rem', color: '#64748B', marginTop: '4px' }}>
          Monitor logged-in devices across all users and remotely disconnect any session.
        </p>
      </div>

      <DevicesClientView initialSessions={sessions} />
    </div>
  );
}
