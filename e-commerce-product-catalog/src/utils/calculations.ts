import type { CartItem, CartTotals, PromoCodeId, ShippingMethodId } from '../types/cart.types';
import { PROMO_CODES } from './promos';

export const FREE_SHIPPING_THRESHOLD_CENTS = 10000; // $100.00
export const STANDARD_SHIPPING_CENTS = 999; // $9.99
export const EXPRESS_SHIPPING_CENTS = 1999; // $19.99
export const TAX_RATE = 0.08; // 8%
export const MAX_ITEM_QUANTITY = 99;

export function calculateSubtotal(items: readonly CartItem[]): number {
  let subtotalCents = 0;
  for (const item of items) {
    if (!Number.isInteger(item.quantity) || item.quantity <= 0) {
      continue;
    }
    const unitCents = Number.isInteger(item.product.priceCents)
      ? Math.max(0, item.product.priceCents)
      : Math.max(0, Math.round(item.product.price * 100));
    subtotalCents += unitCents * item.quantity;
  }
  return subtotalCents;
}

export function calculateDiscount(subtotalCents: number, promoCode: PromoCodeId | null): number {
  if (subtotalCents <= 0 || !promoCode) {
    return 0;
  }
  const promo = PROMO_CODES[promoCode];
  if (promo.discountType === 'percentage' && promo.percentageOff) {
    return Math.min(subtotalCents, Math.round((subtotalCents * promo.percentageOff) / 100));
  }
  return 0;
}

export function calculateShipping(
  subtotalCents: number,
  shippingMethod: ShippingMethodId,
  promoCode: PromoCodeId | null,
): number {
  if (subtotalCents <= 0) {
    return 0;
  }
  if (shippingMethod === 'express') {
    return EXPRESS_SHIPPING_CENTS;
  }
  if (subtotalCents >= FREE_SHIPPING_THRESHOLD_CENTS || promoCode === 'FREESHIP') {
    return 0;
  }
  return STANDARD_SHIPPING_CENTS;
}

export function calculateTax(taxableSubtotalCents: number): number {
  if (taxableSubtotalCents <= 0) {
    return 0;
  }
  return Math.round(taxableSubtotalCents * TAX_RATE);
}

export function calculateTotal(
  items: readonly CartItem[],
  shippingMethod: ShippingMethodId,
  promoCode: PromoCodeId | null,
): CartTotals {
  let itemCount = 0;
  for (const item of items) {
    if (Number.isInteger(item.quantity) && item.quantity > 0) {
      itemCount += item.quantity;
    }
  }

  const subtotalCents = calculateSubtotal(items);
  const discountCents = calculateDiscount(subtotalCents, promoCode);
  const taxableSubtotalCents = Math.max(0, subtotalCents - discountCents);
  const shippingCents = calculateShipping(subtotalCents, shippingMethod, promoCode);
  const taxCents = calculateTax(taxableSubtotalCents);
  const totalCents = taxableSubtotalCents + shippingCents + taxCents;

  const qualifiesForFreeStandardShipping = subtotalCents >= FREE_SHIPPING_THRESHOLD_CENTS;
  const amountToFreeShippingCents = Math.max(0, FREE_SHIPPING_THRESHOLD_CENTS - subtotalCents);
  const freeShippingProgressPercent = Math.min(
    100,
    Math.round((subtotalCents / FREE_SHIPPING_THRESHOLD_CENTS) * 100),
  );

  return {
    itemCount,
    subtotalCents,
    discountCents,
    taxableSubtotalCents,
    shippingCents,
    taxCents,
    totalCents,
    qualifiesForFreeStandardShipping,
    amountToFreeShippingCents,
    freeShippingProgressPercent,
  };
}
