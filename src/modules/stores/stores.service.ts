import { Prisma } from '@prisma/client';
import { prisma } from '../../config/db';
import { NotFound } from '../../lib/errors';
import { paginate, buildListResponse } from '../../lib/pagination';
import type { ListStoresQuery, ShelfQuery } from './stores.schemas';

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

  /** Browse a single seller's shelf (their offers joined with catalog data). */
  async shelf(storeId: number, query: ShelfQuery) {
    const store = await prisma.store.findUnique({ where: { id: storeId } });
    if (!store || !store.isActive) throw NotFound('Store not found');

    const { page, limit, search, categoryId, sort, availableOnly } = query;
    const cpWhere: Prisma.CatalogProductWhereInput = { isActive: true };
    if (categoryId !== undefined) cpWhere.categoryId = categoryId;
    if (search) cpWhere.name = { contains: search, mode: 'insensitive' };

    const where: Prisma.OfferWhereInput = { storeId, catalogProduct: cpWhere };
    if (availableOnly) {
      where.isAvailable = true;
      where.stockQty = { gt: 0 };
    }

    const orderBy: Prisma.OfferOrderByWithRelationInput =
      sort === 'price_asc'
        ? { priceCents: 'asc' }
        : sort === 'price_desc'
          ? { priceCents: 'desc' }
          : sort === 'name'
            ? { catalogProduct: { name: 'asc' } }
            : { createdAt: 'desc' };

    const { skip, take } = paginate(page, limit);
    const [rows, total] = await Promise.all([
      prisma.offer.findMany({
        where,
        orderBy,
        skip,
        take,
        include: {
          catalogProduct: {
            select: {
              id: true,
              name: true,
              brand: true,
              avgRating: true,
              ratingCount: true,
              categoryId: true,
              category: { select: { id: true, name: true, slug: true } },
              images: { orderBy: { sortOrder: 'asc' }, take: 1, select: { url: true } },
            },
          },
        },
      }),
      prisma.offer.count({ where }),
    ]);

    const items = rows.map((o) => ({
      offerId: o.id,
      catalogProductId: o.catalogProductId,
      name: o.catalogProduct.name,
      brand: o.catalogProduct.brand,
      primaryImageUrl: o.catalogProduct.images[0]?.url ?? null,
      priceCents: o.priceCents,
      currency: o.currency,
      stockQty: o.stockQty,
      isAvailable: o.isAvailable && o.stockQty > 0,
      avgRating: o.catalogProduct.avgRating,
      ratingCount: o.catalogProduct.ratingCount,
      categoryId: o.catalogProduct.categoryId,
      category: o.catalogProduct.category,
    }));
    return buildListResponse(items, page, limit, total);
  },
};
