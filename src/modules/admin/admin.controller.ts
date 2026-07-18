import { Request, Response } from 'express';
import { adminService } from './admin.service';
import type { Pagination } from '../../lib/pagination';
import type {
  CreateStoreInput,
  StoreIdParams,
  UpdateStoreInput,
  ManagerStoreParams,
  AddManagerInput,
  CreateProductInput,
  ProductIdParams,
  UpdateProductInput,
  UpdateStockInput,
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

  /* ----------------------------- Products ---------------------------- */

  async createProduct(req: Request, res: Response) {
    const { body } = res.locals.validated as { body: CreateProductInput };
    res.status(201).json(await adminService.createProduct(req.user!, body));
  },

  async updateProduct(req: Request, res: Response) {
    const { params, body } = res.locals.validated as {
      params: ProductIdParams;
      body: UpdateProductInput;
    };
    res.json(await adminService.updateProduct(req.user!, params.id, body));
  },

  async updateProductStock(req: Request, res: Response) {
    const { params, body } = res.locals.validated as {
      params: ProductIdParams;
      body: UpdateStockInput;
    };
    res.json(await adminService.updateProductStock(req.user!, params.id, body.stockQty));
  },

  async deleteProduct(req: Request, res: Response) {
    const { params } = res.locals.validated as { params: ProductIdParams };
    res.json(await adminService.deleteProduct(req.user!, params.id));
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
