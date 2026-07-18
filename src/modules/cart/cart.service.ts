import { prisma } from '../../config/db';
import { BadRequest, NotFound } from '../../lib/errors';
import type { AddItemInput } from './cart.schemas';

interface CartItemView {
  id: number;
  productId: number;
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
  totalCents: number;
}

export const cartService = {
  /**
   * Builds the full view of a user's cart for a store: line items (joined with
   * product data), per-line totals, and the cart total. Returns an empty view
   * when the user has no cart in the store yet.
   */
  async getCartView(userId: number, storeId: number): Promise<CartView> {
    const cart = await prisma.cart.findUnique({
      where: { userId_storeId: { userId, storeId } },
      include: { items: { include: { product: true } } },
    });
    if (!cart) return { id: null, storeId, items: [], totalCents: 0 };

    const items: CartItemView[] = cart.items.map((item) => ({
      id: item.id,
      productId: item.productId,
      name: item.product.name,
      imageUrl: item.product.imageUrl,
      priceCents: item.product.priceCents,
      quantity: item.quantity,
      lineTotalCents: item.product.priceCents * item.quantity,
      stockQty: item.product.stockQty,
    }));
    const totalCents = items.reduce((sum, item) => sum + item.lineTotalCents, 0);

    return { id: cart.id, storeId, items, totalCents };
  },

  async addItem(userId: number, input: AddItemInput): Promise<CartView> {
    const { storeId, productId, quantity } = input;

    const product = await prisma.product.findUnique({ where: { id: productId } });
    if (!product) throw NotFound('Product not found');
    if (product.storeId !== storeId) throw BadRequest('Product does not belong to this store');
    if (!product.isAvailable) throw BadRequest('Product is not available');

    // Atomic get-or-create: upsert relies on the (userId, storeId) unique
    // constraint, so concurrent first-time adds can't both insert and error.
    const cart = await prisma.cart.upsert({
      where: { userId_storeId: { userId, storeId } },
      create: { userId, storeId },
      update: {},
    });

    const existing = await prisma.cartItem.findUnique({
      where: { cartId_productId: { cartId: cart.id, productId } },
    });
    const newQty = (existing?.quantity ?? 0) + quantity;
    if (newQty > product.stockQty) throw BadRequest('Not enough stock');

    await prisma.cartItem.upsert({
      where: { cartId_productId: { cartId: cart.id, productId } },
      create: { cartId: cart.id, productId, quantity },
      update: { quantity: newQty },
    });

    return cartService.getCartView(userId, storeId);
  },

  async updateItem(userId: number, itemId: number, quantity: number): Promise<CartView> {
    const item = await prisma.cartItem.findUnique({
      where: { id: itemId },
      include: { cart: true, product: true },
    });
    // Ownership check: never leak or mutate another user's item.
    if (!item || item.cart.userId !== userId) throw NotFound('Cart item not found');
    if (quantity > item.product.stockQty) throw BadRequest('Not enough stock');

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
};
