import { z } from 'zod';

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

/* ------------------------------ Products ------------------------------ */

export const createProductSchema = z.object({
  storeId: z.number().int().positive(),
  name: z.string().trim().min(1).max(200),
  description: z.string().max(2000).optional(),
  imageUrl: z.string().max(500).optional(),
  priceCents: z.number().int().min(0),
  currency: z.string().trim().min(1).max(10).default('USD'),
  stockQty: z.number().int().min(0).default(0),
  categoryId: z.number().int().positive().optional(),
  isAvailable: z.boolean().default(true),
});

export const productIdParamsSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export const updateProductSchema = z.object({
  name: z.string().trim().min(1).max(200).optional(),
  description: z.string().max(2000).optional(),
  imageUrl: z.string().max(500).optional(),
  priceCents: z.number().int().min(0).optional(),
  currency: z.string().trim().min(1).max(10).optional(),
  stockQty: z.number().int().min(0).optional(),
  categoryId: z.number().int().positive().optional(),
  isAvailable: z.boolean().optional(),
});

export const updateStockSchema = z.object({
  stockQty: z.number().int().min(0),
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
export type CreateProductInput = z.infer<typeof createProductSchema>;
export type ProductIdParams = z.infer<typeof productIdParamsSchema>;
export type UpdateProductInput = z.infer<typeof updateProductSchema>;
export type UpdateStockInput = z.infer<typeof updateStockSchema>;
export type CreateCategoryInput = z.infer<typeof createCategorySchema>;
export type UserIdParams = z.infer<typeof userIdParamsSchema>;
export type UpdateUserRoleInput = z.infer<typeof updateUserRoleSchema>;
