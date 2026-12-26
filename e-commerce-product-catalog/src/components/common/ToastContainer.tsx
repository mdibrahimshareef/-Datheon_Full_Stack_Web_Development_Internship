import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useShop } from '../../context/ShopContext';
import styles from './ToastContainer.module.css';

export function ToastContainer() {
  const { toasts, dismissToast, liveAnnouncement, isAnyModalOpen } = useShop();

  return (
    <>
      <div className="visually-hidden" aria-live="polite" aria-atomic="true">
        {liveAnnouncement}
      </div>

      {!isAnyModalOpen && toasts.length > 0 ? (
        <div
          className={styles.region}
          role="region"
          aria-label="Notifications"
        >
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className={`${styles.toast} ${styles[toast.variant]}`}
              role="status"
            >
              <span className={styles.icon} aria-hidden="true">
                {toast.variant === 'success' ? (
                  <CheckCircle2 size={18} />
                ) : toast.variant === 'error' ? (
                  <AlertCircle size={18} />
                ) : (
                  <Info size={18} />
                )}
              </span>

              <span className={styles.message}>{toast.message}</span>

              {toast.actionLabel && toast.onAction ? (
                <button
                  type="button"
                  className={styles.actionBtn}
                  onClick={() => {
                    toast.onAction?.();
                    dismissToast(toast.id);
                  }}
                >
                  {toast.actionLabel}
                </button>
              ) : null}

              <button
                type="button"
                className={styles.closeBtn}
                onClick={() => dismissToast(toast.id)}
                aria-label="Dismiss notification"
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      ) : null}
    </>
  );
}
