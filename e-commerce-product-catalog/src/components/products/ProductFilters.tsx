import type { RefObject } from 'react';
import { RotateCcw, SlidersHorizontal } from 'lucide-react';
import type {
  CategoryFilter,
  ClothingSubcategory,
  ProductFilterState,
  SortOption,
} from '../../types/product.types';
import { ProductSearch } from './ProductSearch';
import styles from './ProductFilters.module.css';

interface ProductFiltersProps {
  filters: ProductFilterState;
  searchInput: string;
  searchInputRef: RefObject<HTMLInputElement | null>;
  categoryCounts: Record<CategoryFilter, number>;
  totalProducts: number;
  visibleCount: number;
  activeFilterCount: number;
  onSearchChange: (value: string) => void;
  onClearSearch: () => void;
  onCategoryChange: (category: CategoryFilter) => void;
  onSubcategoryChange: (subcategory: 'All' | ClothingSubcategory) => void;
  onSortChange: (sort: SortOption) => void;
  onMaxPriceChange: (maxPrice: number | null) => void;
  onMinRatingChange: (minRating: number) => void;
  onClearAll: () => void;
}

const CATEGORY_OPTIONS: CategoryFilter[] = ['All', 'Electronics', 'Jewelry', 'Clothing'];
const PRICE_PRESETS = [25, 50, 100, 250, 500];

export function ProductFilters({
  filters,
  searchInput,
  searchInputRef,
  categoryCounts,
  totalProducts,
  visibleCount,
  activeFilterCount,
  onSearchChange,
  onClearSearch,
  onCategoryChange,
  onSubcategoryChange,
  onSortChange,
  onMaxPriceChange,
  onMinRatingChange,
  onClearAll,
}: ProductFiltersProps) {
  const hasCustomUrlPrice =
    filters.maxPrice !== null && !PRICE_PRESETS.includes(filters.maxPrice);

  return (
    <div role="search" aria-label="Search and filter catalog" className={styles.searchSection}>
      <div className={styles.toolbar}>
        <ProductSearch
          ref={searchInputRef}
          value={searchInput}
          onChange={onSearchChange}
          onClear={onClearSearch}
        />

        <div className={styles.selectRow}>
          <div className={styles.selectGroup}>
            <label htmlFor="max-price-filter" className={styles.selectLabel}>
              Max Price
            </label>
            <select
              id="max-price-filter"
              name="maxPrice"
              className={styles.select}
              value={filters.maxPrice === null ? '' : String(filters.maxPrice)}
              onChange={(e) => {
                const val = e.target.value;
                onMaxPriceChange(val === '' ? null : Number(val));
              }}
            >
              <option value="">Any price</option>
              {PRICE_PRESETS.map((price) => (
                <option key={price} value={String(price)}>
                  Under ${price}
                </option>
              ))}
              {hasCustomUrlPrice && filters.maxPrice !== null ? (
                <option value={String(filters.maxPrice)}>
                  Under ${filters.maxPrice}
                </option>
              ) : null}
            </select>
          </div>

          <div className={styles.selectGroup}>
            <label htmlFor="min-rating-filter" className={styles.selectLabel}>
              Min Rating
            </label>
            <select
              id="min-rating-filter"
              name="minRating"
              className={styles.select}
              value={String(filters.minRating)}
              onChange={(e) => onMinRatingChange(Number(e.target.value))}
            >
              <option value="0">All ratings</option>
              <option value="3">3.0★ &amp; up</option>
              <option value="4">4.0★ &amp; up</option>
              <option value="4.5">4.5★ &amp; up</option>
            </select>
          </div>

          <div className={styles.selectGroup}>
            <label htmlFor="sort-filter" className={styles.selectLabel}>
              Sort By
            </label>
            <select
              id="sort-filter"
              name="sort"
              className={styles.select}
              value={filters.sort}
              onChange={(e) => onSortChange(e.target.value as SortOption)}
            >
              <option value="featured">Featured</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="rating-desc">Highest Rated</option>
            </select>
          </div>
        </div>
      </div>

      <div className={styles.pillsRow}>
        <div className={styles.categoryGroup} role="group" aria-label="Category filter">
          {CATEGORY_OPTIONS.map((category) => {
            const isActive = filters.category === category;
            const count = categoryCounts[category] ?? 0;
            return (
              <button
                key={category}
                type="button"
                className={`${styles.pill} ${isActive ? styles.pillActive : ''}`}
                aria-pressed={isActive}
                onClick={() => onCategoryChange(category)}
              >
                <span>{category}</span>
                <span className={`${styles.pillCount} tabular-nums`}>{count}</span>
              </button>
            );
          })}
        </div>

        {filters.category === 'Clothing' ? (
          <div className={styles.subcategoryGroup} role="group" aria-label="Clothing subcategory">
            {(['All', "Men's Clothing", "Women's Clothing"] as const).map((sub) => {
              const isActive = filters.subcategory === sub;
              return (
                <button
                  key={sub}
                  type="button"
                  className={`${styles.subPill} ${isActive ? styles.subPillActive : ''}`}
                  aria-pressed={isActive}
                  onClick={() => onSubcategoryChange(sub)}
                >
                  {sub === 'All' ? 'All Clothing' : sub}
                </button>
              );
            })}
          </div>
        ) : null}
      </div>

      <div className={styles.statusBar}>
        <p className={styles.resultsText} role="status" aria-live="polite">
          <SlidersHorizontal size={15} aria-hidden="true" />
          <span>
            Showing <strong className="tabular-nums">{visibleCount}</strong> of{' '}
            <strong className="tabular-nums">{totalProducts}</strong> products
          </span>
        </p>

        {activeFilterCount > 0 ? (
          <button type="button" className={styles.resetBtn} onClick={onClearAll}>
            <RotateCcw size={14} aria-hidden="true" />
            <span>Reset filters ({activeFilterCount})</span>
          </button>
        ) : null}
      </div>
    </div>
  );
}
