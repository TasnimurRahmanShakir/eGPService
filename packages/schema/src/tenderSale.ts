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

const validateSellAndSoldClient = (
  data: { sell: number; soldClient?: string },
  ctx: z.RefinementCtx
) => {
  const hasSell = (data.sell ?? 0) > 0;
  const hasSoldClient = (data.soldClient ?? '').trim().length > 0;
  if (hasSell && !hasSoldClient) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['soldClient'],
      message: 'Sold Client is required when Selling Price is entered.',
    });
  } else if (hasSoldClient && !hasSell) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['sell'],
      message: 'Selling Price is required when Sold Client is entered.',
    });
  }
};

export const TenderSaleCreateSchema = TenderSaleBaseSchema.superRefine(validateSellAndSoldClient);

export const TenderSaleUpdateSchema = TenderSaleBaseSchema.extend({
  id: z.number().int().positive('Valid ID is required'),
}).superRefine(validateSellAndSoldClient);

export type TenderSaleCreateInput = z.infer<typeof TenderSaleCreateSchema>;
export type TenderSaleUpdateInput = z.infer<typeof TenderSaleUpdateSchema>;
