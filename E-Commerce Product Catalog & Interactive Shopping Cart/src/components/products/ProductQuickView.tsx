import { useRef, useState } from 'react';
import {
  CheckCircle2,
  Heart,
  ImageOff,
  Minus,
  Plus,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  X,
} from 'lucide-react';
import { useShop } from '../../context/ShopContext';
import { useDialogModal } from '../../hooks/useDialogModal';
import type { Product } from '../../types/product.types';
import { MAX_ITEM_QUANTITY } from '../../utils/calculations';
import { formatCents } from '../../utils/currency';
import { Button } from '../common/Button';
import { ProductRating } from './ProductRating';
import styles from './ProductQuickView.module.css';

interface ProductQuickViewProps {
  product: Product | null;
  onClose: () => void;
  onOpenCart: () => void;
}

interface QuickViewContentProps {
  product: Product;
  onClose: () => void;
  onOpenCart: () => void;
}

function QuickViewContent({ product, onClose, onOpenCart }: QuickViewContentProps) {
  const { addToCart, toggleWishlist, isInWishlist, getCartQuantity } = useShop();
  const [quantity, setQuantity] = useState(1);
  const [imageError, setImageError] = useState(false);
  const [addedFeedback, setAddedFeedback] = useState<string | null>(null);

  const inWishlist = isInWishlist(product.id);
  const currentCartQty = getCartQuantity(product.id);

  const handleQuantityChange = (next: number) => {
    if (!Number.isFinite(next)) return;
    const clamped = Math.max(1, Math.min(MAX_ITEM_QUANTITY, Math.floor(next)));
    setQuantity(clamped);
  };

  const handleAdd = () => {
    addToCart(product, quantity);
    setAddedFeedback(`Added ${quantity} × "${product.title}" to your cart.`);
  };

  return (
    <div className={styles.container}>
      <button
        type="button"
        className={styles.closeBtn}
        onClick={onClose}
        aria-label="Close product quick view"
        autoFocus
      >
        <X size={20} aria-hidden="true" />
      </button>

      <div className={styles.mediaPanel}>
        {product.badge ? <span className={styles.badge}>{product.badge}</span> : null}

        {imageError ? (
          <div className={styles.imageFallback}>
            <ImageOff size={36} aria-hidden="true" />
            <span>Product preview unavailable</span>
          </div>
        ) : (
          <img
            src={product.image}
            alt={product.title}
            className={styles.image}
            onError={() => setImageError(true)}
          />
        )}
      </div>

      <div className={styles.detailsPanel}>
        <div className={styles.categoryRow}>
          <span className={styles.category}>{product.category}</span>
          {product.subcategory ? (
            <span className={styles.subcategory}>{product.subcategory}</span>
          ) : null}
        </div>

        <h1 id="quick-view-title" className={styles.title}>
          {product.title}
        </h1>

        <ProductRating rate={product.rating.rate} count={product.rating.count} showReviewWord />

        <p className={`${styles.price} tabular-nums`}>{formatCents(product.priceCents)}</p>

        <p className={styles.description}>{product.description}</p>

        <div className={styles.controlsRow}>
          <div className={styles.qtyField}>
            <label htmlFor="quick-view-qty" className={styles.qtyLabel}>
              Quantity
            </label>
            <div className={styles.qtyStepper}>
              <button
                type="button"
                className={styles.qtyBtn}
                onClick={() => handleQuantityChange(quantity - 1)}
                disabled={quantity <= 1}
                aria-label="Decrease quantity"
              >
                <Minus size={16} aria-hidden="true" />
              </button>
              <input
                id="quick-view-qty"
                type="number"
                min={1}
                max={MAX_ITEM_QUANTITY}
                value={quantity}
                onChange={(e) => {
                  const val = Number.parseInt(e.target.value, 10);
                  if (!Number.isNaN(val)) {
                    handleQuantityChange(val);
                  }
                }}
                className={`${styles.qtyInput} tabular-nums`}
                aria-label="Quantity"
              />
              <button
                type="button"
                className={styles.qtyBtn}
                onClick={() => handleQuantityChange(quantity + 1)}
                disabled={quantity >= MAX_ITEM_QUANTITY}
                aria-label="Increase quantity"
              >
                <Plus size={16} aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className={styles.actionBtns}>
            <Button variant="primary" size="lg" fullWidth onClick={handleAdd}>
              <ShoppingBag size={18} aria-hidden="true" />
              <span>Add to Cart · {formatCents(product.priceCents * quantity)}</span>
            </Button>

            <Button
              variant="outline"
              size="lg"
              onClick={() => toggleWishlist(product)}
              aria-pressed={inWishlist}
              aria-label={inWishlist ? 'Remove from wishlist' : 'Save to wishlist'}
            >
              <Heart
                size={18}
                className={inWishlist ? styles.heartActive : ''}
                aria-hidden="true"
              />
            </Button>
          </div>
        </div>

        {currentCartQty > 0 ? (
          <p className={styles.inCartNote}>
            Currently <strong className="tabular-nums">{currentCartQty}</strong> in your shopping
            cart.
          </p>
        ) : null}

        {addedFeedback ? (
          <div className={styles.feedbackBanner} role="status">
            <CheckCircle2 size={17} aria-hidden="true" />
            <span className={styles.feedbackText}>{addedFeedback}</span>
            <button
              type="button"
              className={styles.viewCartBtn}
              onClick={() => {
                onClose();
                onOpenCart();
              }}
            >
              View Cart
            </button>
          </div>
        ) : null}

        <div className={styles.trustGrid}>
          <div className={styles.trustItem}>
            <ShieldCheck size={17} aria-hidden="true" />
            <div>
              <strong>Secure Checkout</strong>
              <span>Demo encrypted-flow simulation</span>
            </div>
          </div>
          <div className={styles.trustItem}>
            <RotateCcw size={17} aria-hidden="true" />
            <div>
              <strong>Free Returns</strong>
              <span>30-day storefront demo policy</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ProductQuickView({ product, onClose, onOpenCart }: ProductQuickViewProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useDialogModal({
    isOpen: product !== null,
    onClose,
    dialogRef,
  });

  const closedByAttr: Record<string, string> = { closedby: 'any' };

  return (
    <dialog
      ref={dialogRef}
      className={`cf-modal ${styles.dialog}`}
      aria-labelledby="quick-view-title"
      {...closedByAttr}
    >
      {product ? (
        <QuickViewContent
          key={product.id}
          product={product}
          onClose={onClose}
          onOpenCart={onOpenCart}
        />
      ) : null}
    </dialog>
  );
}
