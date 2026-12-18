'use strict';

(function (global) {
  const TaskFlow = (global.TaskFlow = global.TaskFlow || {});

  const mobileMediaQuery = global.matchMedia('(max-width: 767px)');

  const setupMobileDrawer = () => {
    const sidebar = document.getElementById('sidebar');
    const mainContainer = document.getElementById('main-container');
    const backdrop = document.getElementById('sidebar-backdrop');
    const openBtn = document.getElementById('mobile-menu-btn');
    const closeBtn = document.getElementById('sidebar-close-btn');
    if (!sidebar || !mainContainer || !backdrop || !openBtn || !closeBtn) {
      return { closeIfMobile: () => {} };
    }

    let isDrawerOpen = false;

    const syncViewportState = () => {
      const isMobile = mobileMediaQuery.matches;
      if (!isMobile) {
        isDrawerOpen = false;
        sidebar.classList.remove('is-open');
        sidebar.inert = false;
        sidebar.removeAttribute('role');
        sidebar.removeAttribute('aria-modal');
        mainContainer.inert = false;
        backdrop.hidden = true;
        openBtn.setAttribute('aria-expanded', 'false');
        return;
      }

      if (isDrawerOpen) {
        sidebar.classList.add('is-open');
        sidebar.inert = false;
        sidebar.setAttribute('role', 'dialog');
        sidebar.setAttribute('aria-modal', 'true');
        mainContainer.inert = true;
        backdrop.hidden = false;
        openBtn.setAttribute('aria-expanded', 'true');
      } else {
        sidebar.classList.remove('is-open');
        sidebar.inert = true;
        sidebar.removeAttribute('role');
        sidebar.removeAttribute('aria-modal');
        mainContainer.inert = false;
        backdrop.hidden = true;
        openBtn.setAttribute('aria-expanded', 'false');
      }
    };

    const openDrawer = () => {
      if (!mobileMediaQuery.matches) return;
      isDrawerOpen = true;
      syncViewportState();
      closeBtn.focus();
      global.requestAnimationFrame(() => {
        if (isDrawerOpen && !sidebar.contains(document.activeElement)) {
          closeBtn.focus();
        }
      });
    };

    const closeDrawer = (restoreFocus = true) => {
      if (!isDrawerOpen) return;
      const shouldRestore =
        restoreFocus &&
        (sidebar.contains(document.activeElement) ||
          document.activeElement === document.body ||
          document.activeElement === openBtn);
      isDrawerOpen = false;
      syncViewportState();
      if (shouldRestore) {
        openBtn.focus();
      }
    };

    openBtn.addEventListener('click', openDrawer);
    closeBtn.addEventListener('click', () => closeDrawer(true));
    backdrop.addEventListener('click', () => closeDrawer(true));

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && isDrawerOpen) {
        event.preventDefault();
        closeDrawer(true);
      }
    });

    mobileMediaQuery.addEventListener('change', syncViewportState);
    syncViewportState();

    return {
      closeIfMobile: (restoreFocus = false) => {
        if (mobileMediaQuery.matches && isDrawerOpen) {
          closeDrawer(restoreFocus);
        }
      },
    };
  };

  const bootstrap = () => {
    TaskFlow.Theme.init();
    TaskFlow.Notifications.init();
    TaskFlow.DragDrop.init();
    TaskFlow.Modals.init();

    const drawer = setupMobileDrawer();

    // Subscribe renderer to state updates
    TaskFlow.State.subscribe((currentState, meta) => {
      TaskFlow.Render.renderAll(currentState, meta);
    });

    // Load initial state from localStorage
    const loadResult = TaskFlow.State.initializeState();
    if (loadResult.status === 'corrupted' || loadResult.status === 'unavailable' || loadResult.status === 'error') {
      const banner = document.getElementById('storage-recovery-banner');
      const msg = document.getElementById('storage-recovery-message');
      if (banner && msg) {
        msg.textContent = loadResult.message;
        banner.hidden = false;
      }
      TaskFlow.Notifications.show(loadResult.message, 'error', 6000);
    } else if (loadResult.status === 'partial') {
      TaskFlow.Notifications.show(loadResult.message, 'warning', 5000);
    }

    document.getElementById('dismiss-recovery-btn')?.addEventListener('click', () => {
      const banner = document.getElementById('storage-recovery-banner');
      if (banner) banner.hidden = true;
    });

    // Sidebar Primary Views
    document.querySelector('.sidebar-scroll')?.addEventListener('click', (event) => {
      const viewBtn = event.target.closest('[data-nav-view]');
      if (viewBtn) {
        TaskFlow.State.setActiveView(viewBtn.dataset.navView);
        drawer.closeIfMobile(false);
        return;
      }

      const catBtn = event.target.closest('[data-category-nav]');
      if (catBtn) {
        TaskFlow.State.setCategoryFilter(catBtn.dataset.categoryNav, { fromSidebar: true });
        drawer.closeIfMobile(false);
      }
    });

    // Sidebar Add Category & Settings
    document.getElementById('add-category-btn')?.addEventListener('click', () => {
      drawer.closeIfMobile(false);
      TaskFlow.Modals.openCategoryModal();
    });

    document.getElementById('open-settings-btn')?.addEventListener('click', () => {
      drawer.closeIfMobile(false);
      TaskFlow.Modals.openSettingsModal();
    });

    // Topbar Actions
    document.getElementById('add-task-btn')?.addEventListener('click', () => {
      TaskFlow.Modals.openCreateModal();
    });

    document.getElementById('theme-toggle-btn')?.addEventListener('click', () => {
      const next = TaskFlow.Theme.toggleTheme();
      TaskFlow.Notifications.show(
        `Switched to ${next} theme.`,
        'info',
        2200,
      );
    });

    // Real-Time Search
    const searchInput = document.getElementById('task-search-input');
    searchInput?.addEventListener('input', (event) => {
      TaskFlow.State.setSearchQuery(event.target.value);
    });

    document.getElementById('search-clear-btn')?.addEventListener('click', () => {
      if (searchInput) {
        searchInput.value = '';
        TaskFlow.State.setSearchQuery('');
        searchInput.focus();
      }
    });

    // Dashboard Stat Card Quick Actions
    document.getElementById('stats-grid')?.addEventListener('click', (event) => {
      const statBtn = event.target.closest('[data-stat-action]');
      if (!statBtn) return;
      const action = statBtn.dataset.statAction;
      if (action === 'all') {
        TaskFlow.State.setActiveView('all');
      } else if (action === 'active') {
        TaskFlow.State.setActiveView('all', { statusFilter: 'active' });
      } else if (action === 'completed') {
        TaskFlow.State.setActiveView('completed');
      } else if (action === 'overdue') {
        TaskFlow.State.setActiveView('my-day', { statusFilter: 'active' });
      }
    });

    // Workspace Toolbar Filters & Sort
    document.getElementById('status-filter-group')?.addEventListener('click', (event) => {
      const tab = event.target.closest('[data-status-filter]');
      if (!tab) return;
      TaskFlow.State.setStatusFilter(tab.dataset.statusFilter);
    });

    document.getElementById('category-filter-select')?.addEventListener('change', (event) => {
      TaskFlow.State.setCategoryFilter(event.target.value, { fromSidebar: false });
    });

    document.getElementById('sort-select')?.addEventListener('change', (event) => {
      TaskFlow.State.setSortBy(event.target.value);
    });

    document.getElementById('clear-filters-btn')?.addEventListener('click', () => {
      if (searchInput) searchInput.value = '';
      TaskFlow.State.resetFilters();
    });

    // Task List Event Delegation (Complete Toggle, Edit, Delete)
    const taskList = document.getElementById('task-list');
    taskList?.addEventListener('change', (event) => {
      const checkbox = event.target.closest('.task-checkbox');
      if (!checkbox) return;
      const card = checkbox.closest('.task-card');
      const taskId = card?.dataset.taskId;
      if (!taskId) return;

      const res = TaskFlow.State.toggleTaskCompletion(taskId);
      if (res.ok && res.storageResult?.ok !== false) {
        TaskFlow.Notifications.show(
          res.task.completed ? 'Task completed!' : 'Task reopened.',
          res.task.completed ? 'success' : 'info',
          2600,
        );
      }
    });

    taskList?.addEventListener('click', (event) => {
      const actionBtn = event.target.closest('[data-action]');
      if (!actionBtn) return;
      const card = actionBtn.closest('.task-card');
      const taskId = card?.dataset.taskId;
      if (!taskId) return;

      if (actionBtn.dataset.action === 'edit') {
        TaskFlow.Modals.openEditModal(taskId);
      } else if (actionBtn.dataset.action === 'delete') {
        TaskFlow.Modals.openDeleteTaskModal(taskId);
      }
    });

    // Empty State Contextual Action Delegation
    document.getElementById('empty-state')?.addEventListener('click', (event) => {
      const actionBtn = event.target.closest('[data-empty-action]');
      if (!actionBtn) return;
      const action = actionBtn.dataset.emptyAction;

      if (action === 'add-task') {
        TaskFlow.Modals.openCreateModal();
      } else if (action === 'reset-filters') {
        if (searchInput) searchInput.value = '';
        TaskFlow.State.resetFilters();
      } else if (action === 'load-samples') {
        const added = TaskFlow.State.loadSampleTasks();
        TaskFlow.Notifications.show(`Loaded ${added} sample tasks.`, 'success');
      }
    });

    // Sync tasks/categories across browser tabs
    global.addEventListener('storage', (event) => {
      if (
        event.key === TaskFlow.Storage.TASKS_STORAGE_KEY ||
        event.key === 'taskflow_categories_v1'
      ) {
        TaskFlow.State.initializeState();
      }
    });
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap);
  } else {
    bootstrap();
  }
})(window);
