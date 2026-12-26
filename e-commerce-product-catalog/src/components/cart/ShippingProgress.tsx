import { CheckCircle2, Truck } from 'lucide-react';
import type { PromoCodeId, ShippingMethodId } from '../../types/cart.types';
import { formatCents } from '../../utils/currency';
import styles from './ShippingProgress.module.css';

interface ShippingProgressProps {
  qualifiesForFreeStandardShipping: boolean;
  amountToFreeShippingCents: number;
  progressPercent: number;
  shippingMethod: ShippingMethodId;
  promoCode: PromoCodeId | null;
}

export function ShippingProgress({
  qualifiesForFreeStandardShipping,
  amountToFreeShippingCents,
  progressPercent,
  shippingMethod,
  promoCode,
}: ShippingProgressProps) {
  return (
    <div
      className={`${styles.box} ${
        qualifiesForFreeStandardShipping ? styles.unlocked : ''
      }`}
    >
      <div className={styles.row}>
        {qualifiesForFreeStandardShipping ? (
          <CheckCircle2 size={17} className={styles.iconSuccess} aria-hidden="true" />
        ) : (
          <Truck size={17} className={styles.iconDefault} aria-hidden="true" />
        )}
        <p className={styles.message}>
          {qualifiesForFreeStandardShipping ? (
            <strong>You&apos;ve unlocked FREE shipping!</strong>
          ) : (
            <>
              You&apos;re{' '}
              <strong className="tabular-nums">
                {formatCents(amountToFreeShippingCents)}
              </strong>{' '}
              away from FREE shipping!
            </>
          )}
        </p>
      </div>

      <div
        className={styles.track}
        role="progressbar"
        aria-label="Free standard shipping progress"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={progressPercent}
      >
        <div
          className={styles.fill}
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      {shippingMethod === 'express' && (qualifiesForFreeStandardShipping || promoCode === 'FREESHIP') ? (
        <p className={styles.hint}>
          Express Shipping ($19.99) is selected; switch to Standard Shipping to use free shipping.
        </p>
      ) : !qualifiesForFreeStandardShipping && promoCode === 'FREESHIP' ? (
        <p className={styles.hint}>
          Promo <code>FREESHIP</code> is active — Standard Shipping is free!
        </p>
      ) : null}
    </div>
  );
}
