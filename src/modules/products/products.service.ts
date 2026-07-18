import { Prisma } from '@prisma/client';
import { prisma } from '../../config/db';
import { paginate, buildListResponse } from '../../lib/pagination';
import { NotFound } from '../../lib/errors';
import type { ListProductsQuery } from './products.schemas';

const orderByMap: Record<ListProductsQuery['sort'], Prisma.ProductOrderByWithRelationInput> = {
  price_asc: { priceCents: 'asc' },
  price_desc: { priceCents: 'desc' },
  name: { name: 'asc' },
  newest: { createdAt: 'desc' },
};

export const productsService = {
  async list(filters: ListProductsQuery) {
    const { page, limit, storeId, search, categoryId, minPrice, maxPrice, sort, availableOnly } =
      filters;

    const where: Prisma.ProductWhereInput = { storeId };
    if (availableOnly) where.isAvailable = true;
    if (categoryId !== undefined) where.categoryId = categoryId;
    if (search) where.name = { contains: search, mode: 'insensitive' };
    if (minPrice !== undefined || maxPrice !== undefined) {
      where.priceCents = {
        ...(minPrice !== undefined ? { gte: minPrice } : {}),
        ...(maxPrice !== undefined ? { lte: maxPrice } : {}),
      };
    }

    const { skip, take } = paginate(page, limit);
    const [items, total] = await Promise.all([
      prisma.product.findMany({ where, orderBy: orderByMap[sort], skip, take }),
      prisma.product.count({ where }),
    ]);
    return buildListResponse(items, page, limit, total);
  },

  async getById(id: number) {
    const product = await prisma.product.findUnique({
      where: { id },
      include: { category: { select: { id: true, name: true, slug: true } } },
    });
    if (!product) throw NotFound('Product not found');
    return product;
  },
};
