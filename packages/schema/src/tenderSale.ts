import { z } from 'zod';

const numericFallback = z
  .preprocess((val) => {
    if (val === '' || val === null || val === undefined || (typeof val === 'number' && isNaN(val))) {
      return 0;
    }
    const num = Number(val);
    return isNaN(num) ? 0 : num;
  }, z.number().min(0).default(0));

const numericAllowNegative = z
  .preprocess((val) => {
    if (val === '' || val === null || val === undefined || (typeof val === 'number' && isNaN(val))) {
      return 0;
    }
    const num = Number(val);
    return isNaN(num) ? 0 : num;
  }, z.number().default(0));

export const TenderSaleBaseSchema = z.object({
  date: z.string().optional().nullable(),
  organization: z.string().optional().default(''),
  workName: z.string().optional().default(''),
  tenderId: z.string().optional().default(''),
  license: z.string().optional().default(''),
  documentFee: numericFallback,
  paymentBy: z.string().optional().default(''),
  ts: numericFallback,
  margin: numericFallback,
  poCommission: numericFallback,
  cs: numericFallback,
  pg: numericFallback,
  tenderWinner: z.string().optional().default(''),
  noa: z.string().optional().default(''),
  sell: numericFallback,
  totalInvest: numericFallback,
  commission: numericAllowNegative,
  paid: numericFallback,
  totalDiscount: numericFallback,
  due: numericFallback,
  soldClient: z.string().optional().default(''),
  soldClientPhone: z.string().optional().default(''),
  remarks: z.string().optional().default(''),
});

export const TenderSaleCreateSchema = TenderSaleBaseSchema;

export const TenderSaleUpdateSchema = TenderSaleBaseSchema.extend({
  id: z.number().int().positive('Valid ID is required'),
});

export type TenderSaleCreateInput = z.infer<typeof TenderSaleCreateSchema>;
export type TenderSaleUpdateInput = z.infer<typeof TenderSaleUpdateSchema>;
