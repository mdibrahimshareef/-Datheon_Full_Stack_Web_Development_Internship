import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  CategoryFilter,
  ClothingSubcategory,
  Product,
  ProductFilterState,
  SortOption,
} from '../types/product.types';
import { useDebounce } from './useDebounce';

const VALID_CATEGORIES = new Set<CategoryFilter>(['All', 'Electronics', 'Jewelry', 'Clothing']);
const VALID_SUBCATEGORIES = new Set<ClothingSubcategory>([
  "Men's Clothing",
  "Women's Clothing",
]);
const VALID_SORTS = new Set<SortOption>(['featured', 'price-asc', 'price-desc', 'rating-desc']);

export const DEFAULT_FILTER_STATE: ProductFilterState = {
  search: '',
  category: 'All',
  subcategory: 'All',
  sort: 'featured',
  maxPrice: null,
  minRating: 0,
};

export function parseFiltersFromQuery(searchString: string): ProductFilterState {
  const params = new URLSearchParams(searchString);

  const search = params.get('search') ?? '';
  const rawCategory = params.get('category') as CategoryFilter | null;
  const category: CategoryFilter =
    rawCategory && VALID_CATEGORIES.has(rawCategory) ? rawCategory : 'All';

  const rawSub = params.get('subcategory') as ClothingSubcategory | null;
  const subcategory: 'All' | ClothingSubcategory =
    category === 'Clothing' && rawSub && VALID_SUBCATEGORIES.has(rawSub) ? rawSub : 'All';

  const rawSort = params.get('sort') as SortOption | null;
  const sort: SortOption = rawSort && VALID_SORTS.has(rawSort) ? rawSort : 'featured';

  const rawMaxPrice = params.get('maxPrice');
  let maxPrice: number | null = null;
  if (rawMaxPrice !== null && rawMaxPrice.trim() !== '') {
    const parsedPrice = Number(rawMaxPrice);
    if (Number.isFinite(parsedPrice) && parsedPrice > 0) {
      maxPrice = parsedPrice;
    }
  }

  const rawMinRating = params.get('minRating');
  let minRating = 0;
  if (rawMinRating !== null && rawMinRating.trim() !== '') {
    const parsedRating = Number(rawMinRating);
    if (Number.isFinite(parsedRating) && parsedRating >= 0 && parsedRating <= 5) {
      minRating = parsedRating;
    }
  }

  return {
    search,
    category,
    subcategory,
    sort,
    maxPrice,
    minRating,
  };
}

export function serializeFiltersToQuery(filters: ProductFilterState): string {
  const params = new URLSearchParams();

  if (filters.search.trim()) {
    params.set('search', filters.search.trim());
  }
  if (filters.category !== 'All') {
    params.set('category', filters.category);
  }
  if (filters.category === 'Clothing' && filters.subcategory !== 'All') {
    params.set('subcategory', filters.subcategory);
  }
  if (filters.sort !== 'featured') {
    params.set('sort', filters.sort);
  }
  if (filters.maxPrice !== null && filters.maxPrice > 0) {
    params.set('maxPrice', String(filters.maxPrice));
  }
  if (filters.minRating > 0) {
    params.set('minRating', String(filters.minRating));
  }

  const query = params.toString();
  return query ? `?${query}` : '';
}

export function filterAndSortProducts(
  products: readonly Product[],
  filters: ProductFilterState,
): Product[] {
  const query = filters.search.trim().toLowerCase();

  const filtered = products.filter((product) => {
    if (filters.category !== 'All' && product.category !== filters.category) {
      return false;
    }
    if (
      filters.category === 'Clothing' &&
      filters.subcategory !== 'All' &&
      product.subcategory !== filters.subcategory
    ) {
      return false;
    }
    if (filters.maxPrice !== null && product.price > filters.maxPrice) {
      return false;
    }
    if (filters.minRating > 0 && product.rating.rate < filters.minRating) {
      return false;
    }
    if (query) {
      const matchesTitle = product.title.toLowerCase().includes(query);
      const matchesDesc = product.description.toLowerCase().includes(query);
      const matchesCat =
        product.category.toLowerCase().includes(query) ||
        product.rawCategory.toLowerCase().includes(query) ||
        (product.subcategory?.toLowerCase().includes(query) ?? false);
      if (!matchesTitle && !matchesDesc && !matchesCat) {
        return false;
      }
    }
    return true;
  });

  if (filters.sort === 'featured') {
    return filtered;
  }

  return [...filtered].sort((a, b) => {
    switch (filters.sort) {
      case 'price-asc':
        return a.priceCents - b.priceCents || a.id - b.id;
      case 'price-desc':
        return b.priceCents - a.priceCents || a.id - b.id;
      case 'rating-desc':
        return b.rating.rate - a.rating.rate || b.rating.count - a.rating.count || a.id - b.id;
      default:
        return 0;
    }
  });
}

export function useProductFilters(products: readonly Product[]) {
  const [filters, setFilters] = useState<ProductFilterState>(() =>
    typeof window !== 'undefined'
      ? parseFiltersFromQuery(window.location.search)
      : DEFAULT_FILTER_STATE,
  );
  const [searchInput, setSearchInput] = useState(filters.search);
  const debouncedSearch = useDebounce(searchInput, 220);

  // Track whether the latest state change came from browser Back/Forward so we never re-push
  const isPopStateSyncRef = useRef(false);

  // Sync debounced search input into committed filter state
  useEffect(() => {
    if (isPopStateSyncRef.current) {
      isPopStateSyncRef.current = false;
      return;
    }
    setFilters((prev) => {
      if (prev.search === debouncedSearch) return prev;
      return { ...prev, search: debouncedSearch };
    });
  }, [debouncedSearch]);

  // Synchronize React filter state -> URL query parameters
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const nextSearch = serializeFiltersToQuery(filters);
    if (window.location.search === nextSearch) return;
    const nextUrl = `${window.location.pathname}${nextSearch}${window.location.hash}`;
    window.history.pushState(null, '', nextUrl);
  }, [filters]);

  // Listen to browser Back/Forward (popstate)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handlePopState = () => {
      const restored = parseFiltersFromQuery(window.location.search);
      isPopStateSyncRef.current = true;
      setSearchInput(restored.search);
      setFilters(restored);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const setCategory = useCallback((category: CategoryFilter) => {
    setFilters((prev) => ({
      ...prev,
      category,
      subcategory: category === 'Clothing' ? prev.subcategory : 'All',
    }));
  }, []);

  const setSubcategory = useCallback((subcategory: 'All' | ClothingSubcategory) => {
    setFilters((prev) => ({
      ...prev,
      category: 'Clothing',
      subcategory,
    }));
  }, []);

  const setSort = useCallback((sort: SortOption) => {
    setFilters((prev) => ({ ...prev, sort }));
  }, []);

  const setMaxPrice = useCallback((maxPrice: number | null) => {
    setFilters((prev) => ({ ...prev, maxPrice }));
  }, []);

  const setMinRating = useCallback((minRating: number) => {
    setFilters((prev) => ({ ...prev, minRating }));
  }, []);

  const clearSearch = useCallback(() => {
    setSearchInput('');
    setFilters((prev) => ({ ...prev, search: '' }));
  }, []);

  const clearAllFilters = useCallback(() => {
    setSearchInput('');
    setFilters(DEFAULT_FILTER_STATE);
  }, []);

  const filteredProducts = useMemo(
    () => filterAndSortProducts(products, filters),
    [products, filters],
  );

  // Category counts computed from the full catalog (or active search/price/rating excluding category)
  const categoryCounts = useMemo(() => {
    const counts: Record<CategoryFilter, number> = {
      All: products.length,
      Electronics: 0,
      Jewelry: 0,
      Clothing: 0,
    };
    for (const p of products) {
      if (p.category === 'Electronics' || p.category === 'Jewelry' || p.category === 'Clothing') {
        counts[p.category] += 1;
      }
    }
    return counts;
  }, [products]);

  const maxCatalogPrice = useMemo(() => {
    if (products.length === 0) return 1000;
    const highest = Math.max(...products.map((p) => p.price));
    return Math.ceil(highest / 50) * 50;
  }, [products]);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filters.search.trim()) count += 1;
    if (filters.category !== 'All') count += 1;
    if (filters.subcategory !== 'All') count += 1;
    if (filters.maxPrice !== null) count += 1;
    if (filters.minRating > 0) count += 1;
    if (filters.sort !== 'featured') count += 1;
    return count;
  }, [filters]);

  return {
    filters,
    searchInput,
    setSearchInput,
    clearSearch,
    setCategory,
    setSubcategory,
    setSort,
    setMaxPrice,
    setMinRating,
    clearAllFilters,
    filteredProducts,
    categoryCounts,
    maxCatalogPrice,
    activeFilterCount,
  };
}
