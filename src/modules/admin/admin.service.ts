import { Prisma } from '@prisma/client';
import { prisma } from '../../config/db';
import { assertStoreAccess } from '../../middleware/requireStoreAccess';
import { BadRequest, NotFound } from '../../lib/errors';
import { paginate, buildListResponse } from '../../lib/pagination';
import { slugify } from '../../lib/slug';
import { assertCloudinaryConfigured, uploadImageBuffer, destroyImage } from '../../config/cloudinary';
import { MAX_IMAGES } from '../../middleware/upload';
import type { Pagination } from '../../lib/pagination';
import type { Role } from '../../lib/jwt';
import type {
  CreateStoreInput,
  UpdateStoreInput,
  ListCatalogAdminQuery,
  CreateCatalogProductInput,
  UpdateCatalogProductInput,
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
  dateOfBirth: true,
  ageVerifiedAt: true,
  createdAt: true,
} satisfies Prisma.UserSelect;

const catalogAdminInclude = {
  category: { select: { id: true, name: true, slug: true } },
  images: { orderBy: { sortOrder: 'asc' as const } },
} satisfies Prisma.CatalogProductInclude;

function formatCatalogAdmin(
  p: Prisma.CatalogProductGetPayload<{ include: typeof catalogAdminInclude }>,
) {
  return {
    id: p.id,
    name: p.name,
    slug: p.slug,
    description: p.description,
    brand: p.brand,
    abv: p.abv,
    volumeMl: p.volumeMl,
    categoryId: p.categoryId,
    category: p.category,
    isActive: p.isActive,
    avgRating: p.avgRating,
    ratingCount: p.ratingCount,
    minPriceCents: p.minPriceCents,
    offerCount: p.offerCount,
    images: p.images.map((i) => ({ id: i.id, url: i.url, sortOrder: i.sortOrder })),
  };
}

async function listImages(catalogProductId: number) {
  const images = await prisma.catalogProductImage.findMany({
    where: { catalogProductId },
    orderBy: { sortOrder: 'asc' },
  });
  return { images: images.map((i) => ({ id: i.id, url: i.url, sortOrder: i.sortOrder })) };
}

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

  /* ------------------------- Catalog products ------------------------ */

  async listCatalog({ page, limit, search, includeInactive }: ListCatalogAdminQuery) {
    const where: Prisma.CatalogProductWhereInput = {};
    if (!includeInactive) where.isActive = true;
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { brand: { contains: search, mode: 'insensitive' } },
      ];
    }
    const { skip, take } = paginate(page, limit);
    const [rows, total] = await Promise.all([
      prisma.catalogProduct.findMany({
        where,
        orderBy: { name: 'asc' },
        skip,
        take,
        include: catalogAdminInclude,
      }),
      prisma.catalogProduct.count({ where }),
    ]);
    return buildListResponse(rows.map(formatCatalogAdmin), page, limit, total);
  },

  async createCatalogProduct(input: CreateCatalogProductInput) {
    const slug = slugify(input.slug ?? input.name);
    const p = await prisma.catalogProduct.create({
      data: {
        name: input.name,
        slug,
        description: input.description ?? null,
        brand: input.brand ?? null,
        abv: input.abv ?? null,
        volumeMl: input.volumeMl ?? null,
        categoryId: input.categoryId ?? null,
        isActive: input.isActive,
      },
      include: catalogAdminInclude,
    });
    return formatCatalogAdmin(p);
  },

  async updateCatalogProduct(id: number, input: UpdateCatalogProductInput) {
    const existing = await prisma.catalogProduct.findUnique({ where: { id } });
    if (!existing) throw NotFound('Product not found');
    const p = await prisma.catalogProduct.update({
      where: { id },
      data: {
        name: input.name,
        slug: input.slug ? slugify(input.slug) : undefined,
        description: input.description,
        brand: input.brand,
        abv: input.abv,
        volumeMl: input.volumeMl,
        categoryId: input.categoryId,
        isActive: input.isActive,
      },
      include: catalogAdminInclude,
    });
    return formatCatalogAdmin(p);
  },

  /** Soft-deactivate: keeps offers/orders/reviews intact, hides from browse. */
  async deleteCatalogProduct(id: number) {
    const existing = await prisma.catalogProduct.findUnique({ where: { id } });
    if (!existing) throw NotFound('Product not found');
    await prisma.catalogProduct.update({ where: { id }, data: { isActive: false } });
    return { success: true };
  },

  /* --------------------------- Catalog images ------------------------ */

  async addCatalogImages(catalogProductId: number, files: Express.Multer.File[] | undefined) {
    assertCloudinaryConfigured();
    const product = await prisma.catalogProduct.findUnique({
      where: { id: catalogProductId },
      include: { images: true },
    });
    if (!product) throw NotFound('Product not found');
    if (!files || files.length === 0) throw BadRequest('No images uploaded');
    if (product.images.length + files.length > MAX_IMAGES) {
      throw BadRequest(
        `A product can have at most ${MAX_IMAGES} images (it currently has ${product.images.length})`,
      );
    }

    let sortOrder = product.images.reduce((max, img) => Math.max(max, img.sortOrder), -1) + 1;
    for (const file of files) {
      const { url, publicId } = await uploadImageBuffer(file.buffer);
      await prisma.catalogProductImage.create({
        data: { catalogProductId, url, publicId, sortOrder: sortOrder++ },
      });
    }
    return listImages(catalogProductId);
  },

  async deleteCatalogImage(catalogProductId: number, imageId: number) {
    const image = await prisma.catalogProductImage.findUnique({ where: { id: imageId } });
    if (!image || image.catalogProductId !== catalogProductId) throw NotFound('Image not found');
    try {
      await destroyImage(image.publicId);
    } catch {
      // Ignore Cloudinary errors on delete — always remove our DB row.
    }
    await prisma.catalogProductImage.delete({ where: { id: imageId } });
    return listImages(catalogProductId);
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
