import type { CartTotals, PromoCodeId, ShippingMethodId } from './cart.types';
import type { NormalizedCategory } from './product.types';

export type ThemeMode = 'light' | 'dark' | 'system';

export interface CheckoutCustomerInfo {
  fullName: string;
  email: string;
  streetAddress: string;
  city: string;
  postalCode: string;
  phone: string;
}

export interface PaymentDemoInput {
  cardholderName: string;
  cardNumber: string;
  expiry: string;
  cvv: string;
}

export interface OrderLineItemSnapshot {
  productId: number;
  title: string;
  image: string;
  category: NormalizedCategory;
  unitPriceCents: number;
  quantity: number;
  lineTotalCents: number;
}

export type OrderStatus = 'Confirmed';

export interface Order {
  id: string;
  createdAt: string;
  estimatedDelivery: string;
  shippingMethod: ShippingMethodId;
  promoCode: PromoCodeId | null;
  customer: CheckoutCustomerInfo;
  items: OrderLineItemSnapshot[];
  itemCount: number;
  totals: Pick<CartTotals, 'subtotalCents' | 'discountCents' | 'shippingCents' | 'taxCents' | 'totalCents'>;
  status: OrderStatus;
  paymentNote: string;
}
