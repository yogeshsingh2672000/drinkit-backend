import { z } from 'zod';
import { paginationSchema } from '../../lib/pagination';

const orderStatus = z.enum(['placed', 'confirmed', 'out_for_delivery', 'delivered', 'cancelled']);

export const createOrderSchema = z.object({
  storeId: z.number().int().positive(),
  paymentMethod: z.enum(['cod', 'mock_online']).default('cod'),
  contactName: z.string().trim().max(120).optional(),
  contactPhone: z.string().trim().max(30).optional(),
  addressLine: z.string().trim().max(500).optional(),
});

export const listOrdersQuerySchema = paginationSchema.extend({
  storeId: z.coerce.number().int().positive().optional(),
  status: orderStatus.optional(),
});

export const orderIdParamsSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export const updateOrderStatusSchema = z.object({
  status: orderStatus,
});

export type CreateOrderInput = z.infer<typeof createOrderSchema>;
export type ListOrdersQuery = z.infer<typeof listOrdersQuerySchema>;
export type OrderIdParams = z.infer<typeof orderIdParamsSchema>;
export type UpdateOrderStatusInput = z.infer<typeof updateOrderStatusSchema>;
