import { Prisma } from '@prisma/client';
import { prisma } from '../../config/db';
import { assertStoreAccess } from '../../middleware/requireStoreAccess';
import { NotFound } from '../../lib/errors';
import { paginate, buildListResponse } from '../../lib/pagination';
import type { Pagination } from '../../lib/pagination';
import type { Role } from '../../lib/jwt';
import type {
  CreateStoreInput,
  UpdateStoreInput,
  CreateProductInput,
  UpdateProductInput,
  CreateCategoryInput,
} from './admin.schemas';

type AuthUser = { id: number; role: Role };

/** Public user projection — NEVER exposes passwordHash. */
const publicUserSelect = {
  id: true,
  email: true,
  fullName: true,
  phone: true,
  role: true,
  isActive: true,
  createdAt: true,
} satisfies Prisma.UserSelect;

export const adminService = {
  /* ------------------------------ Stores ----------------------------- */

  async listStores(user: AuthUser, { page, limit }: Pagination) {
    const where: Prisma.StoreWhereInput = {};
    if (user.role !== 'admin') {
      const memberships = await prisma.storeManager.findMany({
        where: { userId: user.id },
        select: { storeId: true },
      });
      where.id = { in: memberships.map((m) => m.storeId) };
    }
    const { skip, take } = paginate(page, limit);
    const [items, total] = await Promise.all([
      prisma.store.findMany({ where, orderBy: { name: 'asc' }, skip, take }),
      prisma.store.count({ where }),
    ]);
    return buildListResponse(items, page, limit, total);
  },

  async createStore(input: CreateStoreInput) {
    return prisma.store.create({
      data: {
        name: input.name,
        slug: input.slug,
        description: input.description,
        logoUrl: input.logoUrl,
        address: input.address,
      },
    });
  },

  async updateStore(user: AuthUser, id: number, input: UpdateStoreInput) {
    const store = await prisma.store.findUnique({ where: { id } });
    if (!store) throw NotFound('Store not found');
    await assertStoreAccess(user, store.id);
    return prisma.store.update({
      where: { id },
      data: {
        name: input.name,
        description: input.description,
        logoUrl: input.logoUrl,
        address: input.address,
        isActive: input.isActive,
      },
    });
  },

  /* ----------------------------- Managers ---------------------------- */

  async addManager(storeId: number, userId: number) {
    const store = await prisma.store.findUnique({ where: { id: storeId } });
    if (!store) throw NotFound('Store not found');
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw NotFound('User not found');

    await prisma.storeManager.upsert({
      where: { storeId_userId: { storeId, userId } },
      create: { storeId, userId },
      update: {},
    });

    if (user.role === 'customer') {
      await prisma.user.update({ where: { id: userId }, data: { role: 'store_manager' } });
    }
    return { success: true };
  },

  /* ----------------------------- Products ---------------------------- */

  async createProduct(user: AuthUser, input: CreateProductInput) {
    await assertStoreAccess(user, input.storeId);
    return prisma.product.create({
      data: {
        storeId: input.storeId,
        name: input.name,
        description: input.description,
        imageUrl: input.imageUrl,
        priceCents: input.priceCents,
        currency: input.currency,
        stockQty: input.stockQty,
        categoryId: input.categoryId,
        isAvailable: input.isAvailable,
      },
    });
  },

  async updateProduct(user: AuthUser, id: number, input: UpdateProductInput) {
    const product = await prisma.product.findUnique({ where: { id } });
    if (!product) throw NotFound('Product not found');
    await assertStoreAccess(user, product.storeId);
    return prisma.product.update({
      where: { id },
      data: {
        name: input.name,
        description: input.description,
        imageUrl: input.imageUrl,
        priceCents: input.priceCents,
        currency: input.currency,
        stockQty: input.stockQty,
        categoryId: input.categoryId,
        isAvailable: input.isAvailable,
      },
    });
  },

  async updateProductStock(user: AuthUser, id: number, stockQty: number) {
    const product = await prisma.product.findUnique({ where: { id } });
    if (!product) throw NotFound('Product not found');
    await assertStoreAccess(user, product.storeId);
    return prisma.product.update({ where: { id }, data: { stockQty } });
  },

  async deleteProduct(user: AuthUser, id: number) {
    const product = await prisma.product.findUnique({ where: { id } });
    if (!product) throw NotFound('Product not found');
    await assertStoreAccess(user, product.storeId);
    await prisma.product.delete({ where: { id } });
    return { success: true };
  },

  /* ---------------------------- Categories --------------------------- */

  async listCategories() {
    return prisma.category.findMany({ orderBy: { name: 'asc' } });
  },

  async createCategory(input: CreateCategoryInput) {
    return prisma.category.create({ data: { name: input.name, slug: input.slug } });
  },

  /* ------------------------------ Users ------------------------------ */

  async listUsers({ page, limit }: Pagination) {
    const { skip, take } = paginate(page, limit);
    const [items, total] = await Promise.all([
      prisma.user.findMany({
        select: publicUserSelect,
        orderBy: { createdAt: 'desc' },
        skip,
        take,
      }),
      prisma.user.count(),
    ]);
    return buildListResponse(items, page, limit, total);
  },

  async updateUserRole(id: number, role: Role) {
    return prisma.user.update({
      where: { id },
      data: { role },
      select: publicUserSelect,
    });
  },
};
