import { useCallback, useRef, useState } from 'react';
import { ChevronRight, PackageCheck, X } from 'lucide-react';
import { useShop } from '../../context/ShopContext';
import { useDialogModal } from '../../hooks/useDialogModal';
import { formatCents } from '../../utils/currency';
import { formatDateTime, formatShortDate } from '../../utils/formatters';
import { EmptyState } from '../common/EmptyState';
import { OrderDetails } from './OrderDetails';
import styles from './OrderHistory.module.css';

interface OrderHistoryProps {
  isOpen: boolean;
  onClose: () => void;
}

export function OrderHistory({ isOpen, onClose }: OrderHistoryProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const { orders } = useShop();
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);

  const handleClose = useCallback(() => {
    setSelectedOrderId(null);
    onClose();
  }, [onClose]);

  useDialogModal({ isOpen, onClose: handleClose, dialogRef });

  const selectedOrder = orders.find((o) => o.id === selectedOrderId) ?? null;
  const closedByAttr: Record<string, string> = { closedby: 'any' };

  return (
    <dialog
      ref={dialogRef}
      className={`cf-modal ${styles.dialog}`}
      aria-labelledby="order-history-title"
      {...closedByAttr}
    >
      <div className={styles.header}>
        <div>
          <h1 id="order-history-title" className={styles.title}>
            My Orders
          </h1>
          <p className={styles.subtitle}>
            Locally persisted demo order history stored in your browser.
          </p>
        </div>

        <button
          type="button"
          className={styles.closeBtn}
          onClick={handleClose}
          aria-label="Close order history"
          autoFocus
        >
          <X size={20} aria-hidden="true" />
        </button>
      </div>

      <div className={styles.body}>
        {orders.length === 0 ? (
          <EmptyState
            icon={<PackageCheck size={26} />}
            title="No orders placed yet"
            description="Complete a demo checkout to inspect your order snapshots, tracking estimates, and itemized receipts here."
            actionLabel="Start Shopping"
            onAction={handleClose}
          />
        ) : selectedOrder ? (
          <OrderDetails
            order={selectedOrder}
            onBack={() => setSelectedOrderId(null)}
          />
        ) : (
          <ul className={styles.orderList}>
            {orders.map((order) => (
              <li key={order.id} className={styles.orderCard}>
                <div className={styles.orderTop}>
                  <div>
                    <strong className={`${styles.orderId} tabular-nums`}>
                      {order.id}
                    </strong>
                    <p className={styles.orderDate}>
                      Placed {formatDateTime(order.createdAt)}
                    </p>
                  </div>

                  <span className={styles.statusBadge}>{order.status}</span>
                </div>

                <div className={styles.orderStats}>
                  <div>
                    <span className={styles.statLabel}>Items</span>
                    <strong className="tabular-nums">
                      {order.itemCount} {order.itemCount === 1 ? 'item' : 'items'}
                    </strong>
                  </div>
                  <div>
                    <span className={styles.statLabel}>Shipping</span>
                    <strong>
                      {order.shippingMethod === 'express' ? 'Express' : 'Standard'}
                    </strong>
                  </div>
                  <div>
                    <span className={styles.statLabel}>Est. Delivery</span>
                    <strong>{formatShortDate(order.estimatedDelivery)}</strong>
                  </div>
                  <div>
                    <span className={styles.statLabel}>Total</span>
                    <strong className="tabular-nums">
                      {formatCents(order.totals.totalCents)}
                    </strong>
                  </div>
                </div>

                <button
                  type="button"
                  className={styles.detailsBtn}
                  onClick={() => setSelectedOrderId(order.id)}
                >
                  <span>View Order Details</span>
                  <ChevronRight size={16} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </dialog>
  );
}
