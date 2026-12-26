import { useRef } from 'react';
import { Heart, Moon, PackageCheck, ShoppingBag, Sun, X } from 'lucide-react';
import { useShop } from '../../context/ShopContext';
import { useDialogModal } from '../../hooks/useDialogModal';
import type { CategoryFilter } from '../../types/product.types';
import styles from './MobileNavigation.module.css';

interface MobileNavigationProps {
  isOpen: boolean;
  onClose: () => void;
  activeCategory: CategoryFilter;
  onSelectCategory: (category: CategoryFilter) => void;
  onOpenWishlist: () => void;
  onOpenOrders: () => void;
  onOpenCart: () => void;
}

const CATEGORIES: CategoryFilter[] = ['All', 'Electronics', 'Jewelry', 'Clothing'];

export function MobileNavigation({
  isOpen,
  onClose,
  activeCategory,
  onSelectCategory,
  onOpenWishlist,
  onOpenOrders,
  onOpenCart,
}: MobileNavigationProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const { wishlist, orders, totals, resolvedTheme, toggleTheme } = useShop();

  useDialogModal({ isOpen, onClose, dialogRef });

  const closedByAttr: Record<string, string> = { closedby: 'any' };

  return (
    <dialog
      ref={dialogRef}
      className="cf-drawer cf-drawer--left"
      aria-labelledby="mobile-nav-title"
      {...closedByAttr}
    >
      <div className={styles.sheet}>
        <div className={styles.header}>
          <h1 id="mobile-nav-title" className={styles.title}>
            CartFlow Menu
          </h1>
          <button
            type="button"
            className={styles.closeBtn}
            onClick={onClose}
            aria-label="Close navigation menu"
            autoFocus
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <nav aria-label="Mobile categories" className={styles.section}>
          <h2 className={styles.sectionTitle}>Shop by Category</h2>
          <ul className={styles.list}>
            {CATEGORIES.map((category) => (
              <li key={category}>
                <button
                  type="button"
                  className={`${styles.navItem} ${
                    activeCategory === category ? styles.navItemActive : ''
                  }`}
                  onClick={() => {
                    onSelectCategory(category);
                    onClose();
                  }}
                >
                  <span>{category === 'All' ? 'All Products' : category}</span>
                </button>
              </li>
            ))}
          </ul>
        </nav>

        <div className={styles.section}>
          <h2 className={styles.sectionTitle}>Account &amp; Store</h2>
          <ul className={styles.list}>
            <li>
              <button
                type="button"
                className={styles.navItem}
                onClick={() => {
                  onClose();
                  onOpenCart();
                }}
              >
                <span className={styles.itemIconLabel}>
                  <ShoppingBag size={18} aria-hidden="true" />
                  <span>Shopping Cart</span>
                </span>
                <span className={`${styles.count} tabular-nums`}>{totals.itemCount}</span>
              </button>
            </li>
            <li>
              <button
                type="button"
                className={styles.navItem}
                onClick={() => {
                  onClose();
                  onOpenWishlist();
                }}
              >
                <span className={styles.itemIconLabel}>
                  <Heart size={18} aria-hidden="true" />
                  <span>Wishlist</span>
                </span>
                <span className={`${styles.count} tabular-nums`}>{wishlist.length}</span>
              </button>
            </li>
            <li>
              <button
                type="button"
                className={styles.navItem}
                onClick={() => {
                  onClose();
                  onOpenOrders();
                }}
              >
                <span className={styles.itemIconLabel}>
                  <PackageCheck size={18} aria-hidden="true" />
                  <span>My Orders</span>
                </span>
                <span className={`${styles.count} tabular-nums`}>{orders.length}</span>
              </button>
            </li>
          </ul>
        </div>

        <div className={styles.footer}>
          <button type="button" className={styles.themeBtn} onClick={toggleTheme}>
            {resolvedTheme === 'dark' ? (
              <>
                <Sun size={18} aria-hidden="true" />
                <span>Switch to Light Theme</span>
              </>
            ) : (
              <>
                <Moon size={18} aria-hidden="true" />
                <span>Switch to Dark Theme</span>
              </>
            )}
          </button>
        </div>
      </div>
    </dialog>
  );
}
