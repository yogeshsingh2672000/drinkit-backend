import { Router } from 'express';
import { validate } from '../../middleware/validate';
import { requireAuth } from '../../middleware/auth';
import { reviewsController } from './reviews.controller';
import { reviewIdParamsSchema } from './reviews.schemas';

export const reviewsRouter = Router();

// Review create/list live under /catalog/:id/reviews (see catalog.routes).
// This router only owns deletion of a review by its own id.
reviewsRouter.use(requireAuth);
reviewsRouter.delete('/:id', validate({ params: reviewIdParamsSchema }), reviewsController.remove);
