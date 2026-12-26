import { describe, expect, it } from 'vitest';
import type { Product } from '../types/product.types';
import {
  DEFAULT_FILTER_STATE,
  filterAndSortProducts,
  parseFiltersFromQuery,
  serializeFiltersToQuery,
} from './useProductFilters';

const PRODUCTS: Product[] = [
  {
    id: 1,
    title: 'Pro Studio Headphones',
    price: 120,
    priceCents: 12000,
    description: 'Over-ear wireless headphones with deep clarity',
    rawCategory: 'electronics',
    category: 'Electronics',
    image: 'https://fakestoreapi.com/img/1.jpg',
    rating: { rate: 4.8, count: 210 },
    badge: 'TOP RATED',
  },
  {
    id: 2,
    title: 'Budget Wired Earbuds',
    price: 25,
    priceCents: 2500,
    description: 'Lightweight everyday headphones for travel',
    rawCategory: 'electronics',
    category: 'Electronics',
    image: 'https://fakestoreapi.com/img/2.jpg',
    rating: { rate: 4.1, count: 90 },
    badge: 'LIMITED DEAL',
  },
  {
    id: 3,
    title: 'Silver Pendant Necklace',
    price: 65,
    priceCents: 6500,
    description: 'Minimalist sterling silver chain',
    rawCategory: 'jewelery',
    category: 'Jewelry',
    image: 'https://fakestoreapi.com/img/3.jpg',
    rating: { rate: 4.6, count: 55 },
    badge: 'TOP RATED',
  },
  {
    id: 4,
    title: 'Classic Denim Jacket',
    price: 75,
    priceCents: 7500,
    description: 'Tailored cotton outerwear',
    rawCategory: "men's clothing",
    category: 'Clothing',
    subcategory: "Men's Clothing",
    image: 'https://fakestoreapi.com/img/4.jpg',
    rating: { rate: 3.9, count: 140 },
    badge: 'BEST SELLER',
  },
];

describe('filterAndSortProducts', () => {
  it('filters by search across title, description, and category', () => {
    const res = filterAndSortProducts(PRODUCTS, {
      ...DEFAULT_FILTER_STATE,
      search: 'headphones',
    });
    expect(res.map((p) => p.id)).toEqual([1, 2]);

    const catSearch = filterAndSortProducts(PRODUCTS, {
      ...DEFAULT_FILTER_STATE,
      search: 'jewelry',
    });
    expect(catSearch.map((p) => p.id)).toEqual([3]);
  });

  it('combines search, category, minRating, maxPrice, and sorting together', () => {
    const res = filterAndSortProducts(PRODUCTS, {
      search: 'headphones',
      category: 'Electronics',
      subcategory: 'All',
      minRating: 4,
      maxPrice: 150,
      sort: 'price-asc',
    });
    expect(res.map((p) => p.id)).toEqual([2, 1]);

    const highToLow = filterAndSortProducts(PRODUCTS, {
      ...DEFAULT_FILTER_STATE,
      sort: 'price-desc',
    });
    expect(highToLow.map((p) => p.id)).toEqual([1, 4, 3, 2]);

    const topRated = filterAndSortProducts(PRODUCTS, {
      ...DEFAULT_FILTER_STATE,
      sort: 'rating-desc',
    });
    expect(topRated.map((p) => p.id)).toEqual([1, 3, 2, 4]);
  });

  it('filters Clothing subcategories accurately', () => {
    const mens = filterAndSortProducts(PRODUCTS, {
      ...DEFAULT_FILTER_STATE,
      category: 'Clothing',
      subcategory: "Men's Clothing",
    });
    expect(mens.map((p) => p.id)).toEqual([4]);

    const womens = filterAndSortProducts(PRODUCTS, {
      ...DEFAULT_FILTER_STATE,
      category: 'Clothing',
      subcategory: "Women's Clothing",
    });
    expect(womens).toHaveLength(0);
  });
});

describe('URL query parameter serialization and parsing', () => {
  it('omits defaults cleanly and round-trips active filters', () => {
    expect(serializeFiltersToQuery(DEFAULT_FILTER_STATE)).toBe('');

    const query = serializeFiltersToQuery({
      search: 'headphones',
      category: 'Electronics',
      subcategory: 'All',
      sort: 'price-asc',
      maxPrice: 100,
      minRating: 4,
    });
    expect(query).toBe('?search=headphones&category=Electronics&sort=price-asc&maxPrice=100&minRating=4');

    const parsed = parseFiltersFromQuery(query);
    expect(parsed).toEqual({
      search: 'headphones',
      category: 'Electronics',
      subcategory: 'All',
      sort: 'price-asc',
      maxPrice: 100,
      minRating: 4,
    });
  });
});
