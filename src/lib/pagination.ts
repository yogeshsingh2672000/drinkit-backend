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

/**
 * Base page/limit schema. `limit` has NO upper bound here on purpose — the
 * per-role cap is applied by CLAMPING (not rejecting) in
 * `validatePaginationByRole`. Genuinely malformed input (non-numeric, `< 1`)
 * is still rejected with a 400.
 */
export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).default(20),
});

export type Pagination = z.infer<typeof paginationSchema>;

/** Minimal shape of the per-request logger pino-http attaches as `req.log`. */
type RequestLogger = { warn(obj: unknown, msg?: string): void };

/** The max page size a caller may have, from their role (public cap if anon). */
function maxLimitForRole(role: Role | undefined): number {
  return role ? MAX_LIMIT_BY_ROLE[role] : PUBLIC_MAX_LIMIT;
}

/**
 * Resolves `page`/`limit` and applies the caller's role cap. Instead of
 * rejecting an over-large `limit`, it CLAMPS to the role's max and logs a
 * warning (with user + request context) so a developer can review whether the
 * oversized request was benign or abuse. The resolved values are merged into
 * `res.locals.validated.query`, preserving any filters a prior `validate()`
 * already parsed there.
 */
export const validatePaginationByRole: RequestHandler = (req, res, next) => {
  const { page, limit: requestedLimit } = paginationSchema.parse(req.query);
  const maxLimit = maxLimitForRole(req.user?.role);
  const limit = Math.min(requestedLimit, maxLimit);

  if (requestedLimit > maxLimit) {
    const detail = {
      event: 'pagination_limit_clamped',
      userId: req.user?.id ?? null,
      role: req.user?.role ?? 'anonymous',
      method: req.method,
      path: req.originalUrl,
      requestedLimit,
      appliedLimit: limit,
      roleCap: maxLimit,
    };
    const msg = `Pagination limit clamped: requested ${requestedLimit}, returned ${limit} (role cap ${maxLimit})`;
    const log = (req as unknown as { log?: RequestLogger }).log;
    if (log) {
      log.warn(detail, msg);
    } else {
      // eslint-disable-next-line no-console
      console.warn(`[pagination] ${msg}`, detail);
    }
  }

  const existing = (res.locals.validated ?? {}) as { query?: Record<string, unknown> };
  res.locals.validated = { ...existing, query: { ...(existing.query ?? {}), page, limit } };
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
