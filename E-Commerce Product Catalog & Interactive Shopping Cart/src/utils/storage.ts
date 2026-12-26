import type { CartItem, PromoCodeId, ShippingMethodId } from '../types/cart.types';
import type { Order, ThemeMode } from '../types/order.types';
import type { Product } from '../types/product.types';
import { MAX_ITEM_QUANTITY } from './calculations';
import { isKnownPromoCode } from './promos';

export const STORAGE_KEY = 'cartflow_market_state_v1';
export const STORAGE_SCHEMA_VERSION = 1;

export interface PersistedShopState {
  version: number;
  updatedAt: number;
  cart: CartItem[];
  wishlist: Product[];
  promoCode: PromoCodeId | null;
  shippingMethod: ShippingMethodId;
  theme: ThemeMode;
  orders: Order[];
}

export const DEFAULT_PERSISTED_STATE: PersistedShopState = {
  version: STORAGE_SCHEMA_VERSION,
  updatedAt: 0,
  cart: [],
  wishlist: [],
  promoCode: null,
  shippingMethod: 'standard',
  theme: 'system',
  orders: [],
};

function isValidProductRecord(raw: unknown): raw is Product {
  if (!raw || typeof raw !== 'object') return false;
  const p = raw as Partial<Product>;
  return (
    typeof p.id === 'number' &&
    Number.isInteger(p.id) &&
    p.id > 0 &&
    typeof p.title === 'string' &&
    p.title.length > 0 &&
    typeof p.priceCents === 'number' &&
    Number.isInteger(p.priceCents) &&
    p.priceCents >= 0 &&
    typeof p.image === 'string' &&
    typeof p.category === 'string' &&
    !!p.rating &&
    typeof p.rating.rate === 'number' &&
    typeof p.rating.count === 'number'
  );
}

function sanitizeCart(raw: unknown): CartItem[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Map<number, CartItem>();
  for (const entry of raw) {
    if (!entry || typeof entry !== 'object') continue;
    const candidate = entry as { product?: unknown; quantity?: unknown };
    if (!isValidProductRecord(candidate.product)) continue;
    if (
      typeof candidate.quantity !== 'number' ||
      !Number.isInteger(candidate.quantity) ||
      candidate.quantity <= 0
    ) {
      continue;
    }
    const clampedQty = Math.min(MAX_ITEM_QUANTITY, candidate.quantity);
    const existing = seen.get(candidate.product.id);
    if (existing) {
      existing.quantity = Math.min(MAX_ITEM_QUANTITY, existing.quantity + clampedQty);
    } else {
      seen.set(candidate.product.id, { product: candidate.product, quantity: clampedQty });
    }
  }
  return Array.from(seen.values());
}

function sanitizeWishlist(raw: unknown): Product[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<number>();
  const items: Product[] = [];
  for (const entry of raw) {
    if (!isValidProductRecord(entry) || seen.has(entry.id)) continue;
    seen.add(entry.id);
    items.push(entry);
  }
  return items;
}

function isValidOrderRecord(raw: unknown): raw is Order {
  if (!raw || typeof raw !== 'object') return false;
  const o = raw as Partial<Order>;
  return (
    typeof o.id === 'string' &&
    o.id.length > 0 &&
    typeof o.createdAt === 'string' &&
    typeof o.estimatedDelivery === 'string' &&
    (o.shippingMethod === 'standard' || o.shippingMethod === 'express') &&
    !!o.customer &&
    typeof o.customer.fullName === 'string' &&
    typeof o.customer.email === 'string' &&
    Array.isArray(o.items) &&
    !!o.totals &&
    typeof o.totals.totalCents === 'number'
  );
}

function sanitizeOrders(raw: unknown): Order[] {
  if (!Array.isArray(raw)) return [];
  const seenIds = new Set<string>();
  const orders: Order[] = [];
  for (const entry of raw) {
    if (!isValidOrderRecord(entry) || seenIds.has(entry.id)) continue;
    seenIds.add(entry.id);
    orders.push(entry);
  }
  return orders;
}

export function parsePersistedShopState(rawJson: string | null): PersistedShopState | null {
  if (!rawJson) return null;
  try {
    const parsed = JSON.parse(rawJson) as Partial<PersistedShopState> | null;
    if (!parsed || typeof parsed !== 'object') return null;

    if (typeof parsed.version === 'number' && parsed.version !== STORAGE_SCHEMA_VERSION) {
      return null;
    }

    const cart = sanitizeCart(parsed.cart);
    const wishlist = sanitizeWishlist(parsed.wishlist);
    const orders = sanitizeOrders(parsed.orders);

    const promoCode: PromoCodeId | null =
      typeof parsed.promoCode === 'string' && isKnownPromoCode(parsed.promoCode)
        ? parsed.promoCode
        : null;

    const shippingMethod: ShippingMethodId =
      parsed.shippingMethod === 'express' ? 'express' : 'standard';

    const theme: ThemeMode =
      parsed.theme === 'light' || parsed.theme === 'dark' || parsed.theme === 'system'
        ? parsed.theme
        : 'system';

    const updatedAt =
      typeof parsed.updatedAt === 'number' && Number.isFinite(parsed.updatedAt)
        ? parsed.updatedAt
        : 0;

    return {
      version: STORAGE_SCHEMA_VERSION,
      updatedAt,
      cart,
      wishlist,
      promoCode: cart.length > 0 ? promoCode : null,
      shippingMethod,
      theme,
      orders,
    };
  } catch {
    return null;
  }
}

export function loadPersistedShopState(): PersistedShopState {
  if (typeof window === 'undefined') {
    return DEFAULT_PERSISTED_STATE;
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return parsePersistedShopState(raw) ?? DEFAULT_PERSISTED_STATE;
  } catch {
    return DEFAULT_PERSISTED_STATE;
  }
}

export function savePersistedShopState(
  state: PersistedShopState,
): { ok: boolean; error?: string } {
  if (typeof window === 'undefined') {
    return { ok: false, error: 'Storage unavailable.' };
  }
  try {
    const payload: PersistedShopState = {
      version: STORAGE_SCHEMA_VERSION,
      updatedAt: state.updatedAt,
      cart: state.cart,
      wishlist: state.wishlist,
      promoCode: state.promoCode,
      shippingMethod: state.shippingMethod,
      theme: state.theme,
      orders: state.orders,
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    return { ok: true };
  } catch (err) {
    const message =
      err instanceof DOMException && err.name === 'QuotaExceededError'
        ? 'Browser storage quota exceeded; recent changes may not persist after reload.'
        : 'Unable to save preferences to browser storage.';
    return { ok: false, error: message };
  }
}
