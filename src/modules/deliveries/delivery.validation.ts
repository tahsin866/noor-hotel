import { z } from 'zod';

const deliveryItemSchema = z.object({
  product_meal_id: z.number().int().positive(),
  quantity: z.number().positive(),
});

export const createDeliverySchema = z.object({
  product_id: z.number().int().positive(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  notes: z.string().optional(),
  items: z.array(deliveryItemSchema).min(1, 'At least one item required'),
});

export const updateDeliverySchema = z.object({
  status: z.enum(['pending', 'dispatched', 'delivered', 'cancelled']).optional(),
  notes: z.string().optional(),
});
