import { Router } from 'express';
import { categoriesController } from './categories.controller';

export const categoriesRouter = Router();

categoriesRouter.get('/', categoriesController.list);
