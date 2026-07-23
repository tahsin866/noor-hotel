import { z } from 'zod';

export const createPoSchema = z.object({
  quotation_id: z.number().int().positive(),
  party_id: z.number().int().positive(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  po_number: z.string().min(1).optional(),
  notes: z.string().optional(),
  items: z.array(z.object({
    product_id: z.number().int().positive(),
    quantity: z.number().int().min(1),
    unit_price: z.number().min(0),
    meal_type: z.enum(['breakfast', 'lunch', 'dinner', 'snack']).default('lunch'),
  })).min(1),
});

export const updatePoSchema = z.object({
  status: z.enum(['draft', 'pending', 'confirmed', 'partially_delivered', 'fully_delivered', 'closed', 'cancelled']).optional(),
  notes: z.string().optional(),
});
