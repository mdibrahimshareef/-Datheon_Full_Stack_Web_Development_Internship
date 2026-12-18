'use strict';

(function (global) {
  const TaskFlow = (global.TaskFlow = global.TaskFlow || {});

  const TASKS_STORAGE_KEY = 'taskflow_tasks_v1';
  const TASKS_BACKUP_KEY = 'taskflow_tasks_corrupted_backup_v1';
  const CATEGORIES_STORAGE_KEY = 'taskflow_categories_v1';

  const VALID_PRIORITIES = new Set(['Low', 'Medium', 'High']);
  const VALID_COLORS = new Set(['indigo', 'teal', 'amber', 'rose', 'emerald', 'violet']);

  const isStorageAvailable = () => {
    try {
      const probeKey = '__taskflow_storage_probe__';
      global.localStorage.setItem(probeKey, '1');
      global.localStorage.removeItem(probeKey);
      return true;
    } catch {
      return false;
    }
  };

  const normalizeISOTimestamp = (value, fallback) => {
    if (typeof value === 'string' && value.trim()) {
      const dt = new Date(value);
      if (!Number.isNaN(dt.getTime())) return dt.toISOString();
    }
    return fallback;
  };

  /**
   * Validates and sanitizes an array of candidate task objects loaded from storage or JSON import.
   * Rejects malformed entries without discarding valid ones.
   */
  const validateStoredTasks = (rawItems) => {
    if (!Array.isArray(rawItems)) {
      return { validTasks: [], skippedCount: 0, isValidContainer: false };
    }

    const nowISO = new Date().toISOString();
    const seenIds = new Set();
    const validTasks = [];
    let skippedCount = 0;

    rawItems.forEach((item, index) => {
      if (!item || typeof item !== 'object' || Array.isArray(item)) {
        skippedCount += 1;
        return;
      }

      const rawTitle = typeof item.title === 'string' ? item.title.trim() : '';
      if (!rawTitle) {
        skippedCount += 1;
        return;
      }

      let id = typeof item.id === 'string' ? item.id.trim() : '';
      if (!id || seenIds.has(id)) {
        id = `tf_recovered_${index}_${Date.now().toString(36)}`;
      }
      seenIds.add(id);

      const description = typeof item.description === 'string' ? item.description.trim() : '';
      const category =
        typeof item.category === 'string' && item.category.trim()
          ? item.category.trim().slice(0, 24)
          : 'Other';
      const priority = VALID_PRIORITIES.has(item.priority) ? item.priority : 'Medium';

      let dueDate = '';
      if (typeof item.dueDate === 'string' && item.dueDate.trim()) {
        if (TaskFlow.Dates.isValidCalendarDate(item.dueDate.trim())) {
          dueDate = item.dueDate.trim();
        }
      }

      const completed = Boolean(item.completed);
      const createdAt = normalizeISOTimestamp(item.createdAt, nowISO);
      const updatedAt = normalizeISOTimestamp(item.updatedAt, createdAt);
      const completedAt = completed
        ? normalizeISOTimestamp(item.completedAt, updatedAt)
        : null;
      const order =
        typeof item.order === 'number' && Number.isFinite(item.order) && item.order >= 0
          ? item.order
          : validTasks.length + 1;

      validTasks.push({
        id,
        title: rawTitle.slice(0, 120),
        description: description.slice(0, 1000),
        category,
        priority,
        dueDate,
        completed,
        createdAt,
        updatedAt,
        completedAt,
        order,
      });
    });

    validTasks.sort((a, b) => a.order - b.order);
    return { validTasks, skippedCount, isValidContainer: true };
  };

  /**
   * Persists the task array to localStorage safely.
   * Returns { ok: true } or { ok: false, error }.
   */
  const saveToLocalStorage = (tasks) => {
    try {
      const serialized = JSON.stringify(tasks);
      global.localStorage.setItem(TASKS_STORAGE_KEY, serialized);
      return { ok: true };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Unable to save tasks to browser storage.',
      };
    }
  };

  /**
   * Loads and validates tasks from localStorage.
   * Preserves raw corrupted payloads under a backup key instead of silently erasing data.
   */
  const loadFromLocalStorage = () => {
    if (!isStorageAvailable()) {
      return {
        status: 'unavailable',
        tasks: [],
        skippedCount: 0,
        message: 'Browser localStorage is unavailable. Changes will stay in memory for this session.',
      };
    }

    let raw;
    try {
      raw = global.localStorage.getItem(TASKS_STORAGE_KEY);
    } catch (err) {
      return {
        status: 'error',
        tasks: [],
        skippedCount: 0,
        message: err instanceof Error ? err.message : 'Could not read stored tasks.',
      };
    }

    if (raw === null) {
      return { status: 'empty', tasks: [], skippedCount: 0 };
    }

    try {
      const parsed = JSON.parse(raw);
      const { validTasks, skippedCount, isValidContainer } = validateStoredTasks(parsed);

      if (!isValidContainer) {
        preserveCorruptedBackup(raw);
        return {
          status: 'corrupted',
          tasks: [],
          skippedCount: 0,
          message: 'Stored task data was not an array. A raw backup was saved before recovering.',
        };
      }

      return {
        status: skippedCount > 0 ? 'partial' : 'ok',
        tasks: validTasks,
        skippedCount,
        message:
          skippedCount > 0
            ? `${skippedCount} malformed task record(s) were skipped during recovery.`
            : '',
      };
    } catch {
      preserveCorruptedBackup(raw);
      return {
        status: 'corrupted',
        tasks: [],
        skippedCount: 0,
        message:
          'Corrupted JSON detected in localStorage. Original data was preserved in a backup key so nothing was silently wiped.',
      };
    }
  };

  const preserveCorruptedBackup = (rawPayload) => {
    try {
      global.localStorage.setItem(TASKS_BACKUP_KEY, rawPayload);
    } catch {
      /* Ignore backup error if quota is full */
    }
  };

  const clearLocalStorage = () => {
    try {
      global.localStorage.removeItem(TASKS_STORAGE_KEY);
      global.localStorage.removeItem(TASKS_BACKUP_KEY);
      return { ok: true };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Unable to clear browser storage.',
      };
    }
  };

  const saveCategoriesToStorage = (categories) => {
    try {
      const customOnly = categories.filter((cat) => !cat.builtIn);
      global.localStorage.setItem(CATEGORIES_STORAGE_KEY, JSON.stringify(customOnly));
      return { ok: true };
    } catch {
      return { ok: false };
    }
  };

  const loadCategoriesFromStorage = (defaultCategories) => {
    if (!isStorageAvailable()) return defaultCategories.slice();
    try {
      const raw = global.localStorage.getItem(CATEGORIES_STORAGE_KEY);
      if (!raw) return defaultCategories.slice();
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return defaultCategories.slice();

      const merged = defaultCategories.slice();
      const seenNames = new Set(merged.map((c) => c.name.toLowerCase()));

      parsed.forEach((cat) => {
        if (!cat || typeof cat !== 'object') return;
        const name = typeof cat.name === 'string' ? cat.name.trim().slice(0, 24) : '';
        if (!name || seenNames.has(name.toLowerCase())) return;
        seenNames.add(name.toLowerCase());
        merged.push({
          id: typeof cat.id === 'string' && cat.id ? cat.id : `cat_${name.toLowerCase()}`,
          name,
          color: VALID_COLORS.has(cat.color) ? cat.color : 'indigo',
          builtIn: false,
        });
      });

      return merged;
    } catch {
      return defaultCategories.slice();
    }
  };

  TaskFlow.Storage = {
    TASKS_STORAGE_KEY,
    saveToLocalStorage,
    loadFromLocalStorage,
    clearLocalStorage,
    validateStoredTasks,
    saveCategoriesToStorage,
    loadCategoriesFromStorage,
  };
})(window);

