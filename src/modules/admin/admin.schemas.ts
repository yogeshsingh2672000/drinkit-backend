import { z } from 'zod';
import { paginationSchema } from '../../lib/pagination';

/* ------------------------------- Stores ------------------------------- */

export const createStoreSchema = z.object({
  name: z.string().trim().min(1).max(120),
  slug: z.string().trim().min(1).max(120),
  description: z.string().max(2000).optional(),
  logoUrl: z.string().max(500).optional(),
  address: z.string().max(500).optional(),
});

export const storeIdParamsSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export const updateStoreSchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  description: z.string().max(2000).optional(),
  logoUrl: z.string().max(500).optional(),
  address: z.string().max(500).optional(),
  isActive: z.boolean().optional(),
});

/* ------------------------------ Managers ------------------------------ */

export const managerStoreParamsSchema = z.object({
  storeId: z.coerce.number().int().positive(),
});

export const addManagerSchema = z.object({
  userId: z.number().int().positive(),
});

/* --------------------------- Catalog products -------------------------- */

export const listCatalogAdminQuerySchema = paginationSchema.extend({
  search: z.string().trim().min(1).optional(),
  includeInactive: z
    .enum(['true', 'false'])
    .default('true')
    .transform((v) => v === 'true'),
});

export const createCatalogProductSchema = z.object({
  name: z.string().trim().min(1).max(200),
  slug: z.string().trim().min(1).max(200).optional(),
  description: z.string().max(2000).optional(),
  brand: z.string().trim().max(120).optional(),
  abv: z.number().min(0).max(100).optional(),
  volumeMl: z.number().int().min(0).optional(),
  categoryId: z.number().int().positive().optional(),
  isActive: z.boolean().default(true),
});

export const updateCatalogProductSchema = z.object({
  name: z.string().trim().min(1).max(200).optional(),
  slug: z.string().trim().min(1).max(200).optional(),
  description: z.string().max(2000).nullable().optional(),
  brand: z.string().trim().max(120).nullable().optional(),
  abv: z.number().min(0).max(100).nullable().optional(),
  volumeMl: z.number().int().min(0).nullable().optional(),
  categoryId: z.number().int().positive().nullable().optional(),
  isActive: z.boolean().optional(),
});

export const catalogIdParamsSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export const catalogImageParamsSchema = z.object({
  id: z.coerce.number().int().positive(),
  imageId: z.coerce.number().int().positive(),
});

/* ----------------------------- Categories ----------------------------- */

export const createCategorySchema = z.object({
  name: z.string().trim().min(1).max(120),
  slug: z.string().trim().min(1).max(120),
});

/* -------------------------------- Users ------------------------------- */

export const userIdParamsSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export const updateUserRoleSchema = z.object({
  role: z.enum(['customer', 'store_manager', 'admin']),
});

/* -------------------------------- Types ------------------------------- */

export type CreateStoreInput = z.infer<typeof createStoreSchema>;
export type StoreIdParams = z.infer<typeof storeIdParamsSchema>;
export type UpdateStoreInput = z.infer<typeof updateStoreSchema>;
export type ManagerStoreParams = z.infer<typeof managerStoreParamsSchema>;
export type AddManagerInput = z.infer<typeof addManagerSchema>;
export type ListCatalogAdminQuery = z.infer<typeof listCatalogAdminQuerySchema>;
export type CreateCatalogProductInput = z.infer<typeof createCatalogProductSchema>;
export type UpdateCatalogProductInput = z.infer<typeof updateCatalogProductSchema>;
export type CatalogIdParams = z.infer<typeof catalogIdParamsSchema>;
export type CatalogImageParams = z.infer<typeof catalogImageParamsSchema>;
export type CreateCategoryInput = z.infer<typeof createCategorySchema>;
export type UserIdParams = z.infer<typeof userIdParamsSchema>;
export type UpdateUserRoleInput = z.infer<typeof updateUserRoleSchema>;
