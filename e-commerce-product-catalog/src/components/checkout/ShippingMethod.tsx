import { Truck, Zap } from 'lucide-react';
import type { PromoCodeId, ShippingMethodId } from '../../types/cart.types';
import { EXPRESS_SHIPPING_CENTS, STANDARD_SHIPPING_CENTS } from '../../utils/calculations';
import { formatCents } from '../../utils/currency';
import { computeEstimatedDeliveryDate, formatShortDate } from '../../utils/formatters';
import { Button } from '../common/Button';
import styles from './CheckoutModal.module.css';

interface ShippingMethodProps {
  selectedMethod: ShippingMethodId;
  qualifiesForFreeStandardShipping: boolean;
  promoCode: PromoCodeId | null;
  onSelectMethod: (method: ShippingMethodId) => void;
  onBack: () => void;
  onNext: () => void;
}

export function ShippingMethod({
  selectedMethod,
  qualifiesForFreeStandardShipping,
  promoCode,
  onSelectMethod,
  onBack,
  onNext,
}: ShippingMethodProps) {
  const standardIsFree = qualifiesForFreeStandardShipping || promoCode === 'FREESHIP';
  const standardEstimate = formatShortDate(computeEstimatedDeliveryDate('standard'));
  const expressEstimate = formatShortDate(computeEstimatedDeliveryDate('express'));

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onNext();
      }}
      className={styles.form}
      aria-labelledby="checkout-step-heading"
    >
      <h2 id="checkout-step-heading" className={styles.stepTitle} tabIndex={-1}>
        Select Shipping Method
      </h2>
      <p className={styles.stepSubtitle}>
        Totals recalculate immediately when you switch shipping speed.
      </p>

      <fieldset className={styles.radioFieldset}>
        <legend className="visually-hidden">Shipping options</legend>

        <label
          htmlFor="shipping-standard"
          className={`${styles.radioCard} ${
            selectedMethod === 'standard' ? styles.radioCardSelected : ''
          }`}
        >
          <input
            id="shipping-standard"
            type="radio"
            name="shippingMethod"
            value="standard"
            checked={selectedMethod === 'standard'}
            onChange={() => onSelectMethod('standard')}
            className={styles.radioInput}
          />
          <span className={styles.radioIcon} aria-hidden="true">
            <Truck size={20} />
          </span>
          <span className={styles.radioContent}>
            <span className={styles.radioTitle}>Standard Shipping</span>
            <span className={styles.radioMeta}>
              Estimated delivery by {standardEstimate} (3–5 business days)
            </span>
          </span>
          <span className={`${styles.radioPrice} tabular-nums`}>
            {standardIsFree ? 'FREE' : formatCents(STANDARD_SHIPPING_CENTS)}
          </span>
        </label>

        <label
          htmlFor="shipping-express"
          className={`${styles.radioCard} ${
            selectedMethod === 'express' ? styles.radioCardSelected : ''
          }`}
        >
          <input
            id="shipping-express"
            type="radio"
            name="shippingMethod"
            value="express"
            checked={selectedMethod === 'express'}
            onChange={() => onSelectMethod('express')}
            className={styles.radioInput}
          />
          <span className={styles.radioIcon} aria-hidden="true">
            <Zap size={20} />
          </span>
          <span className={styles.radioContent}>
            <span className={styles.radioTitle}>Express Shipping</span>
            <span className={styles.radioMeta}>
              Estimated delivery by {expressEstimate} (1–2 business days)
            </span>
          </span>
          <span className={`${styles.radioPrice} tabular-nums`}>
            {formatCents(EXPRESS_SHIPPING_CENTS)}
          </span>
        </label>
      </fieldset>

      <div className={styles.stepActions}>
        <Button type="button" variant="outline" size="lg" onClick={onBack}>
          Back
        </Button>
        <Button type="submit" variant="primary" size="lg">
          Continue to Payment Demo
        </Button>
      </div>
    </form>
  );
}
