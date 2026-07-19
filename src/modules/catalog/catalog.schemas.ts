import { z } from 'zod';
import { paginationSchema } from '../../lib/pagination';

export const listCatalogQuerySchema = paginationSchema.extend({
  search: z.string().trim().min(1).optional(),
  categoryId: z.coerce.number().int().positive().optional(),
  sort: z.enum(['newest', 'rating', 'price_asc', 'price_desc', 'name']).default('newest'),
  minRating: z.coerce.number().min(0).max(5).optional(),
  inStockOnly: z
    .enum(['true', 'false'])
    .default('false')
    .transform((v) => v === 'true'),
});

export const catalogIdParamsSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export type ListCatalogQuery = z.infer<typeof listCatalogQuerySchema>;
export type CatalogIdParams = z.infer<typeof catalogIdParamsSchema>;
