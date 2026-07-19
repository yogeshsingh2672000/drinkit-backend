import { Request, Response } from 'express';
import { storesService } from './stores.service';
import type { ListStoresQuery, StoreIdParams, ShelfParams, ShelfQuery } from './stores.schemas';

export const storesController = {
  async list(_req: Request, res: Response) {
    const { query } = res.locals.validated as { query: ListStoresQuery };
    res.json(await storesService.list(query));
  },

  async getById(_req: Request, res: Response) {
    const { params } = res.locals.validated as { params: StoreIdParams };
    res.json(await storesService.getById(params.id));
  },

  async shelf(_req: Request, res: Response) {
    const { params, query } = res.locals.validated as { params: ShelfParams; query: ShelfQuery };
    res.json(await storesService.shelf(params.storeId, query));
  },
};
