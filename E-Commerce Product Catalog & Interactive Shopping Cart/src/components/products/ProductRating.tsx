import { Star } from 'lucide-react';
import styles from './ProductRating.module.css';

interface ProductRatingProps {
  rate: number;
  count: number;
  showReviewWord?: boolean;
}

export function ProductRating({ rate, count, showReviewWord = false }: ProductRatingProps) {
  const roundedStars = Math.round(rate);

  return (
    <div
      className={styles.wrapper}
      aria-label={`Rated ${rate.toFixed(1)} out of 5 stars from ${count} reviews`}
    >
      <div className={styles.stars} aria-hidden="true">
        {[1, 2, 3, 4, 5].map((index) => (
          <Star
            key={index}
            size={14}
            className={index <= roundedStars ? styles.starFilled : styles.starEmpty}
          />
        ))}
      </div>
      <span className={`${styles.rate} tabular-nums`}>{rate.toFixed(1)}</span>
      <span className={`${styles.count} tabular-nums`}>
        ({count}
        {showReviewWord ? (count === 1 ? ' review' : ' reviews') : ''})
      </span>
    </div>
  );
}
