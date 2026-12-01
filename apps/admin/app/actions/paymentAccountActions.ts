'use server';

import { revalidatePath } from 'next/cache';
import { apiClient, type PaymentAccountDto } from '@egp/api-client';
import { PaymentAccountCreateSchema, PaymentAccountUpdateSchema } from '@egp/schema';
import type { ActionResult } from './clientActions';
import { formatErrorMessage } from '@/lib/format-error';

export async function fetchPaymentAccountsAction(): Promise<PaymentAccountDto[]> {
  try {
    return await apiClient.paymentAccounts.getAll(false, { cache: 'no-store' });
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
    const res = await apiClient.paymentAccounts.create(result.data);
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
    await apiClient.paymentAccounts.update(result.data.id, result.data);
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
    await apiClient.paymentAccounts.delete(id);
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
