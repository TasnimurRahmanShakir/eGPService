'use server';

import { revalidatePath } from 'next/cache';
import type { PaymentAccountDto } from '@egp/api-client';
import { getAuthorizedApiClient } from '@/lib/api';
import { PaymentAccountCreateSchema, PaymentAccountUpdateSchema } from '@egp/schema';
import type { ActionResult } from './clientActions';
import { formatErrorMessage } from '@/lib/format-error';

export async function fetchPaymentAccountsAction(): Promise<PaymentAccountDto[]> {
  try {
    const api = await getAuthorizedApiClient();
    return await api.paymentAccounts.getAll(false, { cache: 'no-store' });
  } catch (error) {
    console.error('Failed to fetch payment accounts:', error);
    return [];
  }
}

export async function createPaymentAccountAction(formData: unknown): Promise<ActionResult> {
  const result = PaymentAccountCreateSchema.safeParse(formData);
  if (!result.success) {
    return {
      success: false,
      message: result.error.errors[0]?.message || 'Validation failed',
    };
  }

  try {
    const api = await getAuthorizedApiClient();
    const res = await api.paymentAccounts.create(result.data);
    revalidatePath('/payment-accounts');
    return {
      success: true,
      message: res.message || 'Payment account created successfully.',
      data: res,
    };
  } catch (error: any) {
    return {
      success: false,
      message: formatErrorMessage(error, 'Failed to create payment account'),
    };
  }
}

export async function updatePaymentAccountAction(formData: unknown): Promise<ActionResult> {
  const result = PaymentAccountUpdateSchema.safeParse(formData);
  if (!result.success) {
    return {
      success: false,
      message: result.error.errors[0]?.message || 'Validation failed',
    };
  }

  try {
    const api = await getAuthorizedApiClient();
    await api.paymentAccounts.update(result.data.id, result.data);
    revalidatePath('/payment-accounts');
    return {
      success: true,
      message: 'Payment account updated successfully.',
    };
  } catch (error: any) {
    return {
      success: false,
      message: formatErrorMessage(error, 'Failed to update payment account'),
    };
  }
}

export async function deletePaymentAccountAction(id: number): Promise<ActionResult> {
  try {
    const api = await getAuthorizedApiClient();
    await api.paymentAccounts.delete(id);
    revalidatePath('/payment-accounts');
    return {
      success: true,
      message: 'Payment account deleted successfully.',
    };
  } catch (error: any) {
    return {
      success: false,
      message: formatErrorMessage(error, 'Failed to delete payment account'),
    };
  }
}
