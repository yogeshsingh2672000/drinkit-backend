import { Request, Response } from 'express';
import { adminService } from './admin.service';
import type { Pagination } from '../../lib/pagination';
import type {
  CreateStoreInput,
  StoreIdParams,
  UpdateStoreInput,
  ManagerStoreParams,
  AddManagerInput,
  ListCatalogAdminQuery,
  CreateCatalogProductInput,
  UpdateCatalogProductInput,
  CatalogIdParams,
  CatalogImageParams,
  CreateCategoryInput,
  UserIdParams,
  UpdateUserRoleInput,
} from './admin.schemas';

export const adminController = {
  /* ------------------------------ Stores ----------------------------- */

  async listStores(req: Request, res: Response) {
    const { query } = res.locals.validated as { query: Pagination };
    res.json(await adminService.listStores(req.user!, query));
  },

  async createStore(_req: Request, res: Response) {
    const { body } = res.locals.validated as { body: CreateStoreInput };
    res.status(201).json(await adminService.createStore(body));
  },

  async updateStore(req: Request, res: Response) {
    const { params, body } = res.locals.validated as {
      params: StoreIdParams;
      body: UpdateStoreInput;
    };
    res.json(await adminService.updateStore(req.user!, params.id, body));
  },

  /* ----------------------------- Managers ---------------------------- */

  async addManager(_req: Request, res: Response) {
    const { params, body } = res.locals.validated as {
      params: ManagerStoreParams;
      body: AddManagerInput;
    };
    res.json(await adminService.addManager(params.storeId, body.userId));
  },

  /* ------------------------- Catalog products ------------------------ */

  async listCatalog(_req: Request, res: Response) {
    const { query } = res.locals.validated as { query: ListCatalogAdminQuery };
    res.json(await adminService.listCatalog(query));
  },

  async createCatalogProduct(_req: Request, res: Response) {
    const { body } = res.locals.validated as { body: CreateCatalogProductInput };
    res.status(201).json(await adminService.createCatalogProduct(body));
  },

  async updateCatalogProduct(_req: Request, res: Response) {
    const { params, body } = res.locals.validated as {
      params: CatalogIdParams;
      body: UpdateCatalogProductInput;
    };
    res.json(await adminService.updateCatalogProduct(params.id, body));
  },

  async deleteCatalogProduct(_req: Request, res: Response) {
    const { params } = res.locals.validated as { params: CatalogIdParams };
    res.json(await adminService.deleteCatalogProduct(params.id));
  },

  /* --------------------------- Catalog images ------------------------ */

  async addCatalogImages(req: Request, res: Response) {
    const { params } = res.locals.validated as { params: CatalogIdParams };
    const files = req.files as Express.Multer.File[] | undefined;
    res.status(201).json(await adminService.addCatalogImages(params.id, files));
  },

  async deleteCatalogImage(_req: Request, res: Response) {
    const { params } = res.locals.validated as { params: CatalogImageParams };
    res.json(await adminService.deleteCatalogImage(params.id, params.imageId));
  },

  /* ---------------------------- Categories --------------------------- */

  async listCategories(_req: Request, res: Response) {
    res.json(await adminService.listCategories());
  },

  async createCategory(_req: Request, res: Response) {
    const { body } = res.locals.validated as { body: CreateCategoryInput };
    res.status(201).json(await adminService.createCategory(body));
  },

  /* ------------------------------ Users ------------------------------ */

  async listUsers(_req: Request, res: Response) {
    const { query } = res.locals.validated as { query: Pagination };
    res.json(await adminService.listUsers(query));
  },

  async updateUserRole(_req: Request, res: Response) {
    const { params, body } = res.locals.validated as {
      params: UserIdParams;
      body: UpdateUserRoleInput;
    };
    res.json(await adminService.updateUserRole(params.id, body.role));
  },
};
