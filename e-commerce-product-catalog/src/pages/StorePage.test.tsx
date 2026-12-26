import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../App';
import { STORAGE_KEY } from '../utils/storage';

const MOCK_API_PRODUCTS = [
  {
    id: 1,
    title: 'Studio Wireless Headphones',
    price: 19.99,
    description: 'High-clarity studio headphones for work and focus.',
    category: 'electronics',
    image: 'https://fakestoreapi.com/img/headphones.jpg',
    rating: { rate: 4.7, count: 180 },
  },
  {
    id: 2,
    title: 'Minimalist Leather Tote',
    price: 10.0,
    description: 'Everyday structured tote bag.',
    category: "women's clothing",
    image: 'https://fakestoreapi.com/img/tote.jpg',
    rating: { rate: 4.2, count: 95 },
  },
  {
    id: 3,
    title: '18K Gold Vermeil Bracelet',
    price: 120.0,
    description: 'Hand-finished fine jewelry bracelet.',
    category: 'jewelery',
    image: 'https://fakestoreapi.com/img/bracelet.jpg',
    rating: { rate: 4.8, count: 60 },
  },
];

function mockFetchSuccess() {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockImplementation((url: string) => {
      if (url.includes('/categories')) {
        return Promise.resolve({
          ok: true,
          json: async () => ['electronics', 'jewelery', "women's clothing"],
        });
      }
      return Promise.resolve({
        ok: true,
        json: async () => MOCK_API_PRODUCTS,
      });
    }),
  );
}

beforeEach(() => {
  window.localStorage.clear();
  window.history.replaceState(null, '', '/');
  vi.restoreAllMocks();
});

describe('StorePage end-to-end user journeys (RTL integration)', () => {
  it('shows error state on API failure and recovers on Retry click', async () => {
    const user = userEvent.setup();
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({ ok: false, status: 500 })
      .mockResolvedValueOnce({ ok: true, json: async () => [] })
      .mockResolvedValueOnce({ ok: true, json: async () => MOCK_API_PRODUCTS })
      .mockResolvedValueOnce({ ok: true, json: async () => ['electronics'] });

    vi.stubGlobal('fetch', fetchMock);

    render(<App />);

    expect(await screen.findByRole('alert')).toHaveTextContent(/500/i);
    await user.click(screen.getByRole('button', { name: /try again/i }));

    expect(await screen.findByText('Studio Wireless Headphones')).toBeInTheDocument();
  });

  it('supports search, filters, QuickView add, Cart promo WELCOME10, Undo, and Checkout -> Order History', async () => {
    const user = userEvent.setup();
    mockFetchSuccess();

    render(<App />);

    // Wait for products
    expect(await screen.findByText('Studio Wireless Headphones')).toBeInTheDocument();

    // Filter by search
    const searchInput = screen.getByRole('searchbox');
    await user.type(searchInput, 'Headphones');

    await waitFor(() => {
      expect(screen.queryByText('Minimalist Leather Tote')).not.toBeInTheDocument();
    });
    expect(screen.getByText('Studio Wireless Headphones')).toBeInTheDocument();

    // Clear search
    await user.click(screen.getByRole('button', { name: /clear search query/i }));
    expect(await screen.findByText('Minimalist Leather Tote')).toBeInTheDocument();

    // Open QuickView for Product 1 ($19.99) and add 2 units
    await user.click(
      screen.getByRole('button', { name: /quick view studio wireless headphones/i }),
    );
    const quickViewDialog = screen.getByRole('dialog', { name: /studio wireless headphones/i });
    await user.click(within(quickViewDialog).getByRole('button', { name: /increase quantity/i }));
    await user.click(within(quickViewDialog).getByRole('button', { name: /add to cart/i }));
    await user.click(within(quickViewDialog).getByRole('button', { name: /close product quick view/i }));

    // Add 1 unit of Product 2 ($10.00) -> total cart badge must be 3 (2 + 1)
    const toteCard = screen.getByTestId('product-card-2');
    await user.click(within(toteCard).getByRole('button', { name: /add to cart/i }));
    expect(screen.getByTestId('cart-badge')).toHaveTextContent('3');

    // Open Cart Drawer and apply WELCOME10 -> verify exact worked total $58.57
    await user.click(screen.getByRole('button', { name: /shopping cart \(3 items\)/i }));
    const cartDialog = screen.getByRole('dialog', { name: /shopping cart/i });

    expect(within(cartDialog).getByTestId('summary-subtotal')).toHaveTextContent('$49.98');
    const promoInput = within(cartDialog).getByPlaceholderText(/promo code/i);
    await user.type(promoInput, 'welcome10');
    await user.click(within(cartDialog).getByRole('button', { name: /^apply$/i }));

    expect(within(cartDialog).getByTestId('summary-discount')).toHaveTextContent('-$5.00');
    expect(within(cartDialog).getByTestId('summary-shipping')).toHaveTextContent('$9.99');
    expect(within(cartDialog).getByTestId('summary-tax')).toHaveTextContent('$3.60');
    expect(within(cartDialog).getByTestId('summary-total')).toHaveTextContent('$58.57');

    // Test Remove + Undo inside CartDrawer
    await user.click(
      within(cartDialog).getByRole('button', { name: /remove minimalist leather tote from cart/i }),
    );
    expect(screen.getByTestId('cart-badge')).toHaveTextContent('2');
    await user.click(within(cartDialog).getByRole('button', { name: /^undo$/i }));
    expect(screen.getByTestId('cart-badge')).toHaveTextContent('3');
    expect(within(cartDialog).getByTestId('summary-total')).toHaveTextContent('$58.57');

    // Proceed to Checkout
    await user.click(within(cartDialog).getByRole('button', { name: /proceed to checkout/i }));
    const checkoutDialog = screen.getByRole('dialog', { name: /checkout/i });

    // Step 1 validation error when submitting empty form
    await user.click(within(checkoutDialog).getByRole('button', { name: /continue to shipping/i }));
    expect(within(checkoutDialog).getByText(/full name is required/i)).toBeInTheDocument();

    // Fill valid Customer info
    await user.type(within(checkoutDialog).getByLabelText(/full name/i), 'Jordan Lee');
    await user.type(within(checkoutDialog).getByLabelText(/email address/i), 'jordan@example.com');
    await user.type(within(checkoutDialog).getByLabelText(/phone number/i), '4155550101');
    await user.type(within(checkoutDialog).getByLabelText(/street address/i), '123 Howard St');
    await user.type(within(checkoutDialog).getByLabelText(/city/i), 'San Francisco');
    await user.type(within(checkoutDialog).getByLabelText(/postal \/ zip code/i), '94105');

    await user.click(within(checkoutDialog).getByRole('button', { name: /continue to shipping/i }));

    // Step 2 shipping
    expect(within(checkoutDialog).getByText(/select shipping method/i)).toBeInTheDocument();
    await user.click(within(checkoutDialog).getByRole('button', { name: /continue to payment demo/i }));

    // Step 3 payment demo
    await user.type(within(checkoutDialog).getByLabelText(/cardholder name/i), 'Jordan Lee');
    await user.type(within(checkoutDialog).getByLabelText(/demo card number/i), '4242424242424242');
    await user.type(within(checkoutDialog).getByLabelText(/expiration/i), '0829');
    await user.type(within(checkoutDialog).getByLabelText(/security code/i), '123');

    await user.click(within(checkoutDialog).getByRole('button', { name: /place demo order/i }));

    // Wait for Confirmation
    expect(await within(checkoutDialog).findByText(/order confirmed \(demo\)/i)).toBeInTheDocument();
    expect(screen.getByTestId('cart-badge')).toHaveTextContent('0');

    // Ensure payment card numbers are NEVER persisted in LocalStorage
    const savedRaw = window.localStorage.getItem(STORAGE_KEY) ?? '';
    expect(savedRaw).not.toContain('4242');
    expect(savedRaw).not.toContain('08/29');

    // Open Order History from Confirmation
    await user.click(within(checkoutDialog).getByRole('button', { name: /view order history/i }));
    const ordersDialog = screen.getByRole('dialog', { name: /my orders/i });
    expect(within(ordersDialog).getByText(/ORD-\d{4}-/)).toBeInTheDocument();
  }, 15000);

  it('toggles wishlist independently from cart and syncs across storage events', async () => {
    const user = userEvent.setup();
    mockFetchSuccess();

    render(<App />);
    expect(await screen.findByText('18K Gold Vermeil Bracelet')).toBeInTheDocument();

    const braceletCard = screen.getByTestId('product-card-3');
    await user.click(
      within(braceletCard).getByRole('button', {
        name: /add 18k gold vermeil bracelet to wishlist/i,
      }),
    );

    expect(screen.getByTestId('cart-badge')).toHaveTextContent('0');
    expect(screen.getByRole('button', { name: /wishlist \(1 saved item\)/i })).toBeInTheDocument();

    // Simulate another tab updating cart & theme in localStorage
    const remoteState = {
      version: 1,
      updatedAt: Date.now() + 5000,
      cart: [
        {
          product: {
            id: 3,
            title: '18K Gold Vermeil Bracelet',
            price: 120,
            priceCents: 12000,
            description: 'Fine bracelet',
            rawCategory: 'jewelery',
            category: 'Jewelry',
            image: 'https://fakestoreapi.com/img/bracelet.jpg',
            rating: { rate: 4.8, count: 60 },
            badge: 'TOP RATED',
          },
          quantity: 2,
        },
      ],
      wishlist: [],
      promoCode: null,
      shippingMethod: 'standard',
      theme: 'dark',
      orders: [],
    };

    window.dispatchEvent(
      new StorageEvent('storage', {
        key: STORAGE_KEY,
        newValue: JSON.stringify(remoteState),
      }),
    );

    await waitFor(() => {
      expect(screen.getByTestId('cart-badge')).toHaveTextContent('2');
    });
    expect(document.documentElement.dataset.theme).toBe('dark');
  });
});
