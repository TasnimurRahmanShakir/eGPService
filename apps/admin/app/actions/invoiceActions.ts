'use server';

import { revalidatePath, revalidateTag } from 'next/cache';
import type { InvoiceDto, CursorPagedResult } from '@egp/api-client';
import { getAuthorizedApiClient } from '@/lib/api';
import { formatErrorMessage } from '@/lib/format-error';

export interface ActionResult<T = unknown> {
  success: boolean;
  message: string;
  data?: T;
  errors?: Record<string, string[]>;
}

export async function fetchInvoicesAction(params?: {
  clientId?: number;
  tenderId?: number;
  invoiceType?: string;
  status?: string;
  search?: string;
  fromDate?: string;
  toDate?: string;
  cursor?: number;
  pageSize?: number;
}): Promise<CursorPagedResult<InvoiceDto>> {
  try {
    const api = await getAuthorizedApiClient();
    return await api.invoices.getAll(params, { cache: 'no-store' });
  } catch (error) {
    console.error('Failed to fetch invoices:', error);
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

export async function fetchInvoiceByIdAction(id: number): Promise<InvoiceDto | null> {
  try {
    const api = await getAuthorizedApiClient();
    return await api.invoices.getById(id, { cache: 'no-store' });
  } catch (error) {
    console.error(`Failed to fetch invoice #${id}:`, error);
    return null;
  }
}

export async function syncInvoicesAction(): Promise<ActionResult> {
  try {
    const api = await getAuthorizedApiClient();
    const res = await api.invoices.sync();
    revalidateTag('clients');
    revalidateTag('tenders');
    revalidatePath('/invoices');
    revalidatePath('/clients');
    revalidatePath('/tenders');
    return {
      success: true,
      message: res.message || 'Invoices synchronized successfully.'
    };
  } catch (error: any) {
    return {
      success: false,
      message: formatErrorMessage(error, 'Failed to synchronize invoices')
    };
  }
}
