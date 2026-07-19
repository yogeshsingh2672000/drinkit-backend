import { z } from 'zod';
import { paginationSchema } from '../../lib/pagination';

export const listReviewsQuerySchema = paginationSchema;

export const createReviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().max(1000).optional(),
});

export const reviewIdParamsSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export type CreateReviewInput = z.infer<typeof createReviewSchema>;
export type ReviewIdParams = z.infer<typeof reviewIdParamsSchema>;
