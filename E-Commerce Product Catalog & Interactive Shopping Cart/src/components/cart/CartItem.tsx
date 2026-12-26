import { Trash2 } from 'lucide-react';
import type { CartItem as CartItemType } from '../../types/cart.types';
import { formatCents } from '../../utils/currency';
import { CartQuantityControl } from './CartQuantityControl';
import styles from './CartItem.module.css';

interface CartItemProps {
  item: CartItemType;
  onUpdateQuantity: (productId: number, delta: number) => void;
  onRemove: (productId: number) => void;
}

export function CartItem({ item, onUpdateQuantity, onRemove }: CartItemProps) {
  const { product, quantity } = item;
  const lineTotalCents = product.priceCents * quantity;

  return (
    <li className={styles.item} data-testid={`cart-item-${product.id}`}>
      <div className={styles.thumbBox}>
        <img src={product.image} alt={product.title} className={styles.thumb} />
      </div>

      <div className={styles.info}>
        <div className={styles.topRow}>
          <h3 className={styles.title}>{product.title}</h3>
          <button
            type="button"
            className={styles.removeBtn}
            onClick={() => onRemove(product.id)}
            aria-label={`Remove ${product.title} from cart`}
          >
            <Trash2 size={16} aria-hidden="true" />
          </button>
        </div>

        <p className={styles.unitPrice}>
          <span className="tabular-nums">{formatCents(product.priceCents)}</span> each
        </p>

        <div className={styles.bottomRow}>
          <CartQuantityControl
            productTitle={product.title}
            quantity={quantity}
            onDecrement={() => onUpdateQuantity(product.id, -1)}
            onIncrement={() => onUpdateQuantity(product.id, 1)}
          />
          <span className={`${styles.lineTotal} tabular-nums`}>
            {formatCents(lineTotalCents)}
          </span>
        </div>
      </div>
    </li>
  );
}
