import { useState, type FormEvent } from 'react';
import { Tag, X } from 'lucide-react';
import { useShop } from '../../context/ShopContext';
import { formatCents } from '../../utils/currency';
import { Button } from '../common/Button';
import styles from './CartSummary.module.css';

interface CartSummaryProps {
  showPromoControls?: boolean;
  showShippingSelector?: boolean;
}

export function CartSummary({
  showPromoControls = true,
  showShippingSelector = true,
}: CartSummaryProps) {
  const {
    totals,
    promoCode,
    shippingMethod,
    setShippingMethod,
    applyPromo,
    removePromo,
  } = useShop();

  const [promoInput, setPromoInput] = useState('');
  const [promoFeedback, setPromoFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const handlePromoSubmit = (e: FormEvent) => {
    e.preventDefault();
    const result = applyPromo(promoInput);
    setPromoFeedback({
      type: result.valid ? 'success' : 'error',
      message: result.message,
    });
    if (result.valid) {
      setPromoInput('');
    }
  };

  const handleRemovePromo = () => {
    removePromo();
    setPromoFeedback(null);
  };

  return (
    <div className={styles.wrapper}>
      {showPromoControls ? (
        <div className={styles.promoBox}>
          <form onSubmit={handlePromoSubmit} className={styles.promoForm} noValidate>
            <label htmlFor="promo-code-input" className="visually-hidden">
              Promo code
            </label>
            <input
              id="promo-code-input"
              name="promoCode"
              type="text"
              className={styles.promoInput}
              value={promoInput}
              onChange={(e) => {
                setPromoInput(e.target.value);
                if (promoFeedback) setPromoFeedback(null);
              }}
              placeholder="Promo code (WELCOME10, FREESHIP)"
              autoCapitalize="characters"
              autoCorrect="off"
              spellCheck={false}
            />
            <Button type="submit" variant="secondary" size="md">
              Apply
            </Button>
          </form>

          {promoCode ? (
            <div className={styles.appliedChip}>
              <span className={styles.chipText}>
                <Tag size={14} aria-hidden="true" />
                <span>
                  Applied: <strong>{promoCode}</strong>
                </span>
              </span>
              <button
                type="button"
                className={styles.chipRemoveBtn}
                onClick={handleRemovePromo}
                aria-label={`Remove promo code ${promoCode}`}
              >
                <X size={14} aria-hidden="true" />
                <span>Remove</span>
              </button>
            </div>
          ) : null}

          {promoFeedback ? (
            <p
              className={`${styles.feedback} ${
                promoFeedback.type === 'success' ? styles.feedbackSuccess : styles.feedbackError
              }`}
              role={promoFeedback.type === 'error' ? 'alert' : 'status'}
            >
              {promoFeedback.message}
            </p>
          ) : null}
        </div>
      ) : null}

      {showShippingSelector ? (
        <div className={styles.shippingRow}>
          <label htmlFor="cart-shipping-select" className={styles.shippingLabel}>
            Shipping method
          </label>
          <select
            id="cart-shipping-select"
            className={styles.shippingSelect}
            value={shippingMethod}
            onChange={(e) =>
              setShippingMethod(e.target.value === 'express' ? 'express' : 'standard')
            }
          >
            <option value="standard">
              Standard (3–5 days ·{' '}
              {totals.qualifiesForFreeStandardShipping || promoCode === 'FREESHIP'
                ? 'Free'
                : '$9.99'}
              )
            </option>
            <option value="express">Express (1–2 days · $19.99)</option>
          </select>
        </div>
      ) : null}

      <dl className={styles.breakdown}>
        <div className={styles.line}>
          <dt>Subtotal</dt>
          <dd className="tabular-nums" data-testid="summary-subtotal">
            {formatCents(totals.subtotalCents)}
          </dd>
        </div>

        <div className={styles.line}>
          <dt>
            Discount{promoCode === 'WELCOME10' ? ' (WELCOME10)' : ''}
          </dt>
          <dd
            className={`tabular-nums ${totals.discountCents > 0 ? styles.discountValue : ''}`}
            data-testid="summary-discount"
          >
            {totals.discountCents > 0
              ? `-${formatCents(totals.discountCents)}`
              : formatCents(0)}
          </dd>
        </div>

        <div className={styles.line}>
          <dt>
            Shipping ({shippingMethod === 'express' ? 'Express' : 'Standard'})
          </dt>
          <dd className="tabular-nums" data-testid="summary-shipping">
            {totals.shippingCents === 0 && totals.itemCount > 0 ? (
              <span className={styles.freeTag}>FREE</span>
            ) : (
              formatCents(totals.shippingCents)
            )}
          </dd>
        </div>

        <div className={styles.line}>
          <dt>Estimated tax (8%)</dt>
          <dd className="tabular-nums" data-testid="summary-tax">
            {formatCents(totals.taxCents)}
          </dd>
        </div>

        <div className={`${styles.line} ${styles.totalLine}`}>
          <dt>Grand total</dt>
          <dd className="tabular-nums" data-testid="summary-total">
            {formatCents(totals.totalCents)}
          </dd>
        </div>
      </dl>
    </div>
  );
}
