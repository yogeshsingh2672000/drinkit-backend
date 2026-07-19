import { Prisma } from '@prisma/client';
import { prisma } from '../../config/db';
import { NotFound } from '../../lib/errors';
import { paginate, buildListResponse } from '../../lib/pagination';
import type { ListCatalogQuery } from './catalog.schemas';

const orderByMap: Record<ListCatalogQuery['sort'], Prisma.CatalogProductOrderByWithRelationInput> = {
  newest: { createdAt: 'desc' },
  rating: { avgRating: 'desc' },
  price_asc: { minPriceCents: { sort: 'asc', nulls: 'last' } },
  price_desc: { minPriceCents: { sort: 'desc', nulls: 'last' } },
  name: { name: 'asc' },
};

export const catalogService = {
  /** Cross-store browse/search over active catalog products. */
  async list(filters: ListCatalogQuery) {
    const { page, limit, search, categoryId, sort, minRating, inStockOnly } = filters;

    const where: Prisma.CatalogProductWhereInput = { isActive: true };
    if (categoryId !== undefined) where.categoryId = categoryId;
    if (minRating !== undefined) where.avgRating = { gte: minRating };
    if (inStockOnly) where.offerCount = { gt: 0 };
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { brand: { contains: search, mode: 'insensitive' } },
      ];
    }

    const { skip, take } = paginate(page, limit);
    const [rows, total] = await Promise.all([
      prisma.catalogProduct.findMany({
        where,
        orderBy: orderByMap[sort],
        skip,
        take,
        include: {
          category: { select: { id: true, name: true, slug: true } },
          images: { orderBy: { sortOrder: 'asc' }, take: 1, select: { url: true } },
        },
      }),
      prisma.catalogProduct.count({ where }),
    ]);

    const items = rows.map((p) => ({
      id: p.id,
      name: p.name,
      slug: p.slug,
      brand: p.brand,
      categoryId: p.categoryId,
      category: p.category,
      primaryImageUrl: p.images[0]?.url ?? null,
      avgRating: p.avgRating,
      ratingCount: p.ratingCount,
      offerCount: p.offerCount,
      minPriceCents: p.minPriceCents,
      currency: 'INR',
    }));
    return buildListResponse(items, page, limit, total);
  },

  /** Full drink detail: images, rating, and all available seller offers (price asc). */
  async getById(id: number) {
    const p = await prisma.catalogProduct.findFirst({
      where: { id, isActive: true },
      include: {
        category: { select: { id: true, name: true, slug: true } },
        images: { orderBy: { sortOrder: 'asc' } },
        offers: {
          where: { isAvailable: true },
          orderBy: { priceCents: 'asc' },
          include: { store: { select: { id: true, name: true, slug: true } } },
        },
      },
    });
    if (!p) throw NotFound('Product not found');

    return {
      id: p.id,
      name: p.name,
      slug: p.slug,
      description: p.description,
      brand: p.brand,
      abv: p.abv,
      volumeMl: p.volumeMl,
      categoryId: p.categoryId,
      category: p.category,
      avgRating: p.avgRating,
      ratingCount: p.ratingCount,
      images: p.images.map((img) => ({ id: img.id, url: img.url, sortOrder: img.sortOrder })),
      offers: p.offers.map((o) => ({
        id: o.id,
        storeId: o.storeId,
        storeName: o.store.name,
        storeSlug: o.store.slug,
        priceCents: o.priceCents,
        currency: o.currency,
        stockQty: o.stockQty,
        // "Purchasable" = listed as available AND actually in stock.
        isAvailable: o.isAvailable && o.stockQty > 0,
      })),
    };
  },
};
