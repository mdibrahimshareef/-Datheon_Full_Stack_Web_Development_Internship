import { CheckCircle2, PackageCheck, ShoppingBag } from 'lucide-react';
import type { Order } from '../../types/order.types';
import { formatCents } from '../../utils/currency';
import { formatDateTime, formatShortDate } from '../../utils/formatters';
import { Button } from '../common/Button';
import styles from './CheckoutModal.module.css';

interface OrderConfirmationProps {
  order: Order;
  onViewOrders: () => void;
  onContinueShopping: () => void;
}

export function OrderConfirmation({
  order,
  onViewOrders,
  onContinueShopping,
}: OrderConfirmationProps) {
  return (
    <div className={styles.confirmation} aria-labelledby="order-confirmed-heading">
      <div className={styles.confirmHero}>
        <div className={styles.confirmIcon} aria-hidden="true">
          <CheckCircle2 size={30} />
        </div>
        <div>
          <h2 id="order-confirmed-heading" className={styles.confirmTitle}>
            Order Confirmed (Demo)
          </h2>
          <p className={styles.confirmSubtitle}>
            Thank you, {order.customer.fullName}. Your simulated order snapshot has been saved
            to your local Order History.
          </p>
        </div>
      </div>

      <div className={styles.confirmMetaGrid}>
        <div className={styles.metaCard}>
          <span className={styles.metaLabel}>Order ID</span>
          <strong className={`${styles.metaValue} tabular-nums`}>{order.id}</strong>
        </div>
        <div className={styles.metaCard}>
          <span className={styles.metaLabel}>Order Date</span>
          <strong className={styles.metaValue}>{formatDateTime(order.createdAt)}</strong>
        </div>
        <div className={styles.metaCard}>
          <span className={styles.metaLabel}>Estimated Delivery</span>
          <strong className={styles.metaValue}>{formatShortDate(order.estimatedDelivery)}</strong>
        </div>
        <div className={styles.metaCard}>
          <span className={styles.metaLabel}>Shipping Method</span>
          <strong className={styles.metaValue}>
            {order.shippingMethod === 'express' ? 'Express (1–2 days)' : 'Standard (3–5 days)'}
          </strong>
        </div>
      </div>

      <div className={styles.confirmGrid}>
        <section className={styles.confirmBox} aria-label="Customer delivery details">
          <h3 className={styles.boxHeading}>Customer &amp; Delivery</h3>
          <p className={styles.boxText}>{order.customer.fullName}</p>
          <p className={styles.boxText}>{order.customer.email}</p>
          <p className={styles.boxText}>{order.customer.phone}</p>
          <p className={styles.boxText}>
            {order.customer.streetAddress}, {order.customer.city} {order.customer.postalCode}
          </p>
        </section>

        <section className={styles.confirmBox} aria-label="Order financial summary">
          <h3 className={styles.boxHeading}>Payment Breakdown</h3>
          <dl className={styles.miniBreakdown}>
            <div>
              <dt>Subtotal</dt>
              <dd className="tabular-nums">{formatCents(order.totals.subtotalCents)}</dd>
            </div>
            <div>
              <dt>Discount{order.promoCode ? ` (${order.promoCode})` : ''}</dt>
              <dd className="tabular-nums">
                {order.totals.discountCents > 0
                  ? `-${formatCents(order.totals.discountCents)}`
                  : formatCents(0)}
              </dd>
            </div>
            <div>
              <dt>Shipping</dt>
              <dd className="tabular-nums">
                {order.totals.shippingCents === 0
                  ? 'FREE'
                  : formatCents(order.totals.shippingCents)}
              </dd>
            </div>
            <div>
              <dt>Tax (8%)</dt>
              <dd className="tabular-nums">{formatCents(order.totals.taxCents)}</dd>
            </div>
            <div className={styles.miniTotal}>
              <dt>Final Total</dt>
              <dd className="tabular-nums">{formatCents(order.totals.totalCents)}</dd>
            </div>
          </dl>
        </section>
      </div>

      <section className={styles.confirmBox} aria-label="Purchased items">
        <h3 className={styles.boxHeading}>Purchased Items ({order.itemCount})</h3>
        <ul className={styles.confirmItems}>
          {order.items.map((item) => (
            <li key={item.productId} className={styles.confirmItem}>
              <img src={item.image} alt={item.title} className={styles.confirmThumb} />
              <div className={styles.confirmItemInfo}>
                <span className={styles.confirmItemTitle}>{item.title}</span>
                <span className={styles.confirmItemMeta}>
                  Qty {item.quantity} × {formatCents(item.unitPriceCents)}
                </span>
              </div>
              <span className={`${styles.confirmItemTotal} tabular-nums`}>
                {formatCents(item.lineTotalCents)}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <div className={styles.confirmActions}>
        <Button variant="outline" size="lg" onClick={onViewOrders}>
          <PackageCheck size={17} aria-hidden="true" />
          <span>View Order History</span>
        </Button>
        <Button variant="primary" size="lg" onClick={onContinueShopping}>
          <ShoppingBag size={17} aria-hidden="true" />
          <span>Continue Shopping</span>
        </Button>
      </div>
    </div>
  );
}
