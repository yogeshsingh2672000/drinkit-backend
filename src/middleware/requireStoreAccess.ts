import { RequestHandler } from 'express';
import { prisma } from '../config/db';
import { Role } from '../lib/jwt';
import { Unauthorized, Forbidden, BadRequest } from '../lib/errors';

/**
 * Throws unless the user is an admin, or a store_manager assigned to the store.
 * Use this in controllers/services after resolving a resource's storeId
 * (e.g. editing a product by id, where storeId isn't in the request).
 */
export async function assertStoreAccess(
  user: { id: number; role: Role },
  storeId: number,
): Promise<void> {
  if (user.role === 'admin') return;
  if (user.role !== 'store_manager') throw Forbidden('Insufficient permissions');
  const membership = await prisma.storeManager.findUnique({
    where: { storeId_userId: { storeId, userId: user.id } },
  });
  if (!membership) throw Forbidden('You do not manage this store');
}

/**
 * Middleware form: resolves storeId from params.storeId, body.storeId, or
 * query.storeId and enforces access. For routes where the store is identified
 * directly in the request.
 */
export const requireStoreAccess: RequestHandler = async (req, _res, next) => {
  if (!req.user) throw Unauthorized();
  const raw =
    (req.params && (req.params as Record<string, unknown>).storeId) ??
    (req.body && (req.body as Record<string, unknown>).storeId) ??
    (req.query && (req.query as Record<string, unknown>).storeId);
  const storeId = Number(raw);
  if (raw === undefined || raw === null || raw === '' || Number.isNaN(storeId)) {
    throw BadRequest('storeId is required');
  }
  await assertStoreAccess(req.user, storeId);
  next();
};
