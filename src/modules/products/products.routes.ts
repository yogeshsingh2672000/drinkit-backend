import { Router } from 'express';
import { validate } from '../../middleware/validate';
import { validatePaginationByRole } from '../../lib/pagination';
import { productsController } from './products.controller';
import { listProductsQuerySchema, productIdParamsSchema } from './products.schemas';

export const productsRouter = Router();

productsRouter.get('/', validate({ query: listProductsQuerySchema }), validatePaginationByRole, productsController.list);
productsRouter.get('/:id', validate({ params: productIdParamsSchema }), productsController.getById);
