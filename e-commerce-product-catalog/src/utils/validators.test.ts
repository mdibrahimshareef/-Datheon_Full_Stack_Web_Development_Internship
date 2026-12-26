import { describe, expect, it } from 'vitest';
import {
  passesLuhnCheck,
  validateCustomerInfo,
  validatePaymentDemo,
} from './validators';

describe('validateCustomerInfo', () => {
  it('accepts valid customer information', () => {
    const errors = validateCustomerInfo({
      fullName: 'Amina Patel',
      email: 'amina@example.com',
      streetAddress: '450 Market Street',
      city: 'San Francisco',
      postalCode: '94105',
      phone: '(415) 555-0192',
    });
    expect(errors).toEqual({});
  });

  it('reports field-level errors for missing or malformed fields', () => {
    const errors = validateCustomerInfo({
      fullName: '',
      email: 'not-an-email',
      streetAddress: '12',
      city: '',
      postalCode: '!',
      phone: '123',
    });
    expect(errors.fullName).toBeDefined();
    expect(errors.email).toBeDefined();
    expect(errors.streetAddress).toBeDefined();
    expect(errors.city).toBeDefined();
    expect(errors.postalCode).toBeDefined();
    expect(errors.phone).toBeDefined();
  });
});

describe('validatePaymentDemo', () => {
  it('validates Luhn demo cards and future expiration dates', () => {
    expect(passesLuhnCheck('4242424242424242')).toBe(true);
    expect(passesLuhnCheck('4242424242424241')).toBe(false);

    const fixedNow = new Date('2026-06-15T12:00:00Z');
    const valid = validatePaymentDemo(
      {
        cardholderName: 'Amina Patel',
        cardNumber: '4242 4242 4242 4242',
        expiry: '12/28',
        cvv: '123',
      },
      fixedNow,
    );
    expect(valid).toEqual({});

    const expired = validatePaymentDemo(
      {
        cardholderName: 'Amina Patel',
        cardNumber: '4242 4242 4242 4241',
        expiry: '05/26',
        cvv: '12',
      },
      fixedNow,
    );
    expect(expired.cardNumber).toBeDefined();
    expect(expired.expiry).toBeDefined();
    expect(expired.cvv).toBeDefined();
  });
});
