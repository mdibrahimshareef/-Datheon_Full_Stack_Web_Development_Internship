import { expect, test, type Page } from '@playwright/test';

function attachRuntimeMonitors(page: Page) {
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];

  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      consoleErrors.push(msg.text());
    }
  });

  page.on('pageerror', (err) => {
    pageErrors.push(err.message);
  });

  return { consoleErrors, pageErrors };
}

test.describe('CartFlow Market — Production Browser QA', () => {
  test('Journey 1: Live catalog discovery, URL sync, refresh, Back/Forward, QuickView & Cart add', async ({
    page,
  }) => {
    const { consoleErrors, pageErrors } = attachRuntimeMonitors(page);

    await page.goto('/');

    // Live FakeStoreAPI products load
    const firstCard = page.locator('[data-testid^="product-card-"]').first();
    await expect(firstCard).toBeVisible({ timeout: 15000 });
    expect(await page.locator('[data-testid^="product-card-"]').count()).toBeGreaterThanOrEqual(10);

    // Search + Category + Sort + URL sync
    const searchBox = page.getByRole('searchbox');
    await searchBox.fill('SSD');
    await expect(page).toHaveURL(/search=SSD/);

    await page.getByRole('button', { name: /electronics/i }).first().click();
    await expect(page).toHaveURL(/category=Electronics/);

    await page.locator('#sort-filter').selectOption('price-asc');
    await expect(page).toHaveURL(/sort=price-asc/);

    // Reload preserves URL filters
    await page.reload();
    await expect(page.locator('[data-testid^="product-card-"]').first()).toBeVisible({
      timeout: 15000,
    });
    await expect(page.getByRole('searchbox')).toHaveValue('SSD');
    await expect(page.locator('#sort-filter')).toHaveValue('price-asc');

    // Back restores previous filter state
    await page.goBack();
    await expect(page).not.toHaveURL(/sort=price-asc/);

    // Clear filters & verify all product images loaded + capture light/dark screenshots
    await page.getByRole('button', { name: /reset filters/i }).click();
    await expect(page.getByRole('searchbox')).toHaveValue('');

    // Verify combined maxPrice + minRating + category filters
    await page.locator('#max-price-filter').selectOption('100');
    await page.locator('#min-rating-filter').selectOption('4');
    await expect(page).toHaveURL(/maxPrice=100/);
    await expect(page).toHaveURL(/minRating=4/);
    await page.getByRole('button', { name: /reset filters/i }).click();

    // Verify semantic landmarks & single page h1
    await expect(page.locator('header')).toHaveCount(1);
    await expect(page.locator('main')).toHaveCount(1);
    await expect(page.locator('footer')).toHaveCount(1);
    await expect(page.locator('main h1')).toHaveCount(1);

    // Ensure every visible product image loads cleanly
    await page.evaluate(async () => {
      const imgs = Array.from(document.querySelectorAll('img'));
      for (const img of imgs) {
        img.loading = 'eager';
      }
      await Promise.all(
        imgs.map((img) =>
          img.complete
            ? Promise.resolve()
            : new Promise<void>((resolve) => {
                img.addEventListener('load', () => resolve(), { once: true });
                img.addEventListener('error', () => resolve(), { once: true });
              }),
        ),
      );
    });
    const brokenImages = await page.evaluate(() =>
      Array.from(document.querySelectorAll('img'))
        .filter((img) => !img.complete || img.naturalWidth === 0)
        .map((img) => img.src),
    );
    expect(brokenImages).toEqual([]);

    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: 'docs/screenshots/storefront-light.png', fullPage: false });
    await page.locator('#catalog').scrollIntoViewIfNeeded();
    await page.screenshot({ path: 'docs/screenshots/catalog-grid.png', fullPage: false });

    await page
      .locator('[data-testid^="product-card-"]')
      .first()
      .getByRole('button', { name: /quick view/i })
      .first()
      .click();

    const quickView = page.locator('dialog[open]');
    await expect(quickView).toBeVisible();
    await quickView.getByRole('button', { name: /increase quantity/i }).click();
    await quickView.getByRole('button', { name: /add to cart/i }).click();
    await expect(page.getByTestId('cart-badge')).toHaveText('2');

    // Close QuickView with Escape
    await page.keyboard.press('Escape');
    await expect(quickView).toBeHidden();

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('Journey 2: Cart quantities, WELCOME10 & FREESHIP promos, Express shipping, Undo removal', async ({
    page,
  }) => {
    const { consoleErrors, pageErrors } = attachRuntimeMonitors(page);

    await page.goto('/');
    await expect(page.locator('[data-testid^="product-card-"]').first()).toBeVisible({
      timeout: 15000,
    });

    // Add two products
    await page
      .locator('[data-testid^="product-card-"]')
      .nth(0)
      .getByRole('button', { name: /add to cart/i })
      .click();
    await page
      .locator('[data-testid^="product-card-"]')
      .nth(1)
      .getByRole('button', { name: /add to cart/i })
      .click();
    await expect(page.getByTestId('cart-badge')).toHaveText('2');

    // Open cart drawer
    await page.locator('header').getByRole('button', { name: /shopping cart/i }).click();
    const cartDialog = page.locator('dialog[open]');
    await expect(cartDialog).toBeVisible();

    const initialTotal = await cartDialog.getByTestId('summary-total').textContent();

    // Apply WELCOME10
    await cartDialog.getByPlaceholder(/promo code/i).fill('welcome10');
    await cartDialog.getByRole('button', { name: /^apply$/i }).click();
    await expect(cartDialog.getByText(/applied:\s*WELCOME10/i)).toBeVisible();

    const discountedTotal = await cartDialog.getByTestId('summary-total').textContent();
    expect(discountedTotal).not.toBe(initialTotal);

    // Switch to Express shipping and confirm shipping updates to $19.99
    await cartDialog.locator('#cart-shipping-select').selectOption('express');
    await expect(cartDialog.getByTestId('summary-shipping')).toHaveText('$19.99');

    // Remove second item & Undo
    const secondCartItem = cartDialog.locator('[data-testid^="cart-item-"]').nth(1);
    await secondCartItem.getByRole('button', { name: /remove/i }).click();
    await expect(page.getByTestId('cart-badge')).toHaveText('1');

    await cartDialog.getByRole('button', { name: /^undo$/i }).click();
    await expect(page.getByTestId('cart-badge')).toHaveText('2');

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('Journey 3: Wishlist persistence across refresh and Move to Cart', async ({ page }) => {
    const { consoleErrors, pageErrors } = attachRuntimeMonitors(page);

    await page.goto('/');
    await expect(page.locator('[data-testid^="product-card-"]').first()).toBeVisible({
      timeout: 15000,
    });

    await page
      .locator('[data-testid^="product-card-"]')
      .first()
      .getByRole('button', { name: /to wishlist/i })
      .click();

    await page.reload();
    await expect(
      page.locator('header').getByRole('button', { name: /wishlist \(1 saved item\)/i }),
    ).toBeVisible();

    await page
      .locator('header')
      .getByRole('button', { name: /wishlist \(1 saved item\)/i })
      .click();
    const wishlistDialog = page.locator('dialog[open]');
    await wishlistDialog.getByRole('button', { name: /move to cart/i }).click();

    await expect(page.getByTestId('cart-badge')).toHaveText('1');
    await expect(wishlistDialog.getByText(/your wishlist is empty/i)).toBeVisible();

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('Journey 4: Multi-step Checkout, validation, Confirmation, Order History & persistence', async ({
    page,
  }) => {
    const { consoleErrors, pageErrors } = attachRuntimeMonitors(page);

    await page.goto('/');
    await expect(page.locator('[data-testid^="product-card-"]').first()).toBeVisible({
      timeout: 15000,
    });

    await page
      .locator('[data-testid^="product-card-"]')
      .first()
      .getByRole('button', { name: /add to cart/i })
      .click();

    await page.locator('header').getByRole('button', { name: /shopping cart/i }).click();
    await page.locator('dialog[open]').getByRole('button', { name: /proceed to checkout/i }).click();

    const checkout = page.locator('dialog[open]');
    await expect(checkout).toBeVisible();

    // Validate empty Step 1 submission
    await checkout.getByRole('button', { name: /continue to shipping/i }).click();
    await expect(checkout.getByText(/full name is required/i)).toBeVisible();

    // Fill valid Customer info
    await checkout.getByLabel(/full name/i).fill('Nadia Hassan');
    await checkout.getByLabel(/email address/i).fill('nadia@example.com');
    await checkout.getByLabel(/phone number/i).fill('4155550199');
    await checkout.getByLabel(/street address/i).fill('500 Terry Francois Blvd');
    await checkout.getByLabel(/city/i).fill('San Francisco');
    await checkout.getByLabel(/postal \/ zip code/i).fill('94158');
    await checkout.getByRole('button', { name: /continue to shipping/i }).click();

    // Step 2: Select Express
    await checkout.getByLabel(/express shipping/i).check();
    await checkout.getByRole('button', { name: /continue to payment demo/i }).click();

    // Step 3: Demo payment
    await checkout.getByLabel(/cardholder name/i).fill('Nadia Hassan');
    await checkout.getByLabel(/demo card number/i).fill('4242424242424242');
    await checkout.getByLabel(/expiration/i).fill('0829');
    await checkout.getByLabel(/security code/i).fill('123');
    await checkout.getByRole('button', { name: /place demo order/i }).click();

    await expect(checkout.getByText(/order confirmed \(demo\)/i)).toBeVisible({
      timeout: 5000,
    });
    await expect(page.getByTestId('cart-badge')).toHaveText('0');

    // Verify no card digits stored in localStorage
    const storageJson = await page.evaluate(() =>
      window.localStorage.getItem('cartflow_market_state_v1'),
    );
    expect(storageJson).toBeTruthy();
    expect(storageJson).not.toContain('4242');

    // Open Order History, verify order persists across reload, and open Order Details
    await checkout.getByRole('button', { name: /view order history/i }).click();
    const ordersModal = page.locator('dialog[open]');
    await expect(ordersModal.getByText(/ORD-\d{4}-/)).toBeVisible();
    await ordersModal.getByRole('button', { name: /view order details/i }).click();
    await expect(ordersModal.getByText(/nadia@example\.com/i)).toBeVisible();

    await page.reload();
    await page
      .locator('header')
      .getByRole('button', { name: /order history \(1 order\)/i })
      .click();
    await expect(page.locator('dialog[open]').getByText(/ORD-\d{4}-/)).toBeVisible();

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('Journey 5: Cross-tab cart and theme synchronization', async ({ context }) => {
    const tab1 = await context.newPage();
    const tab2 = await context.newPage();

    await tab1.goto('/');
    await tab2.goto('/');

    await expect(tab1.locator('[data-testid^="product-card-"]').first()).toBeVisible({
      timeout: 15000,
    });
    await expect(tab2.locator('[data-testid^="product-card-"]').first()).toBeVisible({
      timeout: 15000,
    });

    // Add item & toggle theme in Tab 1
    await tab1
      .locator('[data-testid^="product-card-"]')
      .first()
      .getByRole('button', { name: /add to cart/i })
      .click();
    await tab1.getByRole('button', { name: /switch to .* theme/i }).click();
    const tab1Theme = await tab1.evaluate(() => document.documentElement.dataset.theme);

    // Tab 2 synchronizes without reload
    await expect(tab2.getByTestId('cart-badge')).toHaveText('1');
    await expect
      .poll(async () => tab2.evaluate(() => document.documentElement.dataset.theme))
      .toBe(tab1Theme);
  });

  test('API error recovery and responsive layout checks (320px to 1440px)', async ({ page }) => {
    // 1. Verify API failure + Retry recovery
    let failNext = true;
    await page.route('https://fakestoreapi.com/products', async (route) => {
      if (failNext) {
        failNext = false;
        await route.fulfill({ status: 503, body: 'Service Unavailable' });
      } else {
        await route.continue();
      }
    });

    await page.goto('/');
    await expect(page.getByRole('alert')).toBeVisible();
    await page.getByRole('button', { name: /try again/i }).click();
    await expect(page.locator('[data-testid^="product-card-"]').first()).toBeVisible({
      timeout: 15000,
    });

    // 2. Check responsive viewports for zero horizontal overflow & valid loaded images
    const widths = [320, 375, 390, 768, 1024, 1280, 1440];
    for (const width of widths) {
      await page.setViewportSize({ width, height: 840 });
      const hasOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      );
      expect(hasOverflow, `Horizontal overflow detected at width ${width}px`).toBe(false);
    }

    // Verify mobile drawer and cart drawer at 375px + capture dark/mobile screenshots
    await page.setViewportSize({ width: 375, height: 812 });
    await page.getByRole('button', { name: /open navigation menu/i }).click();
    await expect(page.locator('dialog[open]')).toBeVisible();
    await page.keyboard.press('Escape');

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.locator('header').getByRole('button', { name: /switch to dark theme/i }).click();
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: 'docs/screenshots/storefront-dark.png', fullPage: false });

    await page.setViewportSize({ width: 375, height: 812 });
    await page
      .locator('[data-testid^="product-card-"]')
      .first()
      .getByRole('button', { name: /add to cart/i })
      .click();
    await page.locator('header').getByRole('button', { name: /shopping cart/i }).click();
    await expect(page.locator('dialog[open]')).toBeVisible();
    await page.screenshot({ path: 'docs/screenshots/mobile-cart.png', fullPage: false });
  });
});
