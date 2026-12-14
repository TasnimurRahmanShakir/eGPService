import React from 'react';
import { requireAuth } from '@/lib/auth-guard';
import { fetchMySessionsAction } from '@/app/actions/authActions';
import { MyDevicesClientView } from './MyDevicesClientView';

export const dynamic = 'force-dynamic';

export default async function MyDevicesPage() {
  await requireAuth();
  const sessions = await fetchMySessionsAction();

  return (
    <div className="admin-page-container">
      <div>
        <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#1F2937', letterSpacing: '-0.02em', margin: 0 }}>
          My Devices &amp; Account Security
        </h1>
        <p style={{ fontSize: '0.875rem', color: '#64748B', marginTop: '4px' }}>
          Manage your active browser sessions and update your account password.
        </p>
      </div>

      <MyDevicesClientView initialSessions={sessions} />
    </div>
  );
}
