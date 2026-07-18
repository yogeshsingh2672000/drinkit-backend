import { RequestHandler } from 'express';
import { ZodType } from 'zod';

export interface ValidationSchemas {
  body?: ZodType;
  query?: ZodType;
  params?: ZodType;
}

export interface Validated {
  body?: unknown;
  query?: unknown;
  params?: unknown;
}

/**
 * Validates request parts with Zod and stores the parsed (coerced) values on
 * `res.locals.validated`. We do NOT reassign req.query/req.params because those
 * are getter-only in Express and cannot be overwritten. Controllers read the
 * typed values from res.locals.validated. A ZodError thrown here is turned into
 * a 400 by the central error handler.
 */
export const validate =
  (schemas: ValidationSchemas): RequestHandler =>
  (req, res, next) => {
    const validated: Validated = {};
    if (schemas.body) validated.body = schemas.body.parse(req.body);
    if (schemas.query) validated.query = schemas.query.parse(req.query);
    if (schemas.params) validated.params = schemas.params.parse(req.params);
    res.locals.validated = validated;
    next();
  };
