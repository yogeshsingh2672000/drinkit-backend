import { z } from 'zod';

export const cartStoreQuery = z.object({
  storeId: z.coerce.number().int().positive(),
});

export const addItemSchema = z.object({
  storeId: z.number().int().positive(),
  productId: z.number().int().positive(),
  quantity: z.number().int().min(1),
});

export const updateItemSchema = z.object({
  quantity: z.number().int().min(1),
});

export const itemIdParam = z.object({
  id: z.coerce.number().int().positive(),
});

export type CartStoreQuery = z.infer<typeof cartStoreQuery>;
export type AddItemInput = z.infer<typeof addItemSchema>;
export type UpdateItemInput = z.infer<typeof updateItemSchema>;
export type ItemIdParam = z.infer<typeof itemIdParam>;
