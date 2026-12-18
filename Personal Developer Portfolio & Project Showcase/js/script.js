import {
  PROJECTS,
  renderProjectsGrid,
  populateProjectModal,
} from './projects.js';

const THEME_STORAGE_KEY = 'portfolio-color-scheme';
const darkModeMedia = window.matchMedia('(prefers-color-scheme: dark)');
const reducedMotionMedia = window.matchMedia('(prefers-reduced-motion: reduce)');

/**
 * Safely read a stored theme override ('light' | 'dark' | null).
 * @returns {'light' | 'dark' | null}
 */
function getStoredTheme() {
  try {
    const value = localStorage.getItem(THEME_STORAGE_KEY);
    return value === 'light' || value === 'dark' ? value : null;
  } catch {
    return null;
  }
}

/**
 * Safely persist or remove the theme override.
 * @param {'light' | 'dark' | null} value
 */
function setStoredTheme(value) {
  try {
    if (value === null) {
      localStorage.removeItem(THEME_STORAGE_KEY);
    } else {
      localStorage.setItem(THEME_STORAGE_KEY, value);
    }
  } catch {
    // Ignore storage errors in restricted browsing modes.
  }
}

/**
 * Initialize light/dark theme switching with system fallback and LocalStorage persistence.
 */
function initThemeController() {
  const metaColorScheme = document.querySelector('meta[name="color-scheme"]');
  const toggleBtn = document.getElementById('theme-toggle');

  const getSystemTheme = () => (darkModeMedia.matches ? 'dark' : 'light');
  const getEffectiveTheme = () => getStoredTheme() ?? getSystemTheme();

  const applyTheme = () => {
    const stored = getStoredTheme();
    const effective = stored ?? getSystemTheme();
    const nextTarget = effective === 'dark' ? 'light' : 'dark';

    if (metaColorScheme) {
      metaColorScheme.setAttribute('content', stored ?? 'light dark');
    }

    document.documentElement.dataset.theme = effective;

    if (toggleBtn) {
      toggleBtn.setAttribute('aria-label', `Switch to ${nextTarget} theme`);
    }
  };

  applyTheme();

  toggleBtn?.addEventListener('click', () => {
    const currentEffective = getEffectiveTheme();
    const target = currentEffective === 'dark' ? 'light' : 'dark';
    const systemTheme = getSystemTheme();

    // If the user switches back to match their OS theme, remove the stored override
    // so future OS theme changes take effect automatically.
    setStoredTheme(target === systemTheme ? null : target);
    applyTheme();
  });

  darkModeMedia.addEventListener('change', applyTheme);
  window.addEventListener('storage', (event) => {
    if (event.key === THEME_STORAGE_KEY) {
      applyTheme();
    }
  });
}

/**
 * Initialize responsive navigation bar with ResizeObserver layout switching,
 * native Popover API mobile menu (with non-popover fallback), and scrollspy.
 */
function initResponsiveNav() {
  const header = document.getElementById('site-header');
  const headerInner = header?.querySelector('.header-inner');
  const menuButton = header?.querySelector('.menu-button');
  const siteMenu = document.getElementById('site-menu');
  if (!header || !headerInner || !menuButton || !siteMenu) return;

  const supportsPopover = Object.hasOwn(HTMLElement.prototype, 'popover');
  let isWide = false;
  let lastCollapsedWidth = 0;

  const setExpandedState = (expanded) => {
    menuButton.setAttribute('aria-expanded', String(expanded));
  };

  const closeMenu = () => {
    if (isWide) return;
    if (supportsPopover) {
      if (siteMenu.matches(':popover-open')) {
        siteMenu.hidePopover();
      }
    } else {
      siteMenu.classList.remove(':popover-open');
      setExpandedState(false);
    }
  };

  const measureAndSyncLayout = () => {
    const wasOpen = supportsPopover
      ? siteMenu.matches(':popover-open')
      : siteMenu.classList.contains(':popover-open');

    header.classList.add('is-measuring');
    if (supportsPopover && wasOpen) {
      siteMenu.hidePopover();
    } else if (!supportsPopover) {
      siteMenu.classList.remove(':popover-open');
    }

    // Temporarily render inline without popover to measure true fit.
    siteMenu.removeAttribute('popover');
    header.classList.add('is-wide');

    const fitsInline = headerInner.scrollWidth <= headerInner.clientWidth + 1;
    isWide = fitsInline;

    if (fitsInline) {
      header.classList.add('is-wide');
      siteMenu.removeAttribute('popover');
      setExpandedState(false);
    } else {
      header.classList.remove('is-wide');
      siteMenu.setAttribute('popover', 'auto');
      lastCollapsedWidth = header.getBoundingClientRect().width;
      if (wasOpen) {
        if (supportsPopover) {
          siteMenu.showPopover();
        } else {
          siteMenu.classList.add(':popover-open');
          setExpandedState(true);
        }
      }
    }

    requestAnimationFrame(() => {
      header.classList.remove('is-measuring');
    });
  };

  measureAndSyncLayout();

  if ('ResizeObserver' in window) {
    const ro = new ResizeObserver((entries) => {
      const entryWidth = entries[0]?.contentRect.width ?? header.getBoundingClientRect().width;
      if (isWide || entryWidth > lastCollapsedWidth + 2 || lastCollapsedWidth === 0) {
        measureAndSyncLayout();
      }
    });
    ro.observe(header);
    ro.observe(siteMenu);
  } else {
    window.addEventListener('resize', measureAndSyncLayout);
  }

  if (supportsPopover) {
    siteMenu.addEventListener('toggle', (event) => {
      setExpandedState(event.newState === 'open');
    });
  } else {
    // Graceful fallback when native Popover API is unavailable
    menuButton.addEventListener('click', () => {
      const opening = !siteMenu.classList.contains(':popover-open');
      siteMenu.classList.toggle(':popover-open', opening);
      setExpandedState(opening);
    });

    document.addEventListener('click', (event) => {
      if (
        !isWide &&
        siteMenu.classList.contains(':popover-open') &&
        !siteMenu.contains(event.target) &&
        !menuButton.contains(event.target)
      ) {
        closeMenu();
      }
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && !isWide && siteMenu.classList.contains(':popover-open')) {
        closeMenu();
        menuButton.focus();
      }
    });
  }

  // Close mobile menu after selecting any link inside it
  siteMenu.addEventListener('click', (event) => {
    const link = event.target.closest('a');
    if (link) {
      closeMenu();
    }
  });

  // Scrollspy active link synchronization
  initScrollspy(siteMenu);
}

/**
 * Highlight the active section link in the navigation menu and sync aria-current.
 * Uses CSS scroll-target-group when available for visual styling, paired with
 * IntersectionObserver + scrollend so aria-current stays accurately synchronized.
 * @param {HTMLElement} siteMenu
 */
function initScrollspy(siteMenu) {
  const navLinks = Array.from(siteMenu.querySelectorAll('a[href^="#"]'));
  const sections = navLinks
    .map((link) => {
      const id = link.getAttribute('href')?.slice(1);
      return id ? document.getElementById(id) : null;
    })
    .filter(Boolean);

  if (!navLinks.length || !sections.length) return;

  const supportsNativeScrollTarget = CSS.supports('scroll-target-group: auto');

  const setActiveLink = (activeLink) => {
    for (const link of navLinks) {
      const isActive = link === activeLink;
      if (!supportsNativeScrollTarget) {
        link.classList.toggle('target-current', isActive);
      }
      if (isActive) {
        link.setAttribute('aria-current', 'true');
      } else {
        link.removeAttribute('aria-current');
      }
    }
  };

  if (supportsNativeScrollTarget) {
    const syncNativeTarget = () => {
      const current = siteMenu.querySelector('a:target-current');
      if (current) setActiveLink(current);
    };

    document.addEventListener('scrollend', syncNativeTarget);
    window.addEventListener('hashchange', syncNativeTarget);
  }

  const sectionObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          const matchingLink = navLinks.find(
            (link) => link.getAttribute('href') === `#${entry.target.id}`
          );
          if (matchingLink) setActiveLink(matchingLink);
        }
      }
    },
    { rootMargin: '-20% 0px -60% 0px', threshold: 0 }
  );

  for (const section of sections) {
    sectionObserver.observe(section);
  }

  setActiveLink(navLinks[0]);
}

/**
 * Filter technical skills by proficiency tier ('all' | 'confident' | 'developing').
 */
function initSkillFilters() {
  const filterGroup = document.querySelector('.filter-group');
  const skillCards = Array.from(document.querySelectorAll('.skill-card'));
  if (!filterGroup || !skillCards.length) return;

  filterGroup.addEventListener('click', (event) => {
    const btn = event.target.closest('button[data-skill-filter]');
    if (!btn) return;

    const filter = btn.dataset.skillFilter;
    const allButtons = filterGroup.querySelectorAll('button[data-skill-filter]');
    for (const button of allButtons) {
      button.setAttribute('aria-pressed', String(button === btn));
    }

    for (const card of skillCards) {
      const items = Array.from(card.querySelectorAll('.skill-item'));
      let visibleCount = 0;
      for (const item of items) {
        const matches = filter === 'all' || item.dataset.level === filter;
        item.hidden = !matches;
        if (matches) visibleCount += 1;
      }
      card.hidden = visibleCount === 0;
    }
  });
}

let cachedDisplayTransitionSupport;

/**
 * Detect genuine discrete `display` transition support (guarding against Firefox parse-only true).
 * @returns {boolean}
 */
function canTransitionDisplay() {
  if (cachedDisplayTransitionSupport !== undefined) {
    return cachedDisplayTransitionSupport;
  }
  if (!window.CSS?.supports?.('transition-behavior', 'allow-discrete') || !document.body) {
    return false;
  }

  const probe = document.createElement('div');
  probe.style.cssText = 'transition: display 1s allow-discrete !important; display: block;';
  document.body.append(probe);
  getComputedStyle(probe).display;
  probe.style.display = 'none';
  cachedDisplayTransitionSupport = getComputedStyle(probe).display === 'block';
  probe.remove();
  return cachedDisplayTransitionSupport;
}

function supportsTopLayerExit() {
  return window.CSS?.supports?.('overlay', 'auto') && canTransitionDisplay();
}

/**
 * Render featured projects and wire the accessible native <dialog> details modal.
 */
function initProjectsAndModal() {
  const grid = document.getElementById('projects-grid');
  const modal = document.getElementById('project-modal');
  const categoryEl = document.getElementById('modal-project-category');
  const titleEl = document.getElementById('modal-project-title');
  const bodyEl = document.getElementById('modal-project-body');
  const closeBtn = modal?.querySelector('[data-close-modal]');

  if (!grid || !modal) return;

  const closeModal = async () => {
    if (!modal.open || modal.hasAttribute('data-closing')) return;

    if (!supportsTopLayerExit()) {
      modal.setAttribute('data-closing', '');
      const animations = modal.getAnimations({ subtree: true });
      if (animations.length > 0) {
        await Promise.race([
          Promise.allSettled(animations.map((anim) => anim.finished)),
          new Promise((resolve) => setTimeout(resolve, 400)),
        ]);
      }
      if (!modal.hasAttribute('data-closing')) return;
      modal.removeAttribute('data-closing');
    }

    modal.close();
  };

  const openModal = (project) => {
    populateProjectModal({ categoryEl, titleEl, bodyEl }, project, closeModal);
    modal.removeAttribute('data-closing');
    modal.showModal();
    modal.scrollTop = 0;
  };

  renderProjectsGrid(grid, PROJECTS, openModal);

  closeBtn?.addEventListener('click', closeModal);

  // Route Esc cancel through animated exit where needed
  modal.addEventListener('cancel', (event) => {
    if (event.cancelable) {
      event.preventDefault();
      closeModal();
    }
  });

  // Fallback light-dismiss when native <dialog closedby="any"> is unavailable
  if (!('closedBy' in HTMLDialogElement.prototype)) {
    const isOutsideDialog = (event) => {
      const rect = modal.getBoundingClientRect();
      return (
        event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom
      );
    };

    let pressedOutside = false;
    modal.addEventListener('pointerdown', (event) => {
      pressedOutside = isOutsideDialog(event);
    });
    modal.addEventListener('pointerup', (event) => {
      if (pressedOutside && isOutsideDialog(event)) {
        closeModal();
      }
    });
  }
}

/**
 * Legacy fallback copy helper used only if Async Clipboard API is unavailable or rejected.
 * @param {string} text
 * @returns {boolean}
 */
function legacyCopy(text) {
  const previousFocus = document.activeElement;
  const field = Object.assign(document.createElement('textarea'), { value: text });
  field.setAttribute('readonly', '');
  field.style.cssText = 'position:fixed;inset-block-start:0;opacity:0';
  document.body.append(field);
  field.select();
  try {
    return document.execCommand('copy');
  } catch {
    return false;
  } finally {
    field.remove();
    previousFocus?.focus({ preventScroll: true });
  }
}

/**
 * Initialize clipboard copy buttons using Invoker Commands with a click fallback.
 */
function initCopyButtons() {
  const timers = new WeakMap();
  let lastAnnouncement = '';

  const reportCopyState = (button, ok) => {
    const tip = button.nextElementSibling;
    clearTimeout(timers.get(button));
    button.removeAttribute('data-copied');
    button.removeAttribute('data-failed');

    let message = ok ? 'Copied' : 'Copy failed';
    if (message === lastAnnouncement) {
      message += '\u00A0';
    }
    lastAnnouncement = message;

    if (tip) tip.textContent = '';
    void button.offsetWidth;
    button.setAttribute(ok ? 'data-copied' : 'data-failed', '');

    if (tip) {
      requestAnimationFrame(() => {
        tip.textContent = message;
      });
    }

    timers.set(
      button,
      setTimeout(() => {
        button.removeAttribute('data-copied');
        button.removeAttribute('data-failed');
        if (tip) tip.textContent = '';
      }, 2000)
    );
  };

  const copyFromTarget = async (button, target) => {
    if (!button || !target) return;
    const text = target.matches('input, textarea')
      ? target.value
      : target.innerText.trim();
    if (!text) return;

    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        reportCopyState(button, true);
        return;
      }
      throw new Error('Clipboard API unavailable');
    } catch {
      reportCopyState(button, legacyCopy(text));
    }
  };

  if ('CommandEvent' in window) {
    document.addEventListener(
      'command',
      (event) => {
        if (event.command === '--copy') {
          copyFromTarget(event.source, event.target);
        }
      },
      true
    );
  } else {
    document.addEventListener('click', (event) => {
      if (event.defaultPrevented) return;
      const button = event.target.closest('button[command="--copy"]');
      if (!button) return;
      const targetId = button.getAttribute('commandfor');
      const target = targetId ? document.getElementById(targetId) : null;
      if (target) copyFromTarget(button, target);
    });
  }
}

/**
 * Verify resume PDF availability before download when running over HTTP/HTTPS,
 * preventing dead 404 navigation while the placeholder directory awaits the PDF.
 */
function initResumeLinks() {
  const resumeLinks = document.querySelectorAll('[data-resume-link]');
  const statusEl = document.querySelector('[data-resume-status]');
  if (!resumeLinks.length) return;

  const setResumeStatus = (message, state) => {
    if (!statusEl) return;
    statusEl.dataset.state = state;
    statusEl.textContent = message;
  };

  for (const link of resumeLinks) {
    link.addEventListener('click', async (event) => {
      if (window.location.protocol !== 'http:' && window.location.protocol !== 'https:') {
        return;
      }

      event.preventDefault();
      const href = link.getAttribute('href');
      const filename = link.getAttribute('download') || 'Ibrahim-Resume.pdf';
      if (!href) return;

      try {
        const response = await fetch(href, { method: 'HEAD' });
        if (response.ok) {
          setResumeStatus('Downloading resume PDF...', 'ready');
          const tempLink = document.createElement('a');
          tempLink.href = href;
          tempLink.download = filename;
          document.body.append(tempLink);
          tempLink.click();
          tempLink.remove();
          return;
        }
      } catch {
        // Fall through to helpful missing-file guidance.
      }

      setResumeStatus(
        'Resume PDF placeholder: add Ibrahim-Resume.pdf inside portfolio/assets/resume/ to enable download.',
        'pending'
      );
      document.getElementById('resume')?.scrollIntoView({
        behavior: reducedMotionMedia.matches ? 'auto' : 'smooth',
      });
    });
  }
}

/**
 * Reveal below-the-fold sections smoothly via Intersection Observer
 * when reduced motion is not requested.
 */
function initScrollReveal() {
  if (reducedMotionMedia.matches || !('IntersectionObserver' in window)) {
    return;
  }

  const blocks = Array.from(document.querySelectorAll('.reveal-block'));
  if (!blocks.length) return;

  document.documentElement.classList.add('reveal-ready');

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.remove('reveal-pending');
          entry.target.classList.add('is-revealed');
          observer.unobserve(entry.target);
        }
      }
    },
    { threshold: 0.1, rootMargin: '0px 0px -36px 0px' }
  );

  for (const block of blocks) {
    const rect = block.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.92) {
      block.classList.add('is-revealed');
    } else {
      block.classList.add('reveal-pending');
      observer.observe(block);
    }
  }
}

/**
 * Populate dynamic copyright year and wire the back-to-top button.
 */
function initFooterHelpers() {
  const yearEl = document.getElementById('copyright-year');
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  const backToTopBtn = document.getElementById('back-to-top');
  backToTopBtn?.addEventListener('click', () => {
    window.scrollTo({
      top: 0,
      behavior: reducedMotionMedia.matches ? 'auto' : 'smooth',
    });
    const mainHeading = document.getElementById('main-heading');
    mainHeading?.focus({ preventScroll: true });
  });
}

function initPortfolio() {
  initThemeController();
  initResponsiveNav();
  initSkillFilters();
  initProjectsAndModal();
  initCopyButtons();
  initResumeLinks();
  initScrollReveal();
  initFooterHelpers();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initPortfolio);
} else {
  initPortfolio();
}
