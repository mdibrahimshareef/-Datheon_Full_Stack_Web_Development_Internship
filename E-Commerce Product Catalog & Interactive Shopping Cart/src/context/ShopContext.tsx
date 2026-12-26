import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { CartItem, CartTotals, PromoCodeId, ShippingMethodId } from '../types/cart.types';
import type { Order, ThemeMode } from '../types/order.types';
import type { Product } from '../types/product.types';
import { calculateTotal } from '../utils/calculations';
import { validatePromoCode, type PromoValidationResult } from '../utils/promos';
import {
  DEFAULT_PERSISTED_STATE,
  loadPersistedShopState,
  parsePersistedShopState,
  savePersistedShopState,
  STORAGE_KEY,
  STORAGE_SCHEMA_VERSION,
} from '../utils/storage';
import { createInitialShopState, shopReducer, type RemovedCartSnapshot } from './ShopReducer';

export type ToastVariant = 'success' | 'error' | 'info';

export interface ToastMessage {
  id: string;
  variant: ToastVariant;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}

interface ShopContextValue {
  cart: CartItem[];
  wishlist: Product[];
  promoCode: PromoCodeId | null;
  shippingMethod: ShippingMethodId;
  theme: ThemeMode;
  resolvedTheme: 'light' | 'dark';
  orders: Order[];
  totals: CartTotals;
  lastRemovedCartItem: RemovedCartSnapshot | null;
  toasts: ToastMessage[];
  liveAnnouncement: string;
  isAnyModalOpen: boolean;
  setModalOpenCount: (delta: 1 | -1) => void;
  addToCart: (product: Product, quantity?: number) => void;
  removeFromCart: (productId: number) => void;
  restoreLastRemovedItem: () => void;
  dismissUndoBanner: () => void;
  updateQuantity: (productId: number, delta: number) => void;
  setQuantity: (productId: number, quantity: number) => void;
  clearCart: () => void;
  toggleWishlist: (product: Product) => void;
  removeFromWishlist: (productId: number) => void;
  moveWishlistToCart: (product: Product) => void;
  isInWishlist: (productId: number) => boolean;
  getCartQuantity: (productId: number) => number;
  applyPromo: (rawCode: string) => PromoValidationResult;
  removePromo: () => void;
  setShippingMethod: (method: ShippingMethodId) => void;
  toggleTheme: () => void;
  setTheme: (theme: ThemeMode) => void;
  completeOrder: (order: Order) => void;
  showToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
  announce: (message: string) => void;
}

export const ShopContext = createContext<ShopContextValue | null>(null);

function getSystemPrefersDark(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) {
    return false;
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

export function ShopProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(shopReducer, undefined, () =>
    createInitialShopState(loadPersistedShopState()),
  );

  const [systemPrefersDark, setSystemPrefersDark] = useState<boolean>(getSystemPrefersDark);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [liveAnnouncement, setLiveAnnouncement] = useState('');
  const [openModalCount, setOpenModalCountState] = useState(0);

  const skipNextPersistRef = useRef(false);
  const latestUpdatedAtRef = useRef(state.updatedAt);

  useEffect(() => {
    latestUpdatedAtRef.current = state.updatedAt;
  }, [state.updatedAt]);

  const toastTimersRef = useRef<Map<string, number>>(new Map());
  const announcementTimerRef = useRef<number | null>(null);

  const setModalOpenCount = useCallback((delta: 1 | -1) => {
    setOpenModalCountState((prev) => Math.max(0, prev + delta));
  }, []);

  const announce = useCallback((message: string) => {
    if (announcementTimerRef.current !== null) {
      window.clearTimeout(announcementTimerRef.current);
    }
    setLiveAnnouncement('');
    announcementTimerRef.current = window.setTimeout(() => {
      setLiveAnnouncement(message);
    }, 30);
  }, []);

  const dismissToast = useCallback((id: string) => {
    const timer = toastTimersRef.current.get(id);
    if (timer !== undefined) {
      window.clearTimeout(timer);
      toastTimersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const showToast = useCallback(
    (toast: Omit<ToastMessage, 'id'>) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const entry: ToastMessage = { ...toast, id };

      setToasts((prev) => {
        const next = [...prev, entry];
        if (next.length > 3) {
          const removed = next.shift();
          if (removed) {
            const oldTimer = toastTimersRef.current.get(removed.id);
            if (oldTimer !== undefined) {
              window.clearTimeout(oldTimer);
              toastTimersRef.current.delete(removed.id);
            }
          }
        }
        return next;
      });

      announce(toast.message);

      const timer = window.setTimeout(() => {
        dismissToast(id);
      }, 4500);
      toastTimersRef.current.set(id, timer);
    },
    [announce, dismissToast],
  );

  // Clean up pending timers on unmount
  useEffect(() => {
    const timers = toastTimersRef.current;
    return () => {
      timers.forEach((timerId) => window.clearTimeout(timerId));
      timers.clear();
      if (announcementTimerRef.current !== null) {
        window.clearTimeout(announcementTimerRef.current);
      }
    };
  }, []);

  // Follow system theme preference changes
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mql = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = (e: MediaQueryListEvent) => {
      setSystemPrefersDark(e.matches);
    };
    mql.addEventListener('change', handleChange);
    return () => mql.removeEventListener('change', handleChange);
  }, []);

  const resolvedTheme: 'light' | 'dark' = useMemo(() => {
    if (state.theme === 'system') {
      return systemPrefersDark ? 'dark' : 'light';
    }
    return state.theme;
  }, [state.theme, systemPrefersDark]);

  // Reflect theme choice to document root and <meta name="color-scheme">
  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.dataset.theme = resolvedTheme;
    const meta = document.querySelector('meta[name="color-scheme"]');
    if (meta) {
      meta.setAttribute('content', state.theme === 'system' ? 'light dark' : state.theme);
    }
  }, [resolvedTheme, state.theme]);

  // Persist authoritative state changes to LocalStorage (skipping external storage-event hydrations)
  useEffect(() => {
    if (skipNextPersistRef.current) {
      skipNextPersistRef.current = false;
      return;
    }
    if (state.updatedAt === 0 && state.cart.length === 0 && state.wishlist.length === 0 && state.orders.length === 0 && state.theme === 'system') {
      return;
    }
    savePersistedShopState({
      version: STORAGE_SCHEMA_VERSION,
      updatedAt: state.updatedAt,
      cart: state.cart,
      wishlist: state.wishlist,
      promoCode: state.promoCode,
      shippingMethod: state.shippingMethod,
      theme: state.theme,
      orders: state.orders,
    });
  }, [state.cart, state.wishlist, state.promoCode, state.shippingMethod, state.theme, state.orders, state.updatedAt]);

  // Cross-tab synchronization via storage event
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleStorage = (event: StorageEvent) => {
      if (event.key !== STORAGE_KEY) return;
      if (event.newValue === null) {
        skipNextPersistRef.current = true;
        dispatch({ type: 'RESTORE_STATE', payload: DEFAULT_PERSISTED_STATE });
        return;
      }
      const parsed = parsePersistedShopState(event.newValue);
      if (!parsed) return;
      if (parsed.updatedAt <= latestUpdatedAtRef.current) return;
      skipNextPersistRef.current = true;
      dispatch({ type: 'RESTORE_STATE', payload: parsed });
    };

    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const totals = useMemo(
    () => calculateTotal(state.cart, state.shippingMethod, state.promoCode),
    [state.cart, state.shippingMethod, state.promoCode],
  );

  const wishlistIdSet = useMemo(
    () => new Set(state.wishlist.map((item) => item.id)),
    [state.wishlist],
  );

  const cartQuantityMap = useMemo(() => {
    const map = new Map<number, number>();
    for (const item of state.cart) {
      map.set(item.product.id, item.quantity);
    }
    return map;
  }, [state.cart]);

  const isInWishlist = useCallback(
    (productId: number) => wishlistIdSet.has(productId),
    [wishlistIdSet],
  );

  const getCartQuantity = useCallback(
    (productId: number) => cartQuantityMap.get(productId) ?? 0,
    [cartQuantityMap],
  );

  const addToCart = useCallback(
    (product: Product, quantity = 1) => {
      if (!Number.isInteger(quantity) || quantity <= 0) return;
      dispatch({ type: 'ADD_TO_CART', payload: { product, quantity } });
      showToast({
        variant: 'success',
        message:
          quantity > 1
            ? `Added ${quantity} × "${product.title}" to cart.`
            : `Added "${product.title}" to cart.`,
      });
    },
    [showToast],
  );

  const removeFromCart = useCallback(
    (productId: number) => {
      const index = state.cart.findIndex((item) => item.product.id === productId);
      if (index === -1) return;
      const target = state.cart[index];
      if (!target) return;

      dispatch({ type: 'REMOVE_FROM_CART', payload: { productId } });
      showToast({
        variant: 'info',
        message: `Removed "${target.product.title}" from cart.`,
        actionLabel: 'Undo',
        onAction: () => {
          dispatch({
            type: 'RESTORE_REMOVED_ITEM',
            payload: { item: target, index },
          });
          announce(`Restored "${target.product.title}" to cart.`);
        },
      });
    },
    [state.cart, showToast, announce],
  );

  const restoreLastRemovedItem = useCallback(() => {
    if (!state.lastRemovedCartItem) return;
    const { item, index } = state.lastRemovedCartItem;
    dispatch({ type: 'RESTORE_REMOVED_ITEM', payload: { item, index } });
    showToast({
      variant: 'success',
      message: `Restored "${item.product.title}" (×${item.quantity}) to cart.`,
    });
  }, [state.lastRemovedCartItem, showToast]);

  const dismissUndoBanner = useCallback(() => {
    dispatch({ type: 'DISMISS_UNDO_BANNER' });
  }, []);

  const updateQuantity = useCallback(
    (productId: number, delta: number) => {
      const index = state.cart.findIndex((item) => item.product.id === productId);
      if (index === -1) return;
      const current = state.cart[index];
      if (!current) return;

      if (current.quantity + delta <= 0) {
        removeFromCart(productId);
        return;
      }
      dispatch({ type: 'UPDATE_QUANTITY', payload: { productId, delta } });
      announce(`Updated "${current.product.title}" quantity to ${current.quantity + delta}.`);
    },
    [state.cart, removeFromCart, announce],
  );

  const setQuantity = useCallback((productId: number, quantity: number) => {
    dispatch({ type: 'SET_QUANTITY', payload: { productId, quantity } });
  }, []);

  const clearCart = useCallback(() => {
    if (state.cart.length === 0) return;
    dispatch({ type: 'CLEAR_CART' });
    showToast({
      variant: 'info',
      message: 'Cart cleared.',
    });
  }, [state.cart.length, showToast]);

  const toggleWishlist = useCallback(
    (product: Product) => {
      const exists = wishlistIdSet.has(product.id);
      dispatch({ type: 'TOGGLE_WISHLIST', payload: { product } });
      showToast({
        variant: exists ? 'info' : 'success',
        message: exists
          ? `Removed "${product.title}" from wishlist.`
          : `Saved "${product.title}" to wishlist.`,
      });
    },
    [wishlistIdSet, showToast],
  );

  const removeFromWishlist = useCallback(
    (productId: number) => {
      const item = state.wishlist.find((p) => p.id === productId);
      if (!item) return;
      dispatch({ type: 'REMOVE_FROM_WISHLIST', payload: { productId } });
      showToast({
        variant: 'info',
        message: `Removed "${item.title}" from wishlist.`,
      });
    },
    [state.wishlist, showToast],
  );

  const moveWishlistToCart = useCallback(
    (product: Product) => {
      dispatch({ type: 'ADD_TO_CART', payload: { product, quantity: 1 } });
      dispatch({ type: 'REMOVE_FROM_WISHLIST', payload: { productId: product.id } });
      showToast({
        variant: 'success',
        message: `Moved "${product.title}" from wishlist to cart.`,
      });
    },
    [showToast],
  );

  const applyPromo = useCallback(
    (rawCode: string): PromoValidationResult => {
      const result = validatePromoCode(rawCode, state.promoCode, state.cart.length > 0);
      if (result.valid && result.code) {
        dispatch({ type: 'APPLY_PROMO', payload: { code: result.code } });
        showToast({
          variant: 'success',
          message: result.message,
        });
      } else {
        showToast({
          variant: 'error',
          message: result.message,
        });
      }
      return result;
    },
    [state.promoCode, state.cart.length, showToast],
  );

  const removePromo = useCallback(() => {
    if (!state.promoCode) return;
    const removedCode = state.promoCode;
    dispatch({ type: 'REMOVE_PROMO' });
    showToast({
      variant: 'info',
      message: `Removed promo code ${removedCode}.`,
    });
  }, [state.promoCode, showToast]);

  const setShippingMethod = useCallback(
    (method: ShippingMethodId) => {
      dispatch({ type: 'SET_SHIPPING_METHOD', payload: { method } });
      announce(
        method === 'express'
          ? 'Shipping method changed to Express Shipping.'
          : 'Shipping method changed to Standard Shipping.',
      );
    },
    [announce],
  );

  const setTheme = useCallback((theme: ThemeMode) => {
    dispatch({ type: 'SET_THEME', payload: { theme } });
  }, []);

  const toggleTheme = useCallback(() => {
    const nextTheme: ThemeMode = resolvedTheme === 'dark' ? 'light' : 'dark';
    dispatch({ type: 'SET_THEME', payload: { theme: nextTheme } });
    announce(`Switched to ${nextTheme} theme.`);
  }, [resolvedTheme, announce]);

  const completeOrder = useCallback(
    (order: Order) => {
      dispatch({ type: 'COMPLETE_ORDER', payload: { order } });
      showToast({
        variant: 'success',
        message: `Order ${order.id} placed successfully!`,
      });
    },
    [showToast],
  );

  const value: ShopContextValue = useMemo(
    () => ({
      cart: state.cart,
      wishlist: state.wishlist,
      promoCode: state.promoCode,
      shippingMethod: state.shippingMethod,
      theme: state.theme,
      resolvedTheme,
      orders: state.orders,
      totals,
      lastRemovedCartItem: state.lastRemovedCartItem,
      toasts,
      liveAnnouncement,
      isAnyModalOpen: openModalCount > 0,
      setModalOpenCount,
      addToCart,
      removeFromCart,
      restoreLastRemovedItem,
      dismissUndoBanner,
      updateQuantity,
      setQuantity,
      clearCart,
      toggleWishlist,
      removeFromWishlist,
      moveWishlistToCart,
      isInWishlist,
      getCartQuantity,
      applyPromo,
      removePromo,
      setShippingMethod,
      toggleTheme,
      setTheme,
      completeOrder,
      showToast,
      dismissToast,
      announce,
    }),
    [
      state.cart,
      state.wishlist,
      state.promoCode,
      state.shippingMethod,
      state.theme,
      resolvedTheme,
      state.orders,
      state.lastRemovedCartItem,
      totals,
      toasts,
      liveAnnouncement,
      openModalCount,
      setModalOpenCount,
      addToCart,
      removeFromCart,
      restoreLastRemovedItem,
      dismissUndoBanner,
      updateQuantity,
      setQuantity,
      clearCart,
      toggleWishlist,
      removeFromWishlist,
      moveWishlistToCart,
      isInWishlist,
      getCartQuantity,
      applyPromo,
      removePromo,
      setShippingMethod,
      toggleTheme,
      setTheme,
      completeOrder,
      showToast,
      dismissToast,
      announce,
    ],
  );

  return <ShopContext.Provider value={value}>{children}</ShopContext.Provider>;
}

export function useShop(): ShopContextValue {
  const ctx = useContext(ShopContext);
  if (!ctx) {
    throw new Error('useShop must be used within a ShopProvider');
  }
  return ctx;
}
