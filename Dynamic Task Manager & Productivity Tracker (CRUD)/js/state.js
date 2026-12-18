'use strict';

(function (global) {
  const TaskFlow = (global.TaskFlow = global.TaskFlow || {});

  const DEFAULT_CATEGORIES = [
    { id: 'cat_work', name: 'Work', color: 'indigo', builtIn: true },
    { id: 'cat_personal', name: 'Personal', color: 'teal', builtIn: true },
    { id: 'cat_study', name: 'Study', color: 'violet', builtIn: true },
    { id: 'cat_health', name: 'Health', color: 'emerald', builtIn: true },
    { id: 'cat_other', name: 'Other', color: 'amber', builtIn: true },
  ];

  const PRIORITY_WEIGHT = {
    High: 3,
    Medium: 2,
    Low: 1,
  };

  const VALID_PRIORITIES = new Set(['Low', 'Medium', 'High']);
  const VALID_VIEWS = new Set(['dashboard', 'all', 'my-day', 'upcoming', 'completed']);
  const VALID_STATUSES = new Set(['all', 'active', 'completed']);

  const state = {
    tasks: [],
    categories: DEFAULT_CATEGORIES.slice(),
    activeView: 'dashboard',
    statusFilter: 'all',
    categoryFilter: 'all',
    searchQuery: '',
    sortBy: 'manual',
    recentlyCompletedId: null,
  };

  const listeners = new Set();

  const subscribe = (listener) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  };

  const emitChange = (meta = {}) => {
    listeners.forEach((fn) => fn(state, meta));
  };

  const generateTaskId = () => {
    if (global.crypto && typeof global.crypto.randomUUID === 'function') {
      return global.crypto.randomUUID();
    }
    return `tf_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`;
  };

  const getNextOrder = () => {
    if (state.tasks.length === 0) return 1;
    return state.tasks.reduce((max, t) => Math.max(max, t.order || 0), 0) + 1;
  };

  const persistTasks = () => {
    const result = TaskFlow.Storage.saveToLocalStorage(state.tasks);
    if (!result.ok) {
      TaskFlow.Notifications?.show(
        'Storage error: Unable to persist changes to localStorage.',
        'error',
      );
    }
    return result;
  };

  /**
   * Ensures custom categories referenced by restored/imported tasks exist in state.categories.
   */
  const syncMissingCategoriesFromTasks = (tasks) => {
    const known = new Set(state.categories.map((c) => c.name.toLowerCase()));
    let added = false;
    const palette = ['indigo', 'teal', 'violet', 'emerald', 'amber', 'rose'];
    tasks.forEach((task, idx) => {
      const name = task.category?.trim();
      if (name && !known.has(name.toLowerCase())) {
        known.add(name.toLowerCase());
        state.categories.push({
          id: `cat_${Date.now().toString(36)}_${idx}`,
          name: name.slice(0, 24),
          color: palette[state.categories.length % palette.length],
          builtIn: false,
        });
        added = true;
      }
    });
    if (added) {
      TaskFlow.Storage.saveCategoriesToStorage(state.categories);
    }
  };

  const initializeState = () => {
    state.categories = TaskFlow.Storage.loadCategoriesFromStorage(DEFAULT_CATEGORIES);
    const loaded = TaskFlow.Storage.loadFromLocalStorage();
    state.tasks = loaded.tasks;
    syncMissingCategoriesFromTasks(state.tasks);
    emitChange({ type: 'init', storageResult: loaded });
    return loaded;
  };

  const validateTaskPayload = ({ title, description, category, priority, dueDate }) => {
    const cleanTitle = typeof title === 'string' ? title.trim() : '';
    if (!cleanTitle) {
      return { ok: false, field: 'title', message: 'Task title is required and cannot be blank.' };
    }
    if (cleanTitle.length > 120) {
      return { ok: false, field: 'title', message: 'Task title must be 120 characters or fewer.' };
    }

    const cleanDueDate = typeof dueDate === 'string' ? dueDate.trim() : '';
    if (cleanDueDate !== '' && !TaskFlow.Dates.isValidCalendarDate(cleanDueDate)) {
      return { ok: false, field: 'dueDate', message: 'Please enter a valid calendar date.' };
    }

    const cleanCategory =
      typeof category === 'string' && category.trim() ? category.trim() : 'Other';
    const cleanPriority = VALID_PRIORITIES.has(priority) ? priority : 'Medium';
    const cleanDescription = typeof description === 'string' ? description.trim().slice(0, 1000) : '';

    return {
      ok: true,
      data: {
        title: cleanTitle,
        description: cleanDescription,
        category: cleanCategory,
        priority: cleanPriority,
        dueDate: cleanDueDate,
      },
    };
  };

  /* -------------------- CRUD Operations -------------------- */

  const createTask = (payload) => {
    const validated = validateTaskPayload(payload);
    if (!validated.ok) return validated;

    const nowISO = new Date().toISOString();
    const newTask = {
      id: generateTaskId(),
      ...validated.data,
      completed: false,
      createdAt: nowISO,
      updatedAt: nowISO,
      completedAt: null,
      order: getNextOrder(),
    };

    state.tasks = [...state.tasks, newTask];
    const storageResult = persistTasks();
    emitChange({ type: 'create', task: newTask });
    return { ok: true, task: newTask, storageResult };
  };

  const updateTask = (id, payload) => {
    const index = state.tasks.findIndex((t) => t.id === id);
    if (index === -1) {
      return { ok: false, message: 'Task could not be found.' };
    }

    const validated = validateTaskPayload(payload);
    if (!validated.ok) return validated;

    const existing = state.tasks[index];
    const updatedTask = {
      ...existing,
      ...validated.data,
      id: existing.id,
      createdAt: existing.createdAt,
      completed: existing.completed,
      completedAt: existing.completedAt,
      order: existing.order,
      updatedAt: new Date().toISOString(),
    };

    state.tasks = state.tasks.with
      ? state.tasks.with(index, updatedTask)
      : state.tasks.map((t, i) => (i === index ? updatedTask : t));

    const storageResult = persistTasks();
    emitChange({ type: 'update', task: updatedTask });
    return { ok: true, task: updatedTask, storageResult };
  };

  const toggleTaskCompletion = (id) => {
    const index = state.tasks.findIndex((t) => t.id === id);
    if (index === -1) return { ok: false };

    const existing = state.tasks[index];
    const nextCompleted = !existing.completed;
    const nowISO = new Date().toISOString();

    const updatedTask = {
      ...existing,
      completed: nextCompleted,
      completedAt: nextCompleted ? nowISO : null,
      updatedAt: nowISO,
    };

    state.tasks = state.tasks.with
      ? state.tasks.with(index, updatedTask)
      : state.tasks.map((t, i) => (i === index ? updatedTask : t));

    state.recentlyCompletedId = nextCompleted ? id : null;
    const storageResult = persistTasks();
    emitChange({ type: 'toggle', task: updatedTask });
    return { ok: true, task: updatedTask, storageResult };
  };

  const deleteTask = (id) => {
    const target = state.tasks.find((t) => t.id === id);
    if (!target) return { ok: false };

    state.tasks = state.tasks
      .filter((t) => t.id !== id)
      .map((t, idx) => ({ ...t, order: idx + 1 }));

    const storageResult = persistTasks();
    emitChange({ type: 'delete', task: target });
    return { ok: true, task: target, storageResult };
  };

  /**
   * Reorders tasks based on the visible IDs list while preserving hidden tasks' slots
   * when a filter is active under Custom Order. Never runs if sortBy !== 'manual'.
   */
  const reorderVisibleTasks = (orderedVisibleIds) => {
    if (state.sortBy !== 'manual') return false;
    if (!Array.isArray(orderedVisibleIds) || orderedVisibleIds.length < 2) return false;

    const visibleSet = new Set(orderedVisibleIds);
    const taskById = new Map(state.tasks.map((t) => [t.id, t]));
    const slotIndices = [];

    state.tasks.forEach((task, idx) => {
      if (visibleSet.has(task.id)) {
        slotIndices.push(idx);
      }
    });

    if (slotIndices.length !== orderedVisibleIds.length) return false;

    const nextTasks = state.tasks.slice();
    slotIndices.forEach((slotIdx, i) => {
      const movedTask = taskById.get(orderedVisibleIds[i]);
      if (movedTask) {
        nextTasks[slotIdx] = movedTask;
      }
    });

    state.tasks = nextTasks.map((task, idx) => ({
      ...task,
      order: idx + 1,
    }));

    persistTasks();
    emitChange({ type: 'reorder' });
    return true;
  };

  /* -------------------- Categories -------------------- */

  const addCategory = (rawName, color = 'indigo') => {
    const name = typeof rawName === 'string' ? rawName.trim() : '';
    if (!name) {
      return { ok: false, message: 'Category name cannot be empty.' };
    }
    if (name.length > 24) {
      return { ok: false, message: 'Category name must be 24 characters or fewer.' };
    }
    const duplicate = state.categories.some(
      (cat) => cat.name.toLowerCase() === name.toLowerCase(),
    );
    if (duplicate) {
      return { ok: false, message: `Category "${name}" already exists.` };
    }

    const newCategory = {
      id: `cat_${Date.now().toString(36)}`,
      name,
      color,
      builtIn: false,
    };

    state.categories = [...state.categories, newCategory];
    TaskFlow.Storage.saveCategoriesToStorage(state.categories);
    emitChange({ type: 'category-add', category: newCategory });
    return { ok: true, category: newCategory };
  };

  const removeCategory = (name) => {
    const target = state.categories.find((c) => c.name === name);
    if (!target || target.builtIn) return false;

    state.categories = state.categories.filter((c) => c.name !== name);
    TaskFlow.Storage.saveCategoriesToStorage(state.categories);

    let reassigned = false;
    state.tasks = state.tasks.map((task) => {
      if (task.category === name) {
        reassigned = true;
        return { ...task, category: 'Other', updatedAt: new Date().toISOString() };
      }
      return task;
    });

    if (state.categoryFilter === name) {
      state.categoryFilter = 'all';
    }
    if (reassigned) {
      persistTasks();
    }

    emitChange({ type: 'category-remove', name });
    return true;
  };

  const getCategoryColor = (name) => {
    const found = state.categories.find(
      (cat) => cat.name.toLowerCase() === String(name || '').toLowerCase(),
    );
    return found ? found.color : 'amber';
  };

  /* -------------------- View, Filter & Sort Controls -------------------- */

  const setActiveView = (view, options = {}) => {
    if (!VALID_VIEWS.has(view)) return;
    state.activeView = view;

    if (!options.preserveCategory) {
      state.categoryFilter = 'all';
    }

    if (view === 'completed') {
      state.statusFilter = 'completed';
    } else if (options.statusFilter && VALID_STATUSES.has(options.statusFilter)) {
      state.statusFilter = options.statusFilter;
    } else {
      state.statusFilter = 'all';
    }

    emitChange({ type: 'view' });
  };

  const setCategoryFilter = (categoryName, options = {}) => {
    state.categoryFilter = categoryName || 'all';
    if (options.fromSidebar) {
      state.activeView = 'all';
    }
    emitChange({ type: 'filter' });
  };

  const setStatusFilter = (status) => {
    if (!VALID_STATUSES.has(status)) return;
    if (state.activeView === 'completed' && status !== 'completed') {
      state.activeView = 'all';
    } else if (state.activeView === 'upcoming' && status === 'completed') {
      state.activeView = 'completed';
    }
    state.statusFilter = status;
    emitChange({ type: 'filter' });
  };

  const setSearchQuery = (query) => {
    state.searchQuery = typeof query === 'string' ? query : '';
    emitChange({ type: 'search' });
  };

  const setSortBy = (sortBy) => {
    state.sortBy = sortBy || 'manual';
    emitChange({ type: 'sort' });
  };

  const resetFilters = () => {
    state.categoryFilter = 'all';
    state.searchQuery = '';
    state.statusFilter = state.activeView === 'completed' ? 'completed' : 'all';
    state.sortBy = 'manual';
    emitChange({ type: 'reset-filters' });
  };

  /* -------------------- Workspace Utilities -------------------- */

  const clearCompletedTasks = () => {
    const completedCount = state.tasks.filter((t) => t.completed).length;
    if (completedCount === 0) return 0;

    state.tasks = state.tasks
      .filter((t) => !t.completed)
      .map((t, idx) => ({ ...t, order: idx + 1 }));
    persistTasks();
    emitChange({ type: 'clear-completed', count: completedCount });
    return completedCount;
  };

  const clearAllTasks = () => {
    state.tasks = [];
    TaskFlow.Storage.clearLocalStorage();
    emitChange({ type: 'clear-all' });
  };

  const importTasks = (rawArray) => {
    const { validTasks, skippedCount, isValidContainer } =
      TaskFlow.Storage.validateStoredTasks(rawArray);
    if (!isValidContainer) {
      return { ok: false, message: 'Invalid JSON format: expected an array of tasks.' };
    }
    state.tasks = validTasks.map((t, idx) => ({ ...t, order: idx + 1 }));
    syncMissingCategoriesFromTasks(state.tasks);
    persistTasks();
    emitChange({ type: 'import', count: state.tasks.length, skippedCount });
    return { ok: true, count: state.tasks.length, skippedCount };
  };

  const loadSampleTasks = () => {
    const today = TaskFlow.Dates.getTodayLocalISO();
    const yesterday = TaskFlow.Dates.addDaysToLocalISO(-1, today);
    const tomorrow = TaskFlow.Dates.addDaysToLocalISO(1, today);
    const inThreeDays = TaskFlow.Dates.addDaysToLocalISO(3, today);
    const nowISO = new Date().toISOString();

    const samples = [
      {
        id: generateTaskId(),
        title: 'Finalize Q4 product roadmap presentation',
        description: 'Align milestone timelines with engineering and design leads before Friday sync.',
        category: 'Work',
        priority: 'High',
        dueDate: today,
        completed: false,
        createdAt: nowISO,
        updatedAt: nowISO,
        completedAt: null,
        order: 1,
      },
      {
        id: generateTaskId(),
        title: 'Submit sprint retrospective notes',
        description: 'Document key action items and blockers from this week.',
        category: 'Work',
        priority: 'Medium',
        dueDate: yesterday,
        completed: false,
        createdAt: nowISO,
        updatedAt: nowISO,
        completedAt: null,
        order: 2,
      },
      {
        id: generateTaskId(),
        title: 'Complete JavaScript async patterns study module',
        description: 'Review Promise combinators and AbortSignal cancellation examples.',
        category: 'Study',
        priority: 'High',
        dueDate: tomorrow,
        completed: false,
        createdAt: nowISO,
        updatedAt: nowISO,
        completedAt: null,
        order: 3,
      },
      {
        id: generateTaskId(),
        title: 'Evening 5km recovery run',
        description: 'Keep heart rate in zone 2 and stretch afterward.',
        category: 'Health',
        priority: 'Low',
        dueDate: today,
        completed: true,
        createdAt: nowISO,
        updatedAt: nowISO,
        completedAt: nowISO,
        order: 4,
      },
      {
        id: generateTaskId(),
        title: 'Plan weekend grocery & meal prep list',
        description: 'Include fresh vegetables, oats, and coffee beans.',
        category: 'Personal',
        priority: 'Medium',
        dueDate: inThreeDays,
        completed: false,
        createdAt: nowISO,
        updatedAt: nowISO,
        completedAt: null,
        order: 5,
      },
    ];

    const startOrder = getNextOrder();
    const appended = samples.map((item, idx) => ({ ...item, order: startOrder + idx }));
    state.tasks = [...state.tasks, ...appended];
    persistTasks();
    emitChange({ type: 'seed' });
    return appended.length;
  };

  /* -------------------- Computed Statistics & Selectors -------------------- */

  const getStatistics = () => {
    const totalTasks = state.tasks.length;
    let completedTasks = 0;
    let overdueTasks = 0;

    state.tasks.forEach((task) => {
      if (task.completed) {
        completedTasks += 1;
      } else if (TaskFlow.Dates.isOverdue(task.dueDate, false)) {
        overdueTasks += 1;
      }
    });

    const activeTasks = totalTasks - completedTasks;
    const completionPercentage =
      totalTasks === 0 ? 0 : Math.round((completedTasks / totalTasks) * 100);

    return {
      totalTasks,
      activeTasks,
      completedTasks,
      overdueTasks,
      completionPercentage,
    };
  };

  const getViewCounts = () => {
    const today = TaskFlow.Dates.getTodayLocalISO();
    const categoryCounts = {};
    state.categories.forEach((cat) => {
      categoryCounts[cat.name] = 0;
    });

    let myDay = 0;
    let upcoming = 0;
    let completed = 0;

    state.tasks.forEach((task) => {
      if (task.completed) {
        completed += 1;
      }
      if (task.dueDate === today || (!task.completed && TaskFlow.Dates.isOverdue(task.dueDate, false))) {
        myDay += 1;
      }
      if (TaskFlow.Dates.isUpcoming(task.dueDate, task.completed)) {
        upcoming += 1;
      }
      if (Object.hasOwn(categoryCounts, task.category)) {
        categoryCounts[task.category] += 1;
      } else {
        categoryCounts[task.category] = (categoryCounts[task.category] || 0) + 1;
      }
    });

    return {
      dashboard: state.tasks.length,
      all: state.tasks.length,
      'my-day': myDay,
      upcoming,
      completed,
      categories: categoryCounts,
    };
  };

  const sortTasks = (list, sortBy) => {
    const compare = (a, b) => {
      switch (sortBy) {
        case 'dueDate-asc': {
          if (!a.dueDate && !b.dueDate) return a.order - b.order;
          if (!a.dueDate) return 1;
          if (!b.dueDate) return -1;
          return a.dueDate.localeCompare(b.dueDate) || a.order - b.order;
        }
        case 'dueDate-desc': {
          if (!a.dueDate && !b.dueDate) return a.order - b.order;
          if (!a.dueDate) return 1;
          if (!b.dueDate) return -1;
          return b.dueDate.localeCompare(a.dueDate) || a.order - b.order;
        }
        case 'priority-desc':
          return (
            (PRIORITY_WEIGHT[b.priority] || 0) - (PRIORITY_WEIGHT[a.priority] || 0) ||
            a.order - b.order
          );
        case 'priority-asc':
          return (
            (PRIORITY_WEIGHT[a.priority] || 0) - (PRIORITY_WEIGHT[b.priority] || 0) ||
            a.order - b.order
          );
        case 'createdAt-desc':
          return b.createdAt.localeCompare(a.createdAt);
        case 'createdAt-asc':
          return a.createdAt.localeCompare(b.createdAt);
        case 'title-asc':
          return a.title.localeCompare(b.title, undefined, { sensitivity: 'base' });
        case 'title-desc':
          return b.title.localeCompare(a.title, undefined, { sensitivity: 'base' });
        case 'manual':
        default:
          return a.order - b.order;
      }
    };

    return typeof list.toSorted === 'function' ? list.toSorted(compare) : list.slice().sort(compare);
  };

  const getFilteredTasks = () => {
    const today = TaskFlow.Dates.getTodayLocalISO();
    const query = state.searchQuery.trim().toLowerCase();

    const filtered = state.tasks.filter((task) => {
      // View filter
      if (state.activeView === 'my-day') {
        const isTodayOrOverdueActive =
          task.dueDate === today || (!task.completed && TaskFlow.Dates.isOverdue(task.dueDate, false));
        if (!isTodayOrOverdueActive) return false;
      } else if (state.activeView === 'upcoming') {
        if (!TaskFlow.Dates.isUpcoming(task.dueDate, task.completed)) return false;
      } else if (state.activeView === 'completed') {
        if (!task.completed) return false;
      }

      // Status filter
      if (state.statusFilter === 'active' && task.completed) return false;
      if (state.statusFilter === 'completed' && !task.completed) return false;

      // Category filter
      if (state.categoryFilter !== 'all' && task.category !== state.categoryFilter) {
        return false;
      }

      // Search filter (matches title and description)
      if (query) {
        const matchesTitle = task.title.toLowerCase().includes(query);
        const matchesDescription = task.description.toLowerCase().includes(query);
        if (!matchesTitle && !matchesDescription) return false;
      }

      return true;
    });

    return sortTasks(filtered, state.sortBy);
  };

  const getState = () => state;

  const getTaskById = (id) => state.tasks.find((t) => t.id === id) || null;

  TaskFlow.State = {
    initializeState,
    subscribe,
    getState,
    getTaskById,
    createTask,
    updateTask,
    toggleTaskCompletion,
    deleteTask,
    reorderVisibleTasks,
    addCategory,
    removeCategory,
    getCategoryColor,
    setActiveView,
    setCategoryFilter,
    setStatusFilter,
    setSearchQuery,
    setSortBy,
    resetFilters,
    clearCompletedTasks,
    clearAllTasks,
    importTasks,
    loadSampleTasks,
    getStatistics,
    getViewCounts,
    getFilteredTasks,
  };
})(window);

