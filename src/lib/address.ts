/** Fields needed to render a saved address as a single-line snapshot. */
export interface AddressParts {
  line1: string;
  line2?: string | null;
  city: string;
  state?: string | null;
  pincode: string;
}

/**
 * Flattens a structured address into the single `addressLine` string that
 * orders snapshot at checkout, e.g. "12 MG Road, Flat 4, Bengaluru, Karnataka 560001".
 */
export function formatAddressLine(a: AddressParts): string {
  const cityState = [a.city, a.state].filter(Boolean).join(', ');
  const tail = [cityState, a.pincode].filter(Boolean).join(' ');
  return [a.line1, a.line2, tail].map((s) => s?.trim()).filter(Boolean).join(', ');
}
