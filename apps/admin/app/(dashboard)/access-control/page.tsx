import React from 'react';
import { PortalType } from '@egp/api-client';
import { requirePermission, hasAnyPermission } from '@/lib/auth-guard';
import {
  fetchPermissionCatalogAction,
  fetchRolesAction,
  fetchUsersAction,
} from '@/app/actions/accessControlActions';
import { AccessControlClientView } from './AccessControlClientView';

export const dynamic = 'force-dynamic';

export default async function AccessControlPage() {
  const me = await requirePermission('menu.access_control');

  const [catalog, users, roles] = await Promise.all([
    fetchPermissionCatalogAction(PortalType.AdminPortal),
    hasAnyPermission(me, ['tab.access_control.users', 'action.users.view']) ? fetchUsersAction() : Promise.resolve([]),
    hasAnyPermission(me, ['tab.access_control.roles', 'action.roles.view']) ? fetchRolesAction() : Promise.resolve([]),
  ]);

  return (
    <div className="admin-page-container">
      <div>
        <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#1F2937', letterSpacing: '-0.02em', margin: 0 }}>
          Access Control &amp; Permissions
        </h1>
        <p style={{ fontSize: '0.875rem', color: '#64748B', marginTop: '4px' }}>
          Manage real users, dynamic roles, granular menu/tab/action/visibility permissions, and module data scopes.
        </p>
      </div>

      <AccessControlClientView
        initialUsers={users}
        initialRoles={roles}
        catalog={catalog}
      />
    </div>
  );
}
