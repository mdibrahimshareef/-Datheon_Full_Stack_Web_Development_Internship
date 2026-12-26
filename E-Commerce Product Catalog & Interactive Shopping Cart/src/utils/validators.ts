import type { CheckoutCustomerInfo, PaymentDemoInput } from '../types/order.types';

export type CustomerFieldErrors = Partial<Record<keyof CheckoutCustomerInfo, string>>;
export type PaymentFieldErrors = Partial<Record<keyof PaymentDemoInput, string>>;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const POSTAL_REGEX = /^[A-Za-z0-9][A-Za-z0-9\s-]{2,9}$/;
const PHONE_ALLOWED_CHARS_REGEX = /^\+?[\d\s().-]{7,20}$/;

export function validateCustomerField(
  field: keyof CheckoutCustomerInfo,
  value: string,
): string | undefined {
  const trimmed = value.trim();

  switch (field) {
    case 'fullName':
      if (!trimmed) return 'Full name is required.';
      if (trimmed.length < 2) return 'Enter your full name (at least 2 characters).';
      return undefined;
    case 'email':
      if (!trimmed) return 'Email address is required.';
      if (!EMAIL_REGEX.test(trimmed)) return 'Enter a valid email address (e.g. name@example.com).';
      return undefined;
    case 'streetAddress':
      if (!trimmed) return 'Street address is required.';
      if (trimmed.length < 4) return 'Enter a complete street address.';
      return undefined;
    case 'city':
      if (!trimmed) return 'City is required.';
      if (trimmed.length < 2) return 'Enter a valid city name.';
      return undefined;
    case 'postalCode':
      if (!trimmed) return 'Postal code is required.';
      if (!POSTAL_REGEX.test(trimmed)) {
        return 'Enter a valid postal or ZIP code (e.g. 94107 or SW1A 1AA).';
      }
      return undefined;
    case 'phone': {
      if (!trimmed) return 'Phone number is required.';
      const digitCount = trimmed.replace(/\D/g, '').length;
      if (!PHONE_ALLOWED_CHARS_REGEX.test(trimmed) || digitCount < 7 || digitCount > 15) {
        return 'Enter a valid phone number (7–15 digits).';
      }
      return undefined;
    }
    default:
      return undefined;
  }
}

export function validateCustomerInfo(info: CheckoutCustomerInfo): CustomerFieldErrors {
  const errors: CustomerFieldErrors = {};
  (Object.keys(info) as Array<keyof CheckoutCustomerInfo>).forEach((key) => {
    const message = validateCustomerField(key, info[key]);
    if (message) {
      errors[key] = message;
    }
  });
  return errors;
}

export function passesLuhnCheck(digits: string): boolean {
  let sum = 0;
  let shouldDouble = false;
  for (let i = digits.length - 1; i >= 0; i -= 1) {
    let digit = Number.parseInt(digits.charAt(i), 10);
    if (Number.isNaN(digit)) return false;
    if (shouldDouble) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    shouldDouble = !shouldDouble;
  }
  return sum > 0 && sum % 10 === 0;
}

export function validatePaymentField(
  field: keyof PaymentDemoInput,
  value: string,
  now: Date = new Date(),
): string | undefined {
  const trimmed = value.trim();

  switch (field) {
    case 'cardholderName':
      if (!trimmed) return 'Cardholder name is required.';
      if (trimmed.length < 2) return 'Enter the name shown on the card.';
      return undefined;
    case 'cardNumber': {
      const digits = trimmed.replace(/[\s-]/g, '');
      if (!digits) return 'Card number is required.';
      if (!/^\d{13,19}$/.test(digits)) {
        return 'Enter a 13–19 digit demo card number.';
      }
      if (!passesLuhnCheck(digits)) {
        return 'Card number failed checksum validation (try demo card 4242 4242 4242 4242).';
      }
      return undefined;
    }
    case 'expiry': {
      if (!trimmed) return 'Expiration date is required.';
      const match = /^(\d{2})\/(\d{2})$/.exec(trimmed);
      if (!match || !match[1] || !match[2]) {
        return 'Use MM/YY format (e.g. 08/29).';
      }
      const month = Number.parseInt(match[1], 10);
      const year = 2000 + Number.parseInt(match[2], 10);
      if (month < 1 || month > 12) {
        return 'Expiration month must be between 01 and 12.';
      }
      const currentYear = now.getFullYear();
      const currentMonth = now.getMonth() + 1;
      if (year < currentYear || (year === currentYear && month < currentMonth)) {
        return 'This demo card expiration date is in the past.';
      }
      return undefined;
    }
    case 'cvv':
      if (!trimmed) return 'Security code (CVV) is required.';
      if (!/^\d{3,4}$/.test(trimmed)) return 'Enter a 3 or 4 digit security code.';
      return undefined;
    default:
      return undefined;
  }
}

export function validatePaymentDemo(
  payment: PaymentDemoInput,
  now: Date = new Date(),
): PaymentFieldErrors {
  const errors: PaymentFieldErrors = {};
  (Object.keys(payment) as Array<keyof PaymentDemoInput>).forEach((key) => {
    const message = validatePaymentField(key, payment[key], now);
    if (message) {
      errors[key] = message;
    }
  });
  return errors;
}
