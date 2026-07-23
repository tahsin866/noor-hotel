import { z } from 'zod';

export const createPartySchema = z.object({
  name: z.string().min(1),
  type: z.enum(['supplier', 'customer', 'both']).default('both'),
  contact_person: z.string().optional(),
  email: z.string().email().optional().nullable(),
  phone: z.string().optional().nullable(),
  address: z.string().optional().nullable(),
  has_agreement: z.coerce.number().optional().default(0),
  agreement_type: z.string().optional().nullable(),
  agreement_start_date: z.string().optional().nullable(),
  agreement_end_date: z.string().optional().nullable(),
  agreement_value: z.coerce.number().optional().nullable(),
  agreement_notes: z.string().optional().nullable(),
});

export const updatePartySchema = createPartySchema.partial();
