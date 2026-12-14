'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { createApiClient, PortalType, type UserSessionDto } from '@egp/api-client';
import {
  ACCESS_COOKIE_NAME,
  REFRESH_COOKIE_NAME,
  REMEMBER_COOKIE_NAME,
} from '@/lib/auth-crypto';
import { buildCookieOptions, getAuthorizedApiClient, getForwardedClientHeaders } from '@/lib/api';

export async function loginAction(formData: FormData): Promise<{ success: boolean; error?: string }> {
  const username = formData.get('username')?.toString().trim().toLowerCase();
  const password = formData.get('password')?.toString() ?? '';
  const rememberMe = formData.get('rememberMe')?.toString() === 'true';

  if (!username || !password) {
    return { success: false, error: 'Username and password are required.' };
  }

  try {
    const forwardedHeaders = await getForwardedClientHeaders();
    const api = createApiClient(undefined, forwardedHeaders);
    const res = await api.auth.login({
      username,
      password,
      rememberMe,
      portal: PortalType.AdminPortal,
    });

    const cookieStore = await cookies();
    const opts = buildCookieOptions(res.rememberMe);
    cookieStore.set(ACCESS_COOKIE_NAME, res.accessToken, opts);
    cookieStore.set(REFRESH_COOKIE_NAME, res.refreshToken, opts);
    if (res.rememberMe) {
      cookieStore.set(REMEMBER_COOKIE_NAME, '1', opts);
    } else {
      cookieStore.delete(REMEMBER_COOKIE_NAME);
    }

    return { success: true };
  } catch (err: any) {
    return {
      success: false,
      error: err?.message || 'Invalid username or password. Please try again.',
    };
  }
}

export async function logoutAction(): Promise<void> {
  try {
    const api = await getAuthorizedApiClient();
    await api.auth.logout();
  } catch {
    // Clear local cookies regardless of backend reachability
  }

  const cookieStore = await cookies();
  cookieStore.delete(ACCESS_COOKIE_NAME);
  cookieStore.delete(REFRESH_COOKIE_NAME);
  cookieStore.delete(REMEMBER_COOKIE_NAME);
  redirect('/login');
}

export async function fetchMySessionsAction(): Promise<UserSessionDto[]> {
  try {
    const api = await getAuthorizedApiClient();
    return await api.auth.getMySessions();
  } catch {
    return [];
  }
}

export async function revokeMySessionAction(sessionId: string): Promise<{ success: boolean; message: string }> {
  try {
    const api = await getAuthorizedApiClient();
    const res = await api.auth.revokeMySession(sessionId);
    return { success: true, message: res.message || 'Device signed out.' };
  } catch (err: any) {
    return { success: false, message: err?.message || 'Failed to sign out device.' };
  }
}

export async function revokeOtherSessionsAction(): Promise<{ success: boolean; message: string }> {
  try {
    const api = await getAuthorizedApiClient();
    const res = await api.auth.revokeOtherSessions();
    return { success: true, message: res.message || 'Other devices signed out.' };
  } catch (err: any) {
    return { success: false, message: err?.message || 'Failed to sign out other devices.' };
  }
}

export async function changeOwnPasswordAction(data: {
  currentPassword: string;
  newPassword: string;
  revokeOtherSessions: boolean;
}): Promise<{ success: boolean; message: string }> {
  try {
    const api = await getAuthorizedApiClient();
    const res = await api.auth.changePassword(data);
    if (res.accessToken) {
      const cookieStore = await cookies();
      const rememberMe = cookieStore.get(REMEMBER_COOKIE_NAME)?.value === '1';
      cookieStore.set(ACCESS_COOKIE_NAME, res.accessToken, buildCookieOptions(rememberMe));
    }
    return { success: true, message: res.message || 'Password updated successfully.' };
  } catch (err: any) {
    return { success: false, message: err?.message || 'Failed to update password.' };
  }
}
