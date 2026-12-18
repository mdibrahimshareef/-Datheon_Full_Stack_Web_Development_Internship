'use strict';

(function (global) {
  const TaskFlow = (global.TaskFlow = global.TaskFlow || {});

  const DEFAULT_DURATION_MS = 4000;
  let toastRegion = null;
  let politeAnnouncer = null;
  const queuedWhileModalOpen = [];

  const supportsPopover = () =>
    typeof HTMLElement !== 'undefined' &&
    Object.hasOwn(HTMLElement.prototype, 'popover');

  const createToastSvg = (type) => {
    const svgNS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('width', '16');
    svg.setAttribute('height', '16');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '2.3');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');

    const paths = {
      success: ['M20 6L9 17l-5-5'],
      info: ['M12 16v-4', 'M12 8h.01'],
      warning: ['M12 9v4', 'M12 17h.01'],
      error: ['M18 6L6 18', 'M6 6l12 12'],
    };

    if (type === 'info' || type === 'warning') {
      const circle = document.createElementNS(svgNS, 'circle');
      circle.setAttribute('cx', '12');
      circle.setAttribute('cy', '12');
      circle.setAttribute('r', '9');
      svg.appendChild(circle);
    }

    (paths[type] || paths.info).forEach((d) => {
      const path = document.createElementNS(svgNS, 'path');
      path.setAttribute('d', d);
      svg.appendChild(path);
    });

    return svg;
  };

  const announce = (message) => {
    if (typeof document.ariaNotify === 'function') {
      try {
        document.ariaNotify(message);
        return;
      } catch {
        /* Fallback to polite live region */
      }
    }
    if (!politeAnnouncer) return;
    politeAnnouncer.textContent = '';
    global.setTimeout(() => {
      if (politeAnnouncer) {
        politeAnnouncer.textContent = message;
      }
    }, 30);
  };

  const dismissToast = (toastEl, returnFocusTarget = null) => {
    if (!toastEl || !toastEl.isConnected) return;

    const wasFocused = toastEl.contains(document.activeElement);
    const nextSibling = toastEl.nextElementSibling || toastEl.previousElementSibling;

    if (supportsPopover() && toastEl.matches(':popover-open')) {
      try {
        toastEl.hidePopover();
      } catch {
        /* Ignore if already hidden */
      }
    }
    toastEl.remove();

    if (wasFocused) {
      const nextClose = nextSibling?.querySelector('.toast-close-btn');
      if (nextClose) {
        nextClose.focus();
      } else if (returnFocusTarget && returnFocusTarget.isConnected) {
        returnFocusTarget.focus();
      }
    }

    if (toastRegion && toastRegion.children.length === 0) {
      if (supportsPopover() && toastRegion.matches(':popover-open')) {
        try {
          toastRegion.hidePopover();
        } catch {
          /* Ignore if already hidden */
        }
      } else {
        toastRegion.classList.remove(':popover-open');
      }
    }
  };

  const renderToast = (message, type = 'info', duration = DEFAULT_DURATION_MS) => {
    if (!toastRegion) return;

    const priorFocus =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    const toastEl = document.createElement('div');
    toastEl.className = 'toast';

    const card = document.createElement('div');
    card.className = `toast-card is-${type}`;

    const iconWrap = document.createElement('span');
    iconWrap.className = 'toast-icon';
    iconWrap.appendChild(createToastSvg(type));

    const textEl = document.createElement('span');
    textEl.className = 'toast-message';
    textEl.textContent = message;

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'toast-close-btn';
    closeBtn.setAttribute('aria-label', 'Dismiss notification');

    const closeSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    closeSvg.setAttribute('aria-hidden', 'true');
    closeSvg.setAttribute('viewBox', '0 0 24 24');
    closeSvg.setAttribute('width', '14');
    closeSvg.setAttribute('height', '14');
    closeSvg.setAttribute('fill', 'none');
    closeSvg.setAttribute('stroke', 'currentColor');
    closeSvg.setAttribute('stroke-width', '2.2');
    closeSvg.setAttribute('stroke-linecap', 'round');
    const closePath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    closePath.setAttribute('d', 'M18 6L6 18M6 6l12 12');
    closeSvg.appendChild(closePath);
    closeBtn.appendChild(closeSvg);

    card.append(iconWrap, textEl, closeBtn);
    toastEl.appendChild(card);
    toastRegion.appendChild(toastEl);

    if (supportsPopover()) {
      if (!toastRegion.matches(':popover-open')) {
        try {
          toastRegion.showPopover();
        } catch {
          toastRegion.classList.add(':popover-open');
        }
      }
    } else {
      toastRegion.classList.add(':popover-open');
    }

    announce(message);

    // Keep maximum 4 visible toasts to prevent crowding
    while (toastRegion.children.length > 4) {
      dismissToast(toastRegion.firstElementChild);
    }

    let timerId = null;
    const scheduleAutoDismiss = () => {
      if (duration <= 0) return;
      global.clearTimeout(timerId);
      timerId = global.setTimeout(() => {
        if (toastEl.contains(document.activeElement)) {
          scheduleAutoDismiss();
          return;
        }
        dismissToast(toastEl);
      }, duration);
    };

    const pauseAutoDismiss = () => {
      global.clearTimeout(timerId);
    };

    toastEl.addEventListener('pointerenter', pauseAutoDismiss);
    toastEl.addEventListener('pointerleave', scheduleAutoDismiss);
    toastEl.addEventListener('focusin', pauseAutoDismiss);
    toastEl.addEventListener('focusout', scheduleAutoDismiss);
    closeBtn.addEventListener('click', () => {
      global.clearTimeout(timerId);
      dismissToast(toastEl, priorFocus);
    });

    scheduleAutoDismiss();
  };

  /**
   * Displays a toast notification, deferring if a modal dialog currently holds top-layer focus.
   */
  const show = (message, type = 'info', duration = DEFAULT_DURATION_MS) => {
    const activeModal = document.querySelector('dialog[open]');
    if (activeModal) {
      queuedWhileModalOpen.push({ message, type, duration });
      return;
    }
    renderToast(message, type, duration);
  };

  const flushQueue = () => {
    if (document.querySelector('dialog[open]')) return;
    while (queuedWhileModalOpen.length > 0) {
      const next = queuedWhileModalOpen.shift();
      renderToast(next.message, next.type, next.duration);
    }
  };

  const init = () => {
    toastRegion = document.getElementById('toast-region');
    politeAnnouncer = document.getElementById('sr-polite-announcer');

    document.addEventListener(
      'close',
      (event) => {
        if (event.target instanceof HTMLDialogElement) {
          global.setTimeout(flushQueue, 0);
        }
      },
      true,
    );
  };

  TaskFlow.Notifications = {
    init,
    show,
    announce,
  };
})(window);

