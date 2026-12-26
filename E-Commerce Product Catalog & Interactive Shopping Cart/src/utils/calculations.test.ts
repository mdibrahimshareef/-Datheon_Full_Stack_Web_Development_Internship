import { describe, expect, it } from 'vitest';
import type { CartItem } from '../types/cart.types';
import type { Product } from '../types/product.types';
import {
  calculateDiscount,
  calculateShipping,
  calculateSubtotal,
  calculateTax,
  calculateTotal,
  EXPRESS_SHIPPING_CENTS,
  FREE_SHIPPING_THRESHOLD_CENTS,
  STANDARD_SHIPPING_CENTS,
} from './calculations';
import { formatCents, toCents } from './currency';
import { validatePromoCode } from './promos';

function makeProduct(id: number, priceDollars: number): Product {
  return {
    id,
    title: `Product ${id}`,
    price: priceDollars,
    priceCents: toCents(priceDollars),
    description: 'Test product',
    rawCategory: 'electronics',
    category: 'Electronics',
    image: 'https://fakestoreapi.com/img/test.jpg',
    rating: { rate: 4.5, count: 120 },
    badge: 'TOP RATED',
  };
}

describe('currency utilities', () => {
  it('converts dollars to integer cents cleanly without floating point drift', () => {
    expect(toCents(19.99)).toBe(1999);
    expect(toCents(0.1 + 0.2)).toBe(30);
    expect(toCents(-5)).toBe(0);
    expect(formatCents(1999)).toBe('$19.99');
    expect(formatCents(0)).toBe('$0.00');
  });
});

describe('financial calculations', () => {
  it('computes exact subtotal, WELCOME10 discount, shipping, tax, and grand total', () => {
    const cart: CartItem[] = [
      { product: makeProduct(1, 19.99), quantity: 2 }, // 3998
      { product: makeProduct(2, 10.0), quantity: 1 }, // 1000
    ];

    const totals = calculateTotal(cart, 'standard', 'WELCOME10');
    expect(totals.itemCount).toBe(3);
    expect(totals.subtotalCents).toBe(4998); // $49.98
    expect(totals.discountCents).toBe(500); // Math.round(499.8) = $5.00
    expect(totals.taxableSubtotalCents).toBe(4498); // $44.98
    expect(totals.shippingCents).toBe(STANDARD_SHIPPING_CENTS); // 999 ($9.99)
    expect(totals.taxCents).toBe(360); // Math.round(4498 * 0.08 = 359.84) = $3.60
    expect(totals.totalCents).toBe(4498 + 999 + 360); // 5857 ($58.57)
    expect(formatCents(totals.totalCents)).toBe('$58.57');
  });

  it('returns zero totals for an empty cart', () => {
    const totals = calculateTotal([], 'standard', 'WELCOME10');
    expect(totals.itemCount).toBe(0);
    expect(totals.subtotalCents).toBe(0);
    expect(totals.discountCents).toBe(0);
    expect(totals.shippingCents).toBe(0);
    expect(totals.taxCents).toBe(0);
    expect(totals.totalCents).toBe(0);
    expect(totals.amountToFreeShippingCents).toBe(FREE_SHIPPING_THRESHOLD_CENTS);
  });

  it('handles free shipping threshold boundaries accurately', () => {
    const justBelow: CartItem[] = [{ product: makeProduct(1, 99.99), quantity: 1 }];
    const belowTotals = calculateTotal(justBelow, 'standard', null);
    expect(belowTotals.qualifiesForFreeStandardShipping).toBe(false);
    expect(belowTotals.amountToFreeShippingCents).toBe(1);
    expect(belowTotals.shippingCents).toBe(STANDARD_SHIPPING_CENTS);

    const exactThreshold: CartItem[] = [{ product: makeProduct(1, 100.0), quantity: 1 }];
    const exactTotals = calculateTotal(exactThreshold, 'standard', null);
    expect(exactTotals.qualifiesForFreeStandardShipping).toBe(true);
    expect(exactTotals.amountToFreeShippingCents).toBe(0);
    expect(exactTotals.shippingCents).toBe(0);
  });

  it('respects FREESHIP and never overrides Express Shipping charge', () => {
    const cart: CartItem[] = [{ product: makeProduct(1, 30.0), quantity: 1 }];

    const standardFree = calculateTotal(cart, 'standard', 'FREESHIP');
    expect(standardFree.shippingCents).toBe(0);
    expect(standardFree.discountCents).toBe(0);

    const expressPaid = calculateTotal(cart, 'express', 'FREESHIP');
    expect(expressPaid.shippingCents).toBe(EXPRESS_SHIPPING_CENTS);

    const expressOver100 = calculateTotal(
      [{ product: makeProduct(2, 150.0), quantity: 1 }],
      'express',
      null,
    );
    expect(expressOver100.shippingCents).toBe(EXPRESS_SHIPPING_CENTS);
  });

  it('rounds boundary tax and discount amounts consistently to integer cents', () => {
    expect(calculateDiscount(555, 'WELCOME10')).toBe(56); // 55.5 -> 56
    expect(calculateTax(1005)).toBe(80); // 80.4 -> 80
    expect(calculateTax(1007)).toBe(81); // 80.56 -> 81
    expect(calculateSubtotal([{ product: makeProduct(3, 19.99), quantity: 3 }])).toBe(5997);
    expect(calculateShipping(0, 'express', null)).toBe(0);
  });
});

describe('promo code engine', () => {
  it('accepts valid codes case-insensitively and blocks duplicates or invalid codes', () => {
    expect(validatePromoCode('  welcome10 ', null, true)).toMatchObject({
      valid: true,
      code: 'WELCOME10',
    });
    expect(validatePromoCode('freeship', null, true)).toMatchObject({
      valid: true,
      code: 'FREESHIP',
    });
    expect(validatePromoCode('WELCOME10', 'WELCOME10', true)).toMatchObject({
      valid: false,
    });
    expect(validatePromoCode('BADCODE', null, true)).toMatchObject({
      valid: false,
    });
    expect(validatePromoCode('WELCOME10', null, false)).toMatchObject({
      valid: false,
    });
  });
});
