import type { Product } from './product.types';

export interface CartItem {
  product: Product;
  quantity: number;
}

export type ShippingMethodId = 'standard' | 'express';

export type PromoCodeId = 'WELCOME10' | 'FREESHIP';

export interface PromoCodeDefinition {
  code: PromoCodeId;
  title: string;
  description: string;
  discountType: 'percentage' | 'free_standard_shipping';
  percentageOff?: number;
}

export interface CartTotals {
  itemCount: number;
  subtotalCents: number;
  discountCents: number;
  taxableSubtotalCents: number;
  shippingCents: number;
  taxCents: number;
  totalCents: number;
  qualifiesForFreeStandardShipping: boolean;
  amountToFreeShippingCents: number;
  freeShippingProgressPercent: number;
}
