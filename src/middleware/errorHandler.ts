import { ErrorRequestHandler } from 'express';
import { ZodError } from 'zod';
import { AppError } from '../lib/errors';
import { env } from '../config/env';

// Express recognizes an error handler by its 4-arg signature.
export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof ZodError) {
    res.status(400).json({
      error: { message: 'Validation failed', code: 'VALIDATION_ERROR', details: err.flatten() },
    });
    return;
  }

  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      error: {
        message: err.message,
        code: err.code,
        ...(err.details !== undefined ? { details: err.details } : {}),
      },
    });
    return;
  }

  // Map common Prisma error codes.
  const code = (err as { code?: string })?.code;
  if (code === 'P2002') {
    res.status(409).json({ error: { message: 'Resource already exists', code: 'CONFLICT' } });
    return;
  }
  if (code === 'P2025') {
    res.status(404).json({ error: { message: 'Resource not found', code: 'NOT_FOUND' } });
    return;
  }

  // eslint-disable-next-line no-console
  console.error(err);
  const message =
    env.NODE_ENV === 'production'
      ? 'Internal server error'
      : (err as Error)?.message ?? 'Internal server error';
  res.status(500).json({ error: { message, code: 'INTERNAL' } });
};
