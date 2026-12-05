'use server';

import { revalidatePath, revalidateTag } from 'next/cache';
import { apiClient } from '@egp/api-client';
import { TendererCreateSchema, TendererUpdateSchema } from '@egp/schema';
import type { ActionResult } from './clientActions';
import { formatErrorMessage } from '@/lib/format-error';

export async function fetchTenderersAction(params?: {
  search?: string;
  cursor?: number;
  pageSize?: number;
}) {
  try {
    return await apiClient.tenderers.getAll(params, { cache: 'no-store' });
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
    const id = await apiClient.tenderers.create(result.data);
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
    await apiClient.tenderers.update(result.data.id, result.data);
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
    const res = await apiClient.tenderers.delete(id);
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
