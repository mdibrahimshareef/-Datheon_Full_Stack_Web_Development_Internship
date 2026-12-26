import { useRef, useState } from 'react';
import { Heart, ShoppingBag, Trash2, X } from 'lucide-react';
import { useShop } from '../../context/ShopContext';
import { useDialogModal } from '../../hooks/useDialogModal';
import type { Product } from '../../types/product.types';
import { formatCents } from '../../utils/currency';
import { Button } from '../common/Button';
import { EmptyState } from '../common/EmptyState';
import styles from './WishlistDrawer.module.css';

interface WishlistDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onQuickView: (product: Product) => void;
}

export function WishlistDrawer({ isOpen, onClose, onQuickView }: WishlistDrawerProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const { wishlist, moveWishlistToCart, removeFromWishlist } = useShop();
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  useDialogModal({ isOpen, onClose, dialogRef });
  const closedByAttr: Record<string, string> = { closedby: 'any' };

  return (
    <dialog
      ref={dialogRef}
      className="cf-drawer"
      aria-labelledby="wishlist-drawer-title"
      {...closedByAttr}
    >
      <div className={styles.sheet}>
        <div className={styles.header}>
          <div className={styles.titleGroup}>
            <h1 id="wishlist-drawer-title" className={styles.title}>
              Saved Wishlist
            </h1>
            <span className={`${styles.countBadge} tabular-nums`}>
              {wishlist.length}
            </span>
          </div>

          <button
            type="button"
            className={styles.closeBtn}
            onClick={onClose}
            aria-label="Close wishlist"
            autoFocus
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        {statusMessage ? (
          <p className={styles.statusBanner} role="status">
            {statusMessage}
          </p>
        ) : null}

        {wishlist.length === 0 ? (
          <div className={styles.emptyWrap}>
            <EmptyState
              icon={<Heart size={26} />}
              title="Your wishlist is empty"
              description="Tap the heart icon on any product to save favorites for later."
              actionLabel="Browse Catalog"
              onAction={onClose}
            />
          </div>
        ) : (
          <ul className={styles.list}>
            {wishlist.map((product) => (
              <li key={product.id} className={styles.item}>
                <button
                  type="button"
                  className={styles.thumbBtn}
                  onClick={() => {
                    onClose();
                    onQuickView(product);
                  }}
                  aria-label={`Quick view ${product.title}`}
                >
                  <img src={product.image} alt={product.title} className={styles.thumb} />
                </button>

                <div className={styles.info}>
                  <span className={styles.category}>{product.category}</span>
                  <button
                    type="button"
                    className={styles.itemTitle}
                    onClick={() => {
                      onClose();
                      onQuickView(product);
                    }}
                  >
                    {product.title}
                  </button>
                  <span className={`${styles.price} tabular-nums`}>
                    {formatCents(product.priceCents)}
                  </span>

                  <div className={styles.actions}>
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => {
                        moveWishlistToCart(product);
                        setStatusMessage(`Moved "${product.title}" to your shopping cart.`);
                      }}
                    >
                      <ShoppingBag size={14} aria-hidden="true" />
                      <span>Move to Cart</span>
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        removeFromWishlist(product.id);
                        setStatusMessage(`Removed "${product.title}" from wishlist.`);
                      }}
                      aria-label={`Remove ${product.title} from wishlist`}
                    >
                      <Trash2 size={14} aria-hidden="true" />
                      <span>Remove</span>
                    </Button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </dialog>
  );
}
