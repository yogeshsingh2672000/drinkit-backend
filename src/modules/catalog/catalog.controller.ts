import { Request, Response } from 'express';
import { catalogService } from './catalog.service';
import type { ListCatalogQuery, CatalogIdParams } from './catalog.schemas';

export const catalogController = {
  async list(_req: Request, res: Response) {
    const { query } = res.locals.validated as { query: ListCatalogQuery };
    res.json(await catalogService.list(query));
  },

  async getById(_req: Request, res: Response) {
    const { params } = res.locals.validated as { params: CatalogIdParams };
    res.json(await catalogService.getById(params.id));
  },
};
