import { Router } from 'express';
import { validate } from '../../middleware/validate';
import { requireAuth, requireRole } from '../../middleware/auth';
import { paginationSchema } from '../../lib/pagination';
import { adminController } from './admin.controller';
import {
  createStoreSchema,
  storeIdParamsSchema,
  updateStoreSchema,
  managerStoreParamsSchema,
  addManagerSchema,
  createProductSchema,
  productIdParamsSchema,
  updateProductSchema,
  updateStockSchema,
  createCategorySchema,
  userIdParamsSchema,
  updateUserRoleSchema,
} from './admin.schemas';

export const adminRouter = Router();

// Every admin route requires authentication; individual routes add role/store gates.
adminRouter.use(requireAuth);

/* -------------------------------- Stores ------------------------------- */

adminRouter.get(
  '/stores',
  requireRole('admin', 'store_manager'),
  validate({ query: paginationSchema }),
  adminController.listStores,
);
adminRouter.post(
  '/stores',
  requireRole('admin'),
  validate({ body: createStoreSchema }),
  adminController.createStore,
);
adminRouter.patch(
  '/stores/:id',
  validate({ params: storeIdParamsSchema, body: updateStoreSchema }),
  adminController.updateStore,
);

/* ------------------------------- Managers ------------------------------ */

adminRouter.post(
  '/stores/:storeId/managers',
  requireRole('admin'),
  validate({ params: managerStoreParamsSchema, body: addManagerSchema }),
  adminController.addManager,
);

/* ------------------------------- Products ------------------------------ */

adminRouter.post(
  '/products',
  validate({ body: createProductSchema }),
  adminController.createProduct,
);
adminRouter.patch(
  '/products/:id',
  validate({ params: productIdParamsSchema, body: updateProductSchema }),
  adminController.updateProduct,
);
adminRouter.patch(
  '/products/:id/stock',
  validate({ params: productIdParamsSchema, body: updateStockSchema }),
  adminController.updateProductStock,
);
adminRouter.delete(
  '/products/:id',
  validate({ params: productIdParamsSchema }),
  adminController.deleteProduct,
);

/* ------------------------------ Categories ----------------------------- */

adminRouter.get('/categories', requireRole('admin', 'store_manager'), adminController.listCategories);
adminRouter.post(
  '/categories',
  requireRole('admin'),
  validate({ body: createCategorySchema }),
  adminController.createCategory,
);

/* -------------------------------- Users -------------------------------- */

adminRouter.get(
  '/users',
  requireRole('admin'),
  validate({ query: paginationSchema }),
  adminController.listUsers,
);
adminRouter.patch(
  '/users/:id/role',
  requireRole('admin'),
  validate({ params: userIdParamsSchema, body: updateUserRoleSchema }),
  adminController.updateUserRole,
);
