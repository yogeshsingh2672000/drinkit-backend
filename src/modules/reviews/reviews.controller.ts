import { Request, Response } from 'express';
import { reviewsService } from './reviews.service';
import type { Pagination } from '../../lib/pagination';
import type { CreateReviewInput, ReviewIdParams } from './reviews.schemas';

// The catalog product id arrives as the `:id` route param on /catalog/:id/reviews.
type CatalogIdParam = { id: number };

export const reviewsController = {
  async list(_req: Request, res: Response) {
    const { params, query } = res.locals.validated as { params: CatalogIdParam; query: Pagination };
    res.json(await reviewsService.listForCatalog(params.id, query));
  },

  async create(req: Request, res: Response) {
    const { params, body } = res.locals.validated as { params: CatalogIdParam; body: CreateReviewInput };
    res.status(201).json(await reviewsService.upsertReview(req.user!.id, params.id, body));
  },

  async remove(req: Request, res: Response) {
    const { params } = res.locals.validated as { params: ReviewIdParams };
    res.json(await reviewsService.deleteReview(req.user!, params.id));
  },
};
