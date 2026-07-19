import { Router } from 'express';
import { validate } from '../../middleware/validate';
import { validatePaginationByRole } from '../../lib/pagination';
import { storesController } from './stores.controller';
import {
  listStoresQuerySchema,
  storeIdParamsSchema,
  shelfParamsSchema,
  shelfQuerySchema,
} from './stores.schemas';

export const storesRouter = Router();

storesRouter.get('/', validate({ query: listStoresQuerySchema }), validatePaginationByRole, storesController.list);
storesRouter.get(
  '/:storeId/shelf',
  validate({ params: shelfParamsSchema, query: shelfQuerySchema }),
  validatePaginationByRole,
  storesController.shelf,
);
storesRouter.get('/:id', validate({ params: storeIdParamsSchema }), storesController.getById);
