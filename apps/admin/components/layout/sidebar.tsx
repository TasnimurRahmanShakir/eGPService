'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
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
} from 'lucide-react';
import { setSidebarCookie } from '../../app/actions/sidebarActions';
import { InstallAppMenuButton } from '@/components/layout/InstallAppMenuButton';
import { logoutAction } from '../../app/actions/authActions';
import type { SessionRole } from '@/lib/auth-crypto';

const NAV_ITEMS = [
  { label: 'Overview', href: '/', icon: LayoutDashboard },
  { label: 'Clients', href: '/clients', icon: Users },
  { label: 'Invoices', href: '/invoices', icon: Receipt },
  { label: 'Cash Collection', href: '/cash-collection', icon: WalletCards },
  { label: 'Tender Sales', href: '/tender-sales', icon: TrendingUp },
  { label: 'Tenders (Excel)', href: '/tenders', icon: FileSpreadsheet },
  { label: 'e-GP Licenses', href: '/tenderers', icon: KeyRound },
  { label: 'Bank & MFS', href: '/payment-accounts', icon: Landmark },
  { label: 'Audit Trail', href: '/audit-logs', icon: History },
];

export interface AdminSidebarProps {
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
  isMobileOpen?: boolean;
  onCloseMobile?: () => void;
  userRole?: SessionRole;
  username?: string;
}

export function AdminSidebar({
  isCollapsed = false,
  onToggleCollapse,
  isMobileOpen = false,
  onCloseMobile,
  userRole = 'SuperAdmin',
  username = 'admin',
}: AdminSidebarProps) {
  const pathname = usePathname();

  // If role is Operator, only permit Clients, Tenders, and e-GP Licenses
  const visibleNavItems = userRole === 'Operator'
    ? NAV_ITEMS.filter((item) => ['/clients', '/tenders', '/tenderers'].includes(item.href))
    : NAV_ITEMS;

  return (
    <aside className={`admin-sidebar ${isCollapsed ? 'collapsed' : ''} ${isMobileOpen ? 'mobile-open' : ''}`}>
      {/* Brand Header */}
      <div className="sidebar-brand-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', overflow: 'hidden' }}>
          <div
            title="eGP Tender BD Enterprise Portal"
            style={{
              width: isCollapsed ? '36px' : '42px',
              height: '36px',
              borderRadius: '8px',
              backgroundColor: '#FFFFFF',
              border: '1px solid #E2E8F0',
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
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span className="brand-subtitle">{username}</span>
              {userRole === 'Operator' && (
                <span style={{ fontSize: '0.65rem', padding: '1px 5px', borderRadius: '4px', backgroundColor: '#FEF3C7', color: '#92400E', fontWeight: 700 }}>
                  OPERATOR
                </span>
              )}
            </div>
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

      {/* Navigation Links */}
      <nav className="sidebar-nav-container">
        <div className="sidebar-nav-label sidebar-text-hide">Main Menu</div>
        {visibleNavItems.map((item) => {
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
      </nav>

      {/* Footer / Install App & Sign Out */}
      <div className="sidebar-footer" style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
        <InstallAppMenuButton onAfterClick={onCloseMobile} />
        {/* Sign Out Button */}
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
  userRole = 'SuperAdmin',
  username = 'admin',
  children,
}: {
  initialCollapsed?: boolean;
  userRole?: SessionRole;
  username?: string;
  children: React.ReactNode;
}) {
  const [isCollapsed, setIsCollapsed] = useState(initialCollapsed);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const pathname = usePathname();

  // Close mobile drawer on route navigation
  useEffect(() => {
    setIsMobileOpen(false);
  }, [pathname]);

  // Lock body scroll when mobile drawer is open
  useEffect(() => {
    if (!isMobileOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isMobileOpen]);

  // Handle escape key to close mobile drawer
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
    // Persist in server cookie
    try {
      await setSidebarCookie(next);
    } catch {
      // Fallback: document.cookie if server action fails
      document.cookie = `egp-sidebar-collapsed=${next}; path=/; max-age=31536000; SameSite=Lax`;
    }
  };

  // If on /login page, render clean login view without admin shell (after all hooks run)
  if (pathname === '/login') {
    return <div className="admin-login-layout">{children}</div>;
  }

  return (
    <div className="admin-shell-layout">
      {/* Mobile Drawer Backdrop */}
      {isMobileOpen && (
        <div
          className="mobile-backdrop"
          onClick={() => setIsMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Responsive Collapsible Sidebar */}
      <AdminSidebar
        isCollapsed={isCollapsed}
        onToggleCollapse={handleToggleCollapse}
        isMobileOpen={isMobileOpen}
        onCloseMobile={() => setIsMobileOpen(false)}
        userRole={userRole}
        username={username}
      />

      {/* Main Content Column */}
      <div className="admin-main-column">
        {/* Mobile Top Navbar (screens < 1024px) */}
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
            <span>Online</span>
          </div>
        </header>

        {/* Scrollable Main Content */}
        <main className="admin-main-scroll-content">
          {children}
        </main>
      </div>
    </div>
  );
}
