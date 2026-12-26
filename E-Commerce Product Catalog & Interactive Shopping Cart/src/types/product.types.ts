export type NormalizedCategory = 'Electronics' | 'Jewelry' | 'Clothing' | 'Other';

export type ClothingSubcategory = "Men's Clothing" | "Women's Clothing";

export type ProductBadge = 'BEST SELLER' | 'TOP RATED' | 'LIMITED DEAL';

export interface ProductRating {
  rate: number;
  count: number;
}

export interface Product {
  id: number;
  title: string;
  price: number;
  priceCents: number;
  description: string;
  rawCategory: string;
  category: NormalizedCategory;
  subcategory?: ClothingSubcategory;
  image: string;
  rating: ProductRating;
  badge: ProductBadge | null;
}

export type SortOption = 'featured' | 'price-asc' | 'price-desc' | 'rating-desc';

export type CategoryFilter = 'All' | 'Electronics' | 'Jewelry' | 'Clothing';

export interface ProductFilterState {
  search: string;
  category: CategoryFilter;
  subcategory: 'All' | ClothingSubcategory;
  sort: SortOption;
  maxPrice: number | null;
  minRating: number;
}
