import { prisma } from '../../config/db';
import { BadRequest, NotFound } from '../../lib/errors';
import { computeBill } from '../../lib/pricing';
import type { AddItemInput } from './cart.schemas';

interface CartItemView {
  id: number;
  offerId: number;
  catalogProductId: number;
  name: string;
  imageUrl: string | null;
  priceCents: number;
  quantity: number;
  lineTotalCents: number;
  stockQty: number;
}

interface CartView {
  id: number | null;
  storeId: number;
  items: CartItemView[];
  totalCents: number; // item subtotal
  deliveryFeeCents: number;
  taxCents: number;
  grandTotalCents: number; // subtotal + delivery + tax — the amount payable
}

// Cart items join through Offer → CatalogProduct for name/image/price/stock.
const cartItemInclude = {
  offer: {
    include: {
      catalogProduct: {
        select: {
          name: true,
          images: { orderBy: { sortOrder: 'asc' as const }, take: 1, select: { url: true } },
        },
      },
    },
  },
};

export const cartService = {
  /**
   * Builds the full view of a user's cart for a store: line items (joined with
   * offer + catalog data), per-line totals, and the cart total. Returns an empty
   * view when the user has no cart in the store yet.
   */
  async getCartView(userId: number, storeId: number): Promise<CartView> {
    const cart = await prisma.cart.findUnique({
      where: { userId_storeId: { userId, storeId } },
      include: { items: { include: cartItemInclude, orderBy: { createdAt: 'asc' } } },
    });
    if (!cart) {
      return { id: null, storeId, items: [], totalCents: 0, deliveryFeeCents: 0, taxCents: 0, grandTotalCents: 0 };
    }

    const items: CartItemView[] = cart.items.map((item) => ({
      id: item.id,
      offerId: item.offerId,
      catalogProductId: item.offer.catalogProductId,
      name: item.offer.catalogProduct.name,
      imageUrl: item.offer.catalogProduct.images[0]?.url ?? null,
      priceCents: item.offer.priceCents,
      quantity: item.quantity,
      lineTotalCents: item.offer.priceCents * item.quantity,
      stockQty: item.offer.stockQty,
    }));
    const totalCents = items.reduce((sum, item) => sum + item.lineTotalCents, 0);

    // Same bill math the order uses, so the cart/checkout total is authoritative.
    const bill =
      items.length > 0
        ? computeBill(totalCents)
        : { deliveryFeeCents: 0, taxCents: 0, totalCents: 0 };

    return {
      id: cart.id,
      storeId,
      items,
      totalCents,
      deliveryFeeCents: bill.deliveryFeeCents,
      taxCents: bill.taxCents,
      grandTotalCents: bill.totalCents,
    };
  },

  async addItem(userId: number, input: AddItemInput): Promise<CartView> {
    const { storeId, offerId, quantity } = input;

    const offer = await prisma.offer.findUnique({ where: { id: offerId } });
    if (!offer) throw NotFound('Offer not found');
    if (offer.storeId !== storeId) throw BadRequest('Offer does not belong to this store');
    if (!offer.isAvailable) throw BadRequest('This item is not available');

    // Atomic get-or-create: upsert relies on the (userId, storeId) unique
    // constraint, so concurrent first-time adds can't both insert and error.
    const cart = await prisma.cart.upsert({
      where: { userId_storeId: { userId, storeId } },
      create: { userId, storeId },
      update: {},
    });

    const existing = await prisma.cartItem.findUnique({
      where: { cartId_offerId: { cartId: cart.id, offerId } },
    });
    const newQty = (existing?.quantity ?? 0) + quantity;
    if (newQty > offer.stockQty) throw BadRequest('Not enough stock');

    await prisma.cartItem.upsert({
      where: { cartId_offerId: { cartId: cart.id, offerId } },
      create: { cartId: cart.id, offerId, quantity },
      update: { quantity: newQty },
    });

    return cartService.getCartView(userId, storeId);
  },

  async updateItem(userId: number, itemId: number, quantity: number): Promise<CartView> {
    const item = await prisma.cartItem.findUnique({
      where: { id: itemId },
      include: { cart: true, offer: true },
    });
    // Ownership check: never leak or mutate another user's item.
    if (!item || item.cart.userId !== userId) throw NotFound('Cart item not found');
    if (quantity > item.offer.stockQty) throw BadRequest('Not enough stock');

    await prisma.cartItem.update({ where: { id: itemId }, data: { quantity } });

    return cartService.getCartView(userId, item.cart.storeId);
  },

  async removeItem(userId: number, itemId: number): Promise<CartView> {
    const item = await prisma.cartItem.findUnique({
      where: { id: itemId },
      include: { cart: true },
    });
    // Ownership check: never leak or mutate another user's item.
    if (!item || item.cart.userId !== userId) throw NotFound('Cart item not found');

    await prisma.cartItem.delete({ where: { id: itemId } });

    return cartService.getCartView(userId, item.cart.storeId);
  },

  async clearCart(userId: number, storeId: number): Promise<CartView> {
    // deleteMany avoids an error when no cart exists; cascade removes its items.
    await prisma.cart.deleteMany({ where: { userId, storeId } });
    return cartService.getCartView(userId, storeId);
  },

  /** All of a user's non-empty per-store carts, summarized for the Cart tab. */
  async listMine(userId: number) {
    const carts = await prisma.cart.findMany({
      where: { userId },
      orderBy: { updatedAt: 'desc' },
      include: {
        store: { select: { name: true } },
        items: { include: { offer: { select: { priceCents: true } } } },
      },
    });
    return carts
      .map((c) => {
        const itemCount = c.items.reduce((n, it) => n + it.quantity, 0);
        const totalCents = c.items.reduce((s, it) => s + it.offer.priceCents * it.quantity, 0);
        return { storeId: c.storeId, storeName: c.store.name, itemCount, totalCents };
      })
      .filter((c) => c.itemCount > 0);
  },
};
