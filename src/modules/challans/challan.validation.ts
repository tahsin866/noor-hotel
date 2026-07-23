import { z } from 'zod';

const challanItemSchema = z.object({
  po_item_id: z.number().int().positive().optional(),
  product_meal_id: z.number().int().positive().optional(),
  quantity: z.number().min(0),
});

export const createChallanSchema = z.object({
  delivery_id: z.number().int().positive().optional(),
  product_id: z.number().int().positive().optional(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  address: z.string().optional().nullable(),
  notes: z.string().optional(),
  items: z.array(challanItemSchema).min(1, 'At least one item required'),
});

export const updateChallanSchema = z.object({
  status: z.enum(['draft', 'pending', 'dispatched', 'confirmed', 'cancelled']).optional(),
});
