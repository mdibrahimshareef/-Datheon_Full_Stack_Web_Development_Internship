import { useEffect, useRef, type RefObject } from 'react';
import { useShop } from '../context/ShopContext';

interface UseDialogModalOptions {
  isOpen: boolean;
  onClose: () => void;
  dialogRef: RefObject<HTMLDialogElement | null>;
  lightDismiss?: boolean;
  preventClose?: boolean;
}

/**
 * Coordinates React boolean state with native <dialog>.showModal(),
 * preserving native top-layer focus containment, Esc dismissal,
 * focus restoration to the trigger, and closedby="any" light-dismiss fallback.
 */
export function useDialogModal({
  isOpen,
  onClose,
  dialogRef,
  lightDismiss = true,
  preventClose = false,
}: UseDialogModalOptions) {
  const { setModalOpenCount } = useShop();
  const isTrackedOpenRef = useRef(false);
  const onCloseRef = useRef(onClose);
  const lightDismissRef = useRef(lightDismiss);
  const preventCloseRef = useRef(preventClose);

  useEffect(() => {
    onCloseRef.current = onClose;
    lightDismissRef.current = lightDismiss;
    preventCloseRef.current = preventClose;
  }, [onClose, lightDismiss, preventClose]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen) {
      if (!dialog.open) {
        dialog.showModal();
      }
      if (!isTrackedOpenRef.current) {
        isTrackedOpenRef.current = true;
        setModalOpenCount(1);
      }
    } else {
      if (dialog.open) {
        dialog.close();
      }
      if (isTrackedOpenRef.current) {
        isTrackedOpenRef.current = false;
        setModalOpenCount(-1);
      }
    }
  }, [isOpen, dialogRef, setModalOpenCount]);

  useEffect(() => {
    return () => {
      if (isTrackedOpenRef.current) {
        isTrackedOpenRef.current = false;
        setModalOpenCount(-1);
      }
    };
  }, [setModalOpenCount]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleCancel = (e: Event) => {
      if (preventCloseRef.current) {
        e.preventDefault();
      }
    };

    const handleClose = () => {
      if (isTrackedOpenRef.current) {
        isTrackedOpenRef.current = false;
        setModalOpenCount(-1);
      }
      onCloseRef.current();
    };

    let pressedOutside = false;
    const isPointerOutside = (e: PointerEvent) => {
      const rect = dialog.getBoundingClientRect();
      return (
        e.clientX < rect.left ||
        e.clientX > rect.right ||
        e.clientY < rect.top ||
        e.clientY > rect.bottom
      );
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (!lightDismissRef.current || preventCloseRef.current) return;
      if ('closedBy' in HTMLDialogElement.prototype) return;
      pressedOutside = isPointerOutside(e);
    };

    const handlePointerUp = (e: PointerEvent) => {
      if (!lightDismissRef.current || preventCloseRef.current) {
        pressedOutside = false;
        return;
      }
      if ('closedBy' in HTMLDialogElement.prototype) return;
      if (pressedOutside && isPointerOutside(e)) {
        dialog.close();
      }
      pressedOutside = false;
    };

    dialog.addEventListener('cancel', handleCancel);
    dialog.addEventListener('close', handleClose);
    dialog.addEventListener('pointerdown', handlePointerDown);
    dialog.addEventListener('pointerup', handlePointerUp);

    return () => {
      dialog.removeEventListener('cancel', handleCancel);
      dialog.removeEventListener('close', handleClose);
      dialog.removeEventListener('pointerdown', handlePointerDown);
      dialog.removeEventListener('pointerup', handlePointerUp);
    };
  }, [dialogRef, setModalOpenCount]);
}
