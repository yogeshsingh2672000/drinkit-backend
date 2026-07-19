import { Router } from 'express';
import { validate } from '../../middleware/validate';
import { requireAuth, requireRole } from '../../middleware/auth';
import { uploadImages } from '../../middleware/upload';
import { validatePaginationByRole } from '../../lib/pagination';
import { adminController } from './admin.controller';
import {
  createStoreSchema,
  storeIdParamsSchema,
  updateStoreSchema,
  managerStoreParamsSchema,
  addManagerSchema,
  listCatalogAdminQuerySchema,
  createCatalogProductSchema,
  updateCatalogProductSchema,
  catalogIdParamsSchema,
  catalogImageParamsSchema,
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
  validatePaginationByRole,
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

/* --------------------------- Catalog products -------------------------- */
// The canonical catalog is curated by admins only. Store managers attach their
// price/stock via Offers (see the /offers router).

adminRouter.get(
  '/catalog',
  requireRole('admin'),
  validate({ query: listCatalogAdminQuerySchema }),
  validatePaginationByRole,
  adminController.listCatalog,
);
adminRouter.post(
  '/catalog',
  requireRole('admin'),
  validate({ body: createCatalogProductSchema }),
  adminController.createCatalogProduct,
);
adminRouter.patch(
  '/catalog/:id',
  requireRole('admin'),
  validate({ params: catalogIdParamsSchema, body: updateCatalogProductSchema }),
  adminController.updateCatalogProduct,
);
adminRouter.delete(
  '/catalog/:id',
  requireRole('admin'),
  validate({ params: catalogIdParamsSchema }),
  adminController.deleteCatalogProduct,
);

/* --------------------------- Catalog images ---------------------------- */
// multipart/form-data, field "images" (1..5). uploadImages runs before validate
// so req.files is populated; validate checks the :id param.

adminRouter.post(
  '/catalog/:id/images',
  requireRole('admin'),
  uploadImages,
  validate({ params: catalogIdParamsSchema }),
  adminController.addCatalogImages,
);
adminRouter.delete(
  '/catalog/:id/images/:imageId',
  requireRole('admin'),
  validate({ params: catalogImageParamsSchema }),
  adminController.deleteCatalogImage,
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
  validatePaginationByRole,
  adminController.listUsers,
);
adminRouter.patch(
  '/users/:id/role',
  requireRole('admin'),
  validate({ params: userIdParamsSchema, body: updateUserRoleSchema }),
  adminController.updateUserRole,
);
