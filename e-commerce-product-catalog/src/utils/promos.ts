import type { PromoCodeDefinition, PromoCodeId } from '../types/cart.types';

export const PROMO_CODES: Record<PromoCodeId, PromoCodeDefinition> = {
  WELCOME10: {
    code: 'WELCOME10',
    title: '10% Off Merchandise',
    description: 'Saves 10% on eligible merchandise subtotal.',
    discountType: 'percentage',
    percentageOff: 10,
  },
  FREESHIP: {
    code: 'FREESHIP',
    title: 'Free Standard Shipping',
    description: 'Removes the $9.99 Standard Shipping charge.',
    discountType: 'free_standard_shipping',
  },
};

export interface PromoValidationResult {
  valid: boolean;
  code: PromoCodeId | null;
  message: string;
}

export function normalizePromoInput(raw: string): string {
  return raw.trim().toUpperCase();
}

export function isKnownPromoCode(code: string): code is PromoCodeId {
  return Object.prototype.hasOwnProperty.call(PROMO_CODES, code);
}

export function validatePromoCode(
  rawInput: string,
  currentPromo: PromoCodeId | null,
  hasItemsInCart: boolean,
): PromoValidationResult {
  const normalized = normalizePromoInput(rawInput);

  if (!normalized) {
    return {
      valid: false,
      code: null,
      message: 'Please enter a promo code.',
    };
  }

  if (!hasItemsInCart) {
    return {
      valid: false,
      code: null,
      message: 'Add at least one item to your cart before applying a promo code.',
    };
  }

  if (!isKnownPromoCode(normalized)) {
    return {
      valid: false,
      code: null,
      message: `Promo code "${normalized}" is not recognized. Try WELCOME10 or FREESHIP.`,
    };
  }

  if (currentPromo === normalized) {
    return {
      valid: false,
      code: null,
      message: `Promo code ${normalized} is already applied.`,
    };
  }

  const def = PROMO_CODES[normalized];
  return {
    valid: true,
    code: normalized,
    message: `${def.code} applied: ${def.description}`,
  };
}
