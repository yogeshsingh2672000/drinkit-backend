import 'express-async-errors';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import pinoHttp from 'pino-http';
import { corsOrigins, env } from './config/env';
import { apiLimiter } from './middleware/rateLimit';
import { errorHandler } from './middleware/errorHandler';
import { authRouter } from './modules/auth/auth.routes';
import { usersRouter } from './modules/users/users.routes';
import { storesRouter } from './modules/stores/stores.routes';
import { catalogRouter } from './modules/catalog/catalog.routes';
import { categoriesRouter } from './modules/categories/categories.routes';
import { cartRouter } from './modules/cart/cart.routes';
import { offersRouter } from './modules/offers/offers.routes';
import { ordersRouter } from './modules/orders/orders.routes';
import { reviewsRouter } from './modules/reviews/reviews.routes';
import { adminRouter } from './modules/admin/admin.routes';

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: corsOrigins.length > 0 ? corsOrigins : true,
      credentials: true,
    }),
  );
  app.use(express.json({ limit: '1mb' }));
  if (env.NODE_ENV !== 'test') {
    app.use(pinoHttp());
  }

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  const api = express.Router();
  api.use(apiLimiter);
  api.use('/auth', authRouter);
  api.use('/users', usersRouter);
  api.use('/stores', storesRouter);
  api.use('/catalog', catalogRouter);
  api.use('/categories', categoriesRouter);
  api.use('/cart', cartRouter);
  api.use('/offers', offersRouter);
  api.use('/orders', ordersRouter);
  api.use('/reviews', reviewsRouter);
  api.use('/admin', adminRouter);
  app.use('/api/v1', api);

  // 404 fallback
  app.use((_req, res) => {
    res.status(404).json({ error: { message: 'Not found', code: 'NOT_FOUND' } });
  });

  app.use(errorHandler);
  return app;
}
