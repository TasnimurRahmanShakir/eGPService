'use client';

import React, { useState, useTransition } from 'react';
import { Laptop, Smartphone, Tablet, Globe, LogOut, RefreshCw } from 'lucide-react';
import { Badge, Button, DataTable, type Column } from '@egp/ui';
import type { UserSessionDto } from '@egp/api-client';
import { fetchAllSessionsAction, revokeAnySessionAction } from '@/app/actions/accessControlActions';
import { useAuth } from '@/context/AuthContext';
import { formatLocalDateTime } from '@/lib/date-utils';
import { toast } from 'sonner';

export function DevicesClientView({ initialSessions }: { initialSessions: UserSessionDto[] }) {
  const { can } = useAuth();
  const canRevokeAny = can('action.devices.revoke_any');

  const [sessions, setSessions] = useState<UserSessionDto[]>(initialSessions);
  const [search, setSearch] = useState('');
  const [activeOnly, setActiveOnly] = useState(true);
  const [isPending, startTransition] = useTransition();

  const reload = (nextActiveOnly = activeOnly) => {
    startTransition(async () => {
      const data = await fetchAllSessionsAction({ activeOnly: nextActiveOnly });
      setSessions(data);
    });
  };

  const handleRevoke = (s: UserSessionDto) => {
    startTransition(async () => {
      const res = await revokeAnySessionAction(s.id);
      if (res.success) {
        toast.success(res.message);
        reload();
      } else {
        toast.error(res.message);
      }
    });
  };

  const filtered = sessions.filter((s) => {
    const q = search.toLowerCase().trim();
    if (!q) return true;
    return (
      s.username.toLowerCase().includes(q) ||
      s.fullName.toLowerCase().includes(q) ||
      s.deviceName.toLowerCase().includes(q) ||
      s.ipAddress.toLowerCase().includes(q)
    );
  });

  const columns: Column<UserSessionDto>[] = [
    {
      header: 'User',
      cell: (s) => (
        <div>
          <div style={{ fontWeight: 700, color: '#0F172A' }}>{s.fullName || s.username}</div>
          <div style={{ fontSize: '0.75rem', color: '#64748B', fontFamily: 'monospace' }}>@{s.username}</div>
        </div>
      ),
    },
    {
      header: 'Device & Browser',
      cell: (s) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          {s.deviceType === 'Mobile' ? (
            <Smartphone size={16} style={{ color: '#0F766E' }} />
          ) : s.deviceType === 'Tablet' ? (
            <Tablet size={16} style={{ color: '#0F766E' }} />
          ) : (
            <Laptop size={16} style={{ color: '#0F766E' }} />
          )}
          <div>
            <div style={{ fontWeight: 600, color: '#1E293B', fontSize: '0.84rem' }}>{s.deviceName}</div>
            <div style={{ fontSize: '0.74rem', color: '#64748B' }}>{s.deviceType}</div>
          </div>
        </div>
      ),
    },
    {
      header: 'IP Address',
      cell: (s) => (
        <span style={{ fontFamily: 'monospace', fontSize: '0.8rem', color: '#334155', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
          <Globe size={13} style={{ color: '#64748B' }} />
          {s.ipAddress}
        </span>
      ),
    },
    {
      header: 'Remember Me',
      align: 'center',
      cell: (s) => (
        <Badge variant={s.rememberMe ? 'sky' : 'slate'} size="sm">
          {s.rememberMe ? '30 Days' : 'Session (12h)'}
        </Badge>
      ),
    },
    {
      header: 'Last Active',
      cell: (s) => (
        <div style={{ fontSize: '0.78rem', color: '#475569' }} suppressHydrationWarning>
          <div>{formatLocalDateTime(s.lastActivityAtUtc)}</div>
          <div style={{ fontSize: '0.7rem', color: '#94A3B8' }}>
            Login: {formatLocalDateTime(s.loginAtUtc)}
          </div>
        </div>
      ),
    },
    {
      header: 'Status',
      align: 'center',
      cell: (s) => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', alignItems: 'center' }}>
          <Badge variant={s.isRevoked ? 'rose' : 'emerald'} size="sm">
            {s.isRevoked ? 'Revoked' : 'Active'}
          </Badge>
          {s.isCurrent && <span style={{ fontSize: '0.68rem', color: '#0F766E', fontWeight: 700 }}>Current</span>}
        </div>
      ),
    },
    {
      header: 'Action',
      align: 'right',
      cell: (s) =>
        canRevokeAny && !s.isRevoked ? (
          <Button variant="danger" size="sm" onClick={() => handleRevoke(s)} disabled={isPending}>
            <LogOut size={13} style={{ marginRight: '4px' }} />
            Disconnect
          </Button>
        ) : (
          <span style={{ color: '#94A3B8', fontSize: '0.78rem' }}>—</span>
        ),
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <button
            type="button"
            onClick={() => {
              setActiveOnly(true);
              reload(true);
            }}
            style={{
              padding: '0.4rem 0.9rem',
              borderRadius: '6px',
              border: activeOnly ? '1px solid #0F766E' : '1px solid #CBD5E1',
              backgroundColor: activeOnly ? '#F0FDFA' : '#FFFFFF',
              color: activeOnly ? '#0F766E' : '#475569',
              fontWeight: 600,
              fontSize: '0.82rem',
              cursor: 'pointer',
            }}
          >
            Active Only
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveOnly(false);
              reload(false);
            }}
            style={{
              padding: '0.4rem 0.9rem',
              borderRadius: '6px',
              border: !activeOnly ? '1px solid #0F766E' : '1px solid #CBD5E1',
              backgroundColor: !activeOnly ? '#F0FDFA' : '#FFFFFF',
              color: !activeOnly ? '#0F766E' : '#475569',
              fontWeight: 600,
              fontSize: '0.82rem',
              cursor: 'pointer',
            }}
          >
            Include Revoked / Expired
          </button>
        </div>

        <Button variant="secondary" size="sm" onClick={() => reload()} disabled={isPending}>
          <RefreshCw size={14} style={{ marginRight: '5px' }} />
          Refresh
        </Button>
      </div>

      <DataTable
        data={filtered}
        columns={columns}
        searchPlaceholder="Search by username, device, or IP..."
        searchValue={search}
        onSearchChange={setSearch}
        isLoading={isPending}
        emptyTitle="No device sessions found"
        emptySubtitle="Active login sessions will appear here."
      />
    </div>
  );
}
