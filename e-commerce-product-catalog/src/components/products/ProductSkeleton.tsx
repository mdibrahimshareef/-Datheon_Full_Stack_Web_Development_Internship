import styles from './ProductSkeleton.module.css';

interface ProductSkeletonProps {
  count?: number;
}

export function ProductSkeleton({ count = 8 }: ProductSkeletonProps) {
  return (
    <div className={styles.grid} aria-label="Loading products" aria-busy="true">
      {Array.from({ length: count }).map((_, index) => (
        <div key={index} className={styles.card} aria-hidden="true">
          <div className={`${styles.media} skeleton-shimmer`} />
          <div className={styles.body}>
            <div className={`${styles.lineSm} skeleton-shimmer`} />
            <div className={`${styles.lineTitle} skeleton-shimmer`} />
            <div className={`${styles.lineTitleShort} skeleton-shimmer`} />
            <div className={`${styles.lineRating} skeleton-shimmer`} />
            <div className={styles.footer}>
              <div className={`${styles.linePrice} skeleton-shimmer`} />
              <div className={`${styles.btnPlaceholder} skeleton-shimmer`} />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
