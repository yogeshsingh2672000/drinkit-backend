import { Router } from 'express';
import { validate } from '../../middleware/validate';
import { requireAuth } from '../../middleware/auth';
import { validatePaginationByRole } from '../../lib/pagination';
import { catalogController } from './catalog.controller';
import { reviewsController } from '../reviews/reviews.controller';
import { listCatalogQuerySchema, catalogIdParamsSchema } from './catalog.schemas';
import { listReviewsQuerySchema, createReviewSchema } from '../reviews/reviews.schemas';

export const catalogRouter = Router();

catalogRouter.get(
  '/',
  validate({ query: listCatalogQuerySchema }),
  validatePaginationByRole,
  catalogController.list,
);
catalogRouter.get('/:id', validate({ params: catalogIdParamsSchema }), catalogController.getById);

// Reviews for a catalog product (list is public; posting requires auth + purchase).
catalogRouter.get(
  '/:id/reviews',
  validate({ params: catalogIdParamsSchema, query: listReviewsQuerySchema }),
  validatePaginationByRole,
  reviewsController.list,
);
catalogRouter.post(
  '/:id/reviews',
  requireAuth,
  validate({ params: catalogIdParamsSchema, body: createReviewSchema }),
  reviewsController.create,
);
