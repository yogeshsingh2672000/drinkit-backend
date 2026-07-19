import { Router } from 'express';
import { validate } from '../../middleware/validate';
import { requireAuth, requireRole } from '../../middleware/auth';
import { validatePaginationByRole } from '../../lib/pagination';
import { ordersController } from './orders.controller';
import {
  createOrderSchema,
  listOrdersQuerySchema,
  orderIdParamsSchema,
  updateOrderStatusSchema,
} from './orders.schemas';

export const ordersRouter = Router();

ordersRouter.use(requireAuth);

// Customers place & view their own orders; staff view/advance store orders.
ordersRouter.post('/', validate({ body: createOrderSchema }), ordersController.create);
ordersRouter.get(
  '/',
  validate({ query: listOrdersQuerySchema }),
  validatePaginationByRole,
  ordersController.list,
);
ordersRouter.get('/:id', validate({ params: orderIdParamsSchema }), ordersController.getById);
ordersRouter.patch(
  '/:id/status',
  requireRole('admin', 'store_manager'),
  validate({ params: orderIdParamsSchema, body: updateOrderStatusSchema }),
  ordersController.updateStatus,
);
