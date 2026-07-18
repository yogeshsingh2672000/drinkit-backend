import { z } from 'zod';
import { paginationSchema } from '../../lib/pagination';

export const listStoresQuerySchema = paginationSchema.extend({
  search: z.string().trim().min(1).optional(),
});

export const storeIdParamsSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export type ListStoresQuery = z.infer<typeof listStoresQuerySchema>;
export type StoreIdParams = z.infer<typeof storeIdParamsSchema>;
