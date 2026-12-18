'use strict';

(function (global) {
  const TaskFlow = (global.TaskFlow = global.TaskFlow || {});

  const THEME_STORAGE_KEY = 'taskflow_theme_v1';
  const darkMediaQuery = global.matchMedia('(prefers-color-scheme: dark)');

  const readStoredTheme = () => {
    try {
      const value = global.localStorage.getItem(THEME_STORAGE_KEY);
      return value === 'light' || value === 'dark' ? value : 'system';
    } catch {
      return 'system';
    }
  };

  const resolveEffectiveTheme = (preference) => {
    if (preference === 'light' || preference === 'dark') return preference;
    return darkMediaQuery.matches ? 'dark' : 'light';
  };

  const applyTheme = (preference) => {
    const meta = document.querySelector('meta[name="color-scheme"]');
    const effective = resolveEffectiveTheme(preference);

    if (meta) {
      meta.content = preference === 'system' ? 'light dark' : preference;
    }
    document.documentElement.dataset.theme = effective;

    const toggleBtn = document.getElementById('theme-toggle-btn');
    if (toggleBtn) {
      const nextThemeLabel =
        effective === 'dark' ? 'Switch to light theme' : 'Switch to dark theme';
      toggleBtn.setAttribute('aria-label', nextThemeLabel);
    }

    const settingsButtons = document.querySelectorAll('[data-theme-choice]');
    settingsButtons.forEach((btn) => {
      const isSelected = btn.dataset.themeChoice === preference;
      btn.setAttribute('aria-pressed', String(isSelected));
    });
  };

  const setThemePreference = (preference) => {
    const normalized =
      preference === 'light' || preference === 'dark' ? preference : 'system';

    try {
      if (normalized === 'system') {
        global.localStorage.removeItem(THEME_STORAGE_KEY);
      } else {
        global.localStorage.setItem(THEME_STORAGE_KEY, normalized);
      }
    } catch {
      /* Apply theme in memory even if localStorage is restricted */
    }

    applyTheme(normalized);
  };

  const toggleTheme = () => {
    const currentEffective = resolveEffectiveTheme(readStoredTheme());
    const nextTheme = currentEffective === 'dark' ? 'light' : 'dark';
    setThemePreference(nextTheme);
    return nextTheme;
  };

  const init = () => {
    applyTheme(readStoredTheme());

    darkMediaQuery.addEventListener('change', () => {
      if (readStoredTheme() === 'system') {
        applyTheme('system');
      }
    });

    global.addEventListener('storage', (event) => {
      if (event.key === THEME_STORAGE_KEY) {
        applyTheme(readStoredTheme());
      }
    });
  };

  TaskFlow.Theme = {
    init,
    toggleTheme,
    setThemePreference,
    readStoredTheme,
    resolveEffectiveTheme,
  };
})(window);

