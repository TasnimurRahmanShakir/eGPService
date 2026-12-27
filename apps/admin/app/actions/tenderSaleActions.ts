'use server';

import { revalidatePath } from 'next/cache';
import { getAuthorizedApiClient } from '@/lib/api';
import { TenderSaleCreateSchema, TenderSaleUpdateSchema } from '@egp/schema';
import type { ActionResult } from './clientActions';
import { formatErrorMessage } from '@/lib/format-error';

export async function fetchTenderSaleByIdAction(id: number): Promise<ActionResult> {
  try {
    const api = await getAuthorizedApiClient();
    const sale = await api.tenderSales.getById(id, { cache: 'no-store' });
    return {
      success: true,
      message: 'Tender sale retrieved successfully.',
      data: sale
    };
  } catch (error: any) {
    return {
      success: false,
      message: formatErrorMessage(error, 'Failed to fetch tender sale details')
    };
  }
}

export async function createTenderSaleAction(formData: unknown): Promise<ActionResult> {
  const result = TenderSaleCreateSchema.safeParse(formData);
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
    const res = await api.tenderSales.create(result.data);
    revalidatePath('/tender-sales');
    return {
      success: true,
      message: res.message || 'Tender sale record created successfully.',
      data: res
    };
  } catch (error: any) {
    return {
      success: false,
      message: formatErrorMessage(error, 'Failed to create tender sale record'),
      errors: error.problemDetails?.errors
    };
  }
}

export async function updateTenderSaleAction(formData: unknown): Promise<ActionResult> {
  const result = TenderSaleUpdateSchema.safeParse(formData);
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
    await api.tenderSales.update(result.data.id, result.data);
    revalidatePath('/tender-sales');
    return {
      success: true,
      message: 'Tender sale record updated successfully.'
    };
  } catch (error: any) {
    return {
      success: false,
      message: formatErrorMessage(error, 'Failed to update tender sale record'),
      errors: error.problemDetails?.errors
    };
  }
}

export async function deleteTenderSaleAction(id: number): Promise<ActionResult> {
  try {
    const api = await getAuthorizedApiClient();
    await api.tenderSales.delete(id);
    revalidatePath('/tender-sales');
    return {
      success: true,
      message: 'Tender sale record deleted successfully.'
    };
  } catch (error: any) {
    return {
      success: false,
      message: formatErrorMessage(error, 'Failed to delete tender sale record'),
      errors: error.problemDetails?.errors
    };
  }
}

export async function collectTenderSaleCashAction(data: {
  tenderSaleId: number;
  amountCollected: number;
  discountAmount?: number;
  paymentMethod: string;
  collectionDateUtc?: string;
  trxId?: string;
  senderPhone?: string;
  bankName?: string;
  branchName?: string;
  bankAccountNo?: string;
  chequeNo?: string;
  chequeDate?: string;
  referenceNo?: string;
  remarks?: string;
}): Promise<ActionResult> {
  try {
    const api = await getAuthorizedApiClient();
    const res = await api.tenderSales.collectCash(data);
    revalidatePath('/tender-sales');
    revalidatePath('/cash-collection');
    revalidatePath('/invoices');
    return {
      success: true,
      message: res.message || 'Cash collected successfully.',
      data: res
    };
  } catch (error: any) {
    return {
      success: false,
      message: formatErrorMessage(error, 'Failed to collect cash'),
      errors: error.problemDetails?.errors
    };
  }
}

export async function fetchTenderSalesAction(params?: {
  search?: string;
  fromDate?: string;
  toDate?: string;
  cursor?: number;
  pageSize?: number;
}) {
  try {
    const api = await getAuthorizedApiClient();
    return await api.tenderSales.getAll(params, { cache: 'no-store' });
  } catch (error) {
    console.error('Failed to fetch tender sales:', error);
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

export async function fetchTenderSaleSummaryAction() {
  try {
    const api = await getAuthorizedApiClient();
    return await api.tenderSales.getSummary({ cache: 'no-store' });
  } catch (error) {
    console.error('Failed to fetch tender sale summary:', error);
    return {
      totalCount: 0,
      totalWorkValue: 0,
      totalSell: 0,
      totalInvest: 0,
      totalCommission: 0,
      totalPaid: 0,
      totalDiscount: 0,
      totalDue: 0
    };
  }
}

export async function fetchTenderSaleCollectionsAction(params?: {
  paymentMethod?: string;
  fromDate?: string;
  toDate?: string;
  search?: string;
  cursor?: number;
  pageSize?: number;
}) {
  try {
    const api = await getAuthorizedApiClient();
    return await api.tenderSales.getCollections(params, { cache: 'no-store' });
  } catch (error) {
    console.error('Failed to fetch tender sale collections:', error);
    return {
      items: [],
      nextCursor: null,
      prevCursor: null,
      hasNextPage: false,
      hasPreviousPage: false,
      totalCount: 0,
    };
  }
}

export async function fetchCollectibleTenderSalesAction(search?: string, limit = 20) {
  try {
    const api = await getAuthorizedApiClient();
    return await api.tenderSales.getCollectible(
      { search: search?.trim() || undefined, limit },
      { cache: 'no-store' }
    );
  } catch (error) {
    console.error('Failed to fetch collectible tender sales:', error);
    return [];
  }
}

export async function auditTenderSalesExportAction(rowCount: number) {
  try {
    const api = await getAuthorizedApiClient();
    await api.tenderSales.auditExport(rowCount);
  } catch {
    // Non-blocking audit call
  }
}

