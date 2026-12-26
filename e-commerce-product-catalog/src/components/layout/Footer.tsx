import { ArrowUp, ShoppingBag } from 'lucide-react';
import type { CategoryFilter } from '../../types/product.types';
import styles from './Footer.module.css';

interface FooterProps {
  onSelectCategory: (category: CategoryFilter) => void;
  onOpenCart: () => void;
  onOpenWishlist: () => void;
  onOpenOrders: () => void;
}

export function Footer({
  onSelectCategory,
  onOpenCart,
  onOpenWishlist,
  onOpenOrders,
}: FooterProps) {
  return (
    <footer className={styles.footer}>
      <div className={`container ${styles.grid}`}>
        <div className={styles.brandCol}>
          <div className={styles.brandRow}>
            <span className={styles.brandMark} aria-hidden="true">
              <ShoppingBag size={16} />
            </span>
            <span className={styles.brandName}>CartFlow MARKET</span>
          </div>
          <p className={styles.summary}>
            A modern e-commerce storefront featuring live FakeStoreAPI catalog discovery,
            persistent cart and wishlist state, promo codes, and simulated multi-step checkout.
          </p>
        </div>

        <div className={styles.col}>
          <h2 className={styles.colHeading}>Departments</h2>
          <ul className={styles.linkList}>
            <li>
              <button type="button" className={styles.linkBtn} onClick={() => onSelectCategory('All')}>
                All Products
              </button>
            </li>
            <li>
              <button
                type="button"
                className={styles.linkBtn}
                onClick={() => onSelectCategory('Electronics')}
              >
                Electronics
              </button>
            </li>
            <li>
              <button
                type="button"
                className={styles.linkBtn}
                onClick={() => onSelectCategory('Jewelry')}
              >
                Jewelry
              </button>
            </li>
            <li>
              <button
                type="button"
                className={styles.linkBtn}
                onClick={() => onSelectCategory('Clothing')}
              >
                Clothing
              </button>
            </li>
          </ul>
        </div>

        <div className={styles.col}>
          <h2 className={styles.colHeading}>Shopping Tools</h2>
          <ul className={styles.linkList}>
            <li>
              <button type="button" className={styles.linkBtn} onClick={onOpenCart}>
                Shopping Cart
              </button>
            </li>
            <li>
              <button type="button" className={styles.linkBtn} onClick={onOpenWishlist}>
                Saved Wishlist
              </button>
            </li>
            <li>
              <button type="button" className={styles.linkBtn} onClick={onOpenOrders}>
                Local Order History
              </button>
            </li>
          </ul>
        </div>

        <div className={styles.col}>
          <h2 className={styles.colHeading}>Demo Promo Codes &amp; Notes</h2>
          <ul className={styles.infoList}>
            <li>
              <code>WELCOME10</code> — 10% merchandise discount
            </li>
            <li>
              <code>FREESHIP</code> — Free Standard Shipping
            </li>
            <li>Free Standard Shipping unlocks automatically at $100.00</li>
            <li>Demo storefront: no real payment processing occurs.</li>
          </ul>
        </div>
      </div>

      <div className={`container ${styles.bottom}`}>
        <p className={styles.copyright}>
          © {new Date().getFullYear()} CartFlow Market · DATHEON Full Stack Internship Task 3
        </p>
        <a href="#top" className={styles.backToTop}>
          <ArrowUp size={14} aria-hidden="true" />
          <span>Back to top</span>
        </a>
      </div>
    </footer>
  );
}
