# CartFlow Market

**Production-Grade E-Commerce Product Catalog & Interactive Shopping Cart**  
*DATHEON Full Stack Web Development Internship — Task 3*

CartFlow Market is a responsive, accessible e-commerce storefront built with React, TypeScript, and Vite. It integrates live product data from FakeStoreAPI, centralizes cart/wishlist/order state via React Context + `useReducer`, persists state across sessions and tabs via versioned `localStorage` synchronization, computes all financial totals in exact integer cents, and guides shoppers through a validated 3-step simulated checkout flow.

---

## 1. Project Overview

CartFlow Market delivers a realistic consumer storefront experience inspired by modern DTC commerce platforms. Every visible button, filter, drawer, modal, and checkout step performs real application logic backed by one authoritative store (`ShopContext`).

---

## 2. Features

- **Live Catalog Discovery (FakeStoreAPI):** Fetches live products and categories, normalizes categories (`electronics` → `Electronics`, `jewelery` → `Jewelry`, `men's clothing` / `women's clothing` → `Clothing` with optional subcategories), validates API records, renders layout-matched skeletons, and provides explicit error recovery with **Retry**.
- **Search, Multi-Filter & URL State Sync:** Debounced full-text search (title, description, category), category/subcategory filters with accurate counts, maximum price filter, minimum rating filter, sorting (`Featured`, `Price: Low to High`, `Price: High to Low`, `Highest Rated`), and full URL query parameter synchronization (preserving state on reload and browser Back/Forward navigation).
- **Product Quick View:** Native `<dialog>` modal featuring full product description, star rating, quantity selector (`1–99`), wishlist toggle, inline cart confirmation, and demo storefront trust policies.
- **Persistent Shopping Cart Drawer:** Slide-out `<dialog>` drawer with total-unit navbar badge, item quantity steppers, remove with **Undo**, clear cart action, dynamic free-shipping threshold progress bar (`$100.00`), and shipping method selection.
- **Exact Integer-Cents Financial Engine & Promo Codes:** Pure calculation utilities prevent floating-point drift and support `WELCOME10` (10% off merchandise) and `FREESHIP` (free Standard Shipping).
- **Wishlist Drawer:** Independent wishlist state persisted across refreshes with add/remove toggles, toast feedback, and one-click **Move to Cart**.
- **3-Step Demo Checkout & Order History:** Validated Customer & Shipping form, Shipping Method selector (`Standard` vs `Express`), simulated Payment form (never persisted or transmitted), duplicate-submission guard, unique `ORD-YYYY-XXXXXX` order snapshot generation, confirmation summary, and locally persisted Order History + Order Details.
- **Dark & Light Themes:** Persistent theme preference with FOUC-prevention head script, `<meta name="color-scheme">` integration, and cross-tab sync.
- **Accessibility & Responsive Design:** Semantic landmarks, native top-layer `<dialog>` focus containment & `Esc` handling, `aria-live` announcements, `44px+` touch targets, `prefers-reduced-motion` support, and verified zero horizontal overflow from `320px` to `1440px`.

---

## 3. Technologies

- **Frontend:** React 19, TypeScript, Vite 8
- **Icons:** `lucide-react`
- **Styling:** CSS Modules + CSS Custom Properties (`variables.css`, `themes.css`, `globals.css`)
- **State & Persistence:** React Context API, `useReducer`, `useMemo`, `useCallback`, `localStorage`, browser `storage` events
- **Quality & Testing:** Vitest, React Testing Library, `@testing-library/user-event`, Playwright, ESLint, TypeScript (`tsc -b`)

---

## 4. Architecture

- **One Authoritative Store:** `ShopContext` + pure `shopReducer` manage cart items, wishlist, applied promo code, shipping method, theme preference, completed order snapshots, undo snapshot, and transient notifications.
- **Pure Financial Layer:** All monetary math lives in `src/utils/calculations.ts`, `src/utils/currency.ts`, and `src/utils/promos.ts` using integer cents (`$19.99` = `1999` cents) and `Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })`.
- **Native Top-Layer Overlays:** Quick View, Cart Drawer, Wishlist Drawer, Mobile Menu, Checkout Modal, and Order History all coordinate with native `<dialog>.showModal()` via `useDialogModal` for automatic inert background, focus return, `Esc` dismissal, light-dismiss fallback, and CSS `overscroll-behavior: contain` scroll containment.

---

## 5. Folder Structure

```text
e-commerce-product-catalog/
├── docs/
│   └── screenshots/              # Verified desktop, dark-mode, catalog, and mobile captures
├── e2e/
│   └── storefront.spec.ts        # Playwright end-to-end user journeys & responsive QA
├── src/
│   ├── api/
│   │   ├── api.types.ts
│   │   ├── products.api.ts       # FakeStoreAPI client, schema validation & normalization
│   │   └── products.api.test.ts
│   ├── components/
│   │   ├── cart/                 # CartDrawer, CartItem, CartSummary, CartQuantityControl, ShippingProgress
│   │   ├── checkout/             # CheckoutModal, CustomerInformation, ShippingMethod, PaymentForm, OrderConfirmation
│   │   ├── common/               # Button, EmptyState, ErrorState, ToastContainer, ErrorBoundary
│   │   ├── layout/               # AnnouncementBar, Navbar, MobileNavigation, HeroSection, FeaturedCategories, Footer
│   │   ├── orders/               # OrderHistory, OrderDetails
│   │   ├── products/             # ProductGrid, ProductCard, ProductSkeleton, ProductFilters, ProductSearch, ProductQuickView, ProductRating
│   │   └── wishlist/             # WishlistDrawer
│   ├── context/
│   │   ├── ShopContext.tsx
│   │   ├── ShopReducer.ts
│   │   └── ShopReducer.test.ts
│   ├── hooks/
│   │   ├── useDebounce.ts
│   │   ├── useDialogModal.ts
│   │   ├── useProductFilters.ts
│   │   ├── useProductFilters.test.ts
│   │   └── useProducts.ts
│   ├── pages/
│   │   ├── StorePage.tsx
│   │   └── StorePage.test.tsx
│   ├── styles/
│   │   ├── globals.css
│   │   ├── themes.css
│   │   └── variables.css
│   ├── types/
│   │   ├── cart.types.ts
│   │   ├── order.types.ts
│   │   └── product.types.ts
│   ├── utils/
│   │   ├── calculations.ts
│   │   ├── calculations.test.ts
│   │   ├── currency.ts
│   │   ├── formatters.ts
│   │   ├── promos.ts
│   │   ├── storage.ts
│   │   ├── validators.ts
│   │   └── validators.test.ts
│   ├── App.tsx
│   └── main.tsx
├── index.html
├── package.json
├── playwright.config.ts
├── tsconfig.json
├── vite.config.ts
└── vitest.config.ts
```

---

## 6. Installation Instructions

```bash
cd e-commerce-product-catalog
npm install
```

---

## 7. Development Commands

```bash
npm run dev
```

Starts the Vite development server with hot module replacement.

---

## 8. Build Instructions

```bash
npm run typecheck
npm run lint
npm run build
npm run preview
```

---

## 9. Testing Instructions

Run unit and React Testing Library integration tests:

```bash
npm run test:run
```

Run Playwright end-to-end browser QA (automatically serves the production `dist/` preview bundle):

```bash
npm run build
npm run test:e2e
```

---

## 10. API Information

Catalog data is fetched live from **FakeStoreAPI**:

- `GET https://fakestoreapi.com/products`
- `GET https://fakestoreapi.com/products/categories`
- `GET https://fakestoreapi.com/products/{id}`

Records are validated and transformed via `normalizeProduct()` and `normalizeCategory()` without mutating raw API objects. If the API fails or returns empty/invalid data, CartFlow Market displays an explicit error banner with a **Try again** action rather than substituting invented products.

---

## 11. Financial Assumptions

All currency arithmetic operates exclusively in integer cents:

- **Free Standard Shipping Threshold:** `$100.00` (`10000` cents) based on merchandise subtotal
- **Standard Shipping:** `$9.99` (`999` cents) — `$0.00` when subtotal ≥ `$100.00` or when `FREESHIP` is applied
- **Express Shipping:** `$19.99` (`1999` cents) — never silently overridden by free standard shipping or `FREESHIP`
- **Tax Rate:** `8%` (`0.08`) applied to post-discount taxable merchandise (`subtotal - discount`), excluding shipping, rounded to nearest cent
- **Grand Total Formula:** `Subtotal - Discount + Shipping + Tax`

---

## 12. Demo Promotional Codes

| Code | Rule | Notes |
| --- | --- | --- |
| `WELCOME10` | **10% off** merchandise subtotal | Case-insensitive; rounded to nearest cent; cannot be applied twice |
| `FREESHIP` | **Free Standard Shipping** (`$0.00`) | Removes the `$9.99` Standard Shipping fee; Express remains `$19.99` |

---

## 13. Payment Simulation Disclaimer

Checkout and Order History are **simulated client-side demonstrations only**:

- No payment gateway is connected and **no real payment is processed**.
- Cardholder name, demo card number (e.g., Luhn-valid test number `4242 4242 4242 4242`), expiration date, and CVV are validated only in memory and **cleared immediately** upon submission or modal dismissal.
- Sensitive payment details are **never logged**, **never sent** to FakeStoreAPI or any external endpoint, and **never persisted** in `localStorage`.

---

## 14. LocalStorage Behavior

State is persisted under the versioned key `cartflow_market_state_v1` (schema version `1`):

- **Persisted:** `cart`, `wishlist`, `promoCode`, `shippingMethod`, `theme`, `orders` (immutable non-sensitive snapshots), and `updatedAt` timestamp.
- **Resilience:** Gracefully handles missing `localStorage`, malformed JSON, schema version mismatches, and `QuotaExceededError`.
- **Cross-Tab Synchronization:** Listening to `window` `storage` events synchronizes cart, wishlist, theme, and orders across open tabs while comparing `updatedAt` timestamps to prevent stale overwrites and infinite storage loops.

---

## 15. Known Limitations

- Orders and inventory are client-side demonstrations backed by FakeStoreAPI's static read-only catalog (`20` products).
- Because there is no backend user account or fulfillment service, order statuses remain locally persisted as `Confirmed`.
- FakeStoreAPI images are hosted externally and rely on third-party availability.

---

## 16. Screenshots

| Light Storefront Hero & Categories | Product Catalog Grid |
| --- | --- |
| ![CartFlow Market Light Storefront](docs/screenshots/storefront-light.png) | ![CartFlow Market Product Catalog](docs/screenshots/catalog-grid.png) |

| Dark Theme Storefront | Mobile Cart Drawer (`375px`) |
| --- | --- |
| ![CartFlow Market Dark Theme](docs/screenshots/storefront-dark.png) | ![CartFlow Market Mobile Cart](docs/screenshots/mobile-cart.png) |
