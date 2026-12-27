'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Users,
  FileSpreadsheet,
  KeyRound,
  History,
  ShieldCheck,
  ChevronLeft,
  ChevronRight,
  Menu,
  X,
  LogOut,
  WalletCards,
  TrendingUp,
  Receipt,
  Landmark,
  Laptop,
  MonitorSmartphone,
  Search,
} from 'lucide-react';
import type { AuthMeResponse } from '@egp/api-client';
import { setSidebarCookie } from '../../app/actions/sidebarActions';
import { InstallAppMenuButton } from '@/components/layout/InstallAppMenuButton';
import { logoutAction } from '../../app/actions/authActions';

interface NavMenuItem {
  label: string;
  href: string;
  permission: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
}

interface NavMenuGroup {
  groupLabel: string;
  items: NavMenuItem[];
}

// Menu groups are purely for visual organization (no group-level permissions)
const NAV_GROUPS: NavMenuGroup[] = [
  {
    groupLabel: '',
    items: [
      { label: 'Overview', href: '/', permission: 'menu.overview', icon: LayoutDashboard },
    ],
  },
  {
    groupLabel: 'Operations',
    items: [
      { label: 'Clients', href: '/clients', permission: 'menu.clients', icon: Users },
      { label: 'Tenders (Excel)', href: '/tenders', permission: 'menu.tenders', icon: FileSpreadsheet },
      { label: 'Tender Sales', href: '/tender-sales', permission: 'menu.tender_sales', icon: TrendingUp },
      { label: 'e-GP Licenses', href: '/tenderers', permission: 'menu.tenderers', icon: KeyRound },
    ],
  },
  {
    groupLabel: 'Finance & Treasury',
    items: [
      { label: 'Invoices', href: '/invoices', permission: 'menu.invoices', icon: Receipt },
      { label: 'Cash Collection', href: '/cash-collection', permission: 'menu.cash_collection', icon: WalletCards },
      { label: 'Bank & MFS', href: '/payment-accounts', permission: 'menu.payment_accounts', icon: Landmark },
    ],
  },
  {
    groupLabel: 'Security & Governance',
    items: [
      { label: 'Access Control', href: '/access-control', permission: 'menu.access_control', icon: ShieldCheck },
      { label: 'Active Devices', href: '/devices', permission: 'menu.devices', icon: MonitorSmartphone },
      { label: 'Audit Trail', href: '/audit-logs', permission: 'menu.audit_logs', icon: History },
    ],
  },
];

export interface AdminSidebarProps {
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
  isMobileOpen?: boolean;
  onCloseMobile?: () => void;
  auth: AuthMeResponse;
}

export function AdminSidebar({
  isCollapsed = false,
  onToggleCollapse,
  isMobileOpen = false,
  onCloseMobile,
  auth,
}: AdminSidebarProps) {
  const pathname = usePathname();
  const permSet = new Set(auth.permissions || []);

  const visibleGroups = NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) => auth.isSystemAdmin || permSet.has(item.permission)),
  })).filter((group) => group.items.length > 0);

  const primaryRoleLabel = auth.isSystemAdmin
    ? 'SYSTEM ADMIN'
    : (auth.roles?.[0]?.toUpperCase() || 'USER');

  return (
    <aside className={`admin-sidebar ${isCollapsed ? 'collapsed' : ''} ${isMobileOpen ? 'mobile-open' : ''}`}>
      {/* Brand Header */}
      <div className="sidebar-brand-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', overflow: 'hidden' }}>
            <div
              title="eGP Tender BD Enterprise Portal"
              style={{
                width: isCollapsed ? '34px' : '38px',
                height: '34px',
                borderRadius: '8px',
                backgroundColor: '#FFFFFF',
                border: '1px solid #E5E7EB',
                padding: '3px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                overflow: 'hidden',
              }}
            >
              <img
                src="/e-GP Tender BD Identity-20.png"
                alt="eGP Tender BD"
                style={{ width: '100%', height: '100%', objectFit: 'contain' }}
              />
            </div>
            <div className="sidebar-text-hide" style={{ minWidth: 0 }}>
              <h2 className="brand-title">e-GP Tender BD</h2>
            </div>
        </div>

        {/* Mobile close button */}
        {onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            className="sidebar-toggle-btn md:hidden"
            style={{ display: isMobileOpen ? 'flex' : 'none' }}
            aria-label="Close sidebar"
          >
            <X size={16} />
          </button>
        )}

        {/* Desktop Collapse/Expand Toggle button */}
        {onToggleCollapse && (
          <button
            type="button"
            onClick={onToggleCollapse}
            className="sidebar-toggle-btn"
            title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {isCollapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
          </button>
        )}
      </div>

      {/* Grouped Navigation Links */}
      <nav className="sidebar-nav-container">
        {visibleGroups.map((group, idx) => (
          <div
            key={group.groupLabel || `group-${idx}`}
            style={{
              marginBottom: '0.45rem',
              paddingTop: idx > 0 ? '0.45rem' : 0,
              borderTop: idx > 0 ? '1px solid var(--sidebar-border)' : 'none',
            }}
          >
            {group.groupLabel && (
              <div className="sidebar-nav-label sidebar-text-hide">{group.groupLabel}</div>
            )}
            {group.items.map((item) => {
              const isActive = pathname === item.href;
              const Icon = item.icon;

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onCloseMobile}
                  title={isCollapsed ? item.label : undefined}
                  className={`sidebar-nav-link ${isActive ? 'active' : ''}`}
                >
                  <Icon size={19} className="sidebar-nav-icon" />
                  <span className="sidebar-text-hide">{item.label}</span>
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      {/* Footer / My Devices, Install App & Sign Out */}
      <div className="sidebar-footer" style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
        <Link
          href="/my-devices"
          onClick={onCloseMobile}
          title={isCollapsed ? 'My Devices & Security' : undefined}
          className={`sidebar-nav-link ${pathname === '/my-devices' ? 'active' : ''}`}
          style={{ margin: 0 }}
        >
          <Laptop size={17} className="sidebar-nav-icon" />
          <span className="sidebar-text-hide">My Devices &amp; Security</span>
        </Link>

        <InstallAppMenuButton onAfterClick={onCloseMobile} />

        <button
          type="button"
          onClick={() => logoutAction()}
          className="sidebar-signout-btn"
          title={isCollapsed ? 'Sign Out' : undefined}
          aria-label="Sign Out"
        >
          <LogOut size={16} />
          <span className="sidebar-text-hide">Sign Out</span>
        </button>
      </div>
    </aside>
  );
}

export function AdminLayoutWrapper({
  initialCollapsed = false,
  auth,
  children,
}: {
  initialCollapsed?: boolean;
  auth: AuthMeResponse;
  children: React.ReactNode;
}) {
  const [isCollapsed, setIsCollapsed] = useState(initialCollapsed);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [quickJumpOpen, setQuickJumpOpen] = useState(false);
  const [quickJumpQuery, setQuickJumpQuery] = useState('');
  const pathname = usePathname();
  const router = useRouter();
  const permSet = new Set(auth.permissions || []);
  const canNav = (perm: string) => auth.isSystemAdmin || permSet.has(perm);

  const quickNavItems = useMemo(
    () =>
      NAV_GROUPS.flatMap((g) => g.items).filter(
        (item) => auth.isSystemAdmin || permSet.has(item.permission)
      ),
    [auth.isSystemAdmin, auth.permissions]
  );

  const filteredQuickItems = useMemo(() => {
    const q = quickJumpQuery.toLowerCase().trim();
    if (!q) return quickNavItems;
    return quickNavItems.filter((i) => i.label.toLowerCase().includes(q) || i.href.toLowerCase().includes(q));
  }, [quickNavItems, quickJumpQuery]);

  const primaryRoleLabel = auth.isSystemAdmin
    ? 'SYSTEM ADMIN'
    : (auth.roles?.[0]?.toUpperCase() || 'USER');

  useEffect(() => {
    setIsMobileOpen(false);
    setQuickJumpOpen(false);
    setQuickJumpQuery('');
  }, [pathname]);

  useEffect(() => {
    const handleGlobalShortcut = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setQuickJumpOpen((prev) => !prev);
      }
      if (e.key === 'Escape') {
        setIsMobileOpen(false);
        setQuickJumpOpen(false);
      }
    };
    window.addEventListener('keydown', handleGlobalShortcut);
    return () => window.removeEventListener('keydown', handleGlobalShortcut);
  }, []);

  useEffect(() => {
    if (!isMobileOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isMobileOpen]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsMobileOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleToggleCollapse = async () => {
    const next = !isCollapsed;
    setIsCollapsed(next);
    try {
      await setSidebarCookie(next);
    } catch {
      document.cookie = `egp-sidebar-collapsed=${next}; path=/; max-age=31536000; SameSite=Lax`;
    }
  };

  if (pathname === '/login') {
    return <div className="admin-login-layout">{children}</div>;
  }

  return (
    <div className="admin-shell-layout">
      {isMobileOpen && (
        <div
          className="mobile-backdrop"
          onClick={() => setIsMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      <AdminSidebar
        isCollapsed={isCollapsed}
        onToggleCollapse={handleToggleCollapse}
        isMobileOpen={isMobileOpen}
        onCloseMobile={() => setIsMobileOpen(false)}
        auth={auth}
      />

      <div className="admin-main-column">
        <header className="admin-desktop-topbar">
          <div style={{ position: 'relative', flex: '0 1 360px', minWidth: '220px' }}>
            <button
              type="button"
              onClick={() => setQuickJumpOpen((prev) => !prev)}
              style={{
                width: '100%',
                height: '36px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '0.5rem',
                padding: '0 0.75rem',
                borderRadius: '8px',
                border: '1px solid #E5E7EB',
                backgroundColor: '#F9FAFB',
                color: '#6B7280',
                fontSize: '0.82rem',
                cursor: 'pointer',
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
                <Search size={14} />
                <span>Quick jump to module...</span>
              </span>
              <kbd
                style={{
                  fontSize: '0.68rem',
                  fontFamily: 'var(--font-mono)',
                  backgroundColor: '#FFFFFF',
                  border: '1px solid #E5E7EB',
                  borderRadius: '4px',
                  padding: '1px 5px',
                  color: '#6B7280',
                }}
              >
                ⌘K
              </kbd>
            </button>

            {quickJumpOpen && (
              <div
                style={{
                  position: 'absolute',
                  top: 'calc(100% + 6px)',
                  left: 0,
                  width: '100%',
                  backgroundColor: '#FFFFFF',
                  border: '1px solid #E5E7EB',
                  borderRadius: '10px',
                  boxShadow: '0 12px 28px rgba(15, 23, 42, 0.12)',
                  zIndex: 80,
                  overflow: 'hidden',
                }}
              >
                <div style={{ padding: '0.5rem', borderBottom: '1px solid #F3F4F6' }}>
                  <input
                    type="text"
                    autoFocus
                    value={quickJumpQuery}
                    onChange={(e) => setQuickJumpQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && filteredQuickItems[0]) {
                        router.push(filteredQuickItems[0].href);
                        setQuickJumpOpen(false);
                      }
                    }}
                    placeholder="Type module name..."
                    style={{
                      width: '100%',
                      padding: '0.4rem 0.6rem',
                      fontSize: '0.82rem',
                      border: '1px solid #E5E7EB',
                      borderRadius: '6px',
                      outline: 'none',
                    }}
                  />
                </div>
                <div style={{ maxHeight: '240px', overflowY: 'auto', padding: '0.35rem' }}>
                  {filteredQuickItems.map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.href}
                        type="button"
                        onClick={() => {
                          router.push(item.href);
                          setQuickJumpOpen(false);
                        }}
                        style={{
                          width: '100%',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.55rem',
                          padding: '0.45rem 0.6rem',
                          borderRadius: '6px',
                          border: 'none',
                          background: pathname === item.href ? '#F3F4F6' : 'transparent',
                          color: '#111827',
                          fontSize: '0.82rem',
                          fontWeight: pathname === item.href ? 600 : 500,
                          cursor: 'pointer',
                          textAlign: 'left',
                        }}
                      >
                        <span style={{ color: '#0F766E', display: 'inline-flex' }}>
                          <Icon size={15} />
                        </span>
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                  {filteredQuickItems.length === 0 && (
                    <div style={{ padding: '0.75rem', fontSize: '0.8rem', color: '#6B7280', textAlign: 'center' }}>
                      No matching module
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.45rem',
                padding: '0.28rem 0.65rem',
                borderRadius: '8px',
                backgroundColor: '#F9FAFB',
                border: '1px solid #E5E7EB',
              }}
              title={`${auth.fullName} (@${auth.username})`}
            >
              <span style={{ width: '7px', height: '7px', borderRadius: '50%', backgroundColor: '#10B981', flexShrink: 0 }} />
              <span style={{ fontSize: '0.8rem', fontWeight: 600, color: '#111827' }}>{auth.fullName}</span>
              <span
                style={{
                  fontSize: '0.62rem',
                  fontWeight: 700,
                  padding: '1px 5px',
                  borderRadius: '4px',
                  backgroundColor: auth.isSystemAdmin ? '#ECFDF5' : '#EFF6FF',
                  color: auth.isSystemAdmin ? '#065F46' : '#1D4ED8',
                }}
              >
                {primaryRoleLabel}
              </span>
            </div>
          </div>
        </header>

        <header className="mobile-top-bar">
          <button
            type="button"
            onClick={() => setIsMobileOpen(true)}
            className="mobile-hamburger-btn"
            aria-label="Open navigation menu"
          >
            <Menu size={20} />
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <div
              style={{
                width: '32px',
                height: '28px',
                borderRadius: '6px',
                backgroundColor: '#FFFFFF',
                border: '1px solid #E2E8F0',
                padding: '2px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                overflow: 'hidden',
              }}
            >
              <img
                src="/e-GP Tender BD Identity-20.png"
                alt="eGP Tender BD"
                style={{ width: '100%', height: '100%', objectFit: 'contain' }}
              />
            </div>
            <span style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-headline)' }}>
              e-GP Tender BD
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.7rem', color: 'var(--success, #047857)', backgroundColor: 'var(--success-bg, #ECFDF5)', padding: '3px 8px', borderRadius: '12px', border: '1px solid var(--success-border, #A7F3D0)' }}>
            <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: 'var(--success, #047857)' }} />
            <span>{auth.username}</span>
          </div>
        </header>

        <main className="admin-main-scroll-content">
          {children}
        </main>
      </div>
    </div>
  );
}
