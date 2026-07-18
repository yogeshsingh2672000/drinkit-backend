import { Router } from 'express';
import { validate } from '../../middleware/validate';
import { validatePaginationByRole } from '../../lib/pagination';
import { storesController } from './stores.controller';
import { listStoresQuerySchema, storeIdParamsSchema } from './stores.schemas';

export const storesRouter = Router();

storesRouter.get('/', validate({ query: listStoresQuerySchema }), validatePaginationByRole, storesController.list);
storesRouter.get('/:id', validate({ params: storeIdParamsSchema }), storesController.getById);
