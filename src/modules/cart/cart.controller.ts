import { Request, Response } from 'express';
import { cartService } from './cart.service';
import type { CartStoreQuery, AddItemInput, UpdateItemInput, ItemIdParam } from './cart.schemas';

export const cartController = {
  async get(req: Request, res: Response) {
    const { query } = res.locals.validated as { query: CartStoreQuery };
    res.json(await cartService.getCartView(req.user!.id, query.storeId));
  },

  async summary(req: Request, res: Response) {
    res.json(await cartService.listMine(req.user!.id));
  },

  async addItem(req: Request, res: Response) {
    const { body } = res.locals.validated as { body: AddItemInput };
    res.json(await cartService.addItem(req.user!.id, body));
  },

  async updateItem(req: Request, res: Response) {
    const { params, body } = res.locals.validated as { params: ItemIdParam; body: UpdateItemInput };
    res.json(await cartService.updateItem(req.user!.id, params.id, body.quantity));
  },

  async removeItem(req: Request, res: Response) {
    const { params } = res.locals.validated as { params: ItemIdParam };
    res.json(await cartService.removeItem(req.user!.id, params.id));
  },

  async clear(req: Request, res: Response) {
    const { query } = res.locals.validated as { query: CartStoreQuery };
    res.json(await cartService.clearCart(req.user!.id, query.storeId));
  },
};
