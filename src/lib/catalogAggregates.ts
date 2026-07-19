import { Prisma } from '@prisma/client';

/**
 * Recomputes the denormalized aggregate fields on a CatalogProduct so the
 * cross-store browse can sort/badge without raw SQL:
 *   - minPriceCents / offerCount — from purchasable offers (available + in stock)
 *   - avgRating / ratingCount    — from all reviews
 *
 * Accepts either the base `prisma` client or a transaction client, so callers
 * can run it standalone or inside a `$transaction`. Invoke after any offer,
 * review, or stock change that could move these values.
 */
export async function recalcCatalogAggregates(
  tx: Prisma.TransactionClient,
  catalogProductId: number,
): Promise<void> {
  const priceAgg = await tx.offer.aggregate({
    where: { catalogProductId, isAvailable: true, stockQty: { gt: 0 } },
    _min: { priceCents: true },
    _count: { _all: true },
  });
  const ratingAgg = await tx.review.aggregate({
    where: { catalogProductId },
    _avg: { rating: true },
    _count: { _all: true },
  });

  await tx.catalogProduct.update({
    where: { id: catalogProductId },
    data: {
      minPriceCents: priceAgg._min.priceCents ?? null,
      offerCount: priceAgg._count._all,
      avgRating: ratingAgg._avg.rating ?? 0,
      ratingCount: ratingAgg._count._all,
    },
  });
}
