import { useState } from 'react';
import { Eye, Heart, ImageOff, Minus, Plus, ShoppingBag } from 'lucide-react';
import { useShop } from '../../context/ShopContext';
import type { Product } from '../../types/product.types';
import { MAX_ITEM_QUANTITY } from '../../utils/calculations';
import { formatCents } from '../../utils/currency';
import { Button } from '../common/Button';
import { ProductRating } from './ProductRating';
import styles from './ProductCard.module.css';

interface ProductCardProps {
  product: Product;
  onQuickView: (product: Product) => void;
}

export function ProductCard({ product, onQuickView }: ProductCardProps) {
  const { addToCart, updateQuantity, toggleWishlist, isInWishlist, getCartQuantity } =
    useShop();
  const [imageError, setImageError] = useState(false);

  const inWishlist = isInWishlist(product.id);
  const cartQty = getCartQuantity(product.id);

  return (
    <article className={styles.card} data-testid={`product-card-${product.id}`}>
      <div className={styles.mediaArea}>
        {product.badge ? (
          <span
            className={`${styles.badge} ${
              product.badge === 'TOP RATED'
                ? styles.badgeTopRated
                : product.badge === 'BEST SELLER'
                  ? styles.badgeBestSeller
                  : styles.badgeDeal
            }`}
          >
            {product.badge}
          </span>
        ) : null}

        <button
          type="button"
          className={`${styles.wishlistBtn} ${inWishlist ? styles.wishlistActive : ''}`}
          onClick={() => toggleWishlist(product)}
          aria-pressed={inWishlist}
          aria-label={
            inWishlist
              ? `Remove ${product.title} from wishlist`
              : `Add ${product.title} to wishlist`
          }
        >
          <Heart size={18} className={inWishlist ? styles.heartFilled : ''} aria-hidden="true" />
        </button>

        <button
          type="button"
          className={styles.imageBtn}
          onClick={() => onQuickView(product)}
          aria-label={`Quick view ${product.title}`}
        >
          {imageError ? (
            <div className={styles.imageFallback}>
              <ImageOff size={28} aria-hidden="true" />
              <span>Image unavailable</span>
            </div>
          ) : (
            <img
              src={product.image}
              alt={product.title}
              className={styles.image}
              loading="lazy"
              decoding="async"
              onError={() => setImageError(true)}
            />
          )}
        </button>
      </div>

      <div className={styles.body}>
        <div className={styles.metaRow}>
          <span className={styles.category}>{product.category}</span>
          {product.subcategory ? (
            <span className={styles.subcategory}>{product.subcategory}</span>
          ) : null}
        </div>

        <h3 className={styles.title}>
          <button
            type="button"
            className={styles.titleBtn}
            onClick={() => onQuickView(product)}
          >
            {product.title}
          </button>
        </h3>

        <ProductRating rate={product.rating.rate} count={product.rating.count} />

        <div className={styles.footer}>
          <div className={styles.priceRow}>
            <span className={`${styles.price} tabular-nums`}>
              {formatCents(product.priceCents)}
            </span>
            <button
              type="button"
              className={styles.quickViewLink}
              onClick={() => onQuickView(product)}
              aria-label={`Quick view details for ${product.title}`}
            >
              <Eye size={14} aria-hidden="true" />
              <span>Quick view</span>
            </button>
          </div>

          {cartQty > 0 ? (
            <div className={styles.stepper} role="group" aria-label={`Cart quantity for ${product.title}`}>
              <button
                type="button"
                className={styles.stepperBtn}
                onClick={() => updateQuantity(product.id, -1)}
                aria-label={`Decrease quantity of ${product.title}`}
              >
                <Minus size={16} aria-hidden="true" />
              </button>
              <span className={`${styles.stepperCount} tabular-nums`}>
                {cartQty} in cart
              </span>
              <button
                type="button"
                className={styles.stepperBtn}
                onClick={() => updateQuantity(product.id, 1)}
                disabled={cartQty >= MAX_ITEM_QUANTITY}
                aria-label={`Increase quantity of ${product.title}`}
              >
                <Plus size={16} aria-hidden="true" />
              </button>
            </div>
          ) : (
            <Button
              variant="primary"
              fullWidth
              onClick={() => addToCart(product, 1)}
            >
              <ShoppingBag size={16} aria-hidden="true" />
              <span>Add to Cart</span>
            </Button>
          )}
        </div>
      </div>
    </article>
  );
}
