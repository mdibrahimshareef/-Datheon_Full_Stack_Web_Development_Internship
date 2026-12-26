import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchCategories, fetchProducts } from '../api/products.api';
import type { NormalizedCategory, Product } from '../types/product.types';

interface UseProductsResult {
  products: Product[];
  categories: NormalizedCategory[];
  isLoading: boolean;
  error: string | null;
  retry: () => void;
}

export function useProducts(): UseProductsResult {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<NormalizedCategory[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [fetchTrigger, setFetchTrigger] = useState(0);
  const requestIdRef = useRef(0);

  const retry = useCallback(() => {
    setIsLoading(true);
    setError(null);
    setFetchTrigger((prev) => prev + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const requestId = ++requestIdRef.current;

    Promise.all([
      fetchProducts(controller.signal),
      fetchCategories(controller.signal).catch(() => [] as NormalizedCategory[]),
    ])
      .then(([loadedProducts, loadedCategories]) => {
        if (controller.signal.aborted || requestId !== requestIdRef.current) {
          return;
        }
        setProducts(loadedProducts);
        if (loadedCategories.length > 0) {
          setCategories(loadedCategories);
        } else {
          const derived = Array.from(new Set(loadedProducts.map((p) => p.category)));
          setCategories(derived);
        }
        setError(null);
        setIsLoading(false);
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted || requestId !== requestIdRef.current) {
          return;
        }
        if (err instanceof Error && err.name === 'ApiError') {
          const apiErr = err as Error & { code?: string };
          if (apiErr.code === 'ABORTED') return;
        }
        const message =
          err instanceof Error
            ? err.message
            : 'Unable to load products right now. Please try again.';
        setError(message);
        setIsLoading(false);
      });

    return () => {
      controller.abort();
    };
  }, [fetchTrigger]);

  return { products, categories, isLoading, error, retry };
}
