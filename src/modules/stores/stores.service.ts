import { Prisma } from '@prisma/client';
import { prisma } from '../../config/db';
import { NotFound } from '../../lib/errors';
import { paginate, buildListResponse } from '../../lib/pagination';
import type { ListStoresQuery } from './stores.schemas';

export const storesService = {
  async list({ page, limit, search }: ListStoresQuery) {
    const where: Prisma.StoreWhereInput = {
      isActive: true,
      ...(search ? { name: { contains: search, mode: 'insensitive' } } : {}),
    };
    const { skip, take } = paginate(page, limit);
    const [items, total] = await Promise.all([
      prisma.store.findMany({ where, orderBy: { name: 'asc' }, skip, take }),
      prisma.store.count({ where }),
    ]);
    return buildListResponse(items, page, limit, total);
  },

  async getById(id: number) {
    const store = await prisma.store.findUnique({ where: { id } });
    if (!store || !store.isActive) throw NotFound('Store not found');
    return store;
  },
};
