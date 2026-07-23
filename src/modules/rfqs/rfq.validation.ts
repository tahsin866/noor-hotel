import { z } from 'zod';

const rfqItemSchema = z.object({
  product_id: z.number().int().positive(),
  quantity: z.number().positive(),
  unit_price: z.number().min(0).default(0),
});

export const createRfqSchema = z.object({
  party_id: z.number().int().positive(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  notes: z.string().optional(),
  items: z.array(rfqItemSchema).min(1, 'At least one item required'),
});

export const updateRfqSchema = z.object({
  notes: z.string().optional(),
  status: z.enum(['draft', 'pending', 'sent', 'quoted', 'cancelled']).optional(),
});
