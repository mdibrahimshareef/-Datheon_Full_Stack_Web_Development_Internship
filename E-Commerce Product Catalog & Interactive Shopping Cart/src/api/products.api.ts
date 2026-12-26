import { ApiError, type RawApiProduct } from './api.types';
import type {
  ClothingSubcategory,
  NormalizedCategory,
  Product,
  ProductBadge,
} from '../types/product.types';
import { toCents } from '../utils/currency';

const FAKESTORE_BASE_URL = 'https://fakestoreapi.com';

interface CategoryMapping {
  category: NormalizedCategory;
  subcategory?: ClothingSubcategory;
}

export function normalizeCategory(rawCategory: string): CategoryMapping {
  const cleaned = rawCategory.trim().toLowerCase();

  switch (cleaned) {
    case 'electronics':
      return { category: 'Electronics' };
    case 'jewelery':
    case 'jewelry':
      return { category: 'Jewelry' };
    case "men's clothing":
      return { category: 'Clothing', subcategory: "Men's Clothing" };
    case "women's clothing":
      return { category: 'Clothing', subcategory: "Women's Clothing" };
    default:
      return { category: 'Other' };
  }
}

/**
 * Assigns an explicit merchandising badge strictly from verified API fields.
 * Never fabricates discounts or promotional pricing.
 */
export function deriveProductBadge(rate: number, count: number, priceCents: number): ProductBadge | null {
  if (rate >= 4.5) {
    return 'TOP RATED';
  }
  if (count >= 100) {
    return 'BEST SELLER';
  }
  if (priceCents <= 2500 && rate >= 3.5) {
    return 'LIMITED DEAL';
  }
  return null;
}

function isValidHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function normalizeProduct(raw: unknown): Product | null {
  if (!raw || typeof raw !== 'object') {
    return null;
  }

  const record = raw as RawApiProduct;

  if (typeof record.id !== 'number' || !Number.isInteger(record.id) || record.id <= 0) {
    return null;
  }
  if (typeof record.title !== 'string' || record.title.trim().length === 0) {
    return null;
  }
  if (typeof record.price !== 'number' || !Number.isFinite(record.price) || record.price < 0) {
    return null;
  }
  if (typeof record.category !== 'string' || record.category.trim().length === 0) {
    return null;
  }
  if (typeof record.image !== 'string' || !isValidHttpUrl(record.image.trim())) {
    return null;
  }

  const description =
    typeof record.description === 'string' && record.description.trim().length > 0
      ? record.description.trim()
      : 'No product description provided.';

  let rate = 0;
  let count = 0;
  if (record.rating && typeof record.rating === 'object') {
    const rawRating = record.rating as { rate?: unknown; count?: unknown };
    if (typeof rawRating.rate === 'number' && Number.isFinite(rawRating.rate)) {
      rate = Math.min(5, Math.max(0, Number(rawRating.rate.toFixed(1))));
    }
    if (typeof rawRating.count === 'number' && Number.isFinite(rawRating.count) && rawRating.count >= 0) {
      count = Math.floor(rawRating.count);
    }
  }

  const priceCents = toCents(record.price);
  const { category, subcategory } = normalizeCategory(record.category);

  return {
    id: record.id,
    title: record.title.trim(),
    price: priceCents / 100,
    priceCents,
    description,
    rawCategory: record.category.trim(),
    category,
    subcategory,
    image: record.image.trim(),
    rating: { rate, count },
    badge: deriveProductBadge(rate, count, priceCents),
  };
}

async function fetchJson(url: string, signal?: AbortSignal): Promise<unknown> {
  let response: Response;
  try {
    response = await fetch(url, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new ApiError('Request cancelled.', 'ABORTED');
    }
    throw new ApiError(
      'Unable to reach the product catalog service. Please check your connection and try again.',
      'NETWORK',
    );
  }

  if (!response.ok) {
    throw new ApiError(
      `Catalog service responded with status ${response.status}.`,
      'HTTP',
      response.status,
    );
  }

  try {
    return await response.json();
  } catch {
    throw new ApiError('Received an unreadable response from the catalog service.', 'INVALID_RESPONSE');
  }
}

export async function fetchProducts(signal?: AbortSignal): Promise<Product[]> {
  const payload = await fetchJson(`${FAKESTORE_BASE_URL}/products`, signal);

  if (!Array.isArray(payload)) {
    throw new ApiError('Catalog API returned an unexpected data format.', 'INVALID_RESPONSE');
  }

  if (payload.length === 0) {
    throw new ApiError('No products are currently available in the catalog.', 'EMPTY_RESPONSE');
  }

  const normalized = payload
    .map((item) => normalizeProduct(item))
    .filter((item): item is Product => item !== null);

  if (normalized.length === 0) {
    throw new ApiError('Catalog products failed validation.', 'INVALID_RESPONSE');
  }

  return normalized;
}

export async function fetchCategories(signal?: AbortSignal): Promise<NormalizedCategory[]> {
  const payload = await fetchJson(`${FAKESTORE_BASE_URL}/products/categories`, signal);

  if (!Array.isArray(payload)) {
    throw new ApiError('Categories API returned an unexpected format.', 'INVALID_RESPONSE');
  }

  const unique = new Set<NormalizedCategory>();
  for (const raw of payload) {
    if (typeof raw === 'string' && raw.trim().length > 0) {
      unique.add(normalizeCategory(raw).category);
    }
  }

  return Array.from(unique);
}

export async function fetchProductById(id: number, signal?: AbortSignal): Promise<Product> {
  const payload = await fetchJson(`${FAKESTORE_BASE_URL}/products/${id}`, signal);
  const product = normalizeProduct(payload);

  if (!product) {
    throw new ApiError(`Product #${id} could not be loaded or validated.`, 'INVALID_RESPONSE');
  }

  return product;
}
