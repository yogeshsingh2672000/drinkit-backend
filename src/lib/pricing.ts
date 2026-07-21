/**
 * Single source of truth for how a bill is computed, shared by the cart preview
 * (`GET /cart`) and order creation (`POST /orders`) so the amount a customer
 * sees before paying always matches what the order is actually charged.
 *
 * Money is in integer paise (INR). Tune the constants below to change the
 * delivery-fee rule or tax rate app-wide.
 */

/** Free delivery once the item subtotal reaches this amount (₹500). */
export const FREE_DELIVERY_THRESHOLD_CENTS = 50_000;

/** Flat delivery fee applied below the free-delivery threshold (₹49). */
export const DELIVERY_FEE_CENTS = 4_900;

/**
 * Simplified sales-tax rate applied to the item subtotal. A single flat rate is
 * used for the demo; a real deployment would resolve the correct excise/GST per
 * jurisdiction. Change this one constant to adjust the tax line everywhere.
 */
export const TAX_RATE = 0.05;

export interface Bill {
  subtotalCents: number;
  deliveryFeeCents: number;
  taxCents: number;
  totalCents: number;
}

/** Derives delivery fee, tax, and grand total from an item subtotal. */
export function computeBill(subtotalCents: number): Bill {
  const deliveryFeeCents =
    subtotalCents >= FREE_DELIVERY_THRESHOLD_CENTS ? 0 : DELIVERY_FEE_CENTS;
  const taxCents = Math.round(subtotalCents * TAX_RATE);
  const totalCents = subtotalCents + deliveryFeeCents + taxCents;
  return { subtotalCents, deliveryFeeCents, taxCents, totalCents };
}
