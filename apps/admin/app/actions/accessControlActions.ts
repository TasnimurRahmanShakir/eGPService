'use server';

import { revalidatePath } from 'next/cache';
import type {
  PermissionCatalogResponse,
  PortalType,
  RoleDataScopeDto,
  RoleDto,
  UserDto,
  UserPermissionOverrideDto,
  UserSessionDto,
} from '@egp/api-client';
import { getAuthorizedApiClient } from '@/lib/api';
import { formatErrorMessage } from '@/lib/format-error';

export async function fetchPermissionCatalogAction(portal?: PortalType): Promise<PermissionCatalogResponse> {
  try {
    const api = await getAuthorizedApiClient();
    return await api.permissions.getCatalog(portal);
  } catch {
    return { permissions: [], scopedModules: [] };
  }
}

export async function fetchRolesAction(portal?: PortalType): Promise<RoleDto[]> {
  try {
    const api = await getAuthorizedApiClient();
    return await api.roles.getAll(portal);
  } catch {
    return [];
  }
}

export async function createRoleAction(data: {
  name: string;
  description?: string;
  targetPortal: PortalType;
  clientId?: number | null;
  isActive: boolean;
  permissionKeys: string[];
  dataScopes: RoleDataScopeDto[];
}) {
  try {
    const api = await getAuthorizedApiClient();
    const res = await api.roles.create(data);
    revalidatePath('/access-control');
    return { success: true, message: res.message || 'Role created successfully.', data: res };
  } catch (err: any) {
    return { success: false, message: formatErrorMessage(err, 'Failed to create role') };
  }
}

export async function updateRoleAction(
  id: number,
  data: {
    name: string;
    description?: string;
    targetPortal: PortalType;
    clientId?: number | null;
    isActive: boolean;
    permissionKeys: string[];
    dataScopes: RoleDataScopeDto[];
  }
) {
  try {
    const api = await getAuthorizedApiClient();
    const res = await api.roles.update(id, data);
    revalidatePath('/access-control');
    return { success: true, message: res.message || 'Role updated successfully.' };
  } catch (err: any) {
    return { success: false, message: formatErrorMessage(err, 'Failed to update role') };
  }
}

export async function deleteRoleAction(id: number) {
  try {
    const api = await getAuthorizedApiClient();
    const res = await api.roles.delete(id);
    revalidatePath('/access-control');
    return { success: true, message: res.message || 'Role deleted successfully.' };
  } catch (err: any) {
    return { success: false, message: formatErrorMessage(err, 'Failed to delete role') };
  }
}

export async function fetchUsersAction(portal?: PortalType): Promise<UserDto[]> {
  try {
    const api = await getAuthorizedApiClient();
    return await api.users.getAll(portal);
  } catch {
    return [];
  }
}

export async function createUserAction(data: {
  username: string;
  password: string;
  fullName: string;
  email?: string;
  phone?: string;
  targetPortal?: PortalType;
  clientId?: number | null;
  isSystemAdmin?: boolean;
  isTenantAdmin?: boolean;
  isActive?: boolean;
  mustChangePassword?: boolean;
  roleIds: number[];
}) {
  try {
    const api = await getAuthorizedApiClient();
    const res = await api.users.create(data);
    revalidatePath('/access-control');
    return { success: true, message: res.message || 'User created successfully.', data: res };
  } catch (err: any) {
    return { success: false, message: formatErrorMessage(err, 'Failed to create user') };
  }
}

export async function updateUserAction(
  id: number,
  data: {
    fullName: string;
    email?: string;
    phone?: string;
    isSystemAdmin: boolean;
    roleIds: number[];
  }
) {
  try {
    const api = await getAuthorizedApiClient();
    const res = await api.users.update(id, data);
    revalidatePath('/access-control');
    return { success: true, message: res.message || 'User updated successfully.' };
  } catch (err: any) {
    return { success: false, message: formatErrorMessage(err, 'Failed to update user') };
  }
}

export async function toggleUserStatusAction(id: number, isActive: boolean) {
  try {
    const api = await getAuthorizedApiClient();
    const res = await api.users.toggleStatus(id, isActive);
    revalidatePath('/access-control');
    return { success: true, message: res.message || 'User status updated.' };
  } catch (err: any) {
    return { success: false, message: formatErrorMessage(err, 'Failed to update user status') };
  }
}

export async function resetUserPasswordAction(id: number, newPassword: string, mustChangePassword = false) {
  try {
    const api = await getAuthorizedApiClient();
    const res = await api.users.resetPassword(id, newPassword, mustChangePassword);
    revalidatePath('/access-control');
    return { success: true, message: res.message || 'Password reset successfully.' };
  } catch (err: any) {
    return { success: false, message: formatErrorMessage(err, 'Failed to reset password') };
  }
}

export async function updateUserPermissionsAction(id: number, overrides: UserPermissionOverrideDto[]) {
  try {
    const api = await getAuthorizedApiClient();
    const res = await api.users.updatePermissions(id, overrides);
    revalidatePath('/access-control');
    return { success: true, message: res.message || 'User permissions updated.' };
  } catch (err: any) {
    return { success: false, message: formatErrorMessage(err, 'Failed to update user permissions') };
  }
}

export async function updateUserScopesAction(id: number, dataScopes: RoleDataScopeDto[]) {
  try {
    const api = await getAuthorizedApiClient();
    const res = await api.users.updateScopes(id, dataScopes);
    revalidatePath('/access-control');
    return { success: true, message: res.message || 'User data scopes updated.' };
  } catch (err: any) {
    return { success: false, message: formatErrorMessage(err, 'Failed to update user data scopes') };
  }
}

export async function fetchAllSessionsAction(params?: { userId?: number; activeOnly?: boolean }): Promise<UserSessionDto[]> {
  try {
    const api = await getAuthorizedApiClient();
    return await api.sessions.getAll(params);
  } catch {
    return [];
  }
}

export async function revokeAnySessionAction(sessionId: string, reason?: string) {
  try {
    const api = await getAuthorizedApiClient();
    const res = await api.sessions.revoke(sessionId, reason);
    revalidatePath('/devices');
    return { success: true, message: res.message || 'Device session revoked.' };
  } catch (err: any) {
    return { success: false, message: formatErrorMessage(err, 'Failed to revoke session') };
  }
}
