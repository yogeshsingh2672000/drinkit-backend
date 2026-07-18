import { Request, Response } from 'express';
import { productsService } from './products.service';
import type { ListProductsQuery, ProductIdParams } from './products.schemas';

export const productsController = {
  async list(_req: Request, res: Response) {
    const { query } = res.locals.validated as { query: ListProductsQuery };
    res.json(await productsService.list(query));
  },

  async getById(_req: Request, res: Response) {
    const { params } = res.locals.validated as { params: ProductIdParams };
    res.json(await productsService.getById(params.id));
  },
};
