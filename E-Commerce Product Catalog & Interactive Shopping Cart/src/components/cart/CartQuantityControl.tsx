import { Minus, Plus } from 'lucide-react';
import { MAX_ITEM_QUANTITY } from '../../utils/calculations';
import styles from './CartQuantityControl.module.css';

interface CartQuantityControlProps {
  productTitle: string;
  quantity: number;
  onDecrement: () => void;
  onIncrement: () => void;
}

export function CartQuantityControl({
  productTitle,
  quantity,
  onDecrement,
  onIncrement,
}: CartQuantityControlProps) {
  return (
    <div className={styles.control} role="group" aria-label={`Quantity for ${productTitle}`}>
      <button
        type="button"
        className={styles.btn}
        onClick={onDecrement}
        aria-label={`Decrease quantity of ${productTitle}`}
      >
        <Minus size={14} aria-hidden="true" />
      </button>
      <span className={`${styles.value} tabular-nums`}>{quantity}</span>
      <button
        type="button"
        className={styles.btn}
        onClick={onIncrement}
        disabled={quantity >= MAX_ITEM_QUANTITY}
        aria-label={`Increase quantity of ${productTitle}`}
      >
        <Plus size={14} aria-hidden="true" />
      </button>
    </div>
  );
}
