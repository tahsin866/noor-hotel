import { z } from 'zod';

const mealItemSchema = z.object({
  meal_type: z.enum(['breakfast', 'lunch', 'dinner', 'snack']),
  quantity: z.number().min(0),
  unit_price: z.number().min(0),
  description: z.string().optional(),
});

export const createProductSchema = z.object({
  name: z.string().min(1),
  code: z.string().optional(),
  unit: z.string().default('pcs'),
  unit_price: z.number().min(0).default(0),
  vat_rate: z.number().min(0).max(100).default(15),
  description: z.string().optional(),
  customer_po_number: z.string().optional().nullable(),
  party_id: z.number().int().positive().nullable().optional(),
  meals: z.array(mealItemSchema).optional(),
});

export const updateProductSchema = z.object({
  name: z.string().min(1).optional(),
  code: z.string().optional(),
  unit: z.string().optional(),
  unit_price: z.number().min(0).optional(),
  vat_rate: z.number().min(0).max(100).optional(),
  description: z.string().optional(),
  customer_po_number: z.string().optional().nullable(),
  party_id: z.number().int().positive().nullable().optional(),
  meals: z.array(mealItemSchema).optional(),
});
