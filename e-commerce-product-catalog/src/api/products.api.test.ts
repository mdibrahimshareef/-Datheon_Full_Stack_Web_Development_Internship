import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from './api.types';
import {
  deriveProductBadge,
  fetchCategories,
  fetchProductById,
  fetchProducts,
  normalizeCategory,
  normalizeProduct,
} from './products.api';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('normalizeCategory', () => {
  it('normalizes FakeStoreAPI categories cleanly', () => {
    expect(normalizeCategory('electronics')).toEqual({ category: 'Electronics' });
    expect(normalizeCategory('jewelery')).toEqual({ category: 'Jewelry' });
    expect(normalizeCategory("men's clothing")).toEqual({
      category: 'Clothing',
      subcategory: "Men's Clothing",
    });
    expect(normalizeCategory("women's clothing")).toEqual({
      category: 'Clothing',
      subcategory: "Women's Clothing",
    });
  });
});

describe('deriveProductBadge', () => {
  it('derives badges using explicit deterministic rules', () => {
    expect(deriveProductBadge(4.7, 50, 5000)).toBe('TOP RATED');
    expect(deriveProductBadge(4.1, 140, 5000)).toBe('BEST SELLER');
    expect(deriveProductBadge(3.9, 45, 1999)).toBe('LIMITED DEAL');
    expect(deriveProductBadge(3.2, 20, 4999)).toBeNull();
  });
});

describe('normalizeProduct', () => {
  it('normalizes valid records without mutating the source object', () => {
    const raw = {
      id: 1,
      title: '  Wireless Mouse  ',
      price: 29.99,
      description: 'Ergonomic mouse',
      category: 'electronics',
      image: 'https://fakestoreapi.com/img/mouse.jpg',
      rating: { rate: 4.6, count: 120 },
    };
    const snapshot = structuredClone(raw);

    const product = normalizeProduct(raw);
    expect(raw).toEqual(snapshot);
    expect(product).not.toBeNull();
    expect(product?.priceCents).toBe(2999);
    expect(product?.category).toBe('Electronics');
    expect(product?.title).toBe('Wireless Mouse');
    expect(product?.badge).toBe('TOP RATED');
  });

  it('rejects malformed records gracefully', () => {
    expect(normalizeProduct(null)).toBeNull();
    expect(normalizeProduct({ id: -1, title: 'Bad', price: 10 })).toBeNull();
    expect(
      normalizeProduct({
        id: 2,
        title: 'Bad Image',
        price: 10,
        category: 'electronics',
        image: 'not-a-url',
      }),
    ).toBeNull();
  });
});

describe('fetchProducts / fetchCategories / fetchProductById', () => {
  it('loads and filters out malformed items when valid items exist', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => [
          {
            id: 10,
            title: 'Gold Ring',
            price: 99.5,
            description: 'Solid ring',
            category: 'jewelery',
            image: 'https://fakestoreapi.com/img/ring.jpg',
            rating: { rate: 4.4, count: 150 },
          },
          { id: 'broken', title: '' },
        ],
      }),
    );

    const items = await fetchProducts();
    expect(items).toHaveLength(1);
    expect(items[0]?.category).toBe('Jewelry');
    expect(items[0]?.badge).toBe('BEST SELLER');
  });

  it('throws EMPTY_RESPONSE when API returns an empty array', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => [],
      }),
    );

    await expect(fetchProducts()).rejects.toMatchObject({
      name: 'ApiError',
      code: 'EMPTY_RESPONSE',
    });
  });

  it('throws HTTP ApiError on non-2xx responses', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 503,
      }),
    );

    await expect(fetchProducts()).rejects.toBeInstanceOf(ApiError);
  });

  it('fetches and normalizes categories and single products', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ['electronics', 'jewelery', "men's clothing", "women's clothing"],
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            id: 7,
            title: 'Cotton Jacket',
            price: 55.99,
            description: 'Warm jacket',
            category: "men's clothing",
            image: 'https://fakestoreapi.com/img/jacket.jpg',
            rating: { rate: 4.1, count: 80 },
          }),
        }),
    );

    const cats = await fetchCategories();
    expect(cats).toEqual(['Electronics', 'Jewelry', 'Clothing']);

    const item = await fetchProductById(7);
    expect(item.subcategory).toBe("Men's Clothing");
  });
});
