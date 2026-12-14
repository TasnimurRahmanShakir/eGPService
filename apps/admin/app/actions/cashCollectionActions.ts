'use server';

import { revalidatePath, revalidateTag } from 'next/cache';
import { getAuthorizedApiClient } from '@/lib/api';
import { CashCollectionCreateSchema } from '@egp/schema';
import type { ActionResult } from './clientActions';
import { formatErrorMessage } from '@/lib/format-error';

export async function createCashCollectionAction(formData: unknown): Promise<ActionResult> {
  const result = CashCollectionCreateSchema.safeParse(formData);
  if (!result.success) {
    const errors: Record<string, string[]> = {};
    result.error.errors.forEach((err) => {
      const field = err.path.join('.');
      if (!errors[field]) errors[field] = [];
      errors[field].push(err.message);
    });
    return { success: false, message: 'Validation failed', errors };
  }

  try {
    const api = await getAuthorizedApiClient();
    const res = await api.cashCollections.create(result.data);
    revalidateTag('clients');
    revalidateTag('tenders');
    revalidatePath('/cash-collection');
    revalidatePath('/clients');
    revalidatePath('/tenders');
    revalidatePath('/');
    return {
      success: true,
      message: res.message || 'Cash collection recorded successfully.',
      data: res
    };
  } catch (error: any) {
    return {
      success: false,
      message: formatErrorMessage(error, 'Failed to record cash collection'),
      errors: error.problemDetails?.errors
    };
  }
}

export async function fetchCashCollectionsAction(params?: {
  clientId?: number;
  paymentMethod?: string;
  fromDate?: string;
  toDate?: string;
  search?: string;
  cursor?: number;
  pageSize?: number;
}) {
  try {
    const api = await getAuthorizedApiClient();
    return await api.cashCollections.getAll(params, { cache: 'no-store' });
  } catch (error) {
    console.error('Failed to fetch cash collections:', error);
    return {
      items: [],
      nextCursor: null,
      prevCursor: null,
      hasNextPage: false,
      hasPreviousPage: false,
      totalCount: 0
    };
  }
}

export async function fetchCashCollectionSummaryAction() {
  try {
    const api = await getAuthorizedApiClient();
    return await api.cashCollections.getSummary({ cache: 'no-store' });
  } catch (error) {
    console.error('Failed to fetch cash collection summary:', error);
    return {
      totalCollectedToday: 0,
      totalCollectedThisMonth: 0,
      totalCollectedAllTime: 0,
      totalMarketDue: 0,
      totalVouchersCount: 0
    };
  }
}
