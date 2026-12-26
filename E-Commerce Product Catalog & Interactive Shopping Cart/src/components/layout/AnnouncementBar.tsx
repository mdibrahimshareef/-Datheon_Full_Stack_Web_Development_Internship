import { useState } from 'react';
import { Sparkles, X } from 'lucide-react';
import styles from './AnnouncementBar.module.css';

export function AnnouncementBar() {
  const [dismissed, setDismissed] = useState(false);

  if (dismissed) {
    return null;
  }

  return (
    <div className={styles.bar} role="region" aria-label="Store promotions">
      <div className={`container ${styles.inner}`}>
        <p className={styles.text}>
          <Sparkles size={14} className={styles.icon} aria-hidden="true" />
          <span>
            Free Standard Shipping on orders <strong>$100+</strong> · Use code{' '}
            <code className={styles.code}>WELCOME10</code> for 10% off or{' '}
            <code className={styles.code}>FREESHIP</code>
          </span>
        </p>
        <button
          type="button"
          className={styles.closeBtn}
          onClick={() => setDismissed(true)}
          aria-label="Dismiss promotional announcement"
        >
          <X size={15} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
