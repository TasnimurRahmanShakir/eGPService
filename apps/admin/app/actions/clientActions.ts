'use server';

import { revalidatePath, revalidateTag } from 'next/cache';
import type { ClientDto } from '@egp/api-client';
import { getAuthorizedApiClient } from '@/lib/api';
import { ClientCreateSchema, ClientUpdateSchema, ClientSubscriptionCreateSchema } from '@egp/schema';
import { formatErrorMessage } from '@/lib/format-error';

export interface ActionResult {
  success: boolean;
  message: string;
  data?: any;
  errors?: Record<string, string[]>;
}

export async function fetchClientsAction(params?: {
  search?: string;
  hasDue?: boolean;
  cursor?: number;
  pageSize?: number;
}) {
  try {
    const api = await getAuthorizedApiClient();
    return await api.clients.getAll(params, { cache: 'no-store' });
  } catch (error) {
    console.error('Failed to fetch clients:', error);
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

export async function createClientAction(formData: unknown): Promise<ActionResult> {
  const result = ClientCreateSchema.safeParse(formData);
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
    const id = await api.clients.create(result.data);
    revalidateTag('clients');
    revalidatePath('/clients');
    revalidatePath('/');
    return { success: true, message: 'Client created successfully', data: { id } };
  } catch (error: any) {
    return {
      success: false,
      message: formatErrorMessage(error, 'Failed to create client'),
      errors: error.problemDetails?.errors
    };
  }
}

export async function updateClientAction(formData: unknown): Promise<ActionResult> {
  const result = ClientUpdateSchema.safeParse(formData);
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
    await api.clients.update(result.data.id, result.data);
    revalidateTag('clients');
    revalidatePath('/clients');
    revalidatePath('/tenders');
    revalidatePath('/');
    return { success: true, message: 'Client updated successfully' };
  } catch (error: any) {
    return {
      success: false,
      message: formatErrorMessage(error, 'Failed to update client'),
      errors: error.problemDetails?.errors
    };
  }
}

export async function addSubscriptionAction(formData: unknown): Promise<ActionResult> {
  const result = ClientSubscriptionCreateSchema.safeParse(formData);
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
    const { clientId, ...rest } = result.data;
    const api = await getAuthorizedApiClient();
    const res = await api.clients.addSubscription(clientId, rest);
    revalidateTag('clients');
    revalidatePath('/clients');
    return { success: true, message: res.message || 'Subscription added successfully', data: res };
  } catch (error: any) {
    return {
      success: false,
      message: formatErrorMessage(error, 'Failed to add subscription'),
      errors: error.problemDetails?.errors
    };
  }
}

export async function fetchClientOptionsAction(search?: string, pageSize = 20) {
  try {
    const api = await getAuthorizedApiClient();
    const res = await api.clients.getAll(
      { search: search?.trim() || undefined, pageSize },
      { cache: 'no-store' }
    );
    return (res.items || []).map((c: ClientDto) => ({
      value: c.id,
      label: c.name,
      subLabel: c.phone || undefined,
      badge:
        c.currentDue > 0
          ? `Due: ৳${c.currentDue.toLocaleString()}`
          : c.currentAdvance > 0
            ? `Adv: ৳${c.currentAdvance.toLocaleString()}`
            : undefined,
    }));
  } catch (error) {
    console.error('Failed to fetch clients:', error);
    return [];
  }
}

export async function getClientDetailAction(id: number) {
  try {
    const api = await getAuthorizedApiClient();
    const client = await api.clients.getById(id);
    return { success: true, data: client };
  } catch (error: any) {
    return { success: false, message: formatErrorMessage(error, 'Failed to fetch client details') };
  }
}
