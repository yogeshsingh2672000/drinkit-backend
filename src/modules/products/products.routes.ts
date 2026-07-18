import { Router } from 'express';
import { validate } from '../../middleware/validate';
import { productsController } from './products.controller';
import { listProductsQuerySchema, productIdParamsSchema } from './products.schemas';

export const productsRouter = Router();

productsRouter.get('/', validate({ query: listProductsQuerySchema }), productsController.list);
productsRouter.get('/:id', validate({ params: productIdParamsSchema }), productsController.getById);
