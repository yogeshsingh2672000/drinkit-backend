import { z } from 'zod';

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export type Pagination = z.infer<typeof paginationSchema>;

/** Prisma skip/take from page/limit. */
export function paginate(page: number, limit: number): { skip: number; take: number } {
  return { skip: (page - 1) * limit, take: limit };
}

export interface ListResponse<T> {
  items: T[];
  page: number;
  limit: number;
  total: number;
  hasMore: boolean;
}

export function buildListResponse<T>(items: T[], page: number, limit: number, total: number): ListResponse<T> {
  return { items, page, limit, total, hasMore: page * limit < total };
}
