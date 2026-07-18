import { Router } from 'express';
import { validate } from '../../middleware/validate';
import { storesController } from './stores.controller';
import { listStoresQuerySchema, storeIdParamsSchema } from './stores.schemas';

export const storesRouter = Router();

storesRouter.get('/', validate({ query: listStoresQuerySchema }), storesController.list);
storesRouter.get('/:id', validate({ params: storeIdParamsSchema }), storesController.getById);
