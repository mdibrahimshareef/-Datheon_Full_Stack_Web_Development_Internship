import { ArrowLeft, Calendar, MapPin, Package, Truck } from 'lucide-react';
import type { Order } from '../../types/order.types';
import { formatCents } from '../../utils/currency';
import { formatDateTime, formatShortDate } from '../../utils/formatters';
import { Button } from '../common/Button';
import styles from './OrderHistory.module.css';

interface OrderDetailsProps {
  order: Order;
  onBack: () => void;
}

export function OrderDetails({ order, onBack }: OrderDetailsProps) {
  return (
    <div className={styles.details}>
      <div className={styles.detailsTop}>
        <Button variant="ghost" size="sm" onClick={onBack}>
          <ArrowLeft size={16} aria-hidden="true" />
          <span>Back to all orders</span>
        </Button>
        <span className={styles.statusBadge}>{order.status}</span>
      </div>

      <div className={styles.detailMeta}>
        <div>
          <span className={styles.metaLabel}>Order ID</span>
          <strong className={`${styles.metaValue} tabular-nums`}>{order.id}</strong>
        </div>
        <div>
          <span className={styles.metaLabel}>Placed On</span>
          <strong className={styles.metaValue}>{formatDateTime(order.createdAt)}</strong>
        </div>
        <div>
          <span className={styles.metaLabel}>Estimated Delivery</span>
          <strong className={styles.metaValue}>{formatShortDate(order.estimatedDelivery)}</strong>
        </div>
        <div>
          <span className={styles.metaLabel}>Shipping Method</span>
          <strong className={styles.metaValue}>
            {order.shippingMethod === 'express' ? 'Express (1–2 days)' : 'Standard (3–5 days)'}
          </strong>
        </div>
      </div>

      <div className={styles.detailColumns}>
        <section className={styles.detailCard} aria-label="Shipping address">
          <h3 className={styles.cardHeading}>
            <MapPin size={15} aria-hidden="true" />
            <span>Delivery Summary</span>
          </h3>
          <p className={styles.cardLine}>{order.customer.fullName}</p>
          <p className={styles.cardLine}>{order.customer.email}</p>
          <p className={styles.cardLine}>{order.customer.phone}</p>
          <p className={styles.cardLine}>
            {order.customer.streetAddress}, {order.customer.city} {order.customer.postalCode}
          </p>
        </section>

        <section className={styles.detailCard} aria-label="Order totals">
          <h3 className={styles.cardHeading}>
            <Truck size={15} aria-hidden="true" />
            <span>Financial Snapshot</span>
          </h3>
          <dl className={styles.breakdown}>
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
            <div className={styles.breakdownTotal}>
              <dt>Total</dt>
              <dd className="tabular-nums">{formatCents(order.totals.totalCents)}</dd>
            </div>
          </dl>
        </section>
      </div>

      <section className={styles.detailCard} aria-label="Order line items">
        <h3 className={styles.cardHeading}>
          <Package size={15} aria-hidden="true" />
          <span>Items ({order.itemCount})</span>
        </h3>
        <ul className={styles.itemList}>
          {order.items.map((item) => (
            <li key={item.productId} className={styles.lineItem}>
              <img src={item.image} alt={item.title} className={styles.lineThumb} />
              <div className={styles.lineInfo}>
                <span className={styles.lineTitle}>{item.title}</span>
                <span className={styles.lineMeta}>
                  Qty {item.quantity} × {formatCents(item.unitPriceCents)}
                </span>
              </div>
              <span className={`${styles.lineTotal} tabular-nums`}>
                {formatCents(item.lineTotalCents)}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <p className={styles.demoFootnote}>
        <Calendar size={14} aria-hidden="true" />
        <span>{order.paymentNote} (persisted locally in your browser).</span>
      </p>
    </div>
  );
}
