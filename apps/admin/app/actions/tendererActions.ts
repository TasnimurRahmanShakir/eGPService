'use server';

import { revalidatePath, revalidateTag } from 'next/cache';
import { getAuthorizedApiClient } from '@/lib/api';
import { TendererCreateSchema, TendererUpdateSchema } from '@egp/schema';
import type { ActionResult } from './clientActions';
import { formatErrorMessage } from '@/lib/format-error';

export async function fetchTenderersAction(params?: {
  search?: string;
  cursor?: number;
  pageSize?: number;
}) {
  try {
    const api = await getAuthorizedApiClient();
    return await api.tenderers.getAll(params, { cache: 'no-store' });
  } catch (error) {
    console.error('Failed to fetch licenses:', error);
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

export async function createTendererAction(formData: unknown): Promise<ActionResult> {
  const result = TendererCreateSchema.safeParse(formData);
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
    const id = await api.tenderers.create(result.data);
    revalidateTag('tenderers');
    revalidatePath('/tenderers');
    return { success: true, message: 'License account created successfully', data: { id } };
  } catch (error: any) {
    return {
      success: false,
      message: formatErrorMessage(error, 'Failed to create license account'),
      errors: error.problemDetails?.errors
    };
  }
}

export async function updateTendererAction(formData: unknown): Promise<ActionResult> {
  const result = TendererUpdateSchema.safeParse(formData);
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
    await api.tenderers.update(result.data.id, result.data);
    revalidateTag('tenderers');
    revalidatePath('/tenderers');
    revalidatePath('/tenders');
    return { success: true, message: 'License account updated successfully' };
  } catch (error: any) {
    return {
      success: false,
      message: formatErrorMessage(error, 'Failed to update license account'),
      errors: error.problemDetails?.errors
    };
  }
}

export async function deleteTendererAction(id: number): Promise<ActionResult> {
  try {
    const api = await getAuthorizedApiClient();
    const res = await api.tenderers.delete(id);
    revalidateTag('tenderers');
    revalidatePath('/tenderers');
    return { success: true, message: res.message || 'License deleted successfully' };
  } catch (error: any) {
    return {
      success: false,
      message: formatErrorMessage(error, 'Failed to delete license'),
      errors: error.problemDetails?.errors
    };
  }
}

export async function revealTendererPasswordAction(id: number): Promise<{ success: boolean; password?: string; message?: string }> {
  try {
    const api = await getAuthorizedApiClient();
    const res = await api.tenderers.revealPassword(id);
    return { success: true, password: res.password };
  } catch (error: any) {
    return {
      success: false,
      message: formatErrorMessage(error, 'Not authorized to reveal password'),
    };
  }
}
