'use client';

import React, { createContext, useContext, useMemo } from 'react';
import type { AuthMeResponse } from '@egp/api-client';

interface AuthContextValue {
  user: AuthMeResponse;
  isSystemAdmin: boolean;
  can: (permissionKey: string) => boolean;
  canAny: (...permissionKeys: string[]) => boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({
  auth,
  children,
}: {
  auth: AuthMeResponse;
  children: React.ReactNode;
}) {
  const value = useMemo<AuthContextValue>(() => {
    const permSet = new Set(auth.permissions || []);
    const can = (key: string) => auth.isSystemAdmin || permSet.has(key);
    const canAny = (...keys: string[]) => auth.isSystemAdmin || keys.some((k) => permSet.has(k));

    return {
      user: auth,
      isSystemAdmin: auth.isSystemAdmin,
      can,
      canAny,
    };
  }, [auth]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
