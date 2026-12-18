'use strict';

(function (global) {
  const TaskFlow = (global.TaskFlow = global.TaskFlow || {});

  const supportsMoveBefore =
    typeof Element !== 'undefined' && Object.hasOwn(Element.prototype, 'moveBefore');

  const prefersReducedMotion = () =>
    global.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let listEl = null;
  let activeDrag = null;
  let keyboardGrab = null;
  let announceTimer = null;

  const moveDomNodeBefore = (container, node, referenceNode) => {
    if (supportsMoveBefore) {
      container.moveBefore(node, referenceNode || null);
    } else if (referenceNode) {
      referenceNode.before(node);
    } else {
      container.append(node);
    }
  };

  const announceLive = (message) => {
    const announcer = document.getElementById('sr-polite-announcer');
    if (!announcer) return;
    global.clearTimeout(announceTimer);
    announcer.textContent = '';
    announceTimer = global.setTimeout(() => {
      announcer.textContent = message;
    }, 120);
  };

  const getCardItems = () =>
    listEl ? Array.from(listEl.querySelectorAll('.task-card')) : [];

  const captureRects = (items) => {
    const rects = new Map();
    items.forEach((item) => {
      rects.set(item, item.getBoundingClientRect());
    });
    return rects;
  };

  const animateFLIP = (items, beforeRects) => {
    if (prefersReducedMotion()) return;

    items.forEach((item) => {
      const before = beforeRects.get(item);
      if (!before) return;
      const after = item.getBoundingClientRect();
      const dx = before.left - after.left;
      const dy = before.top - after.top;
      if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) return;

      item.animate(
        [
          { translate: `${dx}px ${dy}px` },
          { translate: '0px 0px' },
        ],
        {
          duration: 200,
          easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)',
        },
      );
    });
  };

  /* -------------------- Pointer Drag-and-Drop -------------------- */

  const findReferenceNodeForPointer = (clientY, draggedItem) => {
    const siblings = getCardItems();
    const clampedY = clientY;

    for (const sibling of siblings) {
      if (sibling === draggedItem) continue;
      const rect = sibling.getBoundingClientRect();
      const midY = rect.top + rect.height / 2;
      if (clampedY < midY) {
        return sibling;
      }
    }
    return null;
  };

  const updateDropMarker = (referenceNode, draggedItem) => {
    if (!listEl) return;

    if (referenceNode === draggedItem || referenceNode === draggedItem.nextElementSibling) {
      clearDropMarker();
      return;
    }

    const siblings = getCardItems().filter((el) => el !== draggedItem);
    if (siblings.length === 0) {
      clearDropMarker();
      return;
    }

    let markerY;
    let referenceRect;

    if (referenceNode) {
      referenceRect = referenceNode.getBoundingClientRect();
      const prev = referenceNode.previousElementSibling === draggedItem
        ? draggedItem.previousElementSibling
        : referenceNode.previousElementSibling;
      if (prev) {
        const prevRect = prev.getBoundingClientRect();
        markerY = (prevRect.bottom + referenceRect.top) / 2 - 1.5;
      } else {
        markerY = referenceRect.top - 7;
      }
    } else {
      const last = siblings[siblings.length - 1];
      referenceRect = last.getBoundingClientRect();
      markerY = referenceRect.bottom + 5;
    }

    listEl.setAttribute('data-drop', 'true');
    listEl.style.setProperty('--drop-x', `${Math.round(referenceRect.left + 8)}px`);
    listEl.style.setProperty('--drop-y', `${Math.round(markerY)}px`);
    listEl.style.setProperty('--drop-w', `${Math.round(referenceRect.width - 16)}px`);
    listEl.style.setProperty('--drop-h', '3px');
  };

  const clearDropMarker = () => {
    if (!listEl) return;
    listEl.removeAttribute('data-drop');
    listEl.style.removeProperty('--drop-x');
    listEl.style.removeProperty('--drop-y');
    listEl.style.removeProperty('--drop-w');
    listEl.style.removeProperty('--drop-h');
  };

  const runAutoScrollLoop = () => {
    if (!activeDrag) return;
    const edgeThreshold = 72;
    const vh = global.innerHeight;
    const pointerY = activeDrag.lastClientY;

    let scrollDelta = 0;
    if (pointerY < edgeThreshold) {
      scrollDelta = -Math.min(18, Math.ceil(((edgeThreshold - pointerY) / edgeThreshold) * 16));
    } else if (pointerY > vh - edgeThreshold) {
      scrollDelta = Math.min(18, Math.ceil(((pointerY - (vh - edgeThreshold)) / edgeThreshold) * 16));
    }

    if (scrollDelta !== 0) {
      global.scrollBy(0, scrollDelta);
      updateDraggedVisualPosition();
    }

    activeDrag.rafId = global.requestAnimationFrame(runAutoScrollLoop);
  };

  const updateDraggedVisualPosition = () => {
    if (!activeDrag) return;
    const { item, startY, startScrollY, lastClientY } = activeDrag;
    const dy = lastClientY - startY + (global.scrollY - startScrollY);
    item.style.translate = `0px ${dy}px`;

    const refNode = findReferenceNodeForPointer(lastClientY, item);
    activeDrag.dropBefore = refNode;
    updateDropMarker(refNode, item);
  };

  const cleanupPointerDrag = (commit) => {
    if (!activeDrag) return;
    const { item, handle, pointerId, dropBefore, rafId } = activeDrag;
    global.cancelAnimationFrame(rafId);

    document.documentElement.classList.remove('is-dragging-task');
    clearDropMarker();

    if (handle.hasPointerCapture && handle.hasPointerCapture(pointerId)) {
      try {
        handle.releasePointerCapture(pointerId);
      } catch {
        /* Ignore */
      }
    }

    const willMove =
      commit && dropBefore !== item && dropBefore !== item.nextElementSibling;

    if (willMove) {
      const items = getCardItems();
      const beforeRects = captureRects(items);
      const releasedRect = item.getBoundingClientRect();

      item.style.translate = '';
      moveDomNodeBefore(listEl, item, dropBefore);

      if (!prefersReducedMotion()) {
        const finalRect = item.getBoundingClientRect();
        const anim = item.animate(
          [
            {
              translate: `${releasedRect.left - finalRect.left}px ${releasedRect.top - finalRect.top}px`,
            },
            { translate: '0px 0px' },
          ],
          {
            duration: 220,
            easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)',
          },
        );
        anim.addEventListener('finish', () => {
          if (activeDrag?.item !== item) {
            item.classList.remove('is-dragging');
          }
        });
      } else {
        item.classList.remove('is-dragging');
      }

      animateFLIP(
        items.filter((el) => el !== item),
        beforeRects,
      );

      const orderedIds = getCardItems().map((el) => el.dataset.taskId);
      activeDrag = null;
      TaskFlow.State.reorderVisibleTasks(orderedIds);
      TaskFlow.Notifications.show('Task order updated', 'info', 2500);
    } else {
      if (!prefersReducedMotion() && item.style.translate) {
        const currentRect = item.getBoundingClientRect();
        item.style.translate = '';
        const originRect = item.getBoundingClientRect();
        item.animate(
          [
            { translate: `${currentRect.left - originRect.left}px ${currentRect.top - originRect.top}px` },
            { translate: '0px 0px' },
          ],
          { duration: 180, easing: 'ease-out' },
        );
      } else {
        item.style.translate = '';
      }
      item.classList.remove('is-dragging');
      activeDrag = null;
    }
  };

  const onPointerDown = (event) => {
    if (event.button !== 0) return;
    const handle = event.target.closest('.task-drag-handle');
    if (!handle || handle.disabled || !listEl.contains(handle)) return;
    if (TaskFlow.State.getState().sortBy !== 'manual') return;

    const item = handle.closest('.task-card');
    if (!item || getCardItems().length < 2) return;

    if (keyboardGrab) {
      cancelKeyboardGrab();
    }

    event.preventDefault();
    item.getAnimations().forEach((anim) => anim.finish());

    activeDrag = {
      item,
      handle,
      pointerId: event.pointerId,
      startY: event.clientY,
      lastClientY: event.clientY,
      startScrollY: global.scrollY,
      dropBefore: item.nextElementSibling,
      rafId: null,
    };

    try {
      handle.setPointerCapture(event.pointerId);
    } catch {
      /* Continue with document listeners */
    }

    item.classList.add('is-dragging');
    document.documentElement.classList.add('is-dragging-task');
    activeDrag.rafId = global.requestAnimationFrame(runAutoScrollLoop);
  };

  const onPointerMove = (event) => {
    if (!activeDrag || event.pointerId !== activeDrag.pointerId) return;
    activeDrag.lastClientY = event.clientY;
    updateDraggedVisualPosition();
  };

  const onPointerUp = (event) => {
    if (!activeDrag || event.pointerId !== activeDrag.pointerId) return;
    cleanupPointerDrag(true);
  };

  const onPointerCancel = (event) => {
    if (!activeDrag || event.pointerId !== activeDrag.pointerId) return;
    cleanupPointerDrag(false);
  };

  /* -------------------- Keyboard Grab-Move-Drop -------------------- */

  const updateKeyboardHint = (item, grabbed) => {
    const hint = item.querySelector('.task-keyboard-hint');
    if (!hint) return;
    hint.textContent = grabbed
      ? 'Arrows to move · Space to drop · Esc to cancel'
      : 'Space to reorder';
  };

  const cancelKeyboardGrab = () => {
    if (!keyboardGrab) return;
    const { item, handle, originalNextSibling, initialIds } = keyboardGrab;
    keyboardGrab = null;

    item.classList.remove('is-keyboard-grabbed');
    handle.setAttribute('aria-pressed', 'false');
    updateKeyboardHint(item, false);

    const currentIds = getCardItems().map((el) => el.dataset.taskId);
    if (currentIds.join(',') !== initialIds.join(',')) {
      const items = getCardItems();
      const beforeRects = captureRects(items);
      const ref =
        originalNextSibling && originalNextSibling.isConnected ? originalNextSibling : null;
      moveDomNodeBefore(listEl, item, ref);
      animateFLIP(items, beforeRects);
      handle.focus({ preventScroll: true });
    }
    announceLive('Reordering cancelled.');
  };

  const dropKeyboardGrab = () => {
    if (!keyboardGrab) return;
    const { item, handle, initialIds } = keyboardGrab;
    keyboardGrab = null;

    item.classList.remove('is-keyboard-grabbed');
    handle.setAttribute('aria-pressed', 'false');
    updateKeyboardHint(item, false);

    const orderedIds = getCardItems().map((el) => el.dataset.taskId);
    if (orderedIds.join(',') !== initialIds.join(',')) {
      TaskFlow.State.reorderVisibleTasks(orderedIds);
      const pos = orderedIds.indexOf(item.dataset.taskId) + 1;
      announceLive(`Dropped task at position ${pos} of ${orderedIds.length}.`);
      TaskFlow.Notifications.show('Task order updated', 'info', 2500);
      global.requestAnimationFrame(() => {
        const refreshedHandle = listEl.querySelector(
          `.task-card[data-task-id="${CSS.escape(item.dataset.taskId)}"] .task-drag-handle`,
        );
        refreshedHandle?.focus({ preventScroll: true });
      });
    } else {
      announceLive('Task dropped in original position.');
    }
  };

  const onHandleKeyDown = (event) => {
    const handle = event.target.closest('.task-drag-handle');
    if (!handle || handle.disabled || !listEl.contains(handle)) return;
    if (TaskFlow.State.getState().sortBy !== 'manual') return;

    const item = handle.closest('.task-card');
    if (!item) return;

    if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault();
      if (keyboardGrab && keyboardGrab.handle === handle) {
        dropKeyboardGrab();
      } else {
        if (keyboardGrab) cancelKeyboardGrab();
        const items = getCardItems();
        if (items.length < 2) return;
        keyboardGrab = {
          item,
          handle,
          originalNextSibling: item.nextElementSibling,
          initialIds: items.map((el) => el.dataset.taskId),
          isMoving: false,
        };
        item.classList.add('is-keyboard-grabbed');
        handle.setAttribute('aria-pressed', 'true');
        updateKeyboardHint(item, true);
        const pos = items.indexOf(item) + 1;
        announceLive(
          `Grabbed task at position ${pos} of ${items.length}. Use Up and Down arrow keys to move, Space or Enter to drop, Escape to cancel.`,
        );
      }
      return;
    }

    if (!keyboardGrab || keyboardGrab.handle !== handle) return;

    if (event.key === 'Escape') {
      event.preventDefault();
      cancelKeyboardGrab();
      return;
    }

    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault();
      const items = getCardItems();
      const currentIdx = items.indexOf(item);
      const targetIdx = event.key === 'ArrowUp' ? currentIdx - 1 : currentIdx + 1;
      if (targetIdx < 0 || targetIdx >= items.length) {
        announceLive(
          event.key === 'ArrowUp' ? 'Already at the top of the list.' : 'Already at the bottom of the list.',
        );
        return;
      }

      const beforeRects = captureRects(items);
      const referenceNode =
        event.key === 'ArrowUp' ? items[targetIdx] : items[targetIdx].nextElementSibling;

      keyboardGrab.isMoving = true;
      moveDomNodeBefore(listEl, item, referenceNode);
      if (document.activeElement !== handle) {
        handle.focus({ preventScroll: true });
      }
      keyboardGrab.isMoving = false;

      item.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      animateFLIP(getCardItems(), beforeRects);
      announceLive(`Moved to position ${targetIdx + 1} of ${items.length}.`);
    }
  };

  const onDocumentKeyDown = (event) => {
    if (event.key === 'Escape' && activeDrag) {
      event.preventDefault();
      cleanupPointerDrag(false);
      announceLive('Drag reordering cancelled.');
    }
  };

  const init = () => {
    listEl = document.getElementById('task-list');
    if (!listEl) return;

    listEl.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('pointermove', onPointerMove);
    document.addEventListener('pointerup', onPointerUp);
    document.addEventListener('pointercancel', onPointerCancel);
    listEl.addEventListener('keydown', onHandleKeyDown);
    listEl.addEventListener('focusout', (event) => {
      if (keyboardGrab && !keyboardGrab.isMoving && event.target === keyboardGrab.handle) {
        dropKeyboardGrab();
      }
    });
    document.addEventListener('keydown', onDocumentKeyDown);
  };

  TaskFlow.DragDrop = {
    init,
  };
})(window);
