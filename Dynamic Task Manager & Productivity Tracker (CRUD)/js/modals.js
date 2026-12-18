'use strict';

(function (global) {
  const TaskFlow = (global.TaskFlow = global.TaskFlow || {});

  let taskModal = null;
  let taskForm = null;
  let taskIdInput = null;
  let titleInput = null;
  let descInput = null;
  let categoryInput = null;
  let dueDateInput = null;
  let taskModalTitle = null;
  let taskModalSubmit = null;

  let confirmModal = null;
  let confirmTitleEl = null;
  let confirmMessageEl = null;
  let confirmPreviewEl = null;
  let confirmAcceptBtn = null;
  let pendingConfirmCallback = null;

  let categoryModal = null;
  let categoryForm = null;
  let categoryNameInput = null;

  let settingsModal = null;

  const interactedFields = new WeakSet();

  /* -------------------- Validation Helpers -------------------- */

  const setFieldError = (inputEl, message) => {
    if (!inputEl) return;
    const errorId = inputEl.dataset.error;
    const errorEl = errorId ? document.getElementById(errorId) : null;

    if (message) {
      inputEl.setAttribute('aria-invalid', 'true');
      if (errorEl) {
        errorEl.textContent = message;
        errorEl.hidden = false;
        const described = (inputEl.getAttribute('aria-describedby') || '')
          .split(/\s+/)
          .filter((id) => id && id !== errorId);
        described.push(errorId);
        inputEl.setAttribute('aria-describedby', described.join(' '));
      }
    } else {
      inputEl.setAttribute('aria-invalid', 'false');
      if (errorEl) {
        errorEl.hidden = true;
        const described = (inputEl.getAttribute('aria-describedby') || '')
          .split(/\s+/)
          .filter((id) => id && id !== errorId);
        if (described.length > 0) {
          inputEl.setAttribute('aria-describedby', described.join(' '));
        } else {
          inputEl.removeAttribute('aria-describedby');
        }
      }
    }
  };

  const validateTitleField = () => {
    const value = titleInput.value.trim();
    if (!value) {
      return 'Task title is required and cannot be blank.';
    }
    if (value.length > 120) {
      return 'Task title must be 120 characters or fewer.';
    }
    return '';
  };

  const validateDueDateField = () => {
    if (dueDateInput.validity && dueDateInput.validity.badInput) {
      return 'Please enter a valid calendar date.';
    }
    const raw = dueDateInput.value.trim();
    if (raw !== '' && !TaskFlow.Dates.isValidCalendarDate(raw)) {
      return 'Please enter a valid calendar date (YYYY-MM-DD).';
    }
    return '';
  };

  const validateCategoryNameField = () => {
    const raw = categoryNameInput.value.trim();
    if (!raw) {
      return 'Category name is required.';
    }
    if (raw.length > 24) {
      return 'Category name must be 24 characters or fewer.';
    }
    const duplicate = TaskFlow.State.getState().categories.some(
      (cat) => cat.name.toLowerCase() === raw.toLowerCase(),
    );
    if (duplicate) {
      return `Category "${raw}" already exists.`;
    }
    return '';
  };

  /* -------------------- Light-Dismiss Fallback -------------------- */

  const attachLightDismissFallback = (dialog) => {
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return;

    const isOutside = (event) => {
      const rect = dialog.getBoundingClientRect();
      return (
        event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom
      );
    };

    let pressedOutside = false;
    dialog.addEventListener('pointerdown', (event) => {
      pressedOutside = isOutside(event);
    });
    dialog.addEventListener('pointerup', (event) => {
      if (pressedOutside && isOutside(event)) {
        dialog.close('backdrop');
      }
      pressedOutside = false;
    });
  };

  /* -------------------- Task Create / Edit Modal -------------------- */

  const resetTaskFormValidation = () => {
    interactedFields.delete(titleInput);
    interactedFields.delete(dueDateInput);
    setFieldError(titleInput, '');
    setFieldError(dueDateInput, '');
  };

  const openCreateModal = () => {
    const state = TaskFlow.State.getState();
    taskForm.reset();
    resetTaskFormValidation();

    taskIdInput.value = '';
    taskModalTitle.textContent = 'Create Task';
    taskModalSubmit.textContent = 'Create Task';

    if (state.categoryFilter !== 'all') {
      categoryInput.value = state.categoryFilter;
    } else if (categoryInput.options.length > 0) {
      categoryInput.value = 'Work';
    }

    dueDateInput.value =
      state.activeView === 'my-day' ? TaskFlow.Dates.getTodayLocalISO() : '';

    const mediumRadio = taskForm.querySelector('input[name="priority"][value="Medium"]');
    if (mediumRadio) mediumRadio.checked = true;

    taskModal.showModal();
    titleInput.focus();
  };

  const openEditModal = (taskId) => {
    const task = TaskFlow.State.getTaskById(taskId);
    if (!task) {
      TaskFlow.Notifications.show('Task could not be found.', 'error');
      return;
    }

    taskForm.reset();
    resetTaskFormValidation();

    taskIdInput.value = task.id;
    titleInput.value = task.title;
    descInput.value = task.description || '';
    dueDateInput.value = task.dueDate || '';

    const hasCat = Array.from(categoryInput.options).some(
      (opt) => opt.value === task.category,
    );
    if (hasCat) {
      categoryInput.value = task.category;
    }

    const priorityRadio = taskForm.querySelector(
      `input[name="priority"][value="${task.priority}"]`,
    );
    if (priorityRadio) priorityRadio.checked = true;

    taskModalTitle.textContent = 'Edit Task';
    taskModalSubmit.textContent = 'Save Changes';

    taskModal.showModal();
    titleInput.focus();
  };

  const handleTaskFormSubmit = (event) => {
    event.preventDefault();

    const titleErr = validateTitleField();
    const dateErr = validateDueDateField();
    setFieldError(titleInput, titleErr);
    setFieldError(dueDateInput, dateErr);

    if (titleErr) {
      titleInput.focus();
      TaskFlow.Notifications.announce(titleErr);
      return;
    }
    if (dateErr) {
      dueDateInput.focus();
      TaskFlow.Notifications.announce(dateErr);
      return;
    }

    const selectedPriority =
      taskForm.querySelector('input[name="priority"]:checked')?.value || 'Medium';

    const payload = {
      title: titleInput.value,
      description: descInput.value,
      category: categoryInput.value,
      priority: selectedPriority,
      dueDate: dueDateInput.value,
    };

    const editingId = taskIdInput.value.trim();
    if (editingId) {
      const result = TaskFlow.State.updateTask(editingId, payload);
      if (!result.ok) {
        if (result.field === 'dueDate') {
          setFieldError(dueDateInput, result.message);
          dueDateInput.focus();
        } else {
          setFieldError(titleInput, result.message);
          titleInput.focus();
        }
        return;
      }
      taskModal.close('submitted');
      if (result.storageResult?.ok !== false) {
        TaskFlow.Notifications.show('Task updated successfully.', 'success');
      }
    } else {
      const result = TaskFlow.State.createTask(payload);
      if (!result.ok) {
        if (result.field === 'dueDate') {
          setFieldError(dueDateInput, result.message);
          dueDateInput.focus();
        } else {
          setFieldError(titleInput, result.message);
          titleInput.focus();
        }
        return;
      }
      taskModal.close('submitted');
      if (result.storageResult?.ok !== false) {
        TaskFlow.Notifications.show('Task created successfully.', 'success');
      }
    }
  };

  /* -------------------- Confirmation Modal -------------------- */

  const openConfirmModal = ({
    title = 'Confirm Action',
    message = 'Are you sure?',
    preview = '',
    confirmLabel = 'Delete',
    onConfirm,
  }) => {
    confirmTitleEl.textContent = title;
    confirmMessageEl.textContent = message;
    confirmAcceptBtn.textContent = confirmLabel;

    if (preview) {
      confirmPreviewEl.textContent = preview;
      confirmPreviewEl.hidden = false;
    } else {
      confirmPreviewEl.textContent = '';
      confirmPreviewEl.hidden = true;
    }

    pendingConfirmCallback = typeof onConfirm === 'function' ? onConfirm : null;
    confirmModal.showModal();
    document.getElementById('confirm-cancel-btn')?.focus();
  };

  const openDeleteTaskModal = (taskId) => {
    const task = TaskFlow.State.getTaskById(taskId);
    if (!task) return;

    openConfirmModal({
      title: 'Delete Task',
      message: 'This action permanently removes the task from your workspace. Do you want to continue?',
      preview: task.title,
      confirmLabel: 'Delete Task',
      onConfirm: () => {
        const res = TaskFlow.State.deleteTask(taskId);
        if (res.ok && res.storageResult?.ok !== false) {
          TaskFlow.Notifications.show('Task deleted.', 'info');
        }
      },
    });
  };

  /* -------------------- Add Category Modal -------------------- */

  const openCategoryModal = () => {
    categoryForm.reset();
    interactedFields.delete(categoryNameInput);
    setFieldError(categoryNameInput, '');
    categoryModal.showModal();
    categoryNameInput.focus();
  };

  const handleCategoryFormSubmit = (event) => {
    event.preventDefault();
    const err = validateCategoryNameField();
    setFieldError(categoryNameInput, err);
    if (err) {
      categoryNameInput.focus();
      TaskFlow.Notifications.announce(err);
      return;
    }

    const color =
      categoryForm.querySelector('input[name="color"]:checked')?.value || 'indigo';
    const result = TaskFlow.State.addCategory(categoryNameInput.value, color);
    if (!result.ok) {
      setFieldError(categoryNameInput, result.message);
      categoryNameInput.focus();
      return;
    }

    categoryModal.close('submitted');
    TaskFlow.Notifications.show(`Category "${result.category.name}" added.`, 'success');
  };

  /* -------------------- Settings Modal -------------------- */

  const renderSettingsCategories = () => {
    const container = document.getElementById('settings-custom-categories');
    if (!container) return;

    const customCats = TaskFlow.State.getState().categories.filter((c) => !c.builtIn);
    if (customCats.length === 0) {
      const emptyNote = document.createElement('p');
      emptyNote.className = 'settings-description';
      emptyNote.textContent = 'No custom categories created yet.';
      container.replaceChildren(emptyNote);
      return;
    }

    const chips = customCats.map((cat) => {
      const chip = document.createElement('span');
      chip.className = 'settings-cat-chip';

      const dot = document.createElement('span');
      dot.className = `category-dot swatch-${cat.color}`;
      dot.setAttribute('aria-hidden', 'true');

      const name = document.createElement('span');
      name.textContent = cat.name;

      const removeBtn = document.createElement('button');
      removeBtn.type = 'button';
      removeBtn.className = 'settings-cat-remove';
      removeBtn.dataset.removeCategory = cat.name;
      removeBtn.setAttribute('aria-label', `Remove custom category ${cat.name}`);
      removeBtn.textContent = '×';

      chip.append(dot, name, removeBtn);
      return chip;
    });

    container.replaceChildren(...chips);
  };

  const openSettingsModal = () => {
    renderSettingsCategories();
    TaskFlow.Theme.setThemePreference(TaskFlow.Theme.readStoredTheme());
    settingsModal.showModal();
  };

  /* -------------------- Initialization & Event Wiring -------------------- */

  const init = () => {
    taskModal = document.getElementById('task-modal');
    taskForm = document.getElementById('task-form');
    taskIdInput = document.getElementById('task-id-input');
    titleInput = document.getElementById('task-title-input');
    descInput = document.getElementById('task-description-input');
    categoryInput = document.getElementById('task-category-input');
    dueDateInput = document.getElementById('task-duedate-input');
    taskModalTitle = document.getElementById('task-modal-title');
    taskModalSubmit = document.getElementById('task-modal-submit');

    confirmModal = document.getElementById('confirm-modal');
    confirmTitleEl = document.getElementById('confirm-modal-title');
    confirmMessageEl = document.getElementById('confirm-modal-message');
    confirmPreviewEl = document.getElementById('confirm-task-preview');
    confirmAcceptBtn = document.getElementById('confirm-accept-btn');

    categoryModal = document.getElementById('category-modal');
    categoryForm = document.getElementById('category-form');
    categoryNameInput = document.getElementById('category-name-input');

    settingsModal = document.getElementById('settings-modal');

    [taskModal, confirmModal, categoryModal, settingsModal].forEach((dialog) => {
      if (!dialog) return;
      attachLightDismissFallback(dialog);
      dialog.addEventListener('close', () => {
        dialog.returnValue = '';
      });
    });

    // Task Modal buttons & validation
    document.getElementById('task-modal-close')?.addEventListener('click', () => {
      taskModal.close('cancel');
    });
    document.getElementById('task-modal-cancel')?.addEventListener('click', () => {
      taskModal.close('cancel');
    });
    taskForm?.addEventListener('submit', handleTaskFormSubmit);

    titleInput?.addEventListener('input', () => {
      interactedFields.add(titleInput);
      if (titleInput.getAttribute('aria-invalid') === 'true') {
        setFieldError(titleInput, validateTitleField());
      }
    });
    titleInput?.addEventListener('blur', () => {
      if (interactedFields.has(titleInput)) {
        setFieldError(titleInput, validateTitleField());
      }
    });

    dueDateInput?.addEventListener('input', () => {
      interactedFields.add(dueDateInput);
      setFieldError(dueDateInput, '');
    });
    dueDateInput?.addEventListener('blur', () => {
      if (interactedFields.has(dueDateInput)) {
        setFieldError(dueDateInput, validateDueDateField());
      }
    });

    taskForm?.querySelectorAll('[data-date-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const preset = btn.dataset.datePreset;
        if (preset === 'today') {
          dueDateInput.value = TaskFlow.Dates.getTodayLocalISO();
        } else if (preset === 'tomorrow') {
          dueDateInput.value = TaskFlow.Dates.addDaysToLocalISO(1);
        } else if (preset === 'next-week') {
          dueDateInput.value = TaskFlow.Dates.addDaysToLocalISO(7);
        } else {
          dueDateInput.value = '';
        }
        setFieldError(dueDateInput, '');
      });
    });

    // Confirm Modal buttons
    document.getElementById('confirm-modal-close')?.addEventListener('click', () => {
      pendingConfirmCallback = null;
      confirmModal.close('cancel');
    });
    document.getElementById('confirm-cancel-btn')?.addEventListener('click', () => {
      pendingConfirmCallback = null;
      confirmModal.close('cancel');
    });
    confirmAcceptBtn?.addEventListener('click', () => {
      const cb = pendingConfirmCallback;
      pendingConfirmCallback = null;
      confirmModal.close('confirm');
      if (cb) cb();
    });
    confirmModal?.addEventListener('cancel', () => {
      pendingConfirmCallback = null;
    });

    // Category Modal buttons & validation
    document.getElementById('category-modal-close')?.addEventListener('click', () => {
      categoryModal.close('cancel');
    });
    document.getElementById('category-modal-cancel')?.addEventListener('click', () => {
      categoryModal.close('cancel');
    });
    categoryForm?.addEventListener('submit', handleCategoryFormSubmit);
    categoryNameInput?.addEventListener('input', () => {
      interactedFields.add(categoryNameInput);
      if (categoryNameInput.getAttribute('aria-invalid') === 'true') {
        setFieldError(categoryNameInput, validateCategoryNameField());
      }
    });
    categoryNameInput?.addEventListener('blur', () => {
      if (interactedFields.has(categoryNameInput)) {
        setFieldError(categoryNameInput, validateCategoryNameField());
      }
    });

    // Settings Modal buttons
    document.getElementById('settings-modal-close')?.addEventListener('click', () => {
      settingsModal.close('done');
    });
    document.getElementById('settings-done-btn')?.addEventListener('click', () => {
      settingsModal.close('done');
    });

    document.getElementById('settings-theme-group')?.addEventListener('click', (event) => {
      const btn = event.target.closest('[data-theme-choice]');
      if (!btn) return;
      TaskFlow.Theme.setThemePreference(btn.dataset.themeChoice);
    });

    document.getElementById('settings-custom-categories')?.addEventListener('click', (event) => {
      const btn = event.target.closest('[data-remove-category]');
      if (!btn) return;
      const catName = btn.dataset.removeCategory;
      if (TaskFlow.State.removeCategory(catName)) {
        renderSettingsCategories();
        TaskFlow.Notifications.show(
          `Category "${catName}" removed; tasks moved to Other.`,
          'info',
        );
      }
    });

    document.getElementById('settings-seed-btn')?.addEventListener('click', () => {
      const added = TaskFlow.State.loadSampleTasks();
      settingsModal.close('seeded');
      TaskFlow.Notifications.show(`Added ${added} sample tasks to your workspace.`, 'success');
    });

    document.getElementById('settings-export-btn')?.addEventListener('click', () => {
      const data = JSON.stringify(TaskFlow.State.getState().tasks, null, 2);
      const blob = new Blob([data], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `taskflow-backup-${TaskFlow.Dates.getTodayLocalISO()}.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      TaskFlow.Notifications.show('Tasks exported as JSON.', 'success');
    });

    document.getElementById('settings-import-input')?.addEventListener('change', async (event) => {
      const file = event.target.files?.[0];
      event.target.value = '';
      if (!file) return;

      try {
        const text = await file.text();
        const parsed = JSON.parse(text);
        const res = TaskFlow.State.importTasks(parsed);
        if (!res.ok) {
          settingsModal.close('error');
          TaskFlow.Notifications.show(`Invalid input: ${res.message}`, 'error');
          return;
        }
        settingsModal.close('imported');
        const note = res.skippedCount > 0 ? ` (${res.skippedCount} malformed skipped)` : '';
        TaskFlow.Notifications.show(`Imported ${res.count} tasks${note}.`, 'success');
      } catch {
        settingsModal.close('error');
        TaskFlow.Notifications.show('Invalid input: Selected file is not valid JSON.', 'error');
      }
    });

    document.getElementById('settings-clear-completed-btn')?.addEventListener('click', () => {
      const count = TaskFlow.State.clearCompletedTasks();
      settingsModal.close('cleared');
      if (count === 0) {
        TaskFlow.Notifications.show('No completed tasks to clear.', 'info');
      } else {
        TaskFlow.Notifications.show(`Cleared ${count} completed ${count === 1 ? 'task' : 'tasks'}.`, 'info');
      }
    });

    document.getElementById('settings-clear-all-btn')?.addEventListener('click', () => {
      settingsModal.close('confirm-clear');
      openConfirmModal({
        title: 'Clear All Tasks',
        message: 'This will permanently delete all tasks stored in your browser. This cannot be undone.',
        confirmLabel: 'Clear Everything',
        onConfirm: () => {
          TaskFlow.State.clearAllTasks();
          TaskFlow.Notifications.show('All tasks cleared from workspace.', 'info');
        },
      });
    });
  };

  TaskFlow.Modals = {
    init,
    openCreateModal,
    openEditModal,
    openDeleteTaskModal,
    openCategoryModal,
    openSettingsModal,
  };
})(window);

