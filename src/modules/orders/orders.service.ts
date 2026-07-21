import { Prisma } from '@prisma/client';
import { prisma } from '../../config/db';
import { assertStoreAccess } from '../../middleware/requireStoreAccess';
import { AppError, BadRequest, NotFound, Forbidden, Unauthorized } from '../../lib/errors';
import { paginate, buildListResponse } from '../../lib/pagination';
import { recalcCatalogAggregates } from '../../lib/catalogAggregates';
import { computeBill } from '../../lib/pricing';
import { formatAddressLine } from '../../lib/address';
import type { Role } from '../../lib/jwt';
import type { CreateOrderInput, ListOrdersQuery, UpdateOrderStatusInput } from './orders.schemas';

type AuthUser = { id: number; role: Role };

type OrderWithItems = Prisma.OrderGetPayload<{ include: { items: true } }>;

function toOrderView(order: OrderWithItems) {
  return {
    id: order.id,
    storeId: order.storeId,
    storeName: order.storeName,
    status: order.status,
    paymentMethod: order.paymentMethod,
    subtotalCents: order.subtotalCents,
    deliveryFeeCents: order.deliveryFeeCents,
    taxCents: order.taxCents,
    totalCents: order.totalCents,
    currency: order.currency,
    contactName: order.contactName,
    contactPhone: order.contactPhone,
    addressLine: order.addressLine,
    createdAt: order.createdAt,
    items: order.items.map((it) => ({
      id: it.id,
      catalogProductId: it.catalogProductId,
      offerId: it.offerId,
      productName: it.productName,
      brand: it.brand,
      imageUrl: it.imageUrl,
      unitPriceCents: it.unitPriceCents,
      quantity: it.quantity,
      lineTotalCents: it.lineTotalCents,
      currency: it.currency,
    })),
  };
}

export const ordersService = {
  /**
   * Places an order from the user's cart for one store. Age-gated. Runs in a
   * transaction: re-reads offers, asserts stock, decrements it, snapshots line
   * items, clears the cart, and recomputes catalog aggregates.
   */
  async create(userId: number, input: CreateOrderInput) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { ageVerifiedAt: true },
    });
    if (!user) throw Unauthorized();
    if (!user.ageVerifiedAt) {
      throw new AppError(403, 'AGE_NOT_VERIFIED', 'Please verify your age (21+) before ordering');
    }

    const created = await prisma.$transaction(async (tx) => {
      const cart = await tx.cart.findUnique({
        where: { userId_storeId: { userId, storeId: input.storeId } },
        include: {
          store: { select: { name: true } },
          items: {
            include: {
              offer: {
                include: {
                  catalogProduct: {
                    select: {
                      name: true,
                      brand: true,
                      images: { orderBy: { sortOrder: 'asc' }, take: 1, select: { url: true } },
                    },
                  },
                },
              },
            },
          },
        },
      });
      if (!cart || cart.items.length === 0) throw BadRequest('Your cart is empty');

      let subtotalCents = 0;
      const affectedCatalogIds = new Set<number>();
      const itemsData: Prisma.OrderItemUncheckedCreateWithoutOrderInput[] = [];

      for (const item of cart.items) {
        const { offer } = item;
        const drink = offer.catalogProduct;
        if (!offer.isAvailable) {
          throw new AppError(409, 'ITEM_UNAVAILABLE', `${drink.name} is no longer available`);
        }
        if (offer.stockQty < item.quantity) {
          throw new AppError(409, 'INSUFFICIENT_STOCK', `Not enough stock for ${drink.name}`);
        }
        await tx.offer.update({
          where: { id: offer.id },
          data: { stockQty: { decrement: item.quantity } },
        });
        affectedCatalogIds.add(offer.catalogProductId);

        const lineTotalCents = offer.priceCents * item.quantity;
        subtotalCents += lineTotalCents;
        itemsData.push({
          offerId: offer.id,
          catalogProductId: offer.catalogProductId,
          productName: drink.name,
          brand: drink.brand,
          imageUrl: drink.images[0]?.url ?? null,
          unitPriceCents: offer.priceCents,
          quantity: item.quantity,
          lineTotalCents,
          currency: offer.currency,
        });
      }

      // Resolve delivery details: a saved address wins; otherwise use any
      // explicit fields the client sent; otherwise fall back to the user's
      // default address. The chosen values are snapshotted onto the order.
      let contactName = input.contactName ?? null;
      let contactPhone = input.contactPhone ?? null;
      let addressLine = input.addressLine ?? null;
      if (input.addressId) {
        const addr = await tx.address.findFirst({ where: { id: input.addressId, userId } });
        if (!addr) throw BadRequest('Delivery address not found');
        contactName = addr.contactName;
        contactPhone = addr.contactPhone;
        addressLine = formatAddressLine(addr);
      } else if (!addressLine) {
        const def = await tx.address.findFirst({ where: { userId, isDefault: true } });
        if (def) {
          contactName = def.contactName;
          contactPhone = def.contactPhone;
          addressLine = formatAddressLine(def);
        }
      }

      const { deliveryFeeCents, taxCents, totalCents } = computeBill(subtotalCents);

      const order = await tx.order.create({
        data: {
          userId,
          storeId: input.storeId,
          status: 'placed',
          paymentMethod: input.paymentMethod,
          subtotalCents,
          deliveryFeeCents,
          taxCents,
          totalCents,
          currency: 'INR',
          storeName: cart.store.name,
          contactName,
          contactPhone,
          addressLine,
          items: { create: itemsData },
        },
        include: { items: true },
      });

      // Clear the cart (cascade removes items) and refresh catalog aggregates.
      await tx.cart.delete({ where: { id: cart.id } });
      for (const catalogProductId of affectedCatalogIds) {
        await recalcCatalogAggregates(tx, catalogProductId);
      }
      return order;
    });

    return toOrderView(created);
  },

  async list(user: AuthUser, query: ListOrdersQuery) {
    const { page, limit, storeId, status } = query;
    const where: Prisma.OrderWhereInput = {};

    if (user.role === 'customer') {
      where.userId = user.id;
    } else if (storeId) {
      await assertStoreAccess(user, storeId);
      where.storeId = storeId;
    } else if (user.role === 'store_manager') {
      const memberships = await prisma.storeManager.findMany({
        where: { userId: user.id },
        select: { storeId: true },
      });
      where.storeId = { in: memberships.map((m) => m.storeId) };
    }
    // admin without storeId → all orders
    if (status) where.status = status;

    const { skip, take } = paginate(page, limit);
    const [rows, total] = await Promise.all([
      prisma.order.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take,
        include: { items: true },
      }),
      prisma.order.count({ where }),
    ]);
    return buildListResponse(rows.map(toOrderView), page, limit, total);
  },

  async getById(user: AuthUser, id: number) {
    const order = await prisma.order.findUnique({ where: { id }, include: { items: true } });
    if (!order) throw NotFound('Order not found');
    if (user.role === 'customer') {
      if (order.userId !== user.id) throw Forbidden('Not allowed');
    } else {
      await assertStoreAccess(user, order.storeId);
    }
    return toOrderView(order);
  },

  async updateStatus(user: AuthUser, id: number, input: UpdateOrderStatusInput) {
    const order = await prisma.order.findUnique({ where: { id } });
    if (!order) throw NotFound('Order not found');
    await assertStoreAccess(user, order.storeId);
    const updated = await prisma.order.update({
      where: { id },
      data: { status: input.status },
      include: { items: true },
    });
    return toOrderView(updated);
  },
};
