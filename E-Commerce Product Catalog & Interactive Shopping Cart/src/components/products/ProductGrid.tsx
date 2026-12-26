import { SearchX } from 'lucide-react';
import type { Product } from '../../types/product.types';
import { EmptyState } from '../common/EmptyState';
import { ErrorState } from '../common/ErrorState';
import { ProductCard } from './ProductCard';
import { ProductSkeleton } from './ProductSkeleton';
import styles from './ProductGrid.module.css';

interface ProductGridProps {
  products: Product[];
  isLoading: boolean;
  error: string | null;
  onRetry: () => void;
  onClearFilters: () => void;
  onQuickView: (product: Product) => void;
}

export function ProductGrid({
  products,
  isLoading,
  error,
  onRetry,
  onClearFilters,
  onQuickView,
}: ProductGridProps) {
  if (isLoading) {
    return <ProductSkeleton count={8} />;
  }

  if (error) {
    return <ErrorState message={error} onRetry={onRetry} />;
  }

  if (products.length === 0) {
    return (
      <EmptyState
        icon={<SearchX size={26} />}
        title="No matching products found"
        description="Try adjusting your search keywords, category, price limit, or minimum rating."
        actionLabel="Clear all filters"
        onAction={onClearFilters}
      />
    );
  }

  return (
    <div className={styles.grid}>
      {products.map((product) => (
        <ProductCard key={product.id} product={product} onQuickView={onQuickView} />
      ))}
    </div>
  );
}
