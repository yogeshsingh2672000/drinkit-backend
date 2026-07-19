import { Prisma } from '@prisma/client';
import { prisma } from '../../config/db';
import { assertStoreAccess } from '../../middleware/requireStoreAccess';
import { NotFound, Conflict } from '../../lib/errors';
import { paginate, buildListResponse } from '../../lib/pagination';
import { recalcCatalogAggregates } from '../../lib/catalogAggregates';
import type { Role } from '../../lib/jwt';
import type { CreateOfferInput, UpdateOfferInput, ListOffersQuery } from './offers.schemas';

type AuthUser = { id: number; role: Role };

/** Shapes an offer joined with its catalog product for the management list. */
function formatOfferAdmin(
  o: Prisma.OfferGetPayload<{
    include: {
      store: { select: { id: true; name: true } };
      catalogProduct: {
        select: {
          id: true;
          name: true;
          brand: true;
          category: { select: { id: true; name: true; slug: true } };
          images: { select: { url: true } };
        };
      };
    };
  }>,
) {
  return {
    id: o.id,
    storeId: o.storeId,
    storeName: o.store.name,
    catalogProductId: o.catalogProductId,
    name: o.catalogProduct.name,
    brand: o.catalogProduct.brand,
    category: o.catalogProduct.category,
    imageUrl: o.catalogProduct.images[0]?.url ?? null,
    priceCents: o.priceCents,
    currency: o.currency,
    stockQty: o.stockQty,
    isAvailable: o.isAvailable,
    sku: o.sku,
  };
}

const adminInclude = {
  store: { select: { id: true, name: true } },
  catalogProduct: {
    select: {
      id: true,
      name: true,
      brand: true,
      category: { select: { id: true, name: true, slug: true } },
      images: { orderBy: { sortOrder: 'asc' as const }, take: 1, select: { url: true } },
    },
  },
} satisfies Prisma.OfferInclude;

export const offersService = {
  async list(user: AuthUser, query: ListOffersQuery) {
    const { page, limit, storeId, search } = query;
    const where: Prisma.OfferWhereInput = {};

    if (user.role === 'admin') {
      if (storeId) where.storeId = storeId;
    } else {
      const memberships = await prisma.storeManager.findMany({
        where: { userId: user.id },
        select: { storeId: true },
      });
      const ids = memberships.map((m) => m.storeId);
      where.storeId = storeId && ids.includes(storeId) ? storeId : { in: ids };
    }
    if (search) where.catalogProduct = { name: { contains: search, mode: 'insensitive' } };

    const { skip, take } = paginate(page, limit);
    const [rows, total] = await Promise.all([
      prisma.offer.findMany({ where, orderBy: { createdAt: 'desc' }, skip, take, include: adminInclude }),
      prisma.offer.count({ where }),
    ]);
    return buildListResponse(rows.map(formatOfferAdmin), page, limit, total);
  },

  async create(user: AuthUser, input: CreateOfferInput) {
    await assertStoreAccess(user, input.storeId);
    const product = await prisma.catalogProduct.findUnique({
      where: { id: input.catalogProductId },
      select: { id: true },
    });
    if (!product) throw NotFound('Catalog product not found');

    const existing = await prisma.offer.findUnique({
      where: {
        catalogProductId_storeId: {
          catalogProductId: input.catalogProductId,
          storeId: input.storeId,
        },
      },
    });
    if (existing) throw Conflict('This store already lists this product');

    const offer = await prisma.$transaction(async (tx) => {
      const o = await tx.offer.create({
        data: {
          storeId: input.storeId,
          catalogProductId: input.catalogProductId,
          priceCents: input.priceCents,
          currency: input.currency,
          stockQty: input.stockQty,
          isAvailable: input.isAvailable,
          sku: input.sku ?? null,
        },
        include: adminInclude,
      });
      await recalcCatalogAggregates(tx, input.catalogProductId);
      return o;
    });
    return formatOfferAdmin(offer);
  },

  async update(user: AuthUser, id: number, input: UpdateOfferInput) {
    const offer = await prisma.offer.findUnique({ where: { id } });
    if (!offer) throw NotFound('Offer not found');
    await assertStoreAccess(user, offer.storeId);

    const updated = await prisma.$transaction(async (tx) => {
      const o = await tx.offer.update({
        where: { id },
        data: {
          priceCents: input.priceCents,
          currency: input.currency,
          stockQty: input.stockQty,
          isAvailable: input.isAvailable,
          sku: input.sku,
        },
        include: adminInclude,
      });
      await recalcCatalogAggregates(tx, offer.catalogProductId);
      return o;
    });
    return formatOfferAdmin(updated);
  },

  async updateStock(user: AuthUser, id: number, stockQty: number) {
    const offer = await prisma.offer.findUnique({ where: { id } });
    if (!offer) throw NotFound('Offer not found');
    await assertStoreAccess(user, offer.storeId);

    const updated = await prisma.$transaction(async (tx) => {
      const o = await tx.offer.update({ where: { id }, data: { stockQty }, include: adminInclude });
      await recalcCatalogAggregates(tx, offer.catalogProductId);
      return o;
    });
    return formatOfferAdmin(updated);
  },

  async remove(user: AuthUser, id: number) {
    const offer = await prisma.offer.findUnique({ where: { id } });
    if (!offer) throw NotFound('Offer not found');
    await assertStoreAccess(user, offer.storeId);

    await prisma.$transaction(async (tx) => {
      await tx.offer.delete({ where: { id } });
      await recalcCatalogAggregates(tx, offer.catalogProductId);
    });
    return { success: true };
  },
};
