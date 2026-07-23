import { z } from 'zod';

export const createPaymentSchema = z.object({
  invoice_id: z.number().int().positive(),
  amount: z.number().positive(),
  method: z.enum(['cash', 'bank_transfer', 'cheque', 'card']).default('cash'),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  reference: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
});
