'use server';

import type { DashboardSummaryDto } from '@egp/api-client';
import { getAuthorizedApiClient } from '@/lib/api';

export async function fetchDashboardSummaryAction(params?: {
  period?: 'day' | 'month' | 'year' | 'range';
  date?: string;
  month?: string;
  year?: number;
  fromDate?: string;
  toDate?: string;
  tzOffsetMinutes?: number;
}): Promise<DashboardSummaryDto> {
  const api = await getAuthorizedApiClient();
  return await api.dashboard.getSummary(params, { cache: 'no-store' });
}
