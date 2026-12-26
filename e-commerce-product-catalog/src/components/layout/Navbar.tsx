import {
  Heart,
  Menu,
  Moon,
  PackageCheck,
  Search,
  ShoppingBag,
  Sun,
} from 'lucide-react';
import { useShop } from '../../context/ShopContext';
import type { CategoryFilter } from '../../types/product.types';
import styles from './Navbar.module.css';

interface NavbarProps {
  activeCategory: CategoryFilter;
  onSelectCategory: (category: CategoryFilter) => void;
  onOpenCart: () => void;
  onOpenWishlist: () => void;
  onOpenOrders: () => void;
  onOpenMobileMenu: () => void;
  onJumpToSearch: () => void;
  onResetToHome: () => void;
}

const NAV_CATEGORIES: Array<{ label: string; value: CategoryFilter }> = [
  { label: 'All Shop', value: 'All' },
  { label: 'Electronics', value: 'Electronics' },
  { label: 'Jewelry', value: 'Jewelry' },
  { label: 'Clothing', value: 'Clothing' },
];

export function Navbar({
  activeCategory,
  onSelectCategory,
  onOpenCart,
  onOpenWishlist,
  onOpenOrders,
  onOpenMobileMenu,
  onJumpToSearch,
  onResetToHome,
}: NavbarProps) {
  const { totals, wishlist, orders, resolvedTheme, toggleTheme } = useShop();

  return (
    <header className={styles.header}>
      <div className={`container ${styles.inner}`}>
        <div className={styles.leftGroup}>
          <button
            type="button"
            className={styles.menuBtn}
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
          >
            <Menu size={21} aria-hidden="true" />
          </button>

          <button
            type="button"
            className={styles.brandBtn}
            onClick={onResetToHome}
            aria-label="CartFlow Market home"
          >
            <span className={styles.brandMark} aria-hidden="true">
              <ShoppingBag size={18} strokeWidth={2.3} />
            </span>
            <span className={styles.brandText}>
              <span className={styles.brandName}>CartFlow</span>
              <span className={styles.brandTag}>MARKET</span>
            </span>
          </button>
        </div>

        <nav className={styles.desktopNav} aria-label="Primary categories">
          <ul className={styles.navList}>
            {NAV_CATEGORIES.map((item) => {
              const isActive = activeCategory === item.value;
              return (
                <li key={item.value}>
                  <button
                    type="button"
                    className={`${styles.navLink} ${isActive ? styles.navLinkActive : ''}`}
                    aria-pressed={isActive}
                    onClick={() => onSelectCategory(item.value)}
                  >
                    {item.label}
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className={styles.actions}>
          <button
            type="button"
            className={styles.iconBtn}
            onClick={onJumpToSearch}
            aria-label="Jump to product search"
          >
            <Search size={19} aria-hidden="true" />
          </button>

          <button
            type="button"
            className={`${styles.iconBtn} ${styles.ordersBtn}`}
            onClick={onOpenOrders}
            aria-label={`Order history (${orders.length} ${orders.length === 1 ? 'order' : 'orders'})`}
          >
            <PackageCheck size={19} aria-hidden="true" />
            <span className={styles.btnLabel}>Orders</span>
            {orders.length > 0 ? (
              <span className={`${styles.badge} ${styles.badgeMuted} tabular-nums`}>
                {orders.length}
              </span>
            ) : null}
          </button>

          <button
            type="button"
            className={styles.iconBtn}
            onClick={toggleTheme}
            aria-label={
              resolvedTheme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'
            }
          >
            {resolvedTheme === 'dark' ? (
              <Sun size={19} aria-hidden="true" />
            ) : (
              <Moon size={19} aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            className={styles.iconBtn}
            onClick={onOpenWishlist}
            aria-label={`Wishlist (${wishlist.length} ${wishlist.length === 1 ? 'saved item' : 'saved items'})`}
          >
            <Heart size={19} aria-hidden="true" />
            {wishlist.length > 0 ? (
              <span className={`${styles.badge} tabular-nums`}>{wishlist.length}</span>
            ) : null}
          </button>

          <button
            type="button"
            className={styles.cartBtn}
            onClick={onOpenCart}
            aria-label={`Shopping cart (${totals.itemCount} ${totals.itemCount === 1 ? 'item' : 'items'})`}
          >
            <ShoppingBag size={18} aria-hidden="true" />
            <span className={styles.cartLabel}>Cart</span>
            <span className={`${styles.cartBadge} tabular-nums`} data-testid="cart-badge">
              {totals.itemCount}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
