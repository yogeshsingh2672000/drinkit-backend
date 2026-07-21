import { z } from 'zod';

const nonEmpty = (d: object) => Object.keys(d).length > 0;

export const updateProfileSchema = z
  .object({
    fullName: z.string().trim().min(1).max(120).optional(),
    phone: z.string().trim().max(30).nullable().optional(),
    dateOfBirth: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date of birth must be YYYY-MM-DD')
      .optional(),
  })
  .refine(nonEmpty, { message: 'No fields to update' });

export const createAddressSchema = z.object({
  label: z.string().trim().max(40).nullable().optional(),
  contactName: z.string().trim().min(1).max(120),
  contactPhone: z.string().trim().min(4).max(30),
  line1: z.string().trim().min(1).max(200),
  line2: z.string().trim().max(200).nullable().optional(),
  city: z.string().trim().min(1).max(100),
  state: z.string().trim().max(100).nullable().optional(),
  pincode: z.string().trim().min(3).max(12),
  isDefault: z.boolean().optional(),
});

export const updateAddressSchema = createAddressSchema
  .partial()
  .refine(nonEmpty, { message: 'No fields to update' });

export const addressIdParam = z.object({
  id: z.coerce.number().int().positive(),
});

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export type CreateAddressInput = z.infer<typeof createAddressSchema>;
export type UpdateAddressInput = z.infer<typeof updateAddressSchema>;
