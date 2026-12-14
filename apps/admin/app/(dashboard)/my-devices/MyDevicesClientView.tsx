'use client';

import React, { useState, useTransition } from 'react';
import { Laptop, Smartphone, Tablet, Globe, ShieldCheck, LogOut, KeyRound, CheckCircle2 } from 'lucide-react';
import { Badge, Button, Input } from '@egp/ui';
import type { UserSessionDto } from '@egp/api-client';
import {
  fetchMySessionsAction,
  revokeMySessionAction,
  revokeOtherSessionsAction,
  changeOwnPasswordAction,
} from '@/app/actions/authActions';
import { formatLocalDateTime } from '@/lib/date-utils';
import { toast } from 'sonner';

export function MyDevicesClientView({ initialSessions }: { initialSessions: UserSessionDto[] }) {
  const [sessions, setSessions] = useState<UserSessionDto[]>(initialSessions);
  const [isPending, startTransition] = useTransition();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [revokeOthers, setRevokeOthers] = useState(true);

  const reloadSessions = async () => {
    const fresh = await fetchMySessionsAction();
    setSessions(fresh);
  };

  const handleRevoke = (id: string) => {
    startTransition(async () => {
      const res = await revokeMySessionAction(id);
      if (res.success) {
        toast.success(res.message);
        await reloadSessions();
      } else {
        toast.error(res.message);
      }
    });
  };

  const handleRevokeOthers = () => {
    startTransition(async () => {
      const res = await revokeOtherSessionsAction();
      if (res.success) {
        toast.success(res.message);
        await reloadSessions();
      } else {
        toast.error(res.message);
      }
    });
  };

  const handleChangePassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      toast.error('New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('New password and confirmation do not match.');
      return;
    }

    startTransition(async () => {
      const res = await changeOwnPasswordAction({
        currentPassword,
        newPassword,
        revokeOtherSessions: revokeOthers,
      });
      if (res.success) {
        toast.success(res.message);
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
        await reloadSessions();
      } else {
        toast.error(res.message);
      }
    });
  };

  const getDeviceIcon = (type: string) => {
    if (type === 'Mobile') return <Smartphone size={18} style={{ color: '#0F766E' }} />;
    if (type === 'Tablet') return <Tablet size={18} style={{ color: '#0F766E' }} />;
    return <Laptop size={18} style={{ color: '#0F766E' }} />;
  };

  const otherCount = sessions.filter((s) => !s.isCurrent).length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* Logged-in Devices Card */}
      <div style={{ backgroundColor: '#FFFFFF', borderRadius: '10px', border: '1px solid #E2E8F0', padding: '1.25rem', boxShadow: 'var(--shadow-sm)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1rem' }}>
          <div>
            <h2 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#0F172A', margin: 0 }}>
              Logged-In Devices ({sessions.length})
            </h2>
            <p style={{ fontSize: '0.82rem', color: '#64748B', margin: '0.2rem 0 0' }}>
              Active sessions across your browsers and devices. Revoking a device signs it out immediately.
            </p>
          </div>
          {otherCount > 0 && (
            <Button variant="danger" size="sm" onClick={handleRevokeOthers} disabled={isPending}>
              <LogOut size={14} style={{ marginRight: '6px' }} />
              Sign Out All Other Devices ({otherCount})
            </Button>
          )}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {sessions.length === 0 ? (
            <div style={{ padding: '2rem', textAlign: 'center', color: '#64748B', fontSize: '0.9rem' }}>
              No active sessions found.
            </div>
          ) : (
            sessions.map((s) => (
              <div
                key={s.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '1rem',
                  padding: '0.9rem 1rem',
                  borderRadius: '8px',
                  border: s.isCurrent ? '1px solid #99F6E4' : '1px solid #E2E8F0',
                  backgroundColor: s.isCurrent ? '#F0FDFA' : '#F8FAFC',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.85rem' }}>
                  <div style={{ padding: '8px', borderRadius: '8px', backgroundColor: '#FFFFFF', border: '1px solid #E2E8F0' }}>
                    {getDeviceIcon(s.deviceType)}
                  </div>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                      <span style={{ fontWeight: 700, color: '#0F172A', fontSize: '0.92rem' }}>
                        {s.deviceName || `${s.browser} on ${s.osInfo}`}
                      </span>
                      {s.isCurrent && (
                        <Badge variant="emerald" size="sm">
                          <CheckCircle2 size={11} style={{ marginRight: '3px' }} /> This Device
                        </Badge>
                      )}
                      {s.rememberMe && (
                        <Badge variant="sky" size="sm">Remembered (30d)</Badge>
                      )}
                    </div>
                    <div style={{ fontSize: '0.78rem', color: '#475569', marginTop: '0.25rem', display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                        <Globe size={12} /> IP: <strong style={{ fontFamily: 'monospace' }}>{s.ipAddress}</strong>
                      </span>
                      <span suppressHydrationWarning>
                        Signed in: {formatLocalDateTime(s.loginAtUtc)}
                      </span>
                      <span suppressHydrationWarning>
                        Last active: {formatLocalDateTime(s.lastActivityAtUtc)}
                      </span>
                    </div>
                  </div>
                </div>

                {!s.isCurrent && (
                  <Button variant="secondary" size="sm" onClick={() => handleRevoke(s.id)} disabled={isPending}>
                    <LogOut size={13} style={{ marginRight: '5px' }} />
                    Sign Out Device
                  </Button>
                )}
              </div>
            ))
          )}
        </div>
      </div>

      {/* Change Password Card */}
      <div style={{ backgroundColor: '#FFFFFF', borderRadius: '10px', border: '1px solid #E2E8F0', padding: '1.25rem', boxShadow: 'var(--shadow-sm)', maxWidth: '560px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.9rem' }}>
          <KeyRound size={18} style={{ color: '#0F766E' }} />
          <h2 style={{ fontSize: '1.05rem', fontWeight: 700, color: '#0F172A', margin: 0 }}>
            Change Password
          </h2>
        </div>

        <form onSubmit={handleChangePassword} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          <Input
            label="Current Password"
            type="password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            required
          />
          <Input
            label="New Password (min 6 characters)"
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            required
          />
          <Input
            label="Confirm New Password"
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
          />

          <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.84rem', color: '#334155', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={revokeOthers}
              onChange={(e) => setRevokeOthers(e.target.checked)}
              style={{ width: '16px', height: '16px', accentColor: '#0F766E' }}
            />
            <span>Sign out all other logged-in devices after changing password</span>
          </label>

          <div style={{ marginTop: '0.25rem' }}>
            <Button type="submit" variant="primary" isLoading={isPending}>
              <ShieldCheck size={15} style={{ marginRight: '6px' }} />
              Update Password
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
