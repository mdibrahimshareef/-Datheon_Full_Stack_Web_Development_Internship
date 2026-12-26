import { useEffect, useRef, useState, type FormEvent, type RefObject } from 'react';
import { ShoppingBag, X } from 'lucide-react';
import { useShop } from '../../context/ShopContext';
import { useDialogModal } from '../../hooks/useDialogModal';
import type { CheckoutCustomerInfo, Order, PaymentDemoInput } from '../../types/order.types';
import { calculateTotal } from '../../utils/calculations';
import { formatCents } from '../../utils/currency';
import { computeEstimatedDeliveryDate, generateOrderId } from '../../utils/formatters';
import {
  validateCustomerField,
  validateCustomerInfo,
  validatePaymentDemo,
  validatePaymentField,
  type CustomerFieldErrors,
  type PaymentFieldErrors,
} from '../../utils/validators';
import { EmptyState } from '../common/EmptyState';
import { CartSummary } from '../cart/CartSummary';
import { CustomerInformation } from './CustomerInformation';
import { OrderConfirmation } from './OrderConfirmation';
import { PaymentForm } from './PaymentForm';
import { ShippingMethod } from './ShippingMethod';
import styles from './CheckoutModal.module.css';

interface CheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  onViewOrders: () => void;
}

type CheckoutStep = 1 | 2 | 3 | 'confirmed';

const INITIAL_CUSTOMER: CheckoutCustomerInfo = {
  fullName: '',
  email: '',
  streetAddress: '',
  city: '',
  postalCode: '',
  phone: '',
};

const INITIAL_PAYMENT: PaymentDemoInput = {
  cardholderName: '',
  cardNumber: '',
  expiry: '',
  cvv: '',
};

interface CheckoutSessionProps {
  dialogRef: RefObject<HTMLDialogElement | null>;
  isProcessing: boolean;
  setIsProcessing: (value: boolean) => void;
  onClose: () => void;
  onViewOrders: () => void;
}

function CheckoutSession({
  dialogRef,
  isProcessing,
  setIsProcessing,
  onClose,
  onViewOrders,
}: CheckoutSessionProps) {
  const {
    cart,
    promoCode,
    shippingMethod,
    totals,
    setShippingMethod,
    completeOrder,
  } = useShop();

  const [step, setStep] = useState<CheckoutStep>(1);
  const [customer, setCustomer] = useState<CheckoutCustomerInfo>(INITIAL_CUSTOMER);
  const [customerErrors, setCustomerErrors] = useState<CustomerFieldErrors>({});
  const [customerTouched, setCustomerTouched] = useState<
    Partial<Record<keyof CheckoutCustomerInfo, boolean>>
  >({});

  const [payment, setPayment] = useState<PaymentDemoInput>(INITIAL_PAYMENT);
  const [paymentErrors, setPaymentErrors] = useState<PaymentFieldErrors>({});
  const [paymentTouched, setPaymentTouched] = useState<
    Partial<Record<keyof PaymentDemoInput, boolean>>
  >({});

  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  const isSubmittingRef = useRef(false);
  const processingTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (processingTimerRef.current !== null) {
        window.clearTimeout(processingTimerRef.current);
      }
    };
  }, []);

  const focusStepHeading = () => {
    window.requestAnimationFrame(() => {
      const heading = dialogRef.current?.querySelector('#checkout-step-heading');
      if (heading instanceof HTMLElement) {
        heading.focus();
      }
    });
  };

  const handleCustomerChange = (field: keyof CheckoutCustomerInfo, value: string) => {
    setCustomer((prev) => ({ ...prev, [field]: value }));
    if (customerTouched[field]) {
      const nextErr = validateCustomerField(field, value);
      setCustomerErrors((prev) => ({ ...prev, [field]: nextErr }));
    }
  };

  const handleCustomerBlur = (field: keyof CheckoutCustomerInfo) => {
    setCustomerTouched((prev) => ({ ...prev, [field]: true }));
    const err = validateCustomerField(field, customer[field]);
    setCustomerErrors((prev) => ({ ...prev, [field]: err }));
  };

  const handleStep1Submit = (e: FormEvent) => {
    e.preventDefault();
    const errs = validateCustomerInfo(customer);
    setCustomerErrors(errs);
    setCustomerTouched({
      fullName: true,
      email: true,
      streetAddress: true,
      city: true,
      postalCode: true,
      phone: true,
    });

    const firstInvalidKey = (Object.keys(errs) as Array<keyof CheckoutCustomerInfo>)[0];
    if (firstInvalidKey) {
      const input = dialogRef.current?.querySelector(`#checkout-${firstInvalidKey}`);
      if (input instanceof HTMLElement) {
        input.focus();
      }
      return;
    }

    setStep(2);
    focusStepHeading();
  };

  const handlePaymentChange = (field: keyof PaymentDemoInput, value: string) => {
    setPayment((prev) => ({ ...prev, [field]: value }));
    if (paymentTouched[field]) {
      const nextErr = validatePaymentField(field, value);
      setPaymentErrors((prev) => ({ ...prev, [field]: nextErr }));
    }
  };

  const handlePaymentBlur = (field: keyof PaymentDemoInput) => {
    setPaymentTouched((prev) => ({ ...prev, [field]: true }));
    const err = validatePaymentField(field, payment[field]);
    setPaymentErrors((prev) => ({ ...prev, [field]: err }));
  };

  const handlePaymentSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (isSubmittingRef.current || cart.length === 0) {
      return;
    }

    const custErrors = validateCustomerInfo(customer);
    if (Object.keys(custErrors).length > 0) {
      setCustomerErrors(custErrors);
      setStep(1);
      return;
    }

    const payErrors = validatePaymentDemo(payment);
    setPaymentErrors(payErrors);
    setPaymentTouched({
      cardholderName: true,
      cardNumber: true,
      expiry: true,
      cvv: true,
    });

    const firstInvalidPay = (Object.keys(payErrors) as Array<keyof PaymentDemoInput>)[0];
    if (firstInvalidPay) {
      const input = dialogRef.current?.querySelector(`#payment-${firstInvalidPay}`);
      if (input instanceof HTMLElement) {
        input.focus();
      }
      return;
    }

    isSubmittingRef.current = true;
    setIsProcessing(true);

    const now = new Date();
    const authoritativeTotals = calculateTotal(cart, shippingMethod, promoCode);
    const sanitizedCustomer: CheckoutCustomerInfo = {
      fullName: customer.fullName.trim(),
      email: customer.email.trim(),
      streetAddress: customer.streetAddress.trim(),
      city: customer.city.trim(),
      postalCode: customer.postalCode.trim(),
      phone: customer.phone.trim(),
    };

    const orderSnapshot: Order = {
      id: generateOrderId(now),
      createdAt: now.toISOString(),
      estimatedDelivery: computeEstimatedDeliveryDate(shippingMethod, now),
      shippingMethod,
      promoCode,
      customer: sanitizedCustomer,
      items: cart.map((entry) => ({
        productId: entry.product.id,
        title: entry.product.title,
        image: entry.product.image,
        category: entry.product.category,
        unitPriceCents: entry.product.priceCents,
        quantity: entry.quantity,
        lineTotalCents: entry.product.priceCents * entry.quantity,
      })),
      itemCount: authoritativeTotals.itemCount,
      totals: {
        subtotalCents: authoritativeTotals.subtotalCents,
        discountCents: authoritativeTotals.discountCents,
        shippingCents: authoritativeTotals.shippingCents,
        taxCents: authoritativeTotals.taxCents,
        totalCents: authoritativeTotals.totalCents,
      },
      status: 'Confirmed',
      paymentNote: 'Simulated demo checkout — no real payment processed',
    };

    // Immediately scrub sensitive payment values from component state
    setPayment(INITIAL_PAYMENT);
    setPaymentErrors({});
    setPaymentTouched({});

    processingTimerRef.current = window.setTimeout(() => {
      processingTimerRef.current = null;
      completeOrder(orderSnapshot);
      setConfirmedOrder(orderSnapshot);
      setCustomer(INITIAL_CUSTOMER);
      setCustomerTouched({});
      setCustomerErrors({});
      setIsProcessing(false);
      isSubmittingRef.current = false;
      setStep('confirmed');
    }, 450);
  };

  return (
    <>
      <div className={styles.header}>
        <div>
          <h1 id="checkout-modal-title" className={styles.modalTitle}>
            {step === 'confirmed' ? 'Order Confirmation' : 'Checkout'}
          </h1>
          {step !== 'confirmed' && cart.length > 0 ? (
            <nav aria-label="Checkout progress">
              <ol className={styles.progressList}>
                <li
                  className={`${styles.progressStep} ${
                    step === 1 ? styles.progressActive : styles.progressDone
                  }`}
                  aria-current={step === 1 ? 'step' : undefined}
                >
                  1. Customer Info
                </li>
                <li
                  className={`${styles.progressStep} ${
                    step === 2 ? styles.progressActive : step === 3 ? styles.progressDone : ''
                  }`}
                  aria-current={step === 2 ? 'step' : undefined}
                >
                  2. Shipping
                </li>
                <li
                  className={`${styles.progressStep} ${
                    step === 3 ? styles.progressActive : ''
                  }`}
                  aria-current={step === 3 ? 'step' : undefined}
                >
                  3. Payment Demo
                </li>
              </ol>
            </nav>
          ) : null}
        </div>

        <button
          type="button"
          className={styles.closeBtn}
          onClick={onClose}
          disabled={isProcessing}
          aria-label="Close checkout"
          autoFocus
        >
          <X size={20} aria-hidden="true" />
        </button>
      </div>

      <div className={styles.body}>
        {step === 'confirmed' && confirmedOrder ? (
          <OrderConfirmation
            order={confirmedOrder}
            onViewOrders={() => {
              onClose();
              onViewOrders();
            }}
            onContinueShopping={onClose}
          />
        ) : cart.length === 0 ? (
          <EmptyState
            icon={<ShoppingBag size={26} />}
            title="Cannot checkout with an empty cart"
            description="Add at least one item to your cart before starting checkout."
            actionLabel="Return to Storefront"
            onAction={onClose}
          />
        ) : (
          <div className={styles.layout}>
            <div className={styles.mainCol}>
              {step === 1 ? (
                <CustomerInformation
                  values={customer}
                  errors={customerErrors}
                  touched={customerTouched}
                  onChange={handleCustomerChange}
                  onBlur={handleCustomerBlur}
                  onSubmit={handleStep1Submit}
                />
              ) : null}

              {step === 2 ? (
                <ShippingMethod
                  selectedMethod={shippingMethod}
                  qualifiesForFreeStandardShipping={totals.qualifiesForFreeStandardShipping}
                  promoCode={promoCode}
                  onSelectMethod={setShippingMethod}
                  onBack={() => {
                    setStep(1);
                    focusStepHeading();
                  }}
                  onNext={() => {
                    setStep(3);
                    focusStepHeading();
                  }}
                />
              ) : null}

              {step === 3 ? (
                <PaymentForm
                  values={payment}
                  errors={paymentErrors}
                  touched={paymentTouched}
                  totalCents={totals.totalCents}
                  isProcessing={isProcessing}
                  onChange={handlePaymentChange}
                  onBlur={handlePaymentBlur}
                  onBack={() => {
                    setStep(2);
                    focusStepHeading();
                  }}
                  onSubmit={handlePaymentSubmit}
                />
              ) : null}
            </div>

            <aside className={styles.summaryCol} aria-label="Order summary">
              <h2 className={styles.summaryTitle}>
                Order Summary ({totals.itemCount} {totals.itemCount === 1 ? 'item' : 'items'})
              </h2>
              <ul className={styles.summaryItems}>
                {cart.map((entry) => (
                  <li key={entry.product.id} className={styles.summaryItem}>
                    <img src={entry.product.image} alt="" className={styles.summaryThumb} />
                    <div className={styles.summaryItemInfo}>
                      <span className={styles.summaryItemTitle}>{entry.product.title}</span>
                      <span className={styles.summaryItemQty}>Qty {entry.quantity}</span>
                    </div>
                    <span className={`${styles.summaryItemPrice} tabular-nums`}>
                      {formatCents(entry.product.priceCents * entry.quantity)}
                    </span>
                  </li>
                ))}
              </ul>
              <CartSummary showPromoControls={false} showShippingSelector={false} />
            </aside>
          </div>
        )}
      </div>
    </>
  );
}

export function CheckoutModal({ isOpen, onClose, onViewOrders }: CheckoutModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  useDialogModal({
    isOpen,
    onClose,
    dialogRef,
    lightDismiss: !isProcessing,
    preventClose: isProcessing,
  });

  const closedByAttr: Record<string, string> = isProcessing ? {} : { closedby: 'any' };

  return (
    <dialog
      ref={dialogRef}
      className={`cf-modal ${styles.dialog}`}
      aria-labelledby="checkout-modal-title"
      {...closedByAttr}
    >
      {isOpen ? (
        <CheckoutSession
          dialogRef={dialogRef}
          isProcessing={isProcessing}
          setIsProcessing={setIsProcessing}
          onClose={onClose}
          onViewOrders={onViewOrders}
        />
      ) : null}
    </dialog>
  );
}
