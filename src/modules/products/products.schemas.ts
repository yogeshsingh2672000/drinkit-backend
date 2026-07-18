import { z } from 'zod';
import { paginationSchema } from '../../lib/pagination';

export const listProductsQuerySchema = paginationSchema.extend({
  storeId: z.coerce.number().int().positive(),
  search: z.string().trim().min(1).optional(),
  categoryId: z.coerce.number().int().positive().optional(),
  minPrice: z.coerce.number().int().min(0).optional(),
  maxPrice: z.coerce.number().int().min(0).optional(),
  sort: z.enum(['price_asc', 'price_desc', 'newest', 'name']).default('newest'),
  availableOnly: z
    .enum(['true', 'false'])
    .default('true')
    .transform((v) => v === 'true'),
});

export const productIdParamsSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export type ListProductsQuery = z.infer<typeof listProductsQuerySchema>;
export type ProductIdParams = z.infer<typeof productIdParamsSchema>;
