'use strict';

(function (global) {
  const TaskFlow = (global.TaskFlow = global.TaskFlow || {});

  const SVG_NS = 'http://www.w3.org/2000/svg';

  const createSvgIcon = (type, size = 15) => {
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('width', String(size));
    svg.setAttribute('height', String(size));
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '2');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');

    const appendPath = (d) => {
      const p = document.createElementNS(SVG_NS, 'path');
      p.setAttribute('d', d);
      svg.appendChild(p);
    };

    switch (type) {
      case 'grip':
        [
          [9, 6],
          [15, 6],
          [9, 12],
          [15, 12],
          [9, 18],
          [15, 18],
        ].forEach(([cx, cy]) => {
          const c = document.createElementNS(SVG_NS, 'circle');
          c.setAttribute('cx', String(cx));
          c.setAttribute('cy', String(cy));
          c.setAttribute('r', '1.25');
          c.setAttribute('fill', 'currentColor');
          c.setAttribute('stroke', 'none');
          svg.appendChild(c);
        });
        break;
      case 'calendar': {
        const rect = document.createElementNS(SVG_NS, 'rect');
        rect.setAttribute('x', '3');
        rect.setAttribute('y', '4');
        rect.setAttribute('width', '18');
        rect.setAttribute('height', '18');
        rect.setAttribute('rx', '2');
        svg.appendChild(rect);
        appendPath('M16 2v4M8 2v4M3 10h18');
        break;
      }
      case 'clock': {
        const circle = document.createElementNS(SVG_NS, 'circle');
        circle.setAttribute('cx', '12');
        circle.setAttribute('cy', '12');
        circle.setAttribute('r', '9');
        svg.appendChild(circle);
        appendPath('M12 7v5l3 2');
        break;
      }
      case 'alert': {
        const circle = document.createElementNS(SVG_NS, 'circle');
        circle.setAttribute('cx', '12');
        circle.setAttribute('cy', '12');
        circle.setAttribute('r', '9');
        svg.appendChild(circle);
        appendPath('M12 8v4M12 16h.01');
        break;
      }
      case 'edit':
        appendPath('M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7');
        appendPath('M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z');
        break;
      case 'trash':
        appendPath('M3 6h18');
        appendPath('M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2');
        break;
      case 'check':
        appendPath('M22 11.08V12a10 10 0 1 1-5.93-9.14');
        appendPath('M22 4L12 14.01l-3-3');
        break;
      case 'search': {
        const circle = document.createElementNS(SVG_NS, 'circle');
        circle.setAttribute('cx', '11');
        circle.setAttribute('cy', '11');
        circle.setAttribute('r', '8');
        svg.appendChild(circle);
        appendPath('M21 21l-4.35-4.35');
        break;
      }
      case 'sun': {
        const circle = document.createElementNS(SVG_NS, 'circle');
        circle.setAttribute('cx', '12');
        circle.setAttribute('cy', '12');
        circle.setAttribute('r', '4');
        svg.appendChild(circle);
        appendPath('M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41');
        break;
      }
      case 'inbox':
      default:
        appendPath('M22 12h-6l-2 3h-4l-2-3H2');
        appendPath('M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z');
        break;
    }

    return svg;
  };

  /**
   * Builds a single accessible task card DOM element using safe textContent assignments.
   */
  const createTaskCardElement = (task, options) => {
    const { canReorder, isManualSort, visibleCount, justCompletedId } = options;
    const overdue = TaskFlow.Dates.isOverdue(task.dueDate, task.completed);
    const dueToday = !task.completed && TaskFlow.Dates.isDueToday(task.dueDate);
    const categoryColor = TaskFlow.State.getCategoryColor(task.category);

    const li = document.createElement('li');
    li.className = 'task-card';
    li.dataset.taskId = task.id;
    if (task.completed) li.classList.add('is-completed');
    if (overdue) li.classList.add('is-overdue');
    if (justCompletedId === task.id && task.completed) {
      li.classList.add('just-completed');
    }

    // Drag Handle
    const dragBtn = document.createElement('button');
    dragBtn.type = 'button';
    dragBtn.className = 'task-drag-handle';
    dragBtn.disabled = !canReorder;
    dragBtn.setAttribute('aria-pressed', 'false');
    let dragLabel;
    if (canReorder) {
      dragLabel = `Reorder task: ${task.title}`;
    } else if (!isManualSort) {
      dragLabel = `Reordering disabled while sorting is active (${task.title})`;
    } else if (visibleCount <= 1) {
      dragLabel = `Reordering requires at least two visible tasks (${task.title})`;
    } else {
      dragLabel = `Reordering unavailable (${task.title})`;
    }
    dragBtn.setAttribute('aria-label', dragLabel);
    dragBtn.appendChild(createSvgIcon('grip', 16));

    // Completion Checkbox
    const checkId = `task-check-${task.id}`;
    const checkLabel = document.createElement('label');
    checkLabel.className = 'task-check-label';
    checkLabel.setAttribute('for', checkId);

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.id = checkId;
    checkbox.className = 'task-checkbox';
    checkbox.checked = task.completed;
    checkbox.setAttribute(
      'aria-label',
      task.completed
        ? `Reopen task: ${task.title}`
        : `Mark "${task.title}" as completed`,
    );

    const srCheckText = document.createElement('span');
    srCheckText.className = 'visually-hidden';
    srCheckText.textContent = task.completed ? 'Completed' : 'Mark complete';
    checkLabel.append(checkbox, srCheckText);

    // Body Content
    const body = document.createElement('div');
    body.className = 'task-body';

    const headerRow = document.createElement('div');
    headerRow.className = 'task-header-row';

    const titleEl = document.createElement('h3');
    titleEl.className = 'task-title';
    titleEl.textContent = task.title;
    headerRow.appendChild(titleEl);
    body.appendChild(headerRow);

    if (task.description) {
      const descEl = document.createElement('p');
      descEl.className = 'task-description';
      descEl.textContent = task.description;
      body.appendChild(descEl);
    }

    // Badges Row
    const badgesRow = document.createElement('div');
    badgesRow.className = 'task-badges-row';

    const catBadge = document.createElement('span');
    catBadge.className = `badge badge-cat-${categoryColor}`;
    const catDot = document.createElement('span');
    catDot.className = `category-dot swatch-${categoryColor}`;
    catDot.setAttribute('aria-hidden', 'true');
    const catText = document.createElement('span');
    catText.textContent = task.category;
    catBadge.append(catDot, catText);
    badgesRow.appendChild(catBadge);

    const priorityKey = task.priority.toLowerCase();
    const priorityBadge = document.createElement('span');
    priorityBadge.className = `badge badge-priority-${priorityKey}`;
    const priorityLabel = document.createElement('span');
    priorityLabel.textContent = `${task.priority} Priority`;
    priorityBadge.appendChild(priorityLabel);
    badgesRow.appendChild(priorityBadge);

    if (overdue) {
      const overdueBadge = document.createElement('span');
      overdueBadge.className = 'badge badge-overdue';
      overdueBadge.appendChild(createSvgIcon('alert', 12));
      const overdueText = document.createElement('span');
      overdueText.textContent = 'Overdue';
      overdueBadge.appendChild(overdueText);
      badgesRow.appendChild(overdueBadge);
    } else if (dueToday) {
      const todayBadge = document.createElement('span');
      todayBadge.className = 'badge badge-today';
      const todayText = document.createElement('span');
      todayText.textContent = 'Due Today';
      todayBadge.appendChild(todayText);
      badgesRow.appendChild(todayBadge);
    }

    if (task.completed) {
      const doneBadge = document.createElement('span');
      doneBadge.className = 'badge badge-done';
      doneBadge.appendChild(createSvgIcon('check', 12));
      const doneText = document.createElement('span');
      doneText.textContent = 'Completed';
      doneBadge.appendChild(doneText);
      badgesRow.appendChild(doneBadge);
    }

    body.appendChild(badgesRow);

    // Metadata Row
    const metaRow = document.createElement('div');
    metaRow.className = 'task-meta-row';

    const dueItem = document.createElement('span');
    dueItem.className = 'task-meta-item';
    if (overdue) dueItem.classList.add('is-overdue-text');
    dueItem.appendChild(createSvgIcon('calendar', 13));
    const dueText = document.createElement('span');
    dueText.textContent = task.dueDate
      ? `Due ${TaskFlow.Dates.formatDisplayDate(task.dueDate)}`
      : 'No due date';
    dueItem.appendChild(dueText);
    metaRow.appendChild(dueItem);

    const createdItem = document.createElement('span');
    createdItem.className = 'task-meta-item';
    createdItem.appendChild(createSvgIcon('clock', 13));
    const createdText = document.createElement('span');
    createdText.textContent = `Created ${TaskFlow.Dates.formatTimestamp(task.createdAt)}`;
    createdItem.appendChild(createdText);
    metaRow.appendChild(createdItem);

    if (task.completed && task.completedAt) {
      const completedItem = document.createElement('span');
      completedItem.className = 'task-meta-item';
      completedItem.appendChild(createSvgIcon('check', 13));
      const compText = document.createElement('span');
      compText.textContent = `Done ${TaskFlow.Dates.formatTimestamp(task.completedAt)}`;
      completedItem.appendChild(compText);
      metaRow.appendChild(completedItem);
    }

    body.appendChild(metaRow);

    if (canReorder) {
      const keyHint = document.createElement('p');
      keyHint.className = 'task-keyboard-hint';
      keyHint.setAttribute('aria-hidden', 'true');
      keyHint.textContent = 'Space to reorder';
      body.appendChild(keyHint);
    }

    // Actions Column
    const actions = document.createElement('div');
    actions.className = 'task-actions';

    const editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.className = 'task-action-btn is-edit';
    editBtn.dataset.action = 'edit';
    editBtn.setAttribute('aria-label', `Edit task: ${task.title}`);
    editBtn.appendChild(createSvgIcon('edit', 15));
    const editLabel = document.createElement('span');
    editLabel.textContent = 'Edit';
    editBtn.appendChild(editLabel);

    const deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.className = 'task-action-btn is-delete';
    deleteBtn.dataset.action = 'delete';
    deleteBtn.setAttribute('aria-label', `Delete task: ${task.title}`);
    deleteBtn.appendChild(createSvgIcon('trash', 15));
    const deleteLabel = document.createElement('span');
    deleteLabel.textContent = 'Delete';
    deleteBtn.appendChild(deleteLabel);

    actions.append(editBtn, deleteBtn);

    li.append(dragBtn, checkLabel, body, actions);
    return li;
  };

  /* -------------------- Reusable Render Functions -------------------- */

  const renderStatistics = (stats) => {
    const totalEl = document.getElementById('stat-total');
    const activeEl = document.getElementById('stat-active');
    const completedEl = document.getElementById('stat-completed');
    const overdueEl = document.getElementById('stat-overdue');

    if (totalEl) totalEl.textContent = String(stats.totalTasks);
    if (activeEl) activeEl.textContent = String(stats.activeTasks);
    if (completedEl) completedEl.textContent = String(stats.completedTasks);
    if (overdueEl) overdueEl.textContent = String(stats.overdueTasks);

    const overdueMeta = document.getElementById('stat-overdue-meta');
    if (overdueMeta) {
      overdueMeta.textContent = stats.overdueTasks === 0 ? 'All caught up' : 'Needs attention';
    }
  };

  const renderProgress = (stats) => {
    const summaryEl = document.getElementById('progress-summary');
    const pctEl = document.getElementById('progress-percentage');
    const progressEl = document.getElementById('productivity-progress');

    if (summaryEl) {
      summaryEl.textContent =
        stats.totalTasks === 0
          ? 'No tasks yet — add a task to start tracking progress'
          : `${stats.completedTasks} of ${stats.totalTasks} ${stats.totalTasks === 1 ? 'task' : 'tasks'} completed`;
    }
    if (pctEl) {
      pctEl.textContent = `${stats.completionPercentage}%`;
    }
    if (progressEl) {
      progressEl.value = stats.completionPercentage;
      progressEl.textContent = `${stats.completionPercentage}%`;
    }
  };

  const renderCategories = (categories, sidebarActiveCategory, counts, toolbarSelectedCategory = sidebarActiveCategory) => {
    const sidebarList = document.getElementById('sidebar-category-list');
    const toolbarSelect = document.getElementById('category-filter-select');
    const modalSelect = document.getElementById('task-category-input');

    if (sidebarList) {
      const items = categories.map((cat) => {
        const li = document.createElement('li');
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'nav-item';
        if (sidebarActiveCategory === cat.name) {
          btn.classList.add('is-active');
          btn.setAttribute('aria-current', 'page');
        }
        btn.dataset.categoryNav = cat.name;

        const dot = document.createElement('span');
        dot.className = `category-dot swatch-${cat.color}`;
        dot.setAttribute('aria-hidden', 'true');

        const label = document.createElement('span');
        label.className = 'nav-item-label';
        label.textContent = cat.name;

        const countSpan = document.createElement('span');
        countSpan.className = 'nav-count';
        countSpan.textContent = String(counts.categories[cat.name] || 0);

        btn.append(dot, label, countSpan);
        li.appendChild(btn);
        return li;
      });
      sidebarList.replaceChildren(...items);
    }

    if (toolbarSelect) {
      const previousVal = toolbarSelect.value;
      const options = [new Option('All Categories', 'all')];
      categories.forEach((cat) => {
        options.push(new Option(cat.name, cat.name));
      });
      toolbarSelect.replaceChildren(...options);
      toolbarSelect.value =
        toolbarSelectedCategory &&
        (toolbarSelectedCategory === 'all' || categories.some((c) => c.name === toolbarSelectedCategory))
          ? toolbarSelectedCategory
          : previousVal || 'all';
    }

    if (modalSelect) {
      const previousVal = modalSelect.value;
      const options = categories.map((cat) => new Option(cat.name, cat.name));
      modalSelect.replaceChildren(...options);
      if (previousVal && categories.some((c) => c.name === previousVal)) {
        modalSelect.value = previousVal;
      }
    }
  };

  const getEmptyStateConfig = (state) => {
    if (state.searchQuery.trim()) {
      return {
        icon: 'search',
        title: 'No matching tasks found',
        description: `No tasks matched "${state.searchQuery.trim()}". Try another keyword or clear your filters.`,
        primaryAction: { label: 'Reset filters', action: 'reset-filters' },
      };
    }

    if (state.tasks.length === 0) {
      return {
        icon: 'inbox',
        title: 'Your workspace is ready',
        description: 'Create your first task to start organizing your work, or load sample tasks to explore TASKFLOW.',
        primaryAction: { label: 'Create your first task', action: 'add-task' },
        secondaryAction: { label: 'Load sample tasks', action: 'load-samples' },
      };
    }

    if (state.activeView === 'my-day') {
      return {
        icon: 'sun',
        title: 'Nothing due today',
        description: 'You have no overdue items or tasks scheduled for today. Enjoy the clear horizon or plan a new focus task.',
        primaryAction: { label: 'Add task for today', action: 'add-task' },
      };
    }

    if (state.activeView === 'upcoming') {
      return {
        icon: 'calendar',
        title: 'No upcoming tasks scheduled',
        description: 'Future-dated active tasks will appear here automatically.',
        primaryAction: { label: 'Schedule a task', action: 'add-task' },
      };
    }

    if (state.activeView === 'completed' || state.statusFilter === 'completed') {
      return {
        icon: 'check',
        title: 'No completed tasks yet',
        description: 'Tasks you mark complete will appear here with completion timestamps.',
        primaryAction: state.categoryFilter !== 'all'
          ? { label: 'Reset category filter', action: 'reset-filters' }
          : null,
      };
    }

    if (state.statusFilter === 'active') {
      return {
        icon: 'check',
        title: 'No active tasks remaining',
        description: 'Every task in this view is already completed.',
        primaryAction: { label: 'Add another task', action: 'add-task' },
      };
    }

    return {
      icon: 'inbox',
      title: 'No tasks in this category',
      description: 'Try creating a task here or switching filters.',
      primaryAction: { label: 'Create task', action: 'add-task' },
      secondaryAction: { label: 'Reset filters', action: 'reset-filters' },
    };
  };

  const renderEmptyState = (filteredTasks, state) => {
    const emptyEl = document.getElementById('empty-state');
    if (!emptyEl) return;

    if (filteredTasks.length > 0) {
      emptyEl.hidden = true;
      emptyEl.replaceChildren();
      return;
    }

    const config = getEmptyStateConfig(state);
    const iconWrap = document.createElement('div');
    iconWrap.className = 'empty-state-icon';
    iconWrap.appendChild(createSvgIcon(config.icon, 26));

    const titleEl = document.createElement('h3');
    titleEl.className = 'empty-state-title';
    titleEl.textContent = config.title;

    const descEl = document.createElement('p');
    descEl.className = 'empty-state-description';
    descEl.textContent = config.description;

    const actionsWrap = document.createElement('div');
    actionsWrap.className = 'empty-state-actions';

    if (config.primaryAction) {
      const primaryBtn = document.createElement('button');
      primaryBtn.type = 'button';
      primaryBtn.className = 'btn btn-primary';
      primaryBtn.dataset.emptyAction = config.primaryAction.action;
      primaryBtn.textContent = config.primaryAction.label;
      actionsWrap.appendChild(primaryBtn);
    }

    if (config.secondaryAction) {
      const secondaryBtn = document.createElement('button');
      secondaryBtn.type = 'button';
      secondaryBtn.className = 'btn btn-secondary';
      secondaryBtn.dataset.emptyAction = config.secondaryAction.action;
      secondaryBtn.textContent = config.secondaryAction.label;
      actionsWrap.appendChild(secondaryBtn);
    }

    emptyEl.replaceChildren(iconWrap, titleEl, descEl, actionsWrap);
    emptyEl.hidden = false;
  };

  const renderTasks = (filteredTasks, state) => {
    const listEl = document.getElementById('task-list');
    const resultsInfo = document.getElementById('workspace-results-info');
    const reorderHint = document.getElementById('reorder-hint');
    if (!listEl) return;

    const isManualSort = state.sortBy === 'manual';
    const canReorder = isManualSort && filteredTasks.length > 1;
    const justCompletedId = state.recentlyCompletedId;
    state.recentlyCompletedId = null;

    if (filteredTasks.length === 0) {
      listEl.replaceChildren();
      listEl.hidden = true;
    } else {
      const cards = filteredTasks.map((task) =>
        createTaskCardElement(task, {
          canReorder,
          isManualSort,
          visibleCount: filteredTasks.length,
          justCompletedId,
        }),
      );
      listEl.replaceChildren(...cards);
      listEl.hidden = false;
    }

    if (resultsInfo) {
      const noun = filteredTasks.length === 1 ? 'task' : 'tasks';
      resultsInfo.textContent = `Showing ${filteredTasks.length} ${noun}`;
    }

    if (reorderHint) {
      if (filteredTasks.length <= 1) {
        reorderHint.hidden = true;
      } else {
        reorderHint.hidden = false;
        reorderHint.textContent = canReorder
          ? 'Drag handle or press Space on a handle to reorder'
          : 'Switch Sort to Custom Order to drag and reorder tasks';
      }
    }

    renderEmptyState(filteredTasks, state);
  };

  const VIEW_TITLES = {
    dashboard: 'Dashboard',
    all: 'All Tasks',
    'my-day': 'My Day',
    upcoming: 'Upcoming',
    completed: 'Completed',
  };

  const renderSidebarAndHeader = (state, counts) => {
    const isSidebarCategoryActive = state.activeView === 'all' && state.categoryFilter !== 'all';

    // Nav active states & counts
    document.querySelectorAll('[data-nav-view]').forEach((btn) => {
      const view = btn.dataset.navView;
      const isSelected = !isSidebarCategoryActive && state.activeView === view;
      btn.classList.toggle('is-active', isSelected);
      if (isSelected) {
        btn.setAttribute('aria-current', 'page');
      } else {
        btn.removeAttribute('aria-current');
      }
    });

    Object.entries(counts).forEach(([key, val]) => {
      if (key === 'categories') return;
      const badge = document.querySelector(`[data-count-for="${key}"]`);
      if (badge) badge.textContent = String(val);
    });

    // Overview visibility (always visible on Dashboard view)
    const overviewEl = document.getElementById('dashboard-overview');
    if (overviewEl) {
      overviewEl.hidden = state.activeView !== 'dashboard';
    }

    // Main heading & date subtitle
    const titleEl = document.getElementById('main-heading');
    if (titleEl) {
      const activeTitle =
        isSidebarCategoryActive
          ? state.categoryFilter
          : VIEW_TITLES[state.activeView] || 'Dashboard';
      titleEl.textContent = activeTitle;
      document.title = `${activeTitle} · TASKFLOW`;
    }

    const dateDisplay = document.getElementById('current-date-display');
    if (dateDisplay) {
      dateDisplay.textContent = TaskFlow.Dates.formatHeaderDate();
    }

    // Status filter pills
    document.querySelectorAll('[data-status-filter]').forEach((btn) => {
      const isActive = btn.dataset.statusFilter === state.statusFilter;
      btn.classList.toggle('is-active', isActive);
      btn.setAttribute('aria-pressed', String(isActive));
    });

    // Sort select & search clear button
    const sortSelect = document.getElementById('sort-select');
    if (sortSelect && sortSelect.value !== state.sortBy) {
      sortSelect.value = state.sortBy;
    }

    const searchClearBtn = document.getElementById('search-clear-btn');
    if (searchClearBtn) {
      searchClearBtn.hidden = state.searchQuery.length === 0;
    }

    const resetBtn = document.getElementById('clear-filters-btn');
    if (resetBtn) {
      const hasActiveFilters =
        state.categoryFilter !== 'all' ||
        state.searchQuery.trim() !== '' ||
        (state.activeView !== 'completed' && state.statusFilter !== 'all') ||
        state.sortBy !== 'manual';
      resetBtn.hidden = !hasActiveFilters;
    }
  };

  const renderAll = (state, meta = {}) => {
    const stats = TaskFlow.State.getStatistics();
    const counts = TaskFlow.State.getViewCounts();
    const filteredTasks = TaskFlow.State.getFilteredTasks();

    renderSidebarAndHeader(state, counts);
    renderCategories(
      state.categories,
      state.activeView === 'all' ? state.categoryFilter : 'all',
      counts,
      state.categoryFilter,
    );
    renderStatistics(stats);
    renderProgress(stats);
    if (meta.type !== 'reorder') {
      renderTasks(filteredTasks, state);
    }
  };

  TaskFlow.Render = {
    renderAll,
    renderTasks,
    renderStatistics,
    renderProgress,
    renderCategories,
    renderEmptyState,
  };
})(window);
