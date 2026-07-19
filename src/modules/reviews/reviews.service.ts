import { prisma } from '../../config/db';
import { NotFound, Forbidden } from '../../lib/errors';
import { paginate, buildListResponse } from '../../lib/pagination';
import { recalcCatalogAggregates } from '../../lib/catalogAggregates';
import type { Pagination } from '../../lib/pagination';
import type { Role } from '../../lib/jwt';
import type { CreateReviewInput } from './reviews.schemas';

type AuthUser = { id: number; role: Role };

export const reviewsService = {
  async listForCatalog(catalogProductId: number, { page, limit }: Pagination) {
    const exists = await prisma.catalogProduct.findUnique({
      where: { id: catalogProductId },
      select: { id: true },
    });
    if (!exists) throw NotFound('Product not found');

    const { skip, take } = paginate(page, limit);
    const [rows, total] = await Promise.all([
      prisma.review.findMany({
        where: { catalogProductId },
        orderBy: { createdAt: 'desc' },
        skip,
        take,
        include: { user: { select: { fullName: true } } },
      }),
      prisma.review.count({ where: { catalogProductId } }),
    ]);

    const items = rows.map((r) => ({
      id: r.id,
      rating: r.rating,
      comment: r.comment,
      userName: r.user.fullName,
      createdAt: r.createdAt,
    }));
    return buildListResponse(items, page, limit, total);
  },

  /**
   * Creates or updates the caller's review for a product. Gated: the user must
   * have an order line item for this catalog product (i.e. they purchased it).
   */
  async upsertReview(userId: number, catalogProductId: number, input: CreateReviewInput) {
    const product = await prisma.catalogProduct.findUnique({
      where: { id: catalogProductId },
      select: { id: true },
    });
    if (!product) throw NotFound('Product not found');

    const purchased = await prisma.orderItem.findFirst({
      where: { catalogProductId, order: { userId } },
      select: { id: true },
    });
    if (!purchased) throw Forbidden('You can only review products you have purchased');

    return prisma.$transaction(async (tx) => {
      const review = await tx.review.upsert({
        where: { catalogProductId_userId: { catalogProductId, userId } },
        create: { catalogProductId, userId, rating: input.rating, comment: input.comment ?? null },
        update: { rating: input.rating, comment: input.comment ?? null },
      });
      await recalcCatalogAggregates(tx, catalogProductId);
      return review;
    });
  },

  async deleteReview(user: AuthUser, reviewId: number) {
    const review = await prisma.review.findUnique({ where: { id: reviewId } });
    if (!review) throw NotFound('Review not found');
    if (review.userId !== user.id && user.role !== 'admin') {
      throw Forbidden('You can only delete your own review');
    }
    await prisma.$transaction(async (tx) => {
      await tx.review.delete({ where: { id: reviewId } });
      await recalcCatalogAggregates(tx, review.catalogProductId);
    });
    return { success: true };
  },
};
