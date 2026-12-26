import { describe, expect, it, vi } from 'vitest';
import { createInitialShopState, shopReducer } from './ShopReducer';
import type { Order } from '../types/order.types';
import type { Product } from '../types/product.types';
import {
  DEFAULT_PERSISTED_STATE,
  loadPersistedShopState,
  parsePersistedShopState,
  savePersistedShopState,
  STORAGE_KEY,
} from '../utils/storage';

function sampleProduct(id: number, priceCents = 2500): Product {
  return {
    id,
    title: `Item ${id}`,
    price: priceCents / 100,
    priceCents,
    description: 'Sample description',
    rawCategory: 'electronics',
    category: 'Electronics',
    image: 'https://fakestoreapi.com/img/sample.jpg',
    rating: { rate: 4.3, count: 110 },
    badge: 'BEST SELLER',
  };
}

describe('shopReducer', () => {
  it('adds, increments, decrements, removes, and restores cart items accurately', () => {
    const p1 = sampleProduct(1, 1999);
    const p2 = sampleProduct(2, 1000);
    let state = createInitialShopState(DEFAULT_PERSISTED_STATE);

    state = shopReducer(state, { type: 'ADD_TO_CART', payload: { product: p1, quantity: 2 } });
    state = shopReducer(state, { type: 'ADD_TO_CART', payload: { product: p2, quantity: 1 } });
    state = shopReducer(state, { type: 'ADD_TO_CART', payload: { product: p1, quantity: 1 } });

    expect(state.cart).toHaveLength(2);
    expect(state.cart[0]?.quantity).toBe(3);
    expect(state.cart[1]?.quantity).toBe(1);

    // Reject invalid quantities
    const unchanged = shopReducer(state, {
      type: 'ADD_TO_CART',
      payload: { product: p1, quantity: 0 },
    });
    expect(unchanged).toBe(state);
    const unchangedNegative = shopReducer(state, {
      type: 'SET_QUANTITY',
      payload: { productId: 1, quantity: -3 },
    });
    expect(unchangedNegative).toBe(state);

    // Decrementing quantity 1 removes the entry rather than leaving zero
    state = shopReducer(state, { type: 'UPDATE_QUANTITY', payload: { productId: 2, delta: -1 } });
    expect(state.cart).toHaveLength(1);
    expect(state.lastRemovedCartItem?.item.product.id).toBe(2);

    // Undo removal restores item without corrupting existing cart entries
    if (state.lastRemovedCartItem) {
      state = shopReducer(state, {
        type: 'RESTORE_REMOVED_ITEM',
        payload: {
          item: state.lastRemovedCartItem.item,
          index: state.lastRemovedCartItem.index,
        },
      });
    }
    expect(state.cart).toHaveLength(2);
    expect(state.cart[0]?.quantity).toBe(3);
    expect(state.cart[1]?.quantity).toBe(1);
  });

  it('keeps wishlist independent of cart and prevents duplicate orders', () => {
    const p1 = sampleProduct(1, 2000);
    let state = createInitialShopState(DEFAULT_PERSISTED_STATE);

    state = shopReducer(state, { type: 'TOGGLE_WISHLIST', payload: { product: p1 } });
    expect(state.wishlist).toHaveLength(1);
    expect(state.cart).toHaveLength(0);

    state = shopReducer(state, { type: 'ADD_TO_CART', payload: { product: p1, quantity: 2 } });
    state = shopReducer(state, { type: 'APPLY_PROMO', payload: { code: 'WELCOME10' } });

    const order: Order = {
      id: 'ORD-2026-TEST01',
      createdAt: '2026-12-26T00:00:00.000Z',
      estimatedDelivery: '2026-12-31T00:00:00.000Z',
      shippingMethod: 'standard',
      promoCode: 'WELCOME10',
      customer: {
        fullName: 'Test User',
        email: 'test@example.com',
        streetAddress: '100 Main St',
        city: 'Austin',
        postalCode: '78701',
        phone: '5125550101',
      },
      items: [
        {
          productId: 1,
          title: p1.title,
          image: p1.image,
          category: p1.category,
          unitPriceCents: 2000,
          quantity: 2,
          lineTotalCents: 4000,
        },
      ],
      itemCount: 2,
      totals: {
        subtotalCents: 4000,
        discountCents: 400,
        shippingCents: 999,
        taxCents: 288,
        totalCents: 4887,
      },
      status: 'Confirmed',
      paymentNote: 'Simulated demo checkout',
    };

    state = shopReducer(state, { type: 'COMPLETE_ORDER', payload: { order } });
    expect(state.cart).toHaveLength(0);
    expect(state.promoCode).toBeNull();
    expect(state.orders).toHaveLength(1);
    expect(state.wishlist).toHaveLength(1);

    // Duplicate order ID is ignored
    const afterDup = shopReducer(state, { type: 'COMPLETE_ORDER', payload: { order } });
    expect(afterDup.orders).toHaveLength(1);
  });
});

describe('storage persistence and resilience', () => {
  it('handles malformed JSON, missing storage, and quota errors safely', () => {
    expect(parsePersistedShopState('{not-valid-json')).toBeNull();
    expect(parsePersistedShopState(JSON.stringify({ version: 999 }))).toBeNull();

    window.localStorage.setItem(STORAGE_KEY, '{corrupt');
    expect(loadPersistedShopState()).toEqual(DEFAULT_PERSISTED_STATE);

    const setItemSpy = vi
      .spyOn(Storage.prototype, 'setItem')
      .mockImplementation(() => {
        throw new DOMException('Quota exceeded', 'QuotaExceededError');
      });

    const result = savePersistedShopState(DEFAULT_PERSISTED_STATE);
    expect(result.ok).toBe(false);
    expect(result.error).toMatch(/quota/i);
    setItemSpy.mockRestore();
  });
});
