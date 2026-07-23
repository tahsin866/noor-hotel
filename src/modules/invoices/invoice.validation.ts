import { z } from 'zod';

export const createInvoiceSchema = z.object({
  party_id: z.number().int().positive(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  due_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  challan_ids: z.array(z.number().int().positive()).min(1, 'At least one challan required'),
  notes: z.string().optional(),
});

export const updateInvoiceSchema = z.object({
  status: z.enum(['draft', 'sent', 'paid', 'partially_paid', 'overdue', 'cancelled']).optional(),
  notes: z.string().optional(),
});
