'use server';

import { revalidatePath } from 'next/cache';
import { apiClient, getBaseUrl } from '@egp/api-client';
import type { InvoiceDto, CursorPagedResult } from '@egp/api-client';
import { formatErrorMessage } from '@/lib/format-error';
import { createSessionToken } from '@/lib/auth-crypto';
import { getCurrentSession } from '@/lib/auth-guard';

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
    return await apiClient.invoices.getAll(params, { cache: 'no-store' });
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
    return await apiClient.invoices.getById(id, { cache: 'no-store' });
  } catch (error) {
    console.error(`Failed to fetch invoice #${id}:`, error);
    return null;
  }
}

export async function syncInvoicesAction(): Promise<ActionResult> {
  try {
    const res = await apiClient.invoices.sync();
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

export async function fetchInvoicePdfAction(
  id: number
): Promise<ActionResult<{ base64: string; fileName: string }>> {
  try {
    const session = await getCurrentSession();
    const user = session?.user || 'admin';
    const role = session?.role || 'SuperAdmin';
    const token = await createSessionToken(user, role);

    const res = await fetch(`${getBaseUrl()}/invoices/${id}/pdf`, {
      headers: {
        Authorization: `Bearer ${token}`,
        'X-User-Role': role,
        'X-User-Name': user,
      },
      cache: 'no-store',
    });

    if (!res.ok) {
      return {
        success: false,
        message: `Failed to generate PDF (HTTP ${res.status})`
      };
    }

    const buffer = Buffer.from(await res.arrayBuffer());
    const base64 = buffer.toString('base64');
    const disposition = res.headers.get('content-disposition') || '';
    const match = disposition.match(/filename\*?=(?:UTF-8'')?"?([^";]+)"?/i);
    const fileName = match?.[1] ? decodeURIComponent(match[1].trim()) : `Invoice-${id}.pdf`;

    return {
      success: true,
      message: 'PDF generated successfully.',
      data: { base64, fileName }
    };
  } catch (error: any) {
    return {
      success: false,
      message: formatErrorMessage(error, 'Failed to generate invoice PDF')
    };
  }
}
