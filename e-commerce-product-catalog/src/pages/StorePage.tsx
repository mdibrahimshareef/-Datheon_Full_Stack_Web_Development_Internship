import { useCallback, useRef, useState } from 'react';
import { useProductFilters } from '../hooks/useProductFilters';
import { useProducts } from '../hooks/useProducts';
import type { CategoryFilter, Product } from '../types/product.types';
import { CartDrawer } from '../components/cart/CartDrawer';
import { CheckoutModal } from '../components/checkout/CheckoutModal';
import { ToastContainer } from '../components/common/ToastContainer';
import { AnnouncementBar } from '../components/layout/AnnouncementBar';
import { FeaturedCategories } from '../components/layout/FeaturedCategories';
import { Footer } from '../components/layout/Footer';
import { HeroSection } from '../components/layout/HeroSection';
import { MobileNavigation } from '../components/layout/MobileNavigation';
import { Navbar } from '../components/layout/Navbar';
import { OrderHistory } from '../components/orders/OrderHistory';
import { ProductFilters } from '../components/products/ProductFilters';
import { ProductGrid } from '../components/products/ProductGrid';
import { ProductQuickView } from '../components/products/ProductQuickView';
import { WishlistDrawer } from '../components/wishlist/WishlistDrawer';
import styles from './StorePage.module.css';

export function StorePage() {
  const { products, isLoading, error, retry } = useProducts();
  const {
    filters,
    searchInput,
    setSearchInput,
    clearSearch,
    setCategory,
    setSubcategory,
    setSort,
    setMaxPrice,
    setMinRating,
    clearAllFilters,
    filteredProducts,
    categoryCounts,
    activeFilterCount,
  } = useProductFilters(products);

  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isWishlistOpen, setIsWishlistOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [isOrdersOpen, setIsOrdersOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const catalogSectionRef = useRef<HTMLElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const scrollToCatalog = useCallback(() => {
    catalogSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  const handleSelectCategoryAndScroll = useCallback(
    (category: CategoryFilter) => {
      setCategory(category);
      scrollToCatalog();
    },
    [setCategory, scrollToCatalog],
  );

  const handleJumpToSearch = useCallback(() => {
    scrollToCatalog();
    window.setTimeout(() => {
      searchInputRef.current?.focus();
    }, 150);
  }, [scrollToCatalog]);

  const handleResetToHome = useCallback(() => {
    clearAllFilters();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [clearAllFilters]);

  const handleExploreTopRated = useCallback(() => {
    setCategory('All');
    setSort('rating-desc');
    setMinRating(4);
    scrollToCatalog();
  }, [setCategory, setSort, setMinRating, scrollToCatalog]);

  return (
    <div id="top" className={styles.page}>
      <a href="#catalog-heading" className="skip-link visually-hidden">
        Skip to product catalog
      </a>

      <AnnouncementBar />

      <Navbar
        activeCategory={filters.category}
        onSelectCategory={handleSelectCategoryAndScroll}
        onOpenCart={() => setIsCartOpen(true)}
        onOpenWishlist={() => setIsWishlistOpen(true)}
        onOpenOrders={() => setIsOrdersOpen(true)}
        onOpenMobileMenu={() => setIsMobileMenuOpen(true)}
        onJumpToSearch={handleJumpToSearch}
        onResetToHome={handleResetToHome}
      />

      <main className={styles.main}>
        <HeroSection
          totalProducts={products.length}
          onBrowseCatalog={scrollToCatalog}
          onBrowseTopRated={handleExploreTopRated}
        />

        <FeaturedCategories
          activeCategory={filters.category}
          categoryCounts={categoryCounts}
          onSelectCategory={handleSelectCategoryAndScroll}
        />

        <section
          ref={catalogSectionRef}
          id="catalog"
          className={styles.catalogSection}
          aria-labelledby="catalog-heading"
        >
          <div className="container">
            <div className={styles.catalogHeader}>
              <div>
                <h2 id="catalog-heading" className={styles.catalogTitle} tabIndex={-1}>
                  Product Catalog
                </h2>
                <p className={styles.catalogSubtitle}>
                  Real-time search, multi-attribute filtering, and instant cart updates
                </p>
              </div>
            </div>

            <ProductFilters
              filters={filters}
              searchInput={searchInput}
              searchInputRef={searchInputRef}
              categoryCounts={categoryCounts}
              totalProducts={products.length}
              visibleCount={filteredProducts.length}
              activeFilterCount={activeFilterCount}
              onSearchChange={setSearchInput}
              onClearSearch={clearSearch}
              onCategoryChange={setCategory}
              onSubcategoryChange={setSubcategory}
              onSortChange={setSort}
              onMaxPriceChange={setMaxPrice}
              onMinRatingChange={setMinRating}
              onClearAll={clearAllFilters}
            />

            <ProductGrid
              products={filteredProducts}
              isLoading={isLoading}
              error={error}
              onRetry={retry}
              onClearFilters={clearAllFilters}
              onQuickView={setQuickViewProduct}
            />
          </div>
        </section>
      </main>

      <Footer
        onSelectCategory={handleSelectCategoryAndScroll}
        onOpenCart={() => setIsCartOpen(true)}
        onOpenWishlist={() => setIsWishlistOpen(true)}
        onOpenOrders={() => setIsOrdersOpen(true)}
      />

      <MobileNavigation
        isOpen={isMobileMenuOpen}
        onClose={() => setIsMobileMenuOpen(false)}
        activeCategory={filters.category}
        onSelectCategory={handleSelectCategoryAndScroll}
        onOpenWishlist={() => setIsWishlistOpen(true)}
        onOpenOrders={() => setIsOrdersOpen(true)}
        onOpenCart={() => setIsCartOpen(true)}
      />

      <ProductQuickView
        product={quickViewProduct}
        onClose={() => setQuickViewProduct(null)}
        onOpenCart={() => setIsCartOpen(true)}
      />

      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        onCheckout={() => {
          setIsCartOpen(false);
          setIsCheckoutOpen(true);
        }}
        onContinueShopping={scrollToCatalog}
      />

      <WishlistDrawer
        isOpen={isWishlistOpen}
        onClose={() => setIsWishlistOpen(false)}
        onQuickView={setQuickViewProduct}
      />

      <CheckoutModal
        isOpen={isCheckoutOpen}
        onClose={() => setIsCheckoutOpen(false)}
        onViewOrders={() => setIsOrdersOpen(true)}
      />

      <OrderHistory
        isOpen={isOrdersOpen}
        onClose={() => setIsOrdersOpen(false)}
      />

      <ToastContainer />
    </div>
  );
}
