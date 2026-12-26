import type { FormEvent } from 'react';
import { Lock, ShieldAlert } from 'lucide-react';
import type { PaymentDemoInput } from '../../types/order.types';
import { formatCents } from '../../utils/currency';
import { formatCardNumber, formatCvvInput, formatExpiryInput } from '../../utils/formatters';
import type { PaymentFieldErrors } from '../../utils/validators';
import { Button } from '../common/Button';
import styles from './CheckoutModal.module.css';

interface PaymentFormProps {
  values: PaymentDemoInput;
  errors: PaymentFieldErrors;
  touched: Partial<Record<keyof PaymentDemoInput, boolean>>;
  totalCents: number;
  isProcessing: boolean;
  onChange: (field: keyof PaymentDemoInput, value: string) => void;
  onBlur: (field: keyof PaymentDemoInput) => void;
  onBack: () => void;
  onSubmit: (e: FormEvent) => void;
}

export function PaymentForm({
  values,
  errors,
  touched,
  totalCents,
  isProcessing,
  onChange,
  onBlur,
  onBack,
  onSubmit,
}: PaymentFormProps) {
  const showError = (field: keyof PaymentDemoInput) =>
    Boolean(touched[field] && errors[field]);

  return (
    <form onSubmit={onSubmit} className={styles.form} noValidate aria-labelledby="checkout-step-heading">
      <h2 id="checkout-step-heading" className={styles.stepTitle} tabIndex={-1}>
        Simulated Card Payment (Demo)
      </h2>

      <div className={styles.demoNotice} role="note">
        <ShieldAlert size={18} className={styles.demoNoticeIcon} aria-hidden="true" />
        <div>
          <strong>Demonstration Mode Only:</strong> No real payment is charged, and card
          inputs are cleared immediately and never saved to LocalStorage or external servers.
          <div className={styles.testCardHint}>
            Demo test values: <code>4242 4242 4242 4242</code> · Future <code>MM/YY</code> ·{' '}
            <code>123</code>
          </div>
        </div>
      </div>

      <div className={styles.fieldGrid}>
        <div className={`${styles.field} ${styles.fieldFull}`}>
          <label htmlFor="payment-cardholderName" className={styles.label}>
            Cardholder name <span aria-hidden="true">*</span>
          </label>
          <input
            id="payment-cardholderName"
            name="cardholderName"
            type="text"
            autoComplete="cc-name"
            required
            className={`${styles.input} ${
              showError('cardholderName') ? styles.inputInvalid : ''
            }`}
            value={values.cardholderName}
            onChange={(e) => onChange('cardholderName', e.target.value)}
            onBlur={() => onBlur('cardholderName')}
            aria-invalid={showError('cardholderName') ? 'true' : 'false'}
            aria-describedby={showError('cardholderName') ? 'error-cardholderName' : undefined}
            enterKeyHint="next"
          />
          {showError('cardholderName') ? (
            <p id="error-cardholderName" className={styles.errorText}>
              {errors.cardholderName}
            </p>
          ) : null}
        </div>

        <div className={`${styles.field} ${styles.fieldFull}`}>
          <label htmlFor="payment-cardNumber" className={styles.label}>
            Demo card number <span aria-hidden="true">*</span>
          </label>
          <input
            id="payment-cardNumber"
            name="cardNumber"
            type="text"
            inputMode="numeric"
            autoComplete="cc-number"
            required
            className={`${styles.input} tabular-nums ${
              showError('cardNumber') ? styles.inputInvalid : ''
            }`}
            value={values.cardNumber}
            onChange={(e) => onChange('cardNumber', formatCardNumber(e.target.value))}
            onBlur={() => onBlur('cardNumber')}
            aria-invalid={showError('cardNumber') ? 'true' : 'false'}
            aria-describedby={showError('cardNumber') ? 'error-cardNumber' : undefined}
            placeholder="4242 4242 4242 4242"
            enterKeyHint="next"
          />
          {showError('cardNumber') ? (
            <p id="error-cardNumber" className={styles.errorText}>
              {errors.cardNumber}
            </p>
          ) : null}
        </div>

        <div className={styles.field}>
          <label htmlFor="payment-expiry" className={styles.label}>
            Expiration (MM/YY) <span aria-hidden="true">*</span>
          </label>
          <input
            id="payment-expiry"
            name="expiry"
            type="text"
            inputMode="numeric"
            autoComplete="cc-exp"
            required
            className={`${styles.input} tabular-nums ${
              showError('expiry') ? styles.inputInvalid : ''
            }`}
            value={values.expiry}
            onChange={(e) => onChange('expiry', formatExpiryInput(e.target.value))}
            onBlur={() => onBlur('expiry')}
            aria-invalid={showError('expiry') ? 'true' : 'false'}
            aria-describedby={showError('expiry') ? 'error-expiry' : undefined}
            placeholder="08/29"
            enterKeyHint="next"
          />
          {showError('expiry') ? (
            <p id="error-expiry" className={styles.errorText}>
              {errors.expiry}
            </p>
          ) : null}
        </div>

        <div className={styles.field}>
          <label htmlFor="payment-cvv" className={styles.label}>
            Security code (CVV) <span aria-hidden="true">*</span>
          </label>
          <input
            id="payment-cvv"
            name="cvv"
            type="password"
            inputMode="numeric"
            autoComplete="cc-csc"
            required
            className={`${styles.input} tabular-nums ${
              showError('cvv') ? styles.inputInvalid : ''
            }`}
            value={values.cvv}
            onChange={(e) => onChange('cvv', formatCvvInput(e.target.value))}
            onBlur={() => onBlur('cvv')}
            aria-invalid={showError('cvv') ? 'true' : 'false'}
            aria-describedby={showError('cvv') ? 'error-cvv' : undefined}
            placeholder="123"
            enterKeyHint="done"
          />
          {showError('cvv') ? (
            <p id="error-cvv" className={styles.errorText}>
              {errors.cvv}
            </p>
          ) : null}
        </div>
      </div>

      <div className={styles.stepActions}>
        <Button type="button" variant="outline" size="lg" onClick={onBack} disabled={isProcessing}>
          Back
        </Button>
        <Button type="submit" variant="primary" size="lg" isLoading={isProcessing}>
          <Lock size={16} aria-hidden="true" />
          <span>
            {isProcessing
              ? 'Processing Demo Order...'
              : `Place Demo Order · ${formatCents(totalCents)}`}
          </span>
        </Button>
      </div>
    </form>
  );
}
