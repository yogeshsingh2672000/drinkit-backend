import { Router } from 'express';
import { validate } from '../../middleware/validate';
import { requireAuth } from '../../middleware/auth';
import { cartController } from './cart.controller';
import { cartStoreQuery, addItemSchema, updateItemSchema, itemIdParam } from './cart.schemas';

export const cartRouter = Router();

// All cart routes are customer-scoped and require authentication.
cartRouter.use(requireAuth);

cartRouter.get('/summary', cartController.summary);
cartRouter.get('/', validate({ query: cartStoreQuery }), cartController.get);
cartRouter.post('/items', validate({ body: addItemSchema }), cartController.addItem);
cartRouter.patch(
  '/items/:id',
  validate({ params: itemIdParam, body: updateItemSchema }),
  cartController.updateItem,
);
cartRouter.delete('/items/:id', validate({ params: itemIdParam }), cartController.removeItem);
cartRouter.delete('/', validate({ query: cartStoreQuery }), cartController.clear);
