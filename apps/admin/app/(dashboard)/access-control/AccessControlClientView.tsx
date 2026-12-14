'use client';

import React, { useState, useTransition, useMemo } from 'react';
import {
  Users,
  ShieldCheck,
  Plus,
  Pencil,
  Trash2,
  KeyRound,
  Sliders,
  Database,
  CheckCircle2,
  XCircle,
  Eye,
  Search,
  Info,
} from 'lucide-react';
import { Badge, Button, DataTable, Input, Modal, type Column } from '@egp/ui';
import {
  DataScopeType,
  PermissionCategory,
  PermissionOverrideEffect,
  PortalType,
  type PermissionCatalogResponse,
  type PermissionItemDto,
  type RoleDataScopeDto,
  type RoleDto,
  type UserDto,
  type UserPermissionOverrideDto,
} from '@egp/api-client';
import {
  createRoleAction,
  createUserAction,
  deleteRoleAction,
  fetchRolesAction,
  fetchUsersAction,
  resetUserPasswordAction,
  toggleUserStatusAction,
  updateRoleAction,
  updateUserAction,
  updateUserPermissionsAction,
  updateUserScopesAction,
} from '@/app/actions/accessControlActions';
import { useAuth } from '@/context/AuthContext';
import { formatLocalDateTime } from '@/lib/date-utils';
import { toast } from 'sonner';

interface AccessControlClientViewProps {
  initialUsers: UserDto[];
  initialRoles: RoleDto[];
  catalog: PermissionCatalogResponse;
}

const CATEGORY_LABELS: Record<PermissionCategory, string> = {
  [PermissionCategory.Menu]: 'Menus (Sidebar)',
  [PermissionCategory.Tab]: 'Tabs & Sections',
  [PermissionCategory.Action]: 'Actions & Operations',
  [PermissionCategory.DataVisibility]: 'Specific Data Visibility',
};

const SCOPE_LABELS: Partial<Record<DataScopeType, string>> = {
  [DataScopeType.All]: 'All Records',
  [DataScopeType.OwnOnly]: 'Own Created Only',
};

export function AccessControlClientView({
  initialUsers,
  initialRoles,
  catalog,
}: AccessControlClientViewProps) {
  const { can, isSystemAdmin } = useAuth();
  const canUsersTab = can('tab.access_control.users') || can('action.users.view');
  const canRolesTab = can('tab.access_control.roles') || can('action.roles.view');

  const [activeTab, setActiveTab] = useState<'users' | 'roles'>(canUsersTab ? 'users' : 'roles');
  const [users, setUsers] = useState<UserDto[]>(initialUsers);
  const [roles, setRoles] = useState<RoleDto[]>(initialRoles);
  const [search, setSearch] = useState('');
  const [roleSearch, setRoleSearch] = useState('');
  const [isPending, startTransition] = useTransition();

  // User Create/Edit Modal
  const [userModalOpen, setUserModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserDto | null>(null);
  const [uUsername, setUUsername] = useState('');
  const [uPassword, setUPassword] = useState('');
  const [uFullName, setUFullName] = useState('');
  const [uEmail, setUEmail] = useState('');
  const [uPhone, setUPhone] = useState('');
  const [uIsSysAdmin, setUIsSysAdmin] = useState(false);
  const [uMustChangePwd, setUMustChangePwd] = useState(false);
  const [uRoleIds, setURoleIds] = useState<number[]>([]);

  // Reset Password Modal
  const [resetPwdUser, setResetPwdUser] = useState<UserDto | null>(null);
  const [resetPwdValue, setResetPwdValue] = useState('');
  const [resetPwdMustChange, setResetPwdMustChange] = useState(true);

  // User Permission Overrides Modal
  const [overrideUser, setOverrideUser] = useState<UserDto | null>(null);
  const [overrideMap, setOverrideMap] = useState<Record<string, PermissionOverrideEffect | 'inherit'>>({});
  const [overrideSearch, setOverrideSearch] = useState('');

  // Effective Permissions Inspector Modal
  const [inspectUser, setInspectUser] = useState<UserDto | null>(null);

  // User Scopes Modal
  const [scopeUser, setScopeUser] = useState<UserDto | null>(null);
  const [userScopeMap, setUserScopeMap] = useState<Record<string, { enabled: boolean; scopeType: DataScopeType; maxHistoryDays: string }>>({});

  // Role Create/Edit Modal
  const [roleModalOpen, setRoleModalOpen] = useState(false);
  const [editingRole, setEditingRole] = useState<RoleDto | null>(null);
  const [rName, setRName] = useState('');
  const [rDescription, setRDescription] = useState('');
  const [rIsActive, setRIsActive] = useState(true);
  const [rPermissions, setRPermissions] = useState<Set<string>>(new Set());
  const [rScopes, setRScopes] = useState<Record<string, { scopeType: DataScopeType; maxHistoryDays: string }>>({});
  const [rolePermSearch, setRolePermSearch] = useState('');
  const [roleModalTab, setRoleModalTab] = useState<'all' | PermissionCategory | 'scopes'>('all');

  // Delegation ceiling: non-SystemAdmins can only delegate permissions they themselves hold
  const assignablePermissions = useMemo(
    () => (isSystemAdmin ? catalog.permissions : catalog.permissions.filter((p) => can(p.key))),
    [catalog.permissions, isSystemAdmin, can]
  );

  const assignableRoles = useMemo(
    () =>
      roles.filter(
        (r) =>
          !r.isSystemAdmin &&
          r.isActive &&
          (isSystemAdmin || r.permissionKeys.every((k) => can(k)))
      ),
    [roles, isSystemAdmin, can]
  );

  const canManageRole = (r: RoleDto) =>
    isSystemAdmin || (!r.isSystemRole && r.permissionKeys.every((k) => can(k)));

  const canManageUser = (u: UserDto) => isSystemAdmin || !u.isSystemAdmin;

  const groupedPermissions = useMemo(() => {
    const q = rolePermSearch.toLowerCase().trim();
    const groups: Record<PermissionCategory, Record<string, PermissionItemDto[]>> = {
      [PermissionCategory.Menu]: {},
      [PermissionCategory.Tab]: {},
      [PermissionCategory.Action]: {},
      [PermissionCategory.DataVisibility]: {},
    };
    for (const p of assignablePermissions) {
      if (
        q &&
        !p.displayName.toLowerCase().includes(q) &&
        !p.key.toLowerCase().includes(q) &&
        !p.module.toLowerCase().includes(q) &&
        !p.description.toLowerCase().includes(q)
      ) {
        continue;
      }
      const cat = groups[p.category] || (groups[p.category] = {});
      const modKey = p.category === PermissionCategory.Menu && p.menuGroup ? `${p.menuGroup} (${p.module})` : p.module;
      if (!cat[modKey]) cat[modKey] = [];
      cat[modKey].push(p);
    }
    return groups;
  }, [assignablePermissions, rolePermSearch]);

  const groupedOverridePermissions = useMemo(() => {
    const q = overrideSearch.toLowerCase().trim();
    const groups: Record<PermissionCategory, Record<string, PermissionItemDto[]>> = {
      [PermissionCategory.Menu]: {},
      [PermissionCategory.Tab]: {},
      [PermissionCategory.Action]: {},
      [PermissionCategory.DataVisibility]: {},
    };
    for (const p of assignablePermissions) {
      if (
        q &&
        !p.displayName.toLowerCase().includes(q) &&
        !p.key.toLowerCase().includes(q) &&
        !p.module.toLowerCase().includes(q)
      ) {
        continue;
      }
      const cat = groups[p.category] || (groups[p.category] = {});
      if (!cat[p.module]) cat[p.module] = [];
      cat[p.module].push(p);
    }
    return groups;
  }, [assignablePermissions, overrideSearch]);

  const getUserInheritedRolePermissions = (u: UserDto | null): Set<string> => {
    const set = new Set<string>();
    if (!u) return set;
    for (const ur of u.roles) {
      const role = roles.find((r) => r.id === ur.roleId);
      if (role && role.isActive) {
        for (const k of role.permissionKeys) set.add(k);
      }
    }
    return set;
  };

  const getUserEffectivePermissions = (u: UserDto): Set<string> => {
    if (u.isSystemAdmin) {
      return new Set(catalog.permissions.map((p) => p.key));
    }
    const effective = getUserInheritedRolePermissions(u);
    for (const ov of u.permissionOverrides) {
      if (ov.effect === PermissionOverrideEffect.Grant) {
        effective.add(ov.permissionKey);
      } else if (ov.effect === PermissionOverrideEffect.Deny) {
        effective.delete(ov.permissionKey);
      }
    }
    return effective;
  };

  const reloadAll = async () => {
    const [freshUsers, freshRoles] = await Promise.all([
      canUsersTab ? fetchUsersAction() : Promise.resolve([]),
      canRolesTab ? fetchRolesAction() : Promise.resolve([]),
    ]);
    setUsers(freshUsers);
    setRoles(freshRoles);
  };

  const openCreateUser = () => {
    setEditingUser(null);
    setUUsername('');
    setUPassword('');
    setUFullName('');
    setUEmail('');
    setUPhone('');
    setUIsSysAdmin(false);
    setUMustChangePwd(true);
    setURoleIds([]);
    setUserModalOpen(true);
  };

  const openEditUser = (u: UserDto) => {
    setEditingUser(u);
    setUUsername(u.username);
    setUPassword('');
    setUFullName(u.fullName);
    setUEmail(u.email || '');
    setUPhone(u.phone || '');
    setUIsSysAdmin(u.isSystemAdmin);
    setUMustChangePwd(u.mustChangePassword);
    setURoleIds(u.roles.map((r) => r.roleId));
    setUserModalOpen(true);
  };

  const handleSaveUser = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      const res = editingUser
        ? await updateUserAction(editingUser.id, {
            fullName: uFullName.trim(),
            email: uEmail.trim() || undefined,
            phone: uPhone.trim() || undefined,
            isSystemAdmin: uIsSysAdmin,
            roleIds: uRoleIds,
          })
        : await createUserAction({
            username: uUsername.trim(),
            password: uPassword,
            fullName: uFullName.trim() || uUsername.trim(),
            email: uEmail.trim() || undefined,
            phone: uPhone.trim() || undefined,
            targetPortal: PortalType.AdminPortal,
            isSystemAdmin: uIsSysAdmin,
            mustChangePassword: uMustChangePwd,
            isActive: true,
            roleIds: uRoleIds,
          });

      if (res.success) {
        toast.success(res.message);
        setUserModalOpen(false);
        await reloadAll();
      } else {
        toast.error(res.message);
      }
    });
  };

  const handleToggleUserStatus = (u: UserDto) => {
    startTransition(async () => {
      const res = await toggleUserStatusAction(u.id, !u.isActive);
      if (res.success) {
        toast.success(res.message);
        await reloadAll();
      } else {
        toast.error(res.message);
      }
    });
  };

  const handleResetPassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetPwdUser) return;
    startTransition(async () => {
      const res = await resetUserPasswordAction(resetPwdUser.id, resetPwdValue, resetPwdMustChange);
      if (res.success) {
        toast.success(res.message);
        setResetPwdUser(null);
        setResetPwdValue('');
        setResetPwdMustChange(true);
        await reloadAll();
      } else {
        toast.error(res.message);
      }
    });
  };

  const openOverridesModal = (u: UserDto) => {
    setOverrideUser(u);
    setOverrideSearch('');
    const map: Record<string, PermissionOverrideEffect | 'inherit'> = {};
    for (const p of catalog.permissions) {
      map[p.key] = 'inherit';
    }
    for (const ov of u.permissionOverrides) {
      map[ov.permissionKey] = ov.effect;
    }
    setOverrideMap(map);
  };

  const handleSaveOverrides = () => {
    if (!overrideUser) return;
    const overrides: UserPermissionOverrideDto[] = Object.entries(overrideMap)
      .filter(([, eff]) => eff !== 'inherit')
      .map(([permissionKey, eff]) => ({
        permissionKey,
        effect: eff as PermissionOverrideEffect,
      }));

    startTransition(async () => {
      const res = await updateUserPermissionsAction(overrideUser.id, overrides);
      if (res.success) {
        toast.success(res.message);
        setOverrideUser(null);
        await reloadAll();
      } else {
        toast.error(res.message);
      }
    });
  };

  const openUserScopesModal = (u: UserDto) => {
    setScopeUser(u);
    const map: Record<string, { enabled: boolean; scopeType: DataScopeType; maxHistoryDays: string }> = {};
    for (const mod of catalog.scopedModules) {
      const existing = u.dataScopes.find((s) => s.moduleName === mod);
      map[mod] = {
        enabled: !!existing,
        scopeType: existing?.scopeType ?? DataScopeType.All,
        maxHistoryDays: existing?.maxHistoryDays ? String(existing.maxHistoryDays) : '',
      };
    }
    setUserScopeMap(map);
  };

  const handleSaveUserScopes = () => {
    if (!scopeUser) return;
    const scopes: RoleDataScopeDto[] = Object.entries(userScopeMap)
      .filter(([, val]) => val.enabled)
      .map(([moduleName, val]) => ({
        moduleName,
        scopeType: val.scopeType,
        maxHistoryDays: val.maxHistoryDays ? Number(val.maxHistoryDays) : null,
      }));

    startTransition(async () => {
      const res = await updateUserScopesAction(scopeUser.id, scopes);
      if (res.success) {
        toast.success(res.message);
        setScopeUser(null);
        await reloadAll();
      } else {
        toast.error(res.message);
      }
    });
  };

  const openCreateRole = () => {
    setEditingRole(null);
    setRName('');
    setRDescription('');
    setRIsActive(true);
    setRolePermSearch('');
    setRoleModalTab('all');
    setRPermissions(new Set());
    const initScopes: Record<string, { scopeType: DataScopeType; maxHistoryDays: string }> = {};
    for (const mod of catalog.scopedModules) {
      initScopes[mod] = { scopeType: DataScopeType.All, maxHistoryDays: '' };
    }
    setRScopes(initScopes);
    setRoleModalOpen(true);
  };

  const openEditRole = (r: RoleDto) => {
    setEditingRole(r);
    setRName(r.name);
    setRDescription(r.description);
    setRIsActive(r.isActive);
    setRolePermSearch('');
    setRoleModalTab('all');
    setRPermissions(new Set(r.permissionKeys));
    const initScopes: Record<string, { scopeType: DataScopeType; maxHistoryDays: string }> = {};
    for (const mod of catalog.scopedModules) {
      const found = r.dataScopes.find((ds) => ds.moduleName === mod);
      initScopes[mod] = {
        scopeType: found?.scopeType ?? DataScopeType.All,
        maxHistoryDays: found?.maxHistoryDays ? String(found.maxHistoryDays) : '',
      };
    }
    setRScopes(initScopes);
    setRoleModalOpen(true);
  };

  const handleSaveRole = (e: React.FormEvent) => {
    e.preventDefault();
    const dataScopes: RoleDataScopeDto[] = Object.entries(rScopes).map(([moduleName, val]) => ({
      moduleName,
      scopeType: val.scopeType,
      maxHistoryDays: val.maxHistoryDays ? Number(val.maxHistoryDays) : null,
    }));

    const payload = {
      name: rName.trim(),
      description: rDescription.trim(),
      targetPortal: PortalType.AdminPortal,
      isActive: rIsActive,
      permissionKeys: Array.from(rPermissions),
      dataScopes,
    };

    startTransition(async () => {
      const res = editingRole
        ? await updateRoleAction(editingRole.id, payload)
        : await createRoleAction(payload);
      if (res.success) {
        toast.success(res.message);
        setRoleModalOpen(false);
        await reloadAll();
      } else {
        toast.error(res.message);
      }
    });
  };

  const handleDeleteRole = (r: RoleDto) => {
    if (!window.confirm(`Delete role "${r.name}"?`)) return;
    startTransition(async () => {
      const res = await deleteRoleAction(r.id);
      if (res.success) {
        toast.success(res.message);
        await reloadAll();
      } else {
        toast.error(res.message);
      }
    });
  };

  const toggleRolePermission = (key: string) => {
    setRPermissions((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const filteredUsers = users.filter((u) => {
    const q = search.toLowerCase().trim();
    if (!q) return true;
    return (
      u.username.toLowerCase().includes(q) ||
      u.fullName.toLowerCase().includes(q) ||
      (u.email || '').toLowerCase().includes(q)
    );
  });

  const filteredRoles = roles.filter((r) => {
    const q = roleSearch.toLowerCase().trim();
    if (!q) return true;
    return (
      r.name.toLowerCase().includes(q) ||
      (r.description || '').toLowerCase().includes(q)
    );
  });

  const userColumns: Column<UserDto>[] = [
    {
      header: 'User',
      cell: (u) => (
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
            <span style={{ fontWeight: 700, color: '#0F172A' }}>{u.fullName}</span>
            {u.isSystemAdmin && <Badge variant="emerald" size="sm">System Admin</Badge>}
          </div>
          <div style={{ fontSize: '0.76rem', color: '#64748B', fontFamily: 'monospace' }}>
            @{u.username} {u.email ? `• ${u.email}` : ''}
          </div>
        </div>
      ),
    },
    {
      header: 'Roles',
      cell: (u) => (
        <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
          {u.roles.length === 0 ? (
            <span style={{ color: '#94A3B8', fontSize: '0.8rem' }}>No role</span>
          ) : (
            u.roles.map((r) => (
              <Badge key={r.roleId} variant="sky" size="sm">{r.roleName}</Badge>
            ))
          )}
          {u.permissionOverrides.length > 0 && (
            <Badge variant="amber" size="sm">+{u.permissionOverrides.length} overrides</Badge>
          )}
        </div>
      ),
    },
    {
      header: 'Status',
      align: 'center',
      cell: (u) => {
        const allowed = can('action.users.toggle_status') && canManageUser(u);
        return (
          <button
            type="button"
            onClick={() => allowed && handleToggleUserStatus(u)}
            disabled={!allowed || isPending}
            style={{
              background: 'none',
              border: 'none',
              cursor: allowed ? 'pointer' : 'default',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              fontWeight: 600,
              fontSize: '0.8rem',
              color: u.isActive ? '#059669' : '#BE123C',
            }}
          >
            {u.isActive ? <CheckCircle2 size={15} /> : <XCircle size={15} />}
            {u.isActive ? 'Active' : 'Inactive'}
          </button>
        );
      },
    },
    {
      header: 'Devices / Last Login',
      cell: (u) => (
        <div style={{ fontSize: '0.78rem', color: '#475569' }} suppressHydrationWarning>
          <div><strong>{u.activeSessionsCount}</strong> active device(s)</div>
          <div style={{ fontSize: '0.72rem', color: '#94A3B8' }}>
            {u.lastLoginAtUtc ? formatLocalDateTime(u.lastLoginAtUtc) : 'Never logged in'}
          </div>
        </div>
      ),
    },
    {
      header: 'Actions',
      align: 'right',
      cell: (u) => (
        <div style={{ display: 'inline-flex', gap: '4px', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
          <Button size="sm" variant="ghost" onClick={() => setInspectUser(u)} title="Inspect Effective Permissions">
            <Eye size={14} />
          </Button>
          {can('action.users.edit') && canManageUser(u) && (
            <Button size="sm" variant="ghost" onClick={() => openEditUser(u)} title="Edit User & Roles">
              <Pencil size={14} />
            </Button>
          )}
          {can('action.users.manage_permissions') && !u.isSystemAdmin && (
            <Button size="sm" variant="ghost" onClick={() => openOverridesModal(u)} title="User Permission Overrides">
              <Sliders size={14} />
            </Button>
          )}
          {can('action.users.manage_scopes') && !u.isSystemAdmin && (
            <Button size="sm" variant="ghost" onClick={() => openUserScopesModal(u)} title="User Data Scopes">
              <Database size={14} />
            </Button>
          )}
          {can('action.users.reset_password') && canManageUser(u) && (
            <Button size="sm" variant="ghost" onClick={() => { setResetPwdUser(u); setResetPwdValue(''); setResetPwdMustChange(true); }} title="Reset Password">
              <KeyRound size={14} />
            </Button>
          )}
        </div>
      ),
    },
  ];

  const roleColumns: Column<RoleDto>[] = [
    {
      header: 'Role Name',
      cell: (r) => (
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
            <span style={{ fontWeight: 700, color: '#0F172A' }}>{r.name}</span>
            {r.isSystemRole && <Badge variant="emerald" size="sm">Protected</Badge>}
          </div>
          <div style={{ fontSize: '0.76rem', color: '#64748B' }}>{r.description || '—'}</div>
        </div>
      ),
    },
    {
      header: 'Permissions',
      align: 'center',
      cell: (r) => (
        <Badge variant="sky" size="sm">
          {r.isSystemAdmin ? 'All (Unrestricted)' : `${r.permissionKeys.length} permissions`}
        </Badge>
      ),
    },
    {
      header: 'Status',
      align: 'center',
      cell: (r) => (
        <Badge variant={r.isActive ? 'emerald' : 'rose'} size="sm">
          {r.isActive ? 'Active' : 'Inactive'}
        </Badge>
      ),
    },
    {
      header: 'Users',
      align: 'center',
      cell: (r) => <span style={{ fontWeight: 700, color: '#334155' }}>{r.userCount}</span>,
    },
    {
      header: 'Actions',
      align: 'right',
      cell: (r) => (
        <div style={{ display: 'inline-flex', gap: '6px' }}>
          {!r.isSystemRole && can('action.roles.edit') && canManageRole(r) && (
            <Button size="sm" variant="secondary" onClick={() => openEditRole(r)}>
              <Pencil size={13} style={{ marginRight: '4px' }} /> Configure
            </Button>
          )}
          {!r.isSystemRole && can('action.roles.delete') && canManageRole(r) && (
            <Button size="sm" variant="danger" onClick={() => handleDeleteRole(r)} disabled={r.userCount > 0 || isPending}>
              <Trash2 size={13} />
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      {/* Tabs */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          {canUsersTab && (
            <button
              type="button"
              onClick={() => setActiveTab('users')}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.45rem',
                padding: '0.55rem 1.1rem',
                borderRadius: '8px',
                border: activeTab === 'users' ? '1px solid #0F766E' : '1px solid #CBD5E1',
                backgroundColor: activeTab === 'users' ? '#0F766E' : '#FFFFFF',
                color: activeTab === 'users' ? '#FFFFFF' : '#334155',
                fontWeight: 600,
                fontSize: '0.875rem',
                cursor: 'pointer',
              }}
            >
              <Users size={15} /> Users ({users.length})
            </button>
          )}
          {canRolesTab && (
            <button
              type="button"
              onClick={() => setActiveTab('roles')}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.45rem',
                padding: '0.55rem 1.1rem',
                borderRadius: '8px',
                border: activeTab === 'roles' ? '1px solid #0F766E' : '1px solid #CBD5E1',
                backgroundColor: activeTab === 'roles' ? '#0F766E' : '#FFFFFF',
                color: activeTab === 'roles' ? '#FFFFFF' : '#334155',
                fontWeight: 600,
                fontSize: '0.875rem',
                cursor: 'pointer',
              }}
            >
              <ShieldCheck size={15} /> Dynamic Roles &amp; Permissions ({roles.length})
            </button>
          )}
        </div>

        <div>
          {activeTab === 'users' && can('action.users.create') && (
            <Button variant="primary" icon={<Plus size={16} />} onClick={openCreateUser}>
              Add User
            </Button>
          )}
          {activeTab === 'roles' && can('action.roles.create') && (
            <Button variant="primary" icon={<Plus size={16} />} onClick={openCreateRole}>
              Create Dynamic Role
            </Button>
          )}
        </div>
      </div>

      {/* Delegation Ceiling Notice for non-System Admins */}
      {!isSystemAdmin && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.6rem',
            padding: '0.65rem 0.9rem',
            borderRadius: '8px',
            backgroundColor: '#EFF6FF',
            border: '1px solid #BFDBFE',
            color: '#1E3A8A',
            fontSize: '0.82rem',
          }}
        >
          <Info size={16} style={{ flexShrink: 0 }} />
          <span>
            You are managing users and roles within your delegated authority. You can only assign roles and permissions that you personally hold.
          </span>
        </div>
      )}

      {/* Main Content */}
      {activeTab === 'users' ? (
        <DataTable
          data={filteredUsers}
          columns={userColumns}
          searchPlaceholder="Search users by username, name or email..."
          searchValue={search}
          onSearchChange={setSearch}
          isLoading={isPending}
        />
      ) : (
        <DataTable
          data={filteredRoles}
          columns={roleColumns}
          searchPlaceholder="Search roles by name or description..."
          searchValue={roleSearch}
          onSearchChange={setRoleSearch}
          isLoading={isPending}
        />
      )}

      {/* User Create/Edit Modal */}
      <Modal
        isOpen={userModalOpen}
        onClose={() => setUserModalOpen(false)}
        title={editingUser ? `Edit User: ${editingUser.username}` : 'Create Real User'}
        maxWidth="540px"
      >
        <form onSubmit={handleSaveUser} style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
          {!editingUser && (
            <div className="modal-form-grid-even">
              <Input
                label="Username *"
                value={uUsername}
                onChange={(e) => setUUsername(e.target.value)}
                required
              />
              <Input
                label="Initial Password *"
                type="password"
                value={uPassword}
                onChange={(e) => setUPassword(e.target.value)}
                required
              />
            </div>
          )}

          <Input
            label="Full Name *"
            value={uFullName}
            onChange={(e) => setUFullName(e.target.value)}
            required
          />

          <div className="modal-form-grid-even">
            <Input label="Email" type="email" value={uEmail} onChange={(e) => setUEmail(e.target.value)} />
            <Input label="Phone" value={uPhone} onChange={(e) => setUPhone(e.target.value)} />
          </div>

          <div>
            <label style={{ fontSize: '0.82rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '0.4rem' }}>
              Assigned Dynamic Roles
            </label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', padding: '0.65rem', borderRadius: '8px', border: '1px solid #E2E8F0', backgroundColor: '#F8FAFC' }}>
              {assignableRoles.length === 0 ? (
                <span style={{ fontSize: '0.8rem', color: '#64748B' }}>No assignable roles available within your authority.</span>
              ) : (
                assignableRoles.map((r) => {
                  const checked = uRoleIds.includes(r.id);
                  return (
                    <label key={r.id} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.84rem', cursor: 'pointer', padding: '3px 8px', borderRadius: '6px', backgroundColor: checked ? '#F0FDFA' : '#FFFFFF', border: checked ? '1px solid #0F766E' : '1px solid #CBD5E1' }}>
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setURoleIds((prev) =>
                            prev.includes(r.id) ? prev.filter((x) => x !== r.id) : [...prev, r.id]
                          )
                        }
                      />
                      <span>{r.name}</span>
                    </label>
                  );
                })
              )}
            </div>
          </div>

          {!editingUser && (
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.84rem', color: '#334155', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={uMustChangePwd}
                onChange={(e) => setUMustChangePwd(e.target.checked)}
                style={{ width: '16px', height: '16px', accentColor: '#0F766E' }}
              />
              <span>Require password change on first login</span>
            </label>
          )}

          {isSystemAdmin && (
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem', fontWeight: 600, color: '#065F46', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={uIsSysAdmin}
                onChange={(e) => setUIsSysAdmin(e.target.checked)}
                style={{ width: '16px', height: '16px', accentColor: '#0F766E' }}
              />
              <span>Grant Full System Admin Authority (Unrestricted Access)</span>
            </label>
          )}

          <div className="modal-form-actions">
            <Button type="button" variant="secondary" onClick={() => setUserModalOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary" isLoading={isPending}>Save User</Button>
          </div>
        </form>
      </Modal>

      {/* Reset Password Modal */}
      <Modal
        isOpen={!!resetPwdUser}
        onClose={() => setResetPwdUser(null)}
        title={`Reset Password: ${resetPwdUser?.username}`}
        subtitle="Resetting password will revoke all active sessions for this user."
        maxWidth="420px"
      >
        <form onSubmit={handleResetPassword} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <Input
            label="New Password (min 6 characters)"
            type="password"
            value={resetPwdValue}
            onChange={(e) => setResetPwdValue(e.target.value)}
            required
          />
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.84rem', color: '#334155', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={resetPwdMustChange}
              onChange={(e) => setResetPwdMustChange(e.target.checked)}
              style={{ width: '16px', height: '16px', accentColor: '#0F766E' }}
            />
            <span>Require password change on next login</span>
          </label>
          <div className="modal-form-actions">
            <Button type="button" variant="secondary" onClick={() => setResetPwdUser(null)}>Cancel</Button>
            <Button type="submit" variant="danger" isLoading={isPending}>Reset &amp; Sign Out Devices</Button>
          </div>
        </form>
      </Modal>

      {/* Role Create/Edit Modal with Full Permission Matrix & Scopes */}
      <Modal
        isOpen={roleModalOpen}
        onClose={() => setRoleModalOpen(false)}
        title={editingRole ? `Configure Role: ${editingRole.name}` : 'Create Dynamic Role'}
        subtitle="Select Menus, Tabs, Actions, Data Visibility, and Module Data Scopes."
        maxWidth="min(1180px, 95vw)"
      >
        <form onSubmit={handleSaveRole} style={{ display: 'flex', flexDirection: 'column', gap: '0.95rem' }}>
          <div className="modal-form-grid-even">
            <Input label="Role Name *" value={rName} onChange={(e) => setRName(e.target.value)} required />
            <Input label="Description" value={rDescription} onChange={(e) => setRDescription(e.target.value)} />
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.84rem', fontWeight: 600, color: '#334155', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={rIsActive}
                onChange={(e) => setRIsActive(e.target.checked)}
                style={{ width: '16px', height: '16px', accentColor: '#0F766E' }}
              />
              <span>Role is Active (can be assigned to users)</span>
            </label>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              <Badge variant="sky" size="sm">{rPermissions.size} / {assignablePermissions.length} selected</Badge>
              <button
                type="button"
                onClick={() => setRPermissions(new Set(assignablePermissions.map((p) => p.key)))}
                style={{ fontSize: '0.76rem', color: '#0F766E', background: '#F0FDFA', border: '1px solid #99F6E4', borderRadius: '6px', padding: '0.28rem 0.6rem', cursor: 'pointer', fontWeight: 600 }}
              >
                Select All
              </button>
              <button
                type="button"
                onClick={() => setRPermissions(new Set())}
                style={{ fontSize: '0.76rem', color: '#475569', background: '#F8FAFC', border: '1px solid #CBD5E1', borderRadius: '6px', padding: '0.28rem 0.6rem', cursor: 'pointer', fontWeight: 600 }}
              >
                Clear All
              </button>
              <div style={{ position: 'relative' }}>
                <Search size={14} style={{ position: 'absolute', left: '8px', top: '50%', transform: 'translateY(-50%)', color: '#94A3B8' }} />
                <input
                  type="text"
                  value={rolePermSearch}
                  onChange={(e) => setRolePermSearch(e.target.value)}
                  placeholder="Filter permissions..."
                  style={{ padding: '0.32rem 0.6rem 0.32rem 1.75rem', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '0.8rem', width: '220px' }}
                />
              </div>
            </div>
          </div>

          {/* Category Filter Tabs inside Role Modal */}
          <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
            {([
              { id: 'all', label: 'All Sections' },
              { id: PermissionCategory.Menu, label: 'Menus (Sidebar)' },
              { id: PermissionCategory.Tab, label: 'Tabs' },
              { id: PermissionCategory.Action, label: 'Actions' },
              { id: PermissionCategory.DataVisibility, label: 'Data Visibility' },
              { id: 'scopes', label: 'Data Scopes' },
            ] as const).map((t) => {
              const active = roleModalTab === t.id;
              return (
                <button
                  key={String(t.id)}
                  type="button"
                  onClick={() => setRoleModalTab(t.id)}
                  style={{
                    padding: '0.35rem 0.75rem',
                    borderRadius: '6px',
                    fontSize: '0.78rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    border: active ? '1px solid #0F766E' : '1px solid #CBD5E1',
                    backgroundColor: active ? '#0F766E' : '#FFFFFF',
                    color: active ? '#FFFFFF' : '#334155',
                  }}
                >
                  {t.label}
                </button>
              );
            })}
          </div>

          <div style={{ maxHeight: '56vh', overflowY: 'auto', border: '1px solid #E2E8F0', borderRadius: '8px', padding: '1rem', display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
            {([PermissionCategory.Menu, PermissionCategory.Tab, PermissionCategory.Action, PermissionCategory.DataVisibility] as PermissionCategory[])
              .filter((cat) => roleModalTab === 'all' || roleModalTab === cat)
              .map((cat) => {
                const modules = groupedPermissions[cat] || {};
                const entries = Object.entries(modules);
                if (entries.length === 0) return null;
                return (
                  <div key={cat}>
                    <h4 style={{ fontSize: '0.9rem', fontWeight: 800, color: '#0F766E', borderBottom: '1px solid #E2E8F0', paddingBottom: '0.35rem', marginBottom: '0.65rem' }}>
                      {CATEGORY_LABELS[cat]}
                    </h4>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))', gap: '0.75rem' }}>
                      {entries.map(([modName, items]) => (
                        <div key={modName} style={{ padding: '0.75rem', backgroundColor: '#F8FAFC', borderRadius: '8px', border: '1px solid #E2E8F0' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.45rem' }}>
                            <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#1E293B' }}>{modName}</span>
                            <button
                              type="button"
                              onClick={() => {
                                const allSelected = items.every((i) => rPermissions.has(i.key));
                                setRPermissions((prev) => {
                                  const next = new Set(prev);
                                  items.forEach((i) => (allSelected ? next.delete(i.key) : next.add(i.key)));
                                  return next;
                                });
                              }}
                              style={{ fontSize: '0.72rem', color: '#0F766E', background: 'none', border: 'none', cursor: 'pointer', fontWeight: 600 }}
                            >
                              Toggle All
                            </button>
                          </div>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                            {items.map((p) => (
                              <label key={p.key} title={p.description} style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.81rem', color: '#334155', cursor: 'pointer' }}>
                                <input
                                  type="checkbox"
                                  checked={rPermissions.has(p.key)}
                                  onChange={() => toggleRolePermission(p.key)}
                                />
                                <span>{p.displayName}</span>
                              </label>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}

            {/* Role Data Scopes */}
            {(roleModalTab === 'all' || roleModalTab === 'scopes') && (
              <div>
                <h4 style={{ fontSize: '0.9rem', fontWeight: 800, color: '#0F766E', borderBottom: '1px solid #E2E8F0', paddingBottom: '0.35rem', marginBottom: '0.65rem' }}>
                  Module Data Scopes
                </h4>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '0.75rem' }}>
                {catalog.scopedModules.map((mod) => {
                  const sc = rScopes[mod] || { scopeType: DataScopeType.All, maxHistoryDays: '' };
                  return (
                    <div key={mod} style={{ padding: '0.6rem', backgroundColor: '#F8FAFC', borderRadius: '6px', border: '1px solid #E2E8F0', display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                      <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#1E293B' }}>{mod}</span>
                      <select
                        value={sc.scopeType}
                        onChange={(e) =>
                          setRScopes((prev) => ({
                            ...prev,
                            [mod]: { ...sc, scopeType: Number(e.target.value) as DataScopeType },
                          }))
                        }
                        style={{ padding: '0.35rem', borderRadius: '5px', border: '1px solid #CBD5E1', fontSize: '0.78rem' }}
                      >
                        {Object.entries(SCOPE_LABELS).map(([val, label]) => (
                          <option key={val} value={val}>{label}</option>
                        ))}
                      </select>
                      <input
                        type="number"
                        min={1}
                        placeholder="Max history days (optional)"
                        value={sc.maxHistoryDays}
                        onChange={(e) =>
                          setRScopes((prev) => ({
                            ...prev,
                            [mod]: { ...sc, maxHistoryDays: e.target.value },
                          }))
                        }
                        style={{ padding: '0.3rem 0.45rem', borderRadius: '5px', border: '1px solid #CBD5E1', fontSize: '0.76rem' }}
                      />
                    </div>
                  );
                })}
              </div>
            </div>
            )}
          </div>

          <div className="modal-form-actions">
            <Button type="button" variant="secondary" onClick={() => setRoleModalOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary" isLoading={isPending}>Save Role</Button>
          </div>
        </form>
      </Modal>

      {/* Per-User Permission Overrides Modal */}
      <Modal
        isOpen={!!overrideUser}
        onClose={() => setOverrideUser(null)}
        title={`User Permission Overrides: ${overrideUser?.username}`}
        subtitle="Override inherited role permissions (Grant or explicitly Deny)."
        maxWidth="min(1040px, 95vw)"
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
            <span style={{ fontSize: '0.78rem', color: '#64748B' }}>
              Inherited from roles: <strong>{getUserInheritedRolePermissions(overrideUser).size}</strong> permission(s)
            </span>
            <div style={{ position: 'relative' }}>
              <Search size={14} style={{ position: 'absolute', left: '8px', top: '50%', transform: 'translateY(-50%)', color: '#94A3B8' }} />
              <input
                type="text"
                value={overrideSearch}
                onChange={(e) => setOverrideSearch(e.target.value)}
                placeholder="Search permissions..."
                style={{ padding: '0.32rem 0.6rem 0.32rem 1.75rem', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '0.8rem', width: '240px' }}
              />
            </div>
          </div>

          <div style={{ maxHeight: '56vh', overflowY: 'auto', border: '1px solid #E2E8F0', borderRadius: '8px', padding: '0.85rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {(() => {
              const inheritedSet = getUserInheritedRolePermissions(overrideUser);
              return ([PermissionCategory.Menu, PermissionCategory.Tab, PermissionCategory.Action, PermissionCategory.DataVisibility] as PermissionCategory[]).map((cat) => {
                const modules = groupedOverridePermissions[cat] || {};
                const modEntries = Object.entries(modules);
                if (modEntries.length === 0) return null;
                return (
                  <div key={cat}>
                    <h4 style={{ fontSize: '0.85rem', fontWeight: 800, color: '#0F766E', borderBottom: '1px solid #E2E8F0', paddingBottom: '0.3rem', marginBottom: '0.55rem' }}>
                      {CATEGORY_LABELS[cat]}
                    </h4>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                      {modEntries.map(([modName, items]) =>
                        items.map((p) => {
                          const val = overrideMap[p.key] ?? 'inherit';
                          const inherited = inheritedSet.has(p.key);
                          return (
                            <div key={p.key} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.45rem 0.65rem', backgroundColor: '#F8FAFC', borderRadius: '6px', border: '1px solid #E2E8F0', gap: '0.75rem' }}>
                              <div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                                  <span style={{ fontSize: '0.82rem', fontWeight: 600, color: '#0F172A' }}>{p.displayName}</span>
                                  <Badge variant={inherited ? 'emerald' : 'slate'} size="sm">
                                    {inherited ? 'Role: Allowed' : 'Role: Not set'}
                                  </Badge>
                                </div>
                                <div style={{ fontSize: '0.72rem', color: '#64748B' }}>{modName} • {p.key}</div>
                              </div>
                              <select
                                value={val}
                                onChange={(e) => {
                                  const v = e.target.value;
                                  setOverrideMap((prev) => ({
                                    ...prev,
                                    [p.key]: v === 'inherit' ? 'inherit' : (Number(v) as PermissionOverrideEffect),
                                  }));
                                }}
                                style={{ padding: '0.3rem 0.5rem', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '0.78rem', fontWeight: 600 }}
                              >
                                <option value="inherit">Inherit from Role</option>
                                <option value={PermissionOverrideEffect.Grant}>Explicit Grant</option>
                                <option value={PermissionOverrideEffect.Deny}>Explicit Deny</option>
                              </select>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                );
              });
            })()}
          </div>
          <div className="modal-form-actions">
            <Button type="button" variant="secondary" onClick={() => setOverrideUser(null)}>Cancel</Button>
            <Button type="button" variant="primary" onClick={handleSaveOverrides} isLoading={isPending}>Save Overrides</Button>
          </div>
        </div>
      </Modal>

      {/* Per-User Data Scopes Modal */}
      <Modal
        isOpen={!!scopeUser}
        onClose={() => setScopeUser(null)}
        title={`User Data Scopes: ${scopeUser?.username}`}
        subtitle="Override role data scopes for specific modules."
        maxWidth="620px"
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
          {catalog.scopedModules.map((mod) => {
            const sc = userScopeMap[mod] || { enabled: false, scopeType: DataScopeType.All, maxHistoryDays: '' };
            return (
              <div key={mod} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.6rem', padding: '0.6rem 0.75rem', backgroundColor: '#F8FAFC', borderRadius: '6px', border: '1px solid #E2E8F0' }}>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.84rem', fontWeight: 700, minWidth: '150px' }}>
                  <input
                    type="checkbox"
                    checked={sc.enabled}
                    onChange={(e) =>
                      setUserScopeMap((prev) => ({ ...prev, [mod]: { ...sc, enabled: e.target.checked } }))
                    }
                  />
                  <span>{mod}</span>
                </label>
                {sc.enabled ? (
                  <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                    <select
                      value={sc.scopeType}
                      onChange={(e) =>
                        setUserScopeMap((prev) => ({
                          ...prev,
                          [mod]: { ...sc, scopeType: Number(e.target.value) as DataScopeType },
                        }))
                      }
                      style={{ padding: '0.35rem', borderRadius: '5px', border: '1px solid #CBD5E1', fontSize: '0.8rem' }}
                    >
                      {Object.entries(SCOPE_LABELS).map(([val, label]) => (
                        <option key={val} value={val}>{label}</option>
                      ))}
                    </select>
                    <input
                      type="number"
                      min={1}
                      placeholder="Days"
                      value={sc.maxHistoryDays}
                      onChange={(e) =>
                        setUserScopeMap((prev) => ({ ...prev, [mod]: { ...sc, maxHistoryDays: e.target.value } }))
                      }
                      style={{ width: '80px', padding: '0.35rem', borderRadius: '5px', border: '1px solid #CBD5E1', fontSize: '0.8rem' }}
                    />
                  </div>
                ) : (
                  <span style={{ fontSize: '0.78rem', color: '#64748B' }}>Inherits from Role</span>
                )}
              </div>
            );
          })}
          <div className="modal-form-actions">
            <Button type="button" variant="secondary" onClick={() => setScopeUser(null)}>Cancel</Button>
            <Button type="button" variant="primary" onClick={handleSaveUserScopes} isLoading={isPending}>Save Scopes</Button>
          </div>
        </div>
      </Modal>

      {/* Effective Permissions Inspector Modal */}
      <Modal
        isOpen={!!inspectUser}
        onClose={() => setInspectUser(null)}
        title={`Effective Access: ${inspectUser?.fullName} (@${inspectUser?.username})`}
        subtitle="Combined permissions from assigned roles and per-user overrides."
        maxWidth="780px"
      >
        {inspectUser && (() => {
          const effPerms = getUserEffectivePermissions(inspectUser);
          return (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
                {inspectUser.isSystemAdmin ? (
                  <Badge variant="emerald" size="sm">System Admin — Full Unrestricted Access</Badge>
                ) : (
                  <>
                    <Badge variant="sky" size="sm">{effPerms.size} effective permissions</Badge>
                    {inspectUser.roles.map((r) => (
                      <Badge key={r.roleId} variant="slate" size="sm">Role: {r.roleName}</Badge>
                    ))}
                  </>
                )}
              </div>

              <div style={{ maxHeight: '400px', overflowY: 'auto', border: '1px solid #E2E8F0', borderRadius: '8px', padding: '0.85rem', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                {([PermissionCategory.Menu, PermissionCategory.Tab, PermissionCategory.Action, PermissionCategory.DataVisibility] as PermissionCategory[]).map((cat) => {
                  const items = catalog.permissions.filter((p) => p.category === cat && effPerms.has(p.key));
                  if (items.length === 0) return null;
                  return (
                    <div key={cat}>
                      <h4 style={{ fontSize: '0.82rem', fontWeight: 800, color: '#0F766E', borderBottom: '1px solid #E2E8F0', paddingBottom: '0.25rem', marginBottom: '0.45rem' }}>
                        {CATEGORY_LABELS[cat]} ({items.length})
                      </h4>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                        {items.map((p) => (
                          <span
                            key={p.key}
                            title={p.description}
                            style={{ fontSize: '0.76rem', padding: '3px 8px', borderRadius: '6px', backgroundColor: '#F0FDFA', border: '1px solid #99F6E4', color: '#0F766E', fontWeight: 600 }}
                          >
                            {p.displayName}
                          </span>
                        ))}
                      </div>
                    </div>
                  );
                })}
                {effPerms.size === 0 && (
                  <div style={{ fontSize: '0.85rem', color: '#64748B', textAlign: 'center', padding: '1.5rem 0' }}>
                    This user currently has no effective permissions.
                  </div>
                )}
              </div>

              <div className="modal-form-actions">
                <Button type="button" variant="secondary" onClick={() => setInspectUser(null)}>Close</Button>
              </div>
            </div>
          );
        })()}
      </Modal>
    </div>
  );
}
