import { z } from 'zod';
import type { RequestHandler } from 'express';
import type { Role } from './jwt';

/**
 * Maximum page size (`limit`) allowed per role. Customers (and anonymous
 * callers) get the smallest window; staff can pull larger pages for the
 * admin panel's list views. Tune these freely.
 */
export const MAX_LIMIT_BY_ROLE: Record<Role, number> = {
  customer: 50,
  store_manager: 100,
  admin: 200,
};

/** Cap applied to public / unauthenticated listing endpoints. */
const PUBLIC_MAX_LIMIT = MAX_LIMIT_BY_ROLE.customer;

/** Builds a page/limit schema whose `limit` is capped at `maxLimit`. */
export function paginationSchemaWithMax(maxLimit: number) {
  return z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(maxLimit).default(20),
  });
}

/**
 * Default pagination schema (public/customer cap). Public listing endpoints
 * (products, stores) extend this; admin list routes use
 * `validatePaginationByRole` so the cap follows the caller's role instead.
 */
export const paginationSchema = paginationSchemaWithMax(PUBLIC_MAX_LIMIT);

export type Pagination = z.infer<typeof paginationSchema>;

/**
 * Validates `page`/`limit` using a max page size that depends on the
 * authenticated user's role (falls back to the public cap when
 * unauthenticated), then stores the parsed values on
 * `res.locals.validated.query` — same convention as `validate`. An
 * out-of-range limit throws a ZodError, which the central handler turns
 * into the usual 400 VALIDATION_ERROR.
 */
export const validatePaginationByRole: RequestHandler = (req, res, next) => {
  const role = req.user?.role;
  const maxLimit = role ? MAX_LIMIT_BY_ROLE[role] : PUBLIC_MAX_LIMIT;
  const query = paginationSchemaWithMax(maxLimit).parse(req.query);
  const existing = (res.locals.validated ?? {}) as Record<string, unknown>;
  res.locals.validated = { ...existing, query };
  next();
};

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
