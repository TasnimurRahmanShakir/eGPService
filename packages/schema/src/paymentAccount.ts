import { z } from 'zod';

export const PaymentAccountCreateSchema = z.object({
  accountType: z.enum(['Bank', 'MFS']),
  providerName: z.string().min(1, 'Provider / Bank name is required').max(150),
  accountName: z.string().max(200).optional().default(''),
  accountNumber: z.string().min(1, 'Account / MFS number is required').max(100),
  branchName: z.string().max(150).optional().nullable().default(''),
  routingNumber: z.string().max(50).optional().nullable().default(''),
  accountCategory: z.string().max(50).optional().nullable().default(''),
  displayOrder: z
    .preprocess((v) => (v === '' || v === null || v === undefined ? 0 : Number(v) || 0), z.number().int().default(0)),
  isActive: z.boolean().default(true),
});

export const PaymentAccountUpdateSchema = PaymentAccountCreateSchema.extend({
  id: z.number().int().positive(),
});

export type PaymentAccountCreateInput = z.infer<typeof PaymentAccountCreateSchema>;
export type PaymentAccountUpdateInput = z.infer<typeof PaymentAccountUpdateSchema>;
