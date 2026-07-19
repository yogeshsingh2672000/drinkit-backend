import { Router } from 'express';
import { validate } from '../../middleware/validate';
import { requireAuth, requireRole } from '../../middleware/auth';
import { validatePaginationByRole } from '../../lib/pagination';
import { offersController } from './offers.controller';
import {
  listOffersQuerySchema,
  createOfferSchema,
  updateOfferSchema,
  updateOfferStockSchema,
  offerIdParamsSchema,
} from './offers.schemas';

export const offersRouter = Router();

// Managing offers (a seller's price/stock listings) is staff-only. The service
// additionally enforces per-store access via assertStoreAccess.
offersRouter.use(requireAuth, requireRole('admin', 'store_manager'));

offersRouter.get(
  '/',
  validate({ query: listOffersQuerySchema }),
  validatePaginationByRole,
  offersController.list,
);
offersRouter.post('/', validate({ body: createOfferSchema }), offersController.create);
offersRouter.patch(
  '/:id',
  validate({ params: offerIdParamsSchema, body: updateOfferSchema }),
  offersController.update,
);
offersRouter.patch(
  '/:id/stock',
  validate({ params: offerIdParamsSchema, body: updateOfferStockSchema }),
  offersController.updateStock,
);
offersRouter.delete('/:id', validate({ params: offerIdParamsSchema }), offersController.remove);
