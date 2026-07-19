import { z } from 'zod';
import { paginationSchema } from '../../lib/pagination';

export const listOffersQuerySchema = paginationSchema.extend({
  storeId: z.coerce.number().int().positive().optional(),
  search: z.string().trim().min(1).optional(),
});

export const createOfferSchema = z.object({
  storeId: z.number().int().positive(),
  catalogProductId: z.number().int().positive(),
  priceCents: z.number().int().min(0),
  currency: z.string().trim().min(1).max(10).default('INR'),
  stockQty: z.number().int().min(0).default(0),
  isAvailable: z.boolean().default(true),
  sku: z.string().trim().max(100).optional(),
});

export const updateOfferSchema = z.object({
  priceCents: z.number().int().min(0).optional(),
  currency: z.string().trim().min(1).max(10).optional(),
  stockQty: z.number().int().min(0).optional(),
  isAvailable: z.boolean().optional(),
  sku: z.string().trim().max(100).nullable().optional(),
});

export const updateOfferStockSchema = z.object({
  stockQty: z.number().int().min(0),
});

export const offerIdParamsSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export type ListOffersQuery = z.infer<typeof listOffersQuerySchema>;
export type CreateOfferInput = z.infer<typeof createOfferSchema>;
export type UpdateOfferInput = z.infer<typeof updateOfferSchema>;
export type UpdateOfferStockInput = z.infer<typeof updateOfferStockSchema>;
export type OfferIdParams = z.infer<typeof offerIdParamsSchema>;
