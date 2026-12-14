'use server';

import { revalidatePath, revalidateTag } from 'next/cache';
import { getAuthorizedApiClient } from '@/lib/api';
import {
  TenderCreateSchema,
  TenderUpdateSchema,
  TenderClientAddSchema,
  TendererAddToTenderSchema,
  TendererMappingUpdateSchema,
  TenderPaymentCreateSchema,
  type TenderPaymentCreateInput
} from '@egp/schema';
import type { ActionResult } from './clientActions';
import { formatErrorMessage } from '@/lib/format-error';

export type PaymentSchemaType = TenderPaymentCreateInput;

export async function createTenderAction(formData: unknown): Promise<ActionResult> {
  const result = TenderCreateSchema.safeParse(formData);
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
    const id = await api.tenders.create(result.data);
    revalidateTag('tenders');
    revalidateTag('clients');
    revalidatePath('/tenders');
    revalidatePath('/clients');
    revalidatePath('/');
    return { success: true, message: 'Tender created successfully', data: { id } };
  } catch (error: any) {
    return {
      success: false,
      message: formatErrorMessage(error, 'Failed to create tender'),
      errors: error.problemDetails?.errors
    };
  }
}

export async function updateTenderAction(formData: unknown): Promise<ActionResult> {
  const result = TenderUpdateSchema.safeParse(formData);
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
    await api.tenders.update(result.data.id, result.data);
    revalidateTag('tenders');
    revalidateTag('clients');
    revalidatePath('/tenders');
    revalidatePath('/clients');
    revalidatePath('/');
    return { success: true, message: 'Tender updated successfully' };
  } catch (error: any) {
    return {
      success: false,
      message: formatErrorMessage(error, 'Failed to update tender'),
      errors: error.problemDetails?.errors
    };
  }
}

export async function addClientToTenderAction(formData: unknown): Promise<ActionResult> {
  const result = TenderClientAddSchema.safeParse(formData);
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
    const res = await api.tenders.addClient(result.data.tenderId, result.data.clientId);
    revalidateTag('tenders');
    revalidateTag('clients');
    revalidatePath('/tenders');
    revalidatePath('/clients');
    revalidatePath('/');
    return { success: true, message: res.message || 'Client added to tender successfully' };
  } catch (error: any) {
    return {
      success: false,
      message: formatErrorMessage(error, 'Failed to add client to tender'),
      errors: error.problemDetails?.errors
    };
  }
}

export async function deleteTenderAction(id: number): Promise<ActionResult> {
  try {
    const api = await getAuthorizedApiClient();
    const res = await api.tenders.delete(id);
    revalidateTag('tenders');
    revalidateTag('clients');
    revalidatePath('/tenders');
    revalidatePath('/clients');
    revalidatePath('/');
    return { success: true, message: res.message || 'Tender deleted successfully' };
  } catch (error: any) {
    return {
      success: false,
      message: formatErrorMessage(error, 'Failed to delete tender'),
      errors: error.problemDetails?.errors
    };
  }
}

export async function reassignTenderClientAction(
  tenderId: number,
  oldClientId: number,
  newClientId: number
): Promise<ActionResult> {
  try {
    const api = await getAuthorizedApiClient();
    const res = await api.tenders.reassignClient(tenderId, oldClientId, newClientId);
    revalidateTag('tenders');
    revalidateTag('clients');
    revalidatePath('/tenders');
    revalidatePath('/clients');
    revalidatePath('/');
    return { success: true, message: res.message || 'Client reassigned successfully' };
  } catch (error: any) {
    return {
      success: false,
      message: formatErrorMessage(error, 'Failed to reassign client'),
      errors: error.problemDetails?.errors
    };
  }
}

export async function removeClientFromTenderAction(tenderId: number, clientId: number): Promise<ActionResult> {
  try {
    const api = await getAuthorizedApiClient();
    const res = await api.tenders.removeClient(tenderId, clientId);
    revalidateTag('tenders');
    revalidateTag('clients');
    revalidatePath('/tenders');
    revalidatePath('/clients');
    revalidatePath('/');
    return { success: true, message: res.message || 'Client removed from tender successfully' };
  } catch (error: any) {
    return {
      success: false,
      message: formatErrorMessage(error, 'Failed to remove client from tender'),
      errors: error.problemDetails?.errors
    };
  }
}

export async function addTendererToTenderAction(formData: unknown): Promise<ActionResult> {
  const result = TendererAddToTenderSchema.safeParse(formData);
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
    const res = await api.tenders.addTenderer(result.data.tenderId, result.data);
    revalidateTag('tenders');
    revalidateTag('clients');
    revalidatePath('/tenders');
    revalidatePath('/clients');
    revalidatePath('/');
    return { success: true, message: res.message || 'License added to tender successfully' };
  } catch (error: any) {
    return {
      success: false,
      message: formatErrorMessage(error, 'Failed to add license'),
      errors: error.problemDetails?.errors
    };
  }
}

export async function updateTendererAction(formData: unknown): Promise<ActionResult> {
  const result = TendererMappingUpdateSchema.safeParse(formData);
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
    const res = await api.tenders.updateTenderer(result.data.tenderId, result.data.tendererId, result.data);
    revalidateTag('tenders');
    revalidateTag('clients');
    revalidatePath('/tenders');
    revalidatePath('/clients');
    revalidatePath('/');
    return { success: true, message: res.message || 'License updated successfully' };
  } catch (error: any) {
    return {
      success: false,
      message: formatErrorMessage(error, 'Failed to update license'),
      errors: error.problemDetails?.errors
    };
  }
}

export async function removeTendererAction(tenderId: number, tendererId: number, clientId?: number): Promise<ActionResult> {
  try {
    const api = await getAuthorizedApiClient();
    const res = await api.tenders.removeTenderer(tenderId, tendererId);
    revalidateTag('tenders');
    revalidateTag('clients');
    revalidatePath('/tenders');
    revalidatePath('/clients');
    revalidatePath('/');
    return { success: true, message: res.message || 'License removed successfully' };
  } catch (error: any) {
    return {
      success: false,
      message: formatErrorMessage(error, 'Failed to remove license'),
      errors: error.problemDetails?.errors
    };
  }
}

export async function recordPaymentAction(formData: PaymentSchemaType | unknown): Promise<ActionResult> {
  const result = TenderPaymentCreateSchema.safeParse(formData);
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
    const response = await api.tenders.addPayment(result.data);

    if (response?.ok || (response && 'paymentId' in response)) {
      revalidateTag('tenders');
      revalidateTag('clients');
      revalidatePath('/tenders');
      revalidatePath('/clients');
      revalidatePath('/');
      return {
        success: true,
        message: response.message || 'Payment recorded securely.',
        data: response
      };
    }

    return {
      success: false,
      message: (response as any)?.problemDetails?.title || 'Payment transaction failed'
    };
  } catch (error: any) {
    return {
      success: false,
      message: formatErrorMessage(error, 'Network error occurred.'),
      errors: error.problemDetails?.errors
    };
  }
}

export async function fetchTendererOptionsAction(search?: string, pageSize = 25) {
  try {
    const api = await getAuthorizedApiClient();
    const res = await api.tenderers.getAll(
      { search: search?.trim() || undefined, pageSize },
      { cache: 'no-store' }
    );
    return (res.items || []).map((t) => ({
      value: t.id,
      label: t.name,
      subLabel: `User: ${t.username}`,
    }));
  } catch (error) {
    console.error('Failed to fetch tenderers:', error);
    return [];
  }
}

export async function fetchTenderClosingIndexAction(days: number = 30, utcOffsetMinutes?: number) {
  try {
    const api = await getAuthorizedApiClient();
    return await api.tenders.getClosingIndex(days, utcOffsetMinutes, { cache: 'no-store' });
  } catch (error) {
    console.error('Failed to fetch closing index:', error);
    return [];
  }
}

export async function fetchTendersByDateAction(closingDate?: string, utcOffsetMinutes?: number) {
  try {
    const api = await getAuthorizedApiClient();
    const res = await api.tenders.getAll(undefined, closingDate, { cache: 'no-store' }, utcOffsetMinutes);
    return res.items || [];
  } catch (error) {
    console.error(`Failed to fetch tenders for date ${closingDate}:`, error);
    return [];
  }
}

