import { Request, Response } from 'express';
import { offersService } from './offers.service';
import type {
  ListOffersQuery,
  CreateOfferInput,
  UpdateOfferInput,
  UpdateOfferStockInput,
  OfferIdParams,
} from './offers.schemas';

export const offersController = {
  async list(req: Request, res: Response) {
    const { query } = res.locals.validated as { query: ListOffersQuery };
    res.json(await offersService.list(req.user!, query));
  },

  async create(req: Request, res: Response) {
    const { body } = res.locals.validated as { body: CreateOfferInput };
    res.status(201).json(await offersService.create(req.user!, body));
  },

  async update(req: Request, res: Response) {
    const { params, body } = res.locals.validated as { params: OfferIdParams; body: UpdateOfferInput };
    res.json(await offersService.update(req.user!, params.id, body));
  },

  async updateStock(req: Request, res: Response) {
    const { params, body } = res.locals.validated as {
      params: OfferIdParams;
      body: UpdateOfferStockInput;
    };
    res.json(await offersService.updateStock(req.user!, params.id, body.stockQty));
  },

  async remove(req: Request, res: Response) {
    const { params } = res.locals.validated as { params: OfferIdParams };
    res.json(await offersService.remove(req.user!, params.id));
  },
};
