import { cookies } from 'next/headers';
import { requireAuth } from '@/lib/auth-guard';
import { AuthProvider } from '@/context/AuthContext';
import { AdminLayoutWrapper } from '@/components/layout/sidebar';

export default async function DashboardProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const auth = await requireAuth();
  const cookieStore = await cookies();
  const isCollapsed = cookieStore.get('egp-sidebar-collapsed')?.value === 'true';

  return (
    <AuthProvider auth={auth}>
      <AdminLayoutWrapper initialCollapsed={isCollapsed} auth={auth}>
        {children}
      </AdminLayoutWrapper>
    </AuthProvider>
  );
}
