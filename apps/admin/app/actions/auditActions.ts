'use server';

import type { AuditLogDto } from '@egp/api-client';
import { getAuthorizedApiClient } from '@/lib/api';

export async function fetchAuditLogsAction(params?: {
  moduleName?: string;
  cursor?: number;
  pageSize?: number;
  category?: string;
  actionType?: string;
  performedBy?: string;
  search?: string;
  fromDate?: string;
  toDate?: string;
}): Promise<{ success: boolean; data: AuditLogDto[]; message?: string }> {
  try {
    const api = await getAuthorizedApiClient();
    const logs = await api.auditLogs.getLogs(
      {
        moduleName: params?.moduleName && params.moduleName !== 'ALL' ? params.moduleName : undefined,
        cursor: params?.cursor,
        pageSize: params?.pageSize ?? 15,
        category: params?.category && params.category !== 'ALL' ? params.category : undefined,
        actionType: params?.actionType && params.actionType !== 'ALL' ? params.actionType : undefined,
        performedBy: params?.performedBy?.trim() || undefined,
        search: params?.search?.trim() || undefined,
        fromDate: params?.fromDate || undefined,
        toDate: params?.toDate || undefined,
      },
      {
        next: { revalidate: 0 },
      }
    );
    return { success: true, data: logs };
  } catch (err: any) {
    console.error('[fetchAuditLogsAction] Error:', err);
    return { success: false, data: [], message: err.message || 'Failed to fetch audit logs' };
  }
}
