import { z } from 'zod';
import { paginationSchema } from '../../lib/pagination';

export const listStoresQuerySchema = paginationSchema.extend({
  search: z.string().trim().min(1).optional(),
});

export const storeIdParamsSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export const shelfParamsSchema = z.object({
  storeId: z.coerce.number().int().positive(),
});

export const shelfQuerySchema = paginationSchema.extend({
  search: z.string().trim().min(1).optional(),
  categoryId: z.coerce.number().int().positive().optional(),
  sort: z.enum(['price_asc', 'price_desc', 'name', 'newest']).default('newest'),
  availableOnly: z
    .enum(['true', 'false'])
    .default('true')
    .transform((v) => v === 'true'),
});

export type ListStoresQuery = z.infer<typeof listStoresQuerySchema>;
export type StoreIdParams = z.infer<typeof storeIdParamsSchema>;
export type ShelfParams = z.infer<typeof shelfParamsSchema>;
export type ShelfQuery = z.infer<typeof shelfQuerySchema>;
