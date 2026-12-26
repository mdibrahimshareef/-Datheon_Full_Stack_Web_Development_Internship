import { useRef } from 'react';
import { ArrowRight, RotateCcw, ShoppingBag, Trash2, X } from 'lucide-react';
import { useShop } from '../../context/ShopContext';
import { useDialogModal } from '../../hooks/useDialogModal';
import { Button } from '../common/Button';
import { EmptyState } from '../common/EmptyState';
import { CartItem } from './CartItem';
import { CartSummary } from './CartSummary';
import { ShippingProgress } from './ShippingProgress';
import styles from './CartDrawer.module.css';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onCheckout: () => void;
  onContinueShopping: () => void;
}

export function CartDrawer({
  isOpen,
  onClose,
  onCheckout,
  onContinueShopping,
}: CartDrawerProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const {
    cart,
    totals,
    shippingMethod,
    promoCode,
    lastRemovedCartItem,
    updateQuantity,
    removeFromCart,
    restoreLastRemovedItem,
    dismissUndoBanner,
    clearCart,
  } = useShop();

  useDialogModal({ isOpen, onClose, dialogRef });
  const closedByAttr: Record<string, string> = { closedby: 'any' };

  return (
    <dialog
      ref={dialogRef}
      className="cf-drawer"
      aria-labelledby="cart-drawer-title"
      {...closedByAttr}
    >
      <div className={styles.sheet}>
        <div className={styles.header}>
          <div className={styles.titleGroup}>
            <h1 id="cart-drawer-title" className={styles.title}>
              Shopping Cart
            </h1>
            <span className={`${styles.countBadge} tabular-nums`}>
              {totals.itemCount} {totals.itemCount === 1 ? 'item' : 'items'}
            </span>
          </div>

          <div className={styles.headerActions}>
            {cart.length > 0 ? (
              <button
                type="button"
                className={styles.clearBtn}
                onClick={clearCart}
                aria-label="Clear all items from cart"
              >
                <Trash2 size={15} aria-hidden="true" />
                <span>Clear</span>
              </button>
            ) : null}

            <button
              type="button"
              className={styles.closeBtn}
              onClick={onClose}
              aria-label="Close shopping cart"
              autoFocus
            >
              <X size={20} aria-hidden="true" />
            </button>
          </div>
        </div>

        {lastRemovedCartItem ? (
          <div className={styles.undoBanner} role="status">
            <span className={styles.undoText}>
              Removed <strong>{lastRemovedCartItem.item.product.title}</strong>
            </span>
            <button
              type="button"
              className={styles.undoBtn}
              onClick={restoreLastRemovedItem}
            >
              <RotateCcw size={13} aria-hidden="true" />
              <span>Undo</span>
            </button>
            <button
              type="button"
              className={styles.undoDismiss}
              onClick={dismissUndoBanner}
              aria-label="Dismiss banner"
            >
              <X size={14} aria-hidden="true" />
            </button>
          </div>
        ) : null}

        {cart.length === 0 ? (
          <div className={styles.emptyWrap}>
            <EmptyState
              icon={<ShoppingBag size={26} />}
              title="Your cart is empty"
              description="Explore curated electronics, jewelry, and clothing to add items to your shopping cart."
              actionLabel="Continue Shopping"
              onAction={() => {
                onClose();
                onContinueShopping();
              }}
            />
          </div>
        ) : (
          <>
            <div className={styles.body}>
              <ShippingProgress
                qualifiesForFreeStandardShipping={totals.qualifiesForFreeStandardShipping}
                amountToFreeShippingCents={totals.amountToFreeShippingCents}
                progressPercent={totals.freeShippingProgressPercent}
                shippingMethod={shippingMethod}
                promoCode={promoCode}
              />

              <ul className={styles.itemList}>
                {cart.map((item) => (
                  <CartItem
                    key={item.product.id}
                    item={item}
                    onUpdateQuantity={updateQuantity}
                    onRemove={removeFromCart}
                  />
                ))}
              </ul>
            </div>

            <div className={styles.footer}>
              <CartSummary />
              <Button
                variant="primary"
                size="lg"
                fullWidth
                onClick={onCheckout}
              >
                <span>Proceed to Checkout</span>
                <ArrowRight size={17} aria-hidden="true" />
              </Button>
            </div>
          </>
        )}
      </div>
    </dialog>
  );
}
