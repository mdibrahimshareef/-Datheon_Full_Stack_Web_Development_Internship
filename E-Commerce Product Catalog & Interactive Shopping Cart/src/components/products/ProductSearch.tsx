import { forwardRef } from 'react';
import { Search, X } from 'lucide-react';
import styles from './ProductSearch.module.css';

interface ProductSearchProps {
  value: string;
  onChange: (value: string) => void;
  onClear: () => void;
}

export const ProductSearch = forwardRef<HTMLInputElement, ProductSearchProps>(
  function ProductSearch({ value, onChange, onClear }, ref) {
    return (
      <div className={styles.wrapper}>
        <label htmlFor="catalog-search" className="visually-hidden">
          Search products by title, category, or description
        </label>
        <Search size={18} className={styles.searchIcon} aria-hidden="true" />
        <input
          ref={ref}
          id="catalog-search"
          name="search"
          type="search"
          className={styles.input}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Search products by title, category, or description..."
          autoCorrect="off"
          autoCapitalize="none"
          spellCheck={false}
          enterKeyHint="search"
        />
        {value.length > 0 ? (
          <button
            type="button"
            className={styles.clearBtn}
            onClick={onClear}
            aria-label="Clear search query"
          >
            <X size={16} aria-hidden="true" />
          </button>
        ) : null}
      </div>
    );
  },
);
