import { ArrowRight, ShieldCheck, Sparkles, Truck } from 'lucide-react';
import { Button } from '../common/Button';
import styles from './HeroSection.module.css';

interface HeroSectionProps {
  totalProducts: number;
  onBrowseCatalog: () => void;
  onBrowseTopRated: () => void;
}

export function HeroSection({
  totalProducts,
  onBrowseCatalog,
  onBrowseTopRated,
}: HeroSectionProps) {
  return (
    <section className={styles.hero} aria-labelledby="hero-heading">
      <div className={`container ${styles.inner}`}>
        <div className={styles.copy}>
          <span className={styles.eyebrow}>
            <Sparkles size={14} aria-hidden="true" />
            <span>Curated Storefront Collection</span>
          </span>
          <h1 id="hero-heading" className={styles.heading}>
            Thoughtfully crafted essentials for work, style, and everyday life.
          </h1>
          <p className={styles.subtitle}>
            Explore {totalProducts > 0 ? `${totalProducts} curated` : 'live catalog'} products
            across Electronics, Jewelry, and Clothing with transparent totals, instant search,
            and persistent shopping tools.
          </p>
          <div className={styles.ctas}>
            <Button variant="primary" size="lg" onClick={onBrowseCatalog}>
              <span>Shop Catalog</span>
              <ArrowRight size={17} aria-hidden="true" />
            </Button>
            <Button variant="outline" size="lg" onClick={onBrowseTopRated}>
              <span>Explore Top Rated</span>
            </Button>
          </div>
        </div>

        <aside className={styles.highlights} aria-label="Storefront highlights">
          <div className={styles.highlightItem}>
            <div className={styles.highlightIcon} aria-hidden="true">
              <Truck size={20} />
            </div>
            <div>
              <h2 className={styles.highlightTitle}>Free Shipping Over $100</h2>
              <p className={styles.highlightDesc}>
                Automatic free Standard Shipping at $100, or apply code{' '}
                <strong>FREESHIP</strong>.
              </p>
            </div>
          </div>

          <div className={styles.highlightItem}>
            <div className={styles.highlightIcon} aria-hidden="true">
              <Sparkles size={20} />
            </div>
            <div>
              <h2 className={styles.highlightTitle}>10% Welcome Savings</h2>
              <p className={styles.highlightDesc}>
                Enter promo code <strong>WELCOME10</strong> in your bag for 10% off eligible items.
              </p>
            </div>
          </div>

          <div className={styles.highlightItem}>
            <div className={styles.highlightIcon} aria-hidden="true">
              <ShieldCheck size={20} />
            </div>
            <div>
              <h2 className={styles.highlightTitle}>Demo Storefront Policies</h2>
              <p className={styles.highlightDesc}>
                Simulated checkout with persistent local order history and cross-tab sync.
              </p>
            </div>
          </div>
        </aside>
      </div>
    </section>
  );
}
