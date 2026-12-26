import type { FormEvent } from 'react';
import type { CheckoutCustomerInfo } from '../../types/order.types';
import type { CustomerFieldErrors } from '../../utils/validators';
import { Button } from '../common/Button';
import styles from './CheckoutModal.module.css';

interface CustomerInformationProps {
  values: CheckoutCustomerInfo;
  errors: CustomerFieldErrors;
  touched: Partial<Record<keyof CheckoutCustomerInfo, boolean>>;
  onChange: (field: keyof CheckoutCustomerInfo, value: string) => void;
  onBlur: (field: keyof CheckoutCustomerInfo) => void;
  onSubmit: (e: FormEvent) => void;
}

export function CustomerInformation({
  values,
  errors,
  touched,
  onChange,
  onBlur,
  onSubmit,
}: CustomerInformationProps) {
  const showError = (field: keyof CheckoutCustomerInfo) =>
    Boolean(touched[field] && errors[field]);

  return (
    <form onSubmit={onSubmit} className={styles.form} noValidate aria-labelledby="checkout-step-heading">
      <h2 id="checkout-step-heading" className={styles.stepTitle} tabIndex={-1}>
        Customer &amp; Shipping Information
      </h2>
      <p className={styles.stepSubtitle}>
        Enter delivery details for your simulated demo order.
      </p>

      <div className={styles.fieldGrid}>
        <div className={`${styles.field} ${styles.fieldFull}`}>
          <label htmlFor="checkout-fullName" className={styles.label}>
            Full name <span aria-hidden="true">*</span>
          </label>
          <input
            id="checkout-fullName"
            name="fullName"
            type="text"
            autoComplete="name"
            required
            className={`${styles.input} ${showError('fullName') ? styles.inputInvalid : ''}`}
            value={values.fullName}
            onChange={(e) => onChange('fullName', e.target.value)}
            onBlur={() => onBlur('fullName')}
            aria-invalid={showError('fullName') ? 'true' : 'false'}
            aria-describedby={showError('fullName') ? 'error-fullName' : undefined}
            enterKeyHint="next"
          />
          {showError('fullName') ? (
            <p id="error-fullName" className={styles.errorText}>
              {errors.fullName}
            </p>
          ) : null}
        </div>

        <div className={styles.field}>
          <label htmlFor="checkout-email" className={styles.label}>
            Email address <span aria-hidden="true">*</span>
          </label>
          <input
            id="checkout-email"
            name="email"
            type="email"
            autoComplete="email"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            required
            className={`${styles.input} ${showError('email') ? styles.inputInvalid : ''}`}
            value={values.email}
            onChange={(e) => onChange('email', e.target.value)}
            onBlur={() => onBlur('email')}
            aria-invalid={showError('email') ? 'true' : 'false'}
            aria-describedby={showError('email') ? 'error-email' : undefined}
            enterKeyHint="next"
          />
          {showError('email') ? (
            <p id="error-email" className={styles.errorText}>
              {errors.email}
            </p>
          ) : null}
        </div>

        <div className={styles.field}>
          <label htmlFor="checkout-phone" className={styles.label}>
            Phone number <span aria-hidden="true">*</span>
          </label>
          <input
            id="checkout-phone"
            name="phone"
            type="tel"
            autoComplete="tel"
            inputMode="tel"
            required
            className={`${styles.input} ${showError('phone') ? styles.inputInvalid : ''}`}
            value={values.phone}
            onChange={(e) => onChange('phone', e.target.value)}
            onBlur={() => onBlur('phone')}
            aria-invalid={showError('phone') ? 'true' : 'false'}
            aria-describedby={showError('phone') ? 'error-phone' : undefined}
            placeholder="(555) 123-4567"
            enterKeyHint="next"
          />
          {showError('phone') ? (
            <p id="error-phone" className={styles.errorText}>
              {errors.phone}
            </p>
          ) : null}
        </div>

        <div className={`${styles.field} ${styles.fieldFull}`}>
          <label htmlFor="checkout-streetAddress" className={styles.label}>
            Street address <span aria-hidden="true">*</span>
          </label>
          <input
            id="checkout-streetAddress"
            name="streetAddress"
            type="text"
            autoComplete="street-address"
            required
            className={`${styles.input} ${
              showError('streetAddress') ? styles.inputInvalid : ''
            }`}
            value={values.streetAddress}
            onChange={(e) => onChange('streetAddress', e.target.value)}
            onBlur={() => onBlur('streetAddress')}
            aria-invalid={showError('streetAddress') ? 'true' : 'false'}
            aria-describedby={showError('streetAddress') ? 'error-streetAddress' : undefined}
            enterKeyHint="next"
          />
          {showError('streetAddress') ? (
            <p id="error-streetAddress" className={styles.errorText}>
              {errors.streetAddress}
            </p>
          ) : null}
        </div>

        <div className={styles.field}>
          <label htmlFor="checkout-city" className={styles.label}>
            City <span aria-hidden="true">*</span>
          </label>
          <input
            id="checkout-city"
            name="city"
            type="text"
            autoComplete="address-level2"
            required
            className={`${styles.input} ${showError('city') ? styles.inputInvalid : ''}`}
            value={values.city}
            onChange={(e) => onChange('city', e.target.value)}
            onBlur={() => onBlur('city')}
            aria-invalid={showError('city') ? 'true' : 'false'}
            aria-describedby={showError('city') ? 'error-city' : undefined}
            enterKeyHint="next"
          />
          {showError('city') ? (
            <p id="error-city" className={styles.errorText}>
              {errors.city}
            </p>
          ) : null}
        </div>

        <div className={styles.field}>
          <label htmlFor="checkout-postalCode" className={styles.label}>
            Postal / ZIP code <span aria-hidden="true">*</span>
          </label>
          <input
            id="checkout-postalCode"
            name="postalCode"
            type="text"
            autoComplete="postal-code"
            required
            className={`${styles.input} ${showError('postalCode') ? styles.inputInvalid : ''}`}
            value={values.postalCode}
            onChange={(e) => onChange('postalCode', e.target.value)}
            onBlur={() => onBlur('postalCode')}
            aria-invalid={showError('postalCode') ? 'true' : 'false'}
            aria-describedby={showError('postalCode') ? 'error-postalCode' : undefined}
            enterKeyHint="done"
          />
          {showError('postalCode') ? (
            <p id="error-postalCode" className={styles.errorText}>
              {errors.postalCode}
            </p>
          ) : null}
        </div>
      </div>

      <div className={styles.stepActions}>
        <Button type="submit" variant="primary" size="lg">
          Continue to Shipping
        </Button>
      </div>
    </form>
  );
}
