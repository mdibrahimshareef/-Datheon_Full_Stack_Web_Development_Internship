import type { CartItem, PromoCodeId, ShippingMethodId } from '../types/cart.types';
import type { Order, ThemeMode } from '../types/order.types';
import type { Product } from '../types/product.types';
import { MAX_ITEM_QUANTITY } from '../utils/calculations';
import { isKnownPromoCode } from '../utils/promos';
import type { PersistedShopState } from '../utils/storage';

export interface RemovedCartSnapshot {
  item: CartItem;
  index: number;
  removedAt: number;
}

export interface ShopState {
  cart: CartItem[];
  wishlist: Product[];
  promoCode: PromoCodeId | null;
  shippingMethod: ShippingMethodId;
  theme: ThemeMode;
  orders: Order[];
  lastRemovedCartItem: RemovedCartSnapshot | null;
  updatedAt: number;
}

export type ShopAction =
  | { type: 'ADD_TO_CART'; payload: { product: Product; quantity: number } }
  | { type: 'REMOVE_FROM_CART'; payload: { productId: number } }
  | { type: 'RESTORE_REMOVED_ITEM'; payload: { item: CartItem; index: number } }
  | { type: 'DISMISS_UNDO_BANNER' }
  | { type: 'UPDATE_QUANTITY'; payload: { productId: number; delta: number } }
  | { type: 'SET_QUANTITY'; payload: { productId: number; quantity: number } }
  | { type: 'CLEAR_CART' }
  | { type: 'TOGGLE_WISHLIST'; payload: { product: Product } }
  | { type: 'REMOVE_FROM_WISHLIST'; payload: { productId: number } }
  | { type: 'APPLY_PROMO'; payload: { code: PromoCodeId } }
  | { type: 'REMOVE_PROMO' }
  | { type: 'SET_SHIPPING_METHOD'; payload: { method: ShippingMethodId } }
  | { type: 'SET_THEME'; payload: { theme: ThemeMode } }
  | { type: 'COMPLETE_ORDER'; payload: { order: Order } }
  | { type: 'RESTORE_STATE'; payload: PersistedShopState };

export function createInitialShopState(persisted: PersistedShopState): ShopState {
  return {
    cart: persisted.cart,
    wishlist: persisted.wishlist,
    promoCode: persisted.cart.length > 0 ? persisted.promoCode : null,
    shippingMethod: persisted.shippingMethod,
    theme: persisted.theme,
    orders: persisted.orders,
    lastRemovedCartItem: null,
    updatedAt: persisted.updatedAt,
  };
}

function nextTimestamp(prevUpdatedAt: number): number {
  const now = Date.now();
  return now > prevUpdatedAt ? now : prevUpdatedAt + 1;
}

export function shopReducer(state: ShopState, action: ShopAction): ShopState {
  switch (action.type) {
    case 'ADD_TO_CART': {
      const { product, quantity } = action.payload;
      if (!Number.isInteger(quantity) || quantity <= 0) {
        return state;
      }

      const existingIndex = state.cart.findIndex((entry) => entry.product.id === product.id);
      let nextCart: CartItem[];

      if (existingIndex >= 0) {
        nextCart = state.cart.map((entry, idx) =>
          idx === existingIndex
            ? {
                ...entry,
                product,
                quantity: Math.min(MAX_ITEM_QUANTITY, entry.quantity + quantity),
              }
            : entry,
        );
      } else {
        nextCart = [
          ...state.cart,
          { product, quantity: Math.min(MAX_ITEM_QUANTITY, quantity) },
        ];
      }

      return {
        ...state,
        cart: nextCart,
        updatedAt: nextTimestamp(state.updatedAt),
      };
    }

    case 'REMOVE_FROM_CART': {
      const index = state.cart.findIndex((entry) => entry.product.id === action.payload.productId);
      if (index === -1) {
        return state;
      }
      const removedItem = state.cart[index];
      if (!removedItem) {
        return state;
      }
      const nextCart = state.cart.filter((entry) => entry.product.id !== action.payload.productId);

      return {
        ...state,
        cart: nextCart,
        promoCode: nextCart.length === 0 ? null : state.promoCode,
        lastRemovedCartItem: {
          item: removedItem,
          index,
          removedAt: Date.now(),
        },
        updatedAt: nextTimestamp(state.updatedAt),
      };
    }

    case 'RESTORE_REMOVED_ITEM': {
      const { item, index } = action.payload;
      if (!Number.isInteger(item.quantity) || item.quantity <= 0) {
        return state;
      }

      const existingIndex = state.cart.findIndex((entry) => entry.product.id === item.product.id);
      let nextCart: CartItem[];

      if (existingIndex >= 0) {
        nextCart = state.cart.map((entry, idx) =>
          idx === existingIndex
            ? {
                ...entry,
                quantity: Math.min(MAX_ITEM_QUANTITY, entry.quantity + item.quantity),
              }
            : entry,
        );
      } else {
        const clampedIndex = Math.max(0, Math.min(index, state.cart.length));
        nextCart = [...state.cart];
        nextCart.splice(clampedIndex, 0, {
          product: item.product,
          quantity: Math.min(MAX_ITEM_QUANTITY, item.quantity),
        });
      }

      return {
        ...state,
        cart: nextCart,
        lastRemovedCartItem: null,
        updatedAt: nextTimestamp(state.updatedAt),
      };
    }

    case 'DISMISS_UNDO_BANNER': {
      if (!state.lastRemovedCartItem) {
        return state;
      }
      return {
        ...state,
        lastRemovedCartItem: null,
      };
    }

    case 'UPDATE_QUANTITY': {
      const { productId, delta } = action.payload;
      if (!Number.isInteger(delta) || delta === 0) {
        return state;
      }
      const existingIndex = state.cart.findIndex((entry) => entry.product.id === productId);
      if (existingIndex === -1) {
        return state;
      }
      const current = state.cart[existingIndex];
      if (!current) {
        return state;
      }

      const nextQuantity = current.quantity + delta;
      if (nextQuantity <= 0) {
        const nextCart = state.cart.filter((entry) => entry.product.id !== productId);
        return {
          ...state,
          cart: nextCart,
          promoCode: nextCart.length === 0 ? null : state.promoCode,
          lastRemovedCartItem: {
            item: current,
            index: existingIndex,
            removedAt: Date.now(),
          },
          updatedAt: nextTimestamp(state.updatedAt),
        };
      }

      const clampedQuantity = Math.min(MAX_ITEM_QUANTITY, nextQuantity);
      if (clampedQuantity === current.quantity) {
        return state;
      }

      const nextCart = state.cart.map((entry, idx) =>
        idx === existingIndex ? { ...entry, quantity: clampedQuantity } : entry,
      );

      return {
        ...state,
        cart: nextCart,
        updatedAt: nextTimestamp(state.updatedAt),
      };
    }

    case 'SET_QUANTITY': {
      const { productId, quantity } = action.payload;
      if (!Number.isInteger(quantity) || quantity < 0) {
        return state;
      }
      const existingIndex = state.cart.findIndex((entry) => entry.product.id === productId);
      if (existingIndex === -1) {
        return state;
      }
      const current = state.cart[existingIndex];
      if (!current) {
        return state;
      }

      if (quantity === 0) {
        const nextCart = state.cart.filter((entry) => entry.product.id !== productId);
        return {
          ...state,
          cart: nextCart,
          promoCode: nextCart.length === 0 ? null : state.promoCode,
          lastRemovedCartItem: {
            item: current,
            index: existingIndex,
            removedAt: Date.now(),
          },
          updatedAt: nextTimestamp(state.updatedAt),
        };
      }

      const clamped = Math.min(MAX_ITEM_QUANTITY, quantity);
      const nextCart = state.cart.map((entry, idx) =>
        idx === existingIndex ? { ...entry, quantity: clamped } : entry,
      );

      return {
        ...state,
        cart: nextCart,
        updatedAt: nextTimestamp(state.updatedAt),
      };
    }

    case 'CLEAR_CART': {
      if (state.cart.length === 0 && state.promoCode === null) {
        return state;
      }
      return {
        ...state,
        cart: [],
        promoCode: null,
        lastRemovedCartItem: null,
        updatedAt: nextTimestamp(state.updatedAt),
      };
    }

    case 'TOGGLE_WISHLIST': {
      const { product } = action.payload;
      const exists = state.wishlist.some((item) => item.id === product.id);
      const nextWishlist = exists
        ? state.wishlist.filter((item) => item.id !== product.id)
        : [product, ...state.wishlist];

      return {
        ...state,
        wishlist: nextWishlist,
        updatedAt: nextTimestamp(state.updatedAt),
      };
    }

    case 'REMOVE_FROM_WISHLIST': {
      const exists = state.wishlist.some((item) => item.id === action.payload.productId);
      if (!exists) {
        return state;
      }
      return {
        ...state,
        wishlist: state.wishlist.filter((item) => item.id !== action.payload.productId),
        updatedAt: nextTimestamp(state.updatedAt),
      };
    }

    case 'APPLY_PROMO': {
      const { code } = action.payload;
      if (state.cart.length === 0 || !isKnownPromoCode(code) || state.promoCode === code) {
        return state;
      }
      return {
        ...state,
        promoCode: code,
        updatedAt: nextTimestamp(state.updatedAt),
      };
    }

    case 'REMOVE_PROMO': {
      if (state.promoCode === null) {
        return state;
      }
      return {
        ...state,
        promoCode: null,
        updatedAt: nextTimestamp(state.updatedAt),
      };
    }

    case 'SET_SHIPPING_METHOD': {
      if (state.shippingMethod === action.payload.method) {
        return state;
      }
      return {
        ...state,
        shippingMethod: action.payload.method,
        updatedAt: nextTimestamp(state.updatedAt),
      };
    }

    case 'SET_THEME': {
      if (state.theme === action.payload.theme) {
        return state;
      }
      return {
        ...state,
        theme: action.payload.theme,
        updatedAt: nextTimestamp(state.updatedAt),
      };
    }

    case 'COMPLETE_ORDER': {
      const { order } = action.payload;
      if (state.cart.length === 0) {
        return state;
      }
      if (state.orders.some((existing) => existing.id === order.id)) {
        return state;
      }
      return {
        ...state,
        cart: [],
        promoCode: null,
        lastRemovedCartItem: null,
        orders: [order, ...state.orders],
        updatedAt: nextTimestamp(state.updatedAt),
      };
    }

    case 'RESTORE_STATE': {
      const incoming = action.payload;
      return {
        ...state,
        cart: incoming.cart,
        wishlist: incoming.wishlist,
        promoCode: incoming.cart.length > 0 ? incoming.promoCode : null,
        shippingMethod: incoming.shippingMethod,
        theme: incoming.theme,
        orders: incoming.orders,
        lastRemovedCartItem: null,
        updatedAt: incoming.updatedAt,
      };
    }

    default:
      return state;
  }
}
