import { z } from 'zod';

const quoteItemSchema = z.object({
  product_id: z.number().int().positive(),
  quantity: z.number().positive(),
  unit_price: z.number().min(0),
  vat_rate: z.number().min(0).max(100).default(15),
});

export const createQuotationSchema = z.object({
  rfq_id: z.number().int().positive(),
  party_id: z.number().int().positive(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  notes: z.string().optional(),
  items: z.array(quoteItemSchema).min(1, 'At least one item required'),
});

export const updateQuotationSchema = z.object({
  status: z.enum(['pending', 'sent', 'accepted', 'rejected']).optional(),
  notes: z.string().optional(),
});
