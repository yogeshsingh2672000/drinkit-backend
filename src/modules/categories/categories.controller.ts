import { Request, Response } from 'express';
import { categoriesService } from './categories.service';

export const categoriesController = {
  async list(_req: Request, res: Response) {
    res.json(await categoriesService.list());
  },
};
