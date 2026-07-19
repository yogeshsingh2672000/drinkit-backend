import { Request, Response } from 'express';
import { ordersService } from './orders.service';
import type {
  CreateOrderInput,
  ListOrdersQuery,
  OrderIdParams,
  UpdateOrderStatusInput,
} from './orders.schemas';

export const ordersController = {
  async create(req: Request, res: Response) {
    const { body } = res.locals.validated as { body: CreateOrderInput };
    res.status(201).json(await ordersService.create(req.user!.id, body));
  },

  async list(req: Request, res: Response) {
    const { query } = res.locals.validated as { query: ListOrdersQuery };
    res.json(await ordersService.list(req.user!, query));
  },

  async getById(req: Request, res: Response) {
    const { params } = res.locals.validated as { params: OrderIdParams };
    res.json(await ordersService.getById(req.user!, params.id));
  },

  async updateStatus(req: Request, res: Response) {
    const { params, body } = res.locals.validated as {
      params: OrderIdParams;
      body: UpdateOrderStatusInput;
    };
    res.json(await ordersService.updateStatus(req.user!, params.id, body));
  },
};
