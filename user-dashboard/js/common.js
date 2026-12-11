(function () {
  'use strict';

  async function injectDashboardComponents() {
    const sidebarPlaceholder = document.getElementById('tbAppSidebarInclude');
    const topbarPlaceholder = document.getElementById('tbAppTopbarInclude');
    const v = '4'; // Cache bust version

    // Store the injected markup under a version-suffixed key so that shipping a
    // new sidebar/topbar (or bumping `v`) invalidates the sessionStorage copy
    // immediately, instead of leaving an already-open tab on stale markup.
    const cachedSidebar = sessionStorage.getItem(`cp_sidebar_html_v${v}`);
    const cachedTopbar = sessionStorage.getItem(`cp_topbar_html_v${v}`);

    if (sidebarPlaceholder) {
      if (cachedSidebar) {
        sidebarPlaceholder.outerHTML = cachedSidebar;
        initSidebarEvents();
      }
      try {
        const res = await fetch(`/shared/app-sidebar.html?v=${v}`);
        if (res.ok) {
          const html = await res.text();
          if (html !== cachedSidebar) {
            sessionStorage.setItem(`cp_sidebar_html_v${v}`, html);
            if (!cachedSidebar) {
              sidebarPlaceholder.outerHTML = html;
              initSidebarEvents();
            }
          }
        }
      } catch (e) { console.error('Sidebar injection failed', e); }
    }

    if (topbarPlaceholder) {
      if (cachedTopbar) {
        topbarPlaceholder.outerHTML = cachedTopbar;
        initTopbarEvents();
      }
      try {
        const res = await fetch(`/shared/app-topbar.html?v=${v}`);
        if (res.ok) {
          const html = await res.text();
          if (html !== cachedTopbar) {
            sessionStorage.setItem(`cp_topbar_html_v${v}`, html);
            if (!cachedTopbar) {
              topbarPlaceholder.outerHTML = html;
              initTopbarEvents();
            }
          }
        }
      } catch (e) { console.error('Topbar injection failed', e); }
    }
  }

  function initSidebarEvents() {
    highlightActiveNav();

    // Use Event Delegation on document.body for robust mobile menu handling.
    // This solves the race condition where HTML injection happens after listener binding.
    document.body.addEventListener('click', (e) => {
      const target = e.target;

      // Open Menu
      if (target.closest('#menuBtn')) {
        openSidebar();
      }

      // Close Menu (✕ button or Overlay)
      if (target.closest('#sidebarClose') || target.closest('#sidebarOverlay')) {
        closeSidebar();
      }

      // Close on Nav Link click (Mobile only)
      if (target.closest('.sidebar .nav-item[href]')) {
        if (window.matchMedia('(max-width: 1199px)').matches) {
          closeSidebar();
        }
      }

      // Logout Button
      if (target.closest('#logoutBtn')) {
        logoutNow();
      }
    });

    initUserSidebarCollapse();
  }

  function initTopbarEvents() {
    const pageTitleEl = document.getElementById('pageTitle');
    if (pageTitleEl) {
      const rawTitle = document.title || '';
      const titleText = rawTitle
        .replace(/\|?\s*CarryParcel\s*\|?/gi, '')
        .replace(/—\s*CarryParcel/gi, '')
        .replace(/-\s*CarryParcel/gi, '')
        .replace(/CarryParcel\s*—\s*/gi, '')
        .replace(/CarryParcel\s*-\s*/gi, '')
        .trim();
      pageTitleEl.textContent = titleText || 'Dashboard Overview';
    }

    personalizeUser();
    const userChip = document.getElementById('userChip');
    if (userChip) {
      userChip.setAttribute('role', 'button');
      userChip.setAttribute('tabindex', '0');
      userChip.setAttribute('aria-haspopup', 'menu');
      userChip.setAttribute('aria-expanded', 'false');
      const setUserMenuOpen = (open) => {
        userChip.classList.toggle('open', open);
        userChip.setAttribute('aria-expanded', open ? 'true' : 'false');
      };
      userChip.addEventListener('click', (e) => {
        e.stopPropagation();
        if (e.target.closest('.user-menu')) return;
        setUserMenuOpen(!userChip.classList.contains('open'));
      });
      userChip.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        e.preventDefault();
        setUserMenuOpen(!userChip.classList.contains('open'));
      });
      document.getElementById('userMenu')?.addEventListener('click', (e) => e.stopPropagation());
      document.addEventListener('click', closeUserMenu);
    }
    const globalSearch = document.getElementById('globalSearch');
    if (globalSearch) {
      globalSearch.addEventListener('click', () => { window.location.href = 'search.html'; });
      globalSearch.addEventListener('input', () => { window.location.href = `search.html?q=${encodeURIComponent(globalSearch.value)}`; });
    }
    document.getElementById('topbarLogoutLink')?.addEventListener('click', (e) => {
      e.preventDefault();
      closeUserMenu();
      logoutNow();
    });
    document.querySelectorAll('.user-menu a, .user-menu button').forEach((link) => {
      if (link.dataset.boundProfile) return;
      link.dataset.boundProfile = 'true';
      const text = link.textContent.trim().toLowerCase();
      if (text.includes('my profile')) {
        link.addEventListener('click', (e) => { e.preventDefault(); closeUserMenu(); openProfileModal('profile'); });
      }
      if (text.includes('settings')) {
        link.addEventListener('click', (e) => { e.preventDefault(); closeUserMenu(); openProfileModal('settings'); });
      }
      if (text.includes('privacy mode') || text.includes('balances')) {
        link.addEventListener('click', (e) => {
          e.preventDefault();
          setPrivacyMode(!isPrivacyMode());
        });
      }
    });

    // Delegated event listener on body as fail-safe for dynamically injected topbars
    document.body.addEventListener('click', (e) => {
      const link = e.target.closest('#userMenu a, #userMenu button, .user-menu a, .user-menu button');
      if (!link) return;
      const text = link.textContent.trim().toLowerCase();
      if (text.includes('my profile')) {
        e.preventDefault();
        closeUserMenu();
        openProfileModal('profile');
      } else if (text.includes('settings')) {
        e.preventDefault();
        closeUserMenu();
        openProfileModal('settings');
      }
    });

    const userMenu = document.getElementById('userMenu');
    if (userMenu && !userMenu.querySelector('.privacy-toggle-btn')) {
       const hr = userMenu.querySelector('hr');
       const toggleHtml = `
         <button type="button" class="user-menu-btn privacy-toggle-btn">
           <i class="fa-solid fa-eye"></i> <span class="btn-label">Hide Balances</span>
         </button>
       `;
       if (hr) hr.insertAdjacentHTML('beforebegin', toggleHtml);
       else userMenu.insertAdjacentHTML('beforeend', toggleHtml);

       const newBtn = userMenu.querySelector('.privacy-toggle-btn');
       newBtn?.addEventListener('click', (e) => {
          e.preventDefault();
          setPrivacyMode(!isPrivacyMode());
       });
    }
    updatePrivacyUI();
  }

  injectDashboardComponents();

  const toast = document.getElementById('toast');
  let toastTimer;
  // MUST be declared here (top of IIFE) — renderProfileAvatar() references
  // this variable and renderProfileAvatar is called inside personalizeUser()
  // which runs at line ~152, long before the old `let profilePhotoCacheBust`
  // declaration at line ~628 would have been reached. A `let` in the TDZ
  // (Temporal Dead Zone) throws ReferenceError, which was the root cause of
  // the "Cannot access 'profilePhotoCacheBust' before initialization" error.
  let profilePhotoCacheBust = null;
  const API_ORIGIN = window.APP_CONFIG?.API_BASE_URL;

  function showToast(message, type) {
    if (!toast) return;
    clearTimeout(toastTimer);
    const icons = {
      success: 'fa-circle-check',
      error: 'fa-circle-exclamation',
      warning: 'fa-triangle-exclamation',
      info: 'fa-circle-info',
    };
    const icon = document.createElement('i');
    icon.className = `fa-solid ${icons[type] || icons.info}`;
    icon.setAttribute('aria-hidden', 'true');
    toast.replaceChildren(icon, document.createTextNode(String(message ?? '')));
    toast.className = 'toast show' + (type ? ' ' + type : '');
    toastTimer = setTimeout(() => toast.classList.remove('show'), 2800);
  }
  window.showToast = showToast;

  function escapeHTML(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /**
   * Sanitizes a string for safe usage in innerHTML.
   * In a real production app, use DOMPurify. This is a lightweight heuristic fallback.
   */
  function sanitizeHTML(html) {
    if (!html) return '';
    // Allow only specific safe tags and attributes if needed, but for now,
    // we'll just escape the most common dangerous ones or use this as a wrapper.
    return html; // Placeholder: in this project we primarily use escapeHTML() inside templates.
  }

  function authHeaders() {
    const token = getAuthToken() || parseStoredUser()?.token;
    const headers = {
      'Content-Type': 'application/json',
    };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    return headers;
  }

  /**
   * Creates fetch options with auth headers and credentials for cookie-based auth
   * @param {Object} options - Additional fetch options
   * @returns {Object} Fetch options with headers and credentials
   */
  function authFetchOptions(options = {}) {
    return {
      ...options,
      headers: {
        ...authHeaders(),
        ...(options.headers || {}),
      },
      credentials: 'include',
    };
  }

  function getAuthToken() {
    if (typeof document === 'undefined') return null;
    try {
      const match = document.cookie.split('; ').find((entry) => entry.startsWith('carryparcel_session='));
      if (!match) return null;
      return decodeURIComponent(match.split('=').slice(1).join('=')) || null;
    } catch (error) {
      return null;
    }
  }

  function setButtonLoading(button, isLoading, loadingText) {
    if (!button) return;
    let label = button.querySelector('.btn-label');
    if (!label) {
      // Auto-wrap content in btn-label for consistency
      const content = button.innerHTML;
      button.innerHTML = `<span class="btn-label">${content}</span><span class="spinner" aria-hidden="true"></span>`;
      label = button.querySelector('.btn-label');
    }
    const spinner = button.querySelector('.spinner');

    if (isLoading) {
      if (!button.dataset.originalLabel) {
        button.dataset.originalLabel = label.innerHTML;
      }
      if (loadingText) label.innerHTML = loadingText;
      button.classList.add('btn-loading');
      button.disabled = true;
    } else {
      if (button.dataset.originalLabel) {
        label.innerHTML = button.dataset.originalLabel;
      }
      button.classList.remove('btn-loading');
      button.disabled = false;
    }
    button.setAttribute('aria-busy', String(isLoading));
  }

  /**
   * Global Form Lock System
   * Prevents double-submission and interaction while processing.
   */
  function FormLock(form, isLocked, options = {}) {
    if (!form) return;
    const {
      submitBtn = form.querySelector('button[type="submit"]'),
      loadingText = 'Processing...',
      lockInputs = true
    } = options;

    if (isLocked) {
      form.classList.add('form-locked');
      if (submitBtn) setButtonLoading(submitBtn, true, loadingText);
      if (lockInputs) {
        form.querySelectorAll('input, select, textarea, button:not([type="submit"])').forEach(el => {
          if (!el.hasAttribute('disabled')) {
            el.setAttribute('data-was-disabled', 'false');
            el.disabled = true;
          } else {
            el.setAttribute('data-was-disabled', 'true');
          }
        });
      }
    } else {
      form.classList.remove('form-locked');
      if (submitBtn) setButtonLoading(submitBtn, false);
      if (lockInputs) {
        form.querySelectorAll('input, select, textarea, button').forEach(el => {
          if (el.getAttribute('data-was-disabled') === 'false') {
            el.disabled = false;
          }
          el.removeAttribute('data-was-disabled');
        });
      }
    }
  }

  function formatDate(iso, options) {
    if (window.CarryParcelDate) return window.CarryParcelDate.formatDateTime(iso);
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return 'Date unavailable';
    return date.toLocaleDateString('en-IN', options || { day: 'numeric', month: 'short' });
  }

  function formatPaise(paise) {
    const p = Number(paise) || 0;
    return '₹' + (p / 100).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function toPaise(rupees) {
    return Math.round(Number(rupees || 0) * 100);
  }

  function statusBadge(status) {
    const s = String(status || '').toLowerCase();
    const label = s.replace(/_/g, ' ');
    let tagClass = 'tag--pending';
    let icon = 'fa-clock';
    if (['accepted', 'pickup_point_selected'].includes(s)) {
      tagClass = 'tag--accepted'; icon = 'fa-check';
    } else if (['pickup_confirmed', 'in_transit', 'delivery_point_pending', 'delivery_point_selected', 'processing'].includes(s)) {
      tagClass = 'tag--in_transit'; icon = 'fa-truck-fast';
    } else if (['delivered', 'completed', 'paid', 'released', 'approved'].includes(s)) {
      tagClass = 'tag--delivered'; icon = 'fa-circle-check';
    } else if (s.includes('cancel') || ['failed', 'rejected'].includes(s)) {
      tagClass = 'tag--cancelled'; icon = 'fa-circle-xmark';
    } else if (['held', 'disputed'].includes(s)) {
      tagClass = 'tag--held'; icon = 'fa-shield-halved';
    }
    return `<span class="tag ${tagClass}"><i class="fa-solid ${icon}"></i> ${escapeHTML(label)}</span>`;
  }

  function highlightActiveNav() {
    const currentPath = window.location.pathname.split('/').pop() || 'overview.html';
    // Clear previous active states first
    document.querySelectorAll('.nav-group').forEach(g => g.classList.remove('has-active'));

    document.querySelectorAll('.sidebar .nav-item').forEach((item) => {
      const href = item.getAttribute('href') || '';
      const targetFile = href.split('/').pop().split('?')[0];
      const isActive = targetFile && currentPath.toLowerCase() === targetFile.toLowerCase();

      if (isActive) {
        item.classList.add('active');
        // Highlighting for the parent section heading
        item.closest('.nav-group')?.classList.add('has-active');
      } else if (targetFile && !item.hasAttribute('data-keep-active')) {
        item.classList.remove('active');
      }
    });
  }

  function isPrivacyMode() {
    return localStorage.getItem('tb_privacy_mode') === 'true';
  }

  function setPrivacyMode(enabled) {
    localStorage.setItem('tb_privacy_mode', String(enabled));
    // Dispatch both the legacy and canonical event names. Some modules still
    // listen for the older 'travelbuddy:*' name (profile.js, wallet.js) while
    // others use 'carryparcel:*' (overview.js); emitting both keeps every
    // listener in sync when the preference is toggled.
    document.dispatchEvent(new CustomEvent('travelbuddy:privacy-toggled', { detail: { enabled } }));
    document.dispatchEvent(new CustomEvent('carryparcel:privacy-toggled', { detail: { enabled } }));
    showToast(`Privacy mode ${enabled ? 'enabled (balances hidden)' : 'disabled'}.`, 'info');
    updatePrivacyUI();
  }

  function updatePrivacyUI() {
    const isPrivate = isPrivacyMode();
    document.querySelectorAll('.privacy-toggle-btn').forEach(btn => {
      btn.classList.toggle('active', isPrivate);
      const icon = btn.querySelector('i');
      if (icon) {
        icon.className = isPrivate ? 'fa-solid fa-eye-slash' : 'fa-solid fa-eye';
      }
      const label = btn.querySelector('.btn-label');
      if (label) label.textContent = isPrivate ? 'Show Balances' : 'Hide Balances';
    });
  }

  // ---- Appearance (light / dark) -------------------------------------------
  // Persisted in localStorage under 'tb_theme' ('light' | 'dark'). When unset we
  // follow the OS via prefers-color-scheme. shared/auth-guard.js applies the
  // same value synchronously in <head> so the first paint never flashes.
  const THEME_KEY = 'tb_theme';

  function getTheme() {
    const stored = localStorage.getItem(THEME_KEY);
    return stored === 'light' || stored === 'dark' ? stored : null;
  }

  function getSystemTheme() {
    return (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light';
  }

  function getEffectiveTheme() {
    return getTheme() || getSystemTheme();
  }

  function applyTheme() {
    const theme = getEffectiveTheme();
    document.documentElement.setAttribute('data-theme', theme);
    document.documentElement.style.colorScheme = theme;
  }

  function setTheme(theme) {
    if (theme === 'light' || theme === 'dark') {
      localStorage.setItem(THEME_KEY, theme);
    } else {
      localStorage.removeItem(THEME_KEY);
    }
    applyTheme();
    document.dispatchEvent(new CustomEvent('travelbuddy:theme-changed', { detail: { theme: getEffectiveTheme() } }));
  }

  // Keep following the OS while the user has no explicit preference.
  try {
    if (window.matchMedia) {
      window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
        if (!getTheme()) applyTheme();
      });
    }
  } catch (e) { /* older browsers: matchMedia listener may be unsupported */ }
  applyTheme();

  // ---- AI assistant preference ---------------------------------------------
  // Enabled by default (matches the Android app). Persisted in localStorage
  // under 'tb_ai_assistant'. When disabled the assistant bundle is never loaded,
  // so it cannot reopen on later navigation.
  const AI_ASSISTANT_KEY = 'tb_ai_assistant';

  function isAiAssistantEnabled() {
    return false; // Chatbot UI hidden
  }

  function setAiAssistantEnabled(enabled) {
    localStorage.setItem(AI_ASSISTANT_KEY, String(Boolean(enabled)));
    document.querySelectorAll('.tb-ai-widget').forEach((el) => el.remove());
  }

  // Display-only money mask for privacy mode. It only changes on-screen text —
  // it never touches stored values, API payloads, receipts or exports.
  function formatPaisePrivate(paise) {
    return isPrivacyMode() ? '••••' : formatPaise(paise);
  }

  function loadAsset(url, type) {
    if (type === 'css') {
      if (!document.querySelector(`link[href="${url}"]`)) {
        var link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = url;
        document.head.appendChild(link);
      }
    } else {
      if (!document.querySelector(`script[src="${url}"]`)) {
        var script = document.createElement('script');
        script.src = url;
        script.defer = true;
        document.body.appendChild(script);
      }
    }
  }

  window.CarryParcel = window.CarryParcel || {};
  Object.assign(window.CarryParcel, {
    API_ORIGIN,
    escapeHTML,
    authHeaders,
    authFetchOptions,
    getAuthToken,
    setButtonLoading,
    FormLock,
    formatDate,
    formatPaise,
    formatRupees: formatPaise,
    toPaise,
    statusBadge,
    highlightActiveNav,
    isPrivacyMode,
    setPrivacyMode,
    formatPaisePrivate,
    getTheme,
    getEffectiveTheme,
    setTheme,
    isAiAssistantEnabled,
    setAiAssistantEnabled,
    showToast,
    parseStoredUser,
    saveStoredUser,
    personalizeUser,
    attachRipple,
    openProfileModal,
    closeProfileModal
  });
  window.personalizeUser = personalizeUser;

  const fetchCache = new Map();
  const inFlightRequests = new Map();

  /**
   * Enhanced fetch with memory caching, request deduplication, and 429 backoff.
   * @param {string} url
   * @param {Object} options
   * @param {number} ttl - Cache TTL in milliseconds (default 0, no cache)
   * @param {number} maxRetries - Max retries for 429 (default 3)
   */
  async function fetchWithCache(url, options = {}, ttl = 0, maxRetries = 3) {
    const reqOptions = {
      ...options,
      credentials: options.credentials || 'include',
      headers: {
        ...authHeaders(),
        ...(options.headers || {})
      }
    };
    const method = reqOptions.method || 'GET';
    const isAuthEndpoint = typeof url === 'string' && (url.includes('/api/auth/') || url.includes('/api/admin/me'));
    const isCacheable = method === 'GET' && ttl > 0 && !isAuthEndpoint;
    const cacheKey = `${url}:${JSON.stringify(reqOptions.headers || {})}`;

    if (isCacheable) {
      const cached = fetchCache.get(cacheKey);
      if (cached && (Date.now() - cached.timestamp) < ttl) {
        return Promise.resolve(cached.data.clone());
      }
    }

    // Request Deduplication
    if (inFlightRequests.has(cacheKey)) {
      const pending = await inFlightRequests.get(cacheKey);
      return pending.clone();
    }

    const makeRequest = async (attempt = 0) => {
      const requestPromise = fetch(url, reqOptions);
      inFlightRequests.set(cacheKey, requestPromise);

      try {
        const response = await requestPromise;

        // Handle 429 with exponential backoff
        if (response.status === 429 && attempt < maxRetries) {
          const retryAfter = response.headers.get('Retry-After');
          let delay = retryAfter ? parseInt(retryAfter, 10) * 1000 : Math.min(1000 * Math.pow(2, attempt) + Math.random() * 1000, 30000);
          console.warn(`[fetchWithCache] 429 received for ${url}, retrying in ${delay}ms (attempt ${attempt + 1}/${maxRetries})`);
          await new Promise(r => setTimeout(r, delay));
          inFlightRequests.delete(cacheKey);
          return makeRequest(attempt + 1);
        }

        if (response.status === 403) {
          const clone = response.clone();
          clone.json().then(errData => {
            if (errData && (errData.code === 'MOBILE_VERIFICATION_REQUIRED' || (errData.onboarding && errData.onboarding.mobileVerificationRequired))) {
              const storedUser = parseStoredUser();
              if (storedUser && storedUser.isPhoneVerified === true) {
                console.warn('[Auth] Received 403 MOBILE_VERIFICATION_REQUIRED, but stored user is verified. Suppressing redirect loop.');
                return;
              }
              if (!window.location.pathname.includes('/mobile-verification/')) {
                const returnTo = window.location.pathname + window.location.search;
                window.location.replace(`../mobile-verification/index.html?redirect=${encodeURIComponent(returnTo)}`);
              }
            }
          }).catch(() => {});
        }

        if (response.ok && isCacheable) {
          fetchCache.set(cacheKey, {
            timestamp: Date.now(),
            data: response.clone()
          });
        }
        return response;
      } finally {
        inFlightRequests.delete(cacheKey);
      }
    };

    return makeRequest();
  }

  function clearClientCache() {
    fetchCache.clear();
    inFlightRequests.clear();
  }

  function clearAllUserCaches() {
    clearClientCache();
    localStorage.removeItem('carryParcelUser');
    localStorage.removeItem('cp_dashboard_data');
    localStorage.removeItem('tb_parcels_cache');
    localStorage.removeItem('carryParcelLoggedIn');
    localStorage.removeItem('carryParcelAdminLoggedIn');
    localStorage.removeItem('carryParcelAdmin');
  }

  window.CarryParcel.fetchWithCache = fetchWithCache;
  window.CarryParcel.clearClientCache = clearClientCache;
  window.CarryParcel.clearAllUserCaches = clearAllUserCaches;

  async function parseJsonSafe(res) {
    try {
      return await res.json();
    } catch (err) {
      return {};
    }
  }

  function requestErrorMessage(status, fallback) {
    if (status === 401) return 'Your session has expired. Please log in again.';
    if (status === 403) return "You don't have permission to perform this action.";
    if (status === 404) return fallback || 'Requested item was not found.';
    if (status >= 500) return fallback || 'Unable to complete the request.';
    return fallback || 'Unable to complete the request.';
  }

  window.CarryParcel.parseJsonSafe = parseJsonSafe;
  window.CarryParcel.requestErrorMessage = requestErrorMessage;

  /**
   * Safe standalone ripple binder for programmatic attachments.
   */
  function attachRipple(button) {
    if (!button || !(button instanceof Element)) return;
    if (button.dataset.hasRippleAttached) return;
    button.dataset.hasRippleAttached = 'true';

    button.addEventListener('click', function (e) {
      if (button.classList.contains('btn-loading') || button.disabled) return;
      const rect = button.getBoundingClientRect();
      const ripple = document.createElement('span');
      const size = Math.max(rect.width, rect.height);

      ripple.className = 'ripple';
      ripple.style.width = ripple.style.height = size + 'px';

      const x = e.clientX > 0 ? (e.clientX - rect.left) : (rect.width / 2);
      const y = e.clientY > 0 ? (e.clientY - rect.top) : (rect.height / 2);

      ripple.style.left = (x - size / 2) + 'px';
      ripple.style.top = (y - size / 2) + 'px';

      button.appendChild(ripple);
      ripple.addEventListener('animationend', () => ripple.remove());
    });
  }

  /**
   * Universal Ripple Effect with Event Delegation.
   * Standardizes click animations and prevents layout shifting.
   */
  function initGlobalRipples() {
    const rippleSelector = `
      .btn-primary, .btn-secondary, .btn-ghost, .btn-danger, .btn-success,
      .tab-btn, .filter-pill, .filter-btn, .main-tab-btn, .accept-btn, .bar-btn,
      .quick-amount-pill, .payout-type-card, .order-success-actions button,
      .accepted-user-btn, .history-card, .tl-item
    `.trim().replace(/\s+/g, ' ');

    document.body.addEventListener('click', function (e) {
      const button = e.target.closest(rippleSelector);
      if (!button || button.classList.contains('btn-loading') || button.disabled) return;

      const rect = button.getBoundingClientRect();
      const ripple = document.createElement('span');
      const size = Math.max(rect.width, rect.height);

      ripple.className = 'ripple';
      ripple.style.width = ripple.style.height = size + 'px';

      // Determine click coordinates for the ripple center
      // Handle keyboard clicks (clientX=0) by centering the ripple
      const x = e.clientX > 0 ? (e.clientX - rect.left) : (rect.width / 2);
      const y = e.clientY > 0 ? (e.clientY - rect.top) : (rect.height / 2);

      ripple.style.left = (x - size / 2) + 'px';
      ripple.style.top = (y - size / 2) + 'px';

      button.appendChild(ripple);
      ripple.addEventListener('animationend', () => ripple.remove());
    });
  }

  initGlobalRipples();

  function parseStoredUser() {
    try {
      return JSON.parse(localStorage.getItem('carryParcelUser') || '{}');
    } catch (err) {
      return {};
    }
  }

  function saveStoredUser(user) {
    localStorage.setItem('carryParcelUser', JSON.stringify(user || {}));
  }

  function getDisplayName(user) {
    const first = (user.firstName || '').trim();
    const last = (user.lastName || '').trim();
    const full = `${first} ${last}`.trim();
    return full || user.name || 'CarryParcel';
  }

  function getInitials(name) {
    return name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join('') || 'CP';
  }

  function personalizeUser(user) {
    const u = user || parseStoredUser();
    if (!u || !u.firstName) return;
    const name = getDisplayName(u);
    const avatar = document.querySelector('.user-chip .avatar');
    const nameEl = document.querySelector('.user-chip .user-name');
    const greeting = document.getElementById('overviewGreeting');

    if (avatar) renderProfileAvatar(avatar, u, name);
    if (nameEl) nameEl.textContent = name;
    if (greeting) greeting.textContent = `Welcome back, ${name.split(' ')[0]}`;
  }

  let authSeq = 0;

  async function refreshCurrentUser() {
    const currentSeq = ++authSeq;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 8000);

    try {
      const res = await fetch(`${API_ORIGIN}/api/auth/me`, authFetchOptions({
        signal: controller.signal
      }));

      clearTimeout(timeoutId);
      if (currentSeq !== authSeq) return parseStoredUser();

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        if (res.status === 401) {
          clearAllUserCaches();
          if (window.resolveCarryParcelAuth) window.resolveCarryParcelAuth(false);
          return {};
        }
        if (res.status === 403 && (data.code === 'MOBILE_VERIFICATION_REQUIRED' || data.onboarding?.mobileVerificationRequired)) {
          if (!window.location.pathname.includes('/mobile-verification/')) {
            const returnTo = window.location.pathname + window.location.search;
            window.location.replace(`../mobile-verification/index.html?redirect=${encodeURIComponent(returnTo)}`);
          }
          return {};
        }
        if (window.resolveCarryParcelAuth) window.resolveCarryParcelAuth(false);
        return {};
      }

      if (data.user) {
        const stored = parseStoredUser();
        if (stored.id && stored.id !== data.user.id) {
          clearAllUserCaches();
        }

        saveStoredUser(data.user);
        personalizeUser(data.user);
        populateProfileForms(data.user);
        document.dispatchEvent(new CustomEvent('travelbuddy:user-refreshed', { detail: { user: data.user } }));

        if (data.user.isPhoneVerified === false) {
          if (!window.location.pathname.includes('/mobile-verification/')) {
            const returnTo = window.location.pathname + window.location.search;
            window.location.replace(`../mobile-verification/index.html?redirect=${encodeURIComponent(returnTo)}`);
            return data.user;
          }
        }

        if (data.onboarding && !data.onboarding.completed && !document.querySelector('.cp-onboarding-overlay')) {
          try {
            if (!window.CarryParcel?.startOnboardingWizard) {
              const css = document.createElement('link');
              css.rel = 'stylesheet';
              css.href = '../shared/onboarding-wizard.css?v=1';
              document.head.appendChild(css);

              const js = document.createElement('script');
              js.src = '../shared/onboarding-wizard.js?v=1';
              js.onload = () => {
                window.CarryParcel?.startOnboardingWizard?.({
                  onboarding: data.onboarding,
                  onComplete: () => {
                    saveStoredUser({ ...data.user, onboarding: { completed: true } });
                    personalizeUser(data.user);
                  }
                });
              };
              js.onerror = (err) => console.warn('Onboarding script load suppressed:', err);
              document.head.appendChild(js);
            } else {
              window.CarryParcel.startOnboardingWizard({
                onboarding: data.onboarding,
                onComplete: () => {
                  saveStoredUser({ ...data.user, onboarding: { completed: true } });
                  personalizeUser(data.user);
                }
              });
            }
          } catch (e) {}
        }

        if (window.resolveCarryParcelAuth) window.resolveCarryParcelAuth(true);
        return data.user;
      }

      if (window.resolveCarryParcelAuth) window.resolveCarryParcelAuth(false);
      return {};
    } catch (err) {
      if (currentSeq !== authSeq) return parseStoredUser();
      const stored = parseStoredUser();
      if (stored && stored.id) {
        personalizeUser(stored);
        if (window.resolveCarryParcelAuth) window.resolveCarryParcelAuth(true);
        return stored;
      }
      if (window.resolveCarryParcelAuth) window.resolveCarryParcelAuth(false);
      return {};
    }
  }

  window.CarryParcel.getCurrentUser = refreshCurrentUser;

  async function refreshMessageBadge() {
    const badge = document.getElementById('navMsgBadge');
    if (!badge || document.getElementById('conversationSearch')) return;

    try {
      const res = await fetchWithCache(`${API_ORIGIN}/api/messages/unread-count`, { headers: authHeaders() }, 15000); // 15s cache
      const data = await res.json();
      if (!res.ok) return;
      const count = Number(data.count || 0);
      badge.textContent = count;
      badge.style.display = count ? '' : 'none';
    } catch (err) {
      console.error('Message badge refresh failed:', err);
    }
  }

  // ---------- Notification -> page routing (shared by the popup toast and the Notifications list) ----------
  // Small icon/color set used for the popup toast. notifications.js keeps
  // its own slightly larger copy for the full list, but both should agree
  // on the common types.
  const NOTIF_TYPE_META = {
    parcel_posted: { icon: 'fa-route', color: '#0D6EFD' },
    parcel_accepted: { icon: 'fa-box', color: '#0D6EFD' },
    parcel_status: { icon: 'fa-truck-fast', color: '#F5A524' },
    parcel_deleted: { icon: 'fa-trash', color: '#667085' },
    parcel_cancelled: { icon: 'fa-ban', color: '#DC3545' },
    message: { icon: 'fa-message', color: '#7C5CFC' },
    wallet_added: { icon: 'fa-indian-rupee-sign', color: '#17A673' },
    wallet_refunded: { icon: 'fa-indian-rupee-sign', color: '#17A673' },
    wallet_topup_required: { icon: 'fa-wallet', color: '#DC3545' },
    cash_payment_due: { icon: 'fa-money-bill-wave', color: '#F5A524' },
    earning_added: { icon: 'fa-sack-dollar', color: '#17A673' },
    reward_added: { icon: 'fa-gift', color: '#17A673' },
    rating_received: { icon: 'fa-star', color: '#F5A524' },
    rating_request: { icon: 'fa-comment-dots', color: '#0D6EFD' },
  };
  const NOTIF_DEFAULT_META = { icon: 'fa-bell', color: '#0D6EFD' };

  // Types that belong on the wallet/payments screen.
  const PAYMENT_NOTIF_TYPES = new Set([
    'wallet_added', 'wallet_refunded', 'wallet_topup_required',
    'cash_payment_due', 'earning_added', 'reward_added',
  ]);
  // Types for a parcel that's already finished/removed - nothing left to
  // track live, so History (the archive) is the right destination.
  const HISTORY_NOTIF_TYPES = new Set(['parcel_deleted', 'parcel_cancelled']);
  // Types for a parcel that's still an active, trackable journey.
  const TRACK_NOTIF_TYPES = new Set(['parcel_posted', 'parcel_accepted', 'parcel_status', 'rating_request', 'rating_received']);

  // Every dashboard page lives in this same folder, so plain relative paths
  // (no ../user-dashboard/ prefix) work from any of them.
  function getNotificationRoute(notification) {
    if (!notification || !notification.type) return null;
    const type = notification.type;
    const parcelId = notification.relatedParcel;
    const meta = notification.meta || {};

    if (type === 'post_parcel_reminder') return 'post.html';
    if (type === 'traveler_opportunity_reminder') return 'parcels.html';
    if (type === 'message') {
      const params = new URLSearchParams();
      if (meta.conversationId) params.set('conversation', meta.conversationId);
      else if (parcelId) params.set('parcel', parcelId);
      const qs = params.toString();
      return `messages.html${qs ? `?${qs}` : ''}`;
    }
    if (PAYMENT_NOTIF_TYPES.has(type)) return 'payments.html';
    if (HISTORY_NOTIF_TYPES.has(type)) return 'history.html';
    if (TRACK_NOTIF_TYPES.has(type)) return `track.html${parcelId ? `?id=${encodeURIComponent(parcelId)}` : ''}`;
    // Unknown/future notification types still land somewhere useful.
    return 'notifications.html';
  }

  async function markNotificationRead(id) {
    if (!id) return;
    try {
      await fetch(`${API_ORIGIN}/api/notifications/${encodeURIComponent(id)}/read`, {
        method: 'PATCH',
        headers: authHeaders(),
      });
    } catch (err) {
      console.error('mark notification read failed:', err);
    }
  }

  window.CarryParcel.getNotificationRoute = getNotificationRoute;
  window.CarryParcel.markNotificationRead = markNotificationRead;

  // ---------- Notification bell badge + real-time push (shared across every dashboard page) ----------
  function setNotifBadge(count) {
    const navNotifBadge = document.getElementById('navNotifBadge');
    const bellDot = document.getElementById('bellDot');
    const bellBtn = document.getElementById('bellBtn');
    if (navNotifBadge) {
      navNotifBadge.textContent = count;
      navNotifBadge.style.display = count ? '' : 'none';
    }
    if (bellDot) bellDot.classList.toggle('hidden', count === 0);
    if (bellBtn && count > 0) {
      // A quick shake/pulse on the bell so a new arrival is noticeable even
      // if the toast is missed - restart the animation on every call by
      // removing then re-adding the class on the next frame.
      bellBtn.classList.remove('bell-ring');
      void bellBtn.offsetWidth;
      bellBtn.classList.add('bell-ring');
    }
  }

  async function refreshNotifBadge() {
    try {
      const res = await fetchWithCache(`${API_ORIGIN}/api/notifications/unread-count`, { headers: authHeaders() }, 15000);
      const data = await res.json();
      if (!res.ok) return;
      setNotifBadge(Number(data.count || 0));
    } catch (err) {
      console.error('Notification badge refresh failed:', err);
    }
  }

  // Rich, clickable popup for a live notification - separate from the plain
  // showToast() used everywhere else for simple success/error feedback, so
  // this can carry an icon and a click-to-open action without changing the
  // signature every other showToast() call in the codebase relies on.
  let notifToastTimer;
  let notifToastRoute = null;
  function showNotificationPopup(notification) {
    if (!toast || !notification) return;
    const meta = NOTIF_TYPE_META[notification.type] || NOTIF_DEFAULT_META;
    const route = getNotificationRoute(notification);
    notifToastRoute = route;

    clearTimeout(toastTimer);
    clearTimeout(notifToastTimer);

    toast.innerHTML = `
      <span class="toast-notif-icon" style="background:${escapeHTML(meta.color)}"><i class="fa-solid ${escapeHTML(meta.icon)}"></i></span>
      <span class="toast-notif-body">
        <span class="toast-notif-text">${escapeHTML(notification.text || 'New notification')}</span>
        ${route ? '<span class="toast-notif-hint">Tap to view</span>' : ''}
      </span>
    `;
    toast.className = 'toast show notification-popup' + (route ? ' is-clickable' : '');
    // Restart the pop-in animation even if a toast is already showing.
    toast.classList.remove('toast-pop');
    void toast.offsetWidth;
    toast.classList.add('toast-pop');

    toast.onclick = route
      ? () => {
        markNotificationRead(notification.id);
        window.location.href = route;
      }
      : null;

    notifToastTimer = setTimeout(() => {
      toast.classList.remove('show');
      toast.onclick = null;
    }, 5000);
  }
  window.CarryParcel.showNotificationPopup = showNotificationPopup;

  // ---------- Ringtone ----------
  // Primary: the actual Microsoft Teams ringtone audio file, looped for as
  // long as the call keeps ringing. Falls back to a synthesized two-tone
  // chime (Web Audio API, no file needed) if the audio file fails to load
  // or the browser blocks playback.
  let ringtoneEl = null;
  let ringtoneCtx = null;
  let ringtoneInterval = null;

  function getRingtoneAudioEl() {
    if (ringtoneEl) return ringtoneEl;
    ringtoneEl = new Audio('../audio/incoming-call-ringtone.mp3');
    ringtoneEl.loop = true;
    ringtoneEl.preload = 'auto';
    return ringtoneEl;
  }

  function playRingtoneChime() {
    if (!ringtoneCtx) return;
    const now = ringtoneCtx.currentTime;
    // Short high-low-high-low chime, like Teams' call ring - two notes,
    // repeated twice per cycle with brief gaps between them.
    const notes = [
      { freq: 987.77, start: 0 },    // B5
      { freq: 1318.51, start: 0.20 }, // E6
      { freq: 987.77, start: 0.55 },
      { freq: 1318.51, start: 0.75 },
    ];
    notes.forEach(({ freq, start }) => {
      const osc = ringtoneCtx.createOscillator();
      const gain = ringtoneCtx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0, now + start);
      gain.gain.linearRampToValueAtTime(0.22, now + start + 0.02);
      gain.gain.linearRampToValueAtTime(0.22, now + start + 0.14);
      gain.gain.linearRampToValueAtTime(0, now + start + 0.18);
      osc.connect(gain).connect(ringtoneCtx.destination);
      osc.start(now + start);
      osc.stop(now + start + 0.2);
    });
  }

  function playSynthesizedFallback() {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      ringtoneCtx = new Ctx();
      ringtoneCtx.resume?.().catch(() => {});
      playRingtoneChime();
      ringtoneInterval = setInterval(playRingtoneChime, 1800);
    } catch (err) {
      console.error('Ringtone fallback playback failed:', err);
    }
  }

  function playRingtone() {
    stopRingtone();
    const audio = getRingtoneAudioEl();
    audio.currentTime = 0;
    const playPromise = audio.play();
    if (playPromise?.catch) {
      // Browsers can block audio.play() until the page has seen a user
      // gesture (e.g. the very first incoming call before the person has
      // clicked anything). If the mp3 is blocked, fall back to the
      // synthesized chime so the call still rings audibly either way.
      playPromise.catch(() => playSynthesizedFallback());
    }
  }

  function stopRingtone() {
    if (ringtoneEl) {
      ringtoneEl.pause();
      ringtoneEl.currentTime = 0;
    }
    clearInterval(ringtoneInterval);
    ringtoneInterval = null;
    if (ringtoneCtx) {
      try { ringtoneCtx.close(); } catch (err) { /* already closed */ }
      ringtoneCtx = null;
    }
  }

  window.CarryParcel.playRingtone = playRingtone;
  window.CarryParcel.stopRingtone = stopRingtone;

  // ---------- Global incoming-call popup (rings on every dashboard page, not just Messages) ----------
  // messages.html already has its own dedicated call modal + WebRTC handling
  // wired to its own socket connection. Both that socket and this shared one
  // are joined to the same user:<id> room, so both receive "incoming-call" -
  // this listener skips itself whenever messages.html's own modal element is
  // present, so the call isn't announced twice on that page.
  let activeIncomingCall = null;

  function ensureIncomingCallPopup() {
    let el = document.getElementById('tbIncomingCallPopup');
    if (el) return el;
    el = document.createElement('div');
    el.id = 'tbIncomingCallPopup';
    el.className = 'tb-call-popup hidden';
    el.innerHTML = `
      <div class="tb-call-popup-card">
        <div class="tb-call-popup-ring"><div class="tb-call-popup-avatar" id="tbCallPopupAvatar">TB</div></div>
        <div class="tb-call-popup-info">
          <strong id="tbCallPopupName">TravelBuddy user</strong>
          <span id="tbCallPopupSub"><i class="fa-solid fa-mobile-screen-button"></i> Incoming audio call...</span>
        </div>
        <div class="tb-call-popup-actions">
          <button type="button" class="tb-call-popup-btn tb-call-popup-reject" id="tbCallPopupReject" aria-label="Reject call">
            <i class="fa-solid fa-phone-slash"></i><span>Reject</span>
          </button>
          <button type="button" class="tb-call-popup-btn tb-call-popup-accept" id="tbCallPopupAccept" aria-label="Answer call">
            <i class="fa-solid fa-mobile-screen-button"></i><span>Answer</span>
          </button>
        </div>
      </div>
    `;
    document.body.appendChild(el);
    document.getElementById('tbCallPopupReject').addEventListener('click', rejectGlobalIncomingCall);
    document.getElementById('tbCallPopupAccept').addEventListener('click', acceptGlobalIncomingCall);
    return el;
  }

  function showGlobalIncomingCall(payload = {}) {
    const { callId, conversationId, fromName, fromPhoto } = payload;
    activeIncomingCall = { callId, conversationId, fromName, fromPhoto };
    const el = ensureIncomingCallPopup();
    const nameEl = document.getElementById('tbCallPopupName');
    const avatarEl = document.getElementById('tbCallPopupAvatar');
    if (nameEl) nameEl.textContent = fromName || 'TravelBuddy user';
    if (avatarEl) {
      const initials = (fromName || 'TB').trim().split(/\s+/).map((p) => p.charAt(0)).join('').slice(0, 2).toUpperCase();
      avatarEl.textContent = initials || 'TB';
    }
    el.classList.remove('hidden');
    // Restart the ring/pop animation even if a popup is already visible.
    el.classList.remove('show');
    void el.offsetWidth;
    el.classList.add('show');
    playRingtone();
  }

  function hideGlobalIncomingCall() {
    const el = document.getElementById('tbIncomingCallPopup');
    stopRingtone();
    if (!el) return;
    el.classList.remove('show');
    setTimeout(() => el.classList.add('hidden'), 200);
    activeIncomingCall = null;
  }

  function rejectGlobalIncomingCall() {
    if (!activeIncomingCall) return;
    // The backend expects "call:reject"; the previous "reject-call" event is
    // not handled anywhere, so rejecting never told the caller.
    window.TravelBuddy.socket?.emit('call:reject', { callId: activeIncomingCall.callId });
    hideGlobalIncomingCall();
  }

  function acceptGlobalIncomingCall() {
    if (!activeIncomingCall) return;
    const { callId, conversationId } = activeIncomingCall;
    hideGlobalIncomingCall();
    // messages.js reads acceptCall on load and answers the same call there -

    // that's where the mic/WebRTC/call-bar UI already lives.
    window.location.href = `messages.html?conversation=${encodeURIComponent(conversationId)}&acceptCall=${encodeURIComponent(callId)}`;
  }

  function connectNotificationSocket() {
    const token = getAuthToken();
    if (!window.CarryParcelSocket) return;

    const socket = CarryParcelSocket.connect('/', token);
    if (!socket) return;

    const updateLiveStatus = (status) => {
      const el = document.getElementById('tbLiveStatus');
      if (el) el.remove();
    };

    socket.on('connect', () => {
      refreshNotifBadge();
      refreshMessageBadge();
      updateLiveStatus('connected');
    });

    socket.on('connect_error', (err) => {
      console.error('Notification socket connection failed:', err.message || err);
      updateLiveStatus('disconnected');
    });

    socket.on('reconnect_attempt', () => {
      updateLiveStatus('connecting');
    });

    socket.on('notification:new', ({ notification, unreadCount }) => {
      setNotifBadge(Number(unreadCount || 0));
      showNotificationPopup(notification);
      const detail = notification || {};
      document.dispatchEvent(new CustomEvent('travelbuddy:notification', { detail }));
      document.dispatchEvent(new CustomEvent('carryparcel:notification', { detail }));
    });

    socket.on('parcel_status_change', (data) => {
      console.log('[Live] Parcel status change:', data);
      const detail = data || {};
      document.dispatchEvent(new CustomEvent('travelbuddy:parcel-status', { detail }));
      document.dispatchEvent(new CustomEvent('carryparcel:parcel-status', { detail }));
      showToast(`Parcel #${detail.parcelId ? String(detail.parcelId).slice(-6) : 'N/A'}: ${String(detail.status || 'updated').replace(/_/g, ' ')}`, 'info');
    });

    socket.on('call:incoming', (payload) => {
      if (document.getElementById('incomingCallModal')) return;
      showGlobalIncomingCall(payload);
    });

    socket.on('call:end', ({ callId }) => {
      if (activeIncomingCall && String(activeIncomingCall.callId) === String(callId)) hideGlobalIncomingCall();
    });

    socket.on('admin:force-logout', (data) => {
      console.warn('[Socket] Force logout event received from admin:', data);
      showToast(data?.reason || 'Your session was terminated by an administrator.', 'error');
      setTimeout(() => {
        logoutNow();
      }, 1200);
    });

    socket.on('user:session-revoked', (data) => {
      console.warn('[Socket] Session revoked event received:', data);
      showToast(data?.reason || 'Session revoked from device settings.', 'info');
      setTimeout(() => {
        logoutNow();
      }, 1200);
    });

    window.CarryParcel.socket = socket;
    window.TravelBuddy.socket = socket;
    return socket;
  }


  window.CarryParcel.refreshNotifBadge = refreshNotifBadge;
  window.CarryParcel.setNotifBadge = setNotifBadge;

  const sidebar = () => document.getElementById('sidebar');
  const sidebarOverlay = () => document.getElementById('sidebarOverlay');

  function openSidebar() {
    const s = sidebar(), o = sidebarOverlay();
    if (!s || !o) return;
    s.classList.add('open');
    o.classList.add('show');
    document.body.classList.add('sidebar-is-open');
    s.setAttribute('aria-hidden', 'false');
    const menuBtn = document.getElementById('menuBtn');
    if (menuBtn) menuBtn.setAttribute('aria-expanded', 'true');
  }

  function closeSidebar() {
    const s = sidebar(), o = sidebarOverlay();
    if (!s || !o) return;
    s.classList.remove('open');
    o.classList.remove('show');
    document.body.classList.remove('sidebar-is-open');
    s.setAttribute('aria-hidden', 'true');
    const menuBtn = document.getElementById('menuBtn');
    if (menuBtn) menuBtn.setAttribute('aria-expanded', 'false');
  }

  function initUserSidebarCollapse() {
    function runInit() {
      if (window.CarryParcelSidebarCollapse) {
        window.CarryParcelSidebarCollapse.init({
          sidebarId: 'sidebar',
          toggleBtnId: 'sidebarToggle',
          storageKey: 'carryparcel_user_sidebar_collapsed',
          navItemSelector: '.nav-item',
          collapsedClass: 'sidebar-collapsed'
        });
      }
    }

    if (window.CarryParcelSidebarCollapse) {
      runInit();
    } else {
      const script = document.createElement('script');
      script.src = '/shared/sidebar-collapse.js?v=1';
      script.onload = runInit;
      document.head.appendChild(script);
    }
  }

  function closeUserMenu() {
    const chip = document.getElementById('userChip');
    if (!chip) return;
    chip.classList.remove('open');
    chip.setAttribute('aria-expanded', 'false');
  }
  // Injection re-binds these on demand.
  /*
  if (userChip) {
    // ...
  }
  */

  // profilePhotoCacheBust is declared at the TOP of this IIFE (see line ~5).

  function renderProfileAvatar(el, user, name) {
    if (!el) return;
    const photo = user?.profilePhoto || '';
    const updatedAt = user?.updatedAt || null;
    el.style.backgroundImage = '';
    el.querySelectorAll('img.tb-profile-photo').forEach((img) => img.remove());
    if (photo) {
      el.textContent = '';
      const img = document.createElement('img');
      img.className = 'tb-profile-photo';
      img.src = resolveMediaUrl(photo, {
        updatedAt: updatedAt,
        cacheBust: profilePhotoCacheBust && profilePhotoCacheBust.path === photo ? profilePhotoCacheBust.value : null,
      });
      img.alt = 'Profile photo';
      img.style.cssText = 'width:100%;height:100%;display:block;object-fit:cover;border-radius:inherit;';
      img.onerror = () => {
        img.remove();
        el.classList.remove('has-photo');
        el.textContent = getInitials(name);
      };
      el.appendChild(img);
      el.classList.add('has-photo');
    } else {
      el.classList.remove('has-photo');
      el.textContent = getInitials(name);
    }
  }
  // The API stores uploads as relative paths (for example /uploads/avatar.png).
  // Resolve them against Render, rather than the Netlify page origin.
  function resolveMediaUrl(value, options) {
    const source = String(value || '').trim();
    if (!source || source.startsWith('data:')) return source;
    try {
      const url = /^https?:\/\//i.test(source) ? new URL(source) : new URL(source, `${API_ORIGIN}/`);
      let v = null;
      if (options) {
        if (typeof options === 'object') {
          v = options.cacheBust || (options.updatedAt ? new Date(options.updatedAt).getTime() : null);
        } else if (typeof options === 'string' || typeof options === 'number') {
          v = new Date(options).getTime() || options;
        }
      }
      if (!v) {
        const stored = parseStoredUser();
        if (stored && stored.updatedAt) {
          v = new Date(stored.updatedAt).getTime();
        }
      }
      if (v && !isNaN(v)) url.searchParams.set('v', String(v));
      return url.href;
    } catch (err) {
      return source;
    }
  }
  window.CarryParcel.resolveMediaUrl = resolveMediaUrl;
  function resizeProfilePhoto(file) { return new Promise((resolve,reject)=>{ const r=new FileReader(); r.onerror=reject; r.onload=()=>{ const img=new Image(); img.onerror=reject; img.onload=()=>{ const size=320,c=document.createElement('canvas'); c.width=size;c.height=size; const x=c.getContext('2d'),side=Math.min(img.width,img.height),sx=(img.width-side)/2,sy=(img.height-side)/2; x.drawImage(img,sx,sy,side,side,0,0,size,size); resolve(c.toDataURL('image/jpeg',.82)); }; img.src=r.result; }; r.readAsDataURL(file); }); }

  function createProfileModal() {
    if (document.getElementById('profileModalOverlay')) return;

    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay hidden';
    overlay.id = 'profileModalOverlay';
    overlay.innerHTML = `
      <div class="modal-card profile-modal" role="dialog" aria-modal="true" aria-labelledby="profileModalTitle">
        <button class="modal-close" id="myProfileModalClose" aria-label="Close">
          <i class="fa-solid fa-xmark"></i>
        </button>

        <div class="profile-modal-scroll">
          <div class="profile-head">
            <div class="avatar profile-avatar" id="profileAvatar">TB</div>
            <div>
              <h2 class="modal-title" id="profileModalTitle">My Profile</h2>
              <p class="profile-email" id="profileEmailText">Signed in user</p>
            </div>
          </div>

          <div class="profile-tabs" role="tablist">
            <button class="tab-btn active" type="button" data-profile-tab="profile">Profile</button>
            <button class="tab-btn" type="button" data-profile-tab="details">Details</button>
            <button class="tab-btn" type="button" data-profile-tab="settings">Settings</button>
          </div>

          <section class="profile-tab-panel profile-photo-only" id="profileTabProfile">
            <div class="profile-photo-focus">
              <div class="avatar profile-avatar profile-avatar-large" id="profilePhotoPreview">TB</div>
              <div class="profile-photo-actions">
                <label class="btn-ghost profile-photo-btn" for="profilePhotoInput"><i class="fa-solid fa-camera"></i><span id="profilePhotoActionText">Add Photo</span></label>
                <input id="profilePhotoInput" type="file" accept="image/jpeg,image/png,.jpg,.jpeg,.png" hidden>
                <button type="button" class="btn-ghost" id="removeProfilePhoto"><i class="fa-solid fa-trash-can"></i> Remove Photo</button>
              </div>
              <p class="profile-photo-help">Your photo is saved to your CarryParcel account and shown in your profile avatar.</p>
            </div>
          </section>

          <section class="profile-tab-panel hidden" id="profileTabDetails">
            <form class="stack-form" id="dashboardProfileForm">
              <div class="form-row">
                <div class="field"><label for="profileFirstName">First Name</label><input type="text" id="profileFirstName" required /></div>
                <div class="field"><label for="profileLastName">Last Name</label><input type="text" id="profileLastName" required /></div>
              </div>
              <div class="field"><label for="profileEmail">Email</label><input type="email" id="profileEmail" disabled /></div>
              <div class="field"><label for="profilePhone">Mobile Number</label><input type="tel" id="profilePhone" placeholder="+919876543210" /></div>
              <button type="submit" class="btn-primary"><span class="btn-label"><i class="fa-solid fa-bookmark"></i> Save Profile</span><span class="spinner" aria-hidden="true"></span></button>
            </form>
          </section>

          <section class="profile-tab-panel hidden" id="profileTabSettings">
            <form class="stack-form" id="dashboardCreatePasswordForm" style="display:none;">
              <div class="field">
                <label for="createPasswordInput">New Password</label>
                <input type="password" id="createPasswordInput" autocomplete="new-password" placeholder="At least 8 characters" required />
              </div>
              <div class="field">
                <label for="createConfirmPasswordInput">Confirm Password</label>
                <input type="password" id="createConfirmPasswordInput" autocomplete="new-password" placeholder="Re-enter new password" required />
              </div>
              <button type="submit" class="btn-primary">
                <span class="btn-label"><i class="fa-solid fa-key"></i> Create Password</span>
                <span class="spinner" aria-hidden="true"></span>
              </button>
            </form>
            <form class="stack-form" id="dashboardPasswordForm">
              <div class="field">
                <label for="currentPassword">Current Password</label>
                <input type="password" id="currentPassword" autocomplete="current-password" />
              </div>
              <div class="field">
                <label for="newPassword">New Password</label>
                <input type="password" id="newPassword" autocomplete="new-password" />
              </div>
              <button type="submit" class="btn-primary">
                <span class="btn-label"><i class="fa-solid fa-key"></i> Change Password</span>
                <span class="spinner" aria-hidden="true"></span>
              </button>
            </form>
            <div class="profile-danger">
              <button type="button" class="btn-ghost" id="profileLogoutBtn">
                <i class="fa-solid fa-arrow-right-from-bracket"></i> Log out
              </button>
            </div>
          </section>
        </div>
      </div>
    `;

    document.body.appendChild(overlay);
    const profileSubmitBtn = overlay.querySelector('#dashboardProfileForm .btn-primary');
    if (profileSubmitBtn) attachRipple(profileSubmitBtn);
    const passwordSubmitBtn = overlay.querySelector('#dashboardPasswordForm .btn-primary');
    if (passwordSubmitBtn) attachRipple(passwordSubmitBtn);
    bindProfileModal();

    overlay.querySelector('#profilePhotoInput')?.addEventListener('change', async (e) => {
      const f = e.target.files?.[0];
      if (!f) return;
      const mime = (f.type || '').toLowerCase();
      const ext = (f.name || '').split('.').pop().toLowerCase();
      const isAllowedMime = ['image/jpeg', 'image/png', 'image/jpg', 'image/webp'].includes(mime);
      const isAllowedExt = ['jpg', 'jpeg', 'png', 'webp'].includes(ext);
      if (!isAllowedMime && !isAllowedExt) {
        showToast('Invalid image format\nPlease upload a JPG, JPEG, PNG, or WEBP image.', 'error');
        e.target.value = '';
        return;
      }
      if (f.size > 5 * 1024 * 1024) {
        showToast('Choose an image smaller than 5 MB.', 'error');
        e.target.value = '';
        return;
      }
      try {
        const photo = await resizeProfilePhoto(f);
        const preview = document.getElementById('profilePhotoPreview');
        if (preview) renderProfileAvatar(preview, { ...parseStoredUser(), profilePhoto: photo }, getDisplayName(parseStoredUser()));
        await saveDashboardPhoto(photo);
        showToast('Profile photo saved successfully.', 'success');
      } catch (err) {
        showToast(err.message || 'Could not upload photo.', 'error');
      }
      e.target.value = '';
    });

    overlay.querySelector('#removeProfilePhoto')?.addEventListener('click', async () => {
      const confirmRemove = confirm('Are you sure you want to remove your profile photo?');
      if (!confirmRemove) return;
      try {
        await saveDashboardPhoto('');
        showToast('Profile photo removed.', 'success');
      } catch (err) {
        showToast(err.message || 'Could not remove photo.', 'error');
      }
    });
  }

  async function saveDashboardPhoto(profilePhoto) {
    const u = parseStoredUser();
    const fnInput = document.getElementById('profileFirstName');
    const lnInput = document.getElementById('profileLastName');
    const phInput = document.getElementById('profilePhone');
    const firstName = (fnInput && fnInput.value.trim()) || u.firstName || 'CarryParcel';
    const lastName = (lnInput && lnInput.value.trim()) || u.lastName || 'User';
    const phone = (phInput && phInput.value.trim()) || u.phone || '';

    const payload = { firstName, lastName, phone, profilePhoto };
    const res = await fetch(`${API_ORIGIN}/api/auth/me`, authFetchOptions({ method: 'PUT', body: JSON.stringify(payload) }));
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Could not save profile photo.');

    if (data.user?.profilePhoto) {
      profilePhotoCacheBust = { path: data.user.profilePhoto, value: Date.now() };
    } else {
      profilePhotoCacheBust = null;
    }
    updateDashboardUser(data.user);
    return data.user;
  }

  function updateDashboardUser(user) {
    if (!user) return;
    try { fetchCache.clear(); } catch (_) {}
    saveStoredUser(user);
    const fullName = getDisplayName(user);
    document.querySelectorAll('[data-user-name], #userName, #profileName, .user-name').forEach((el) => {
      el.textContent = fullName;
    });
    document.querySelectorAll('.user-chip .avatar, [data-user-avatar], #userAvatar, #profileAvatar, #profilePhotoPreview, .user-avatar, .profile-avatar').forEach((el) => {
      renderProfileAvatar(el, user, fullName);
    });
    populateProfileForms(user);
    personalizeUser();
    document.dispatchEvent(new CustomEvent('travelbuddy:profile-updated', { detail: { user } }));
  }

  function populateProfileForms(user) {
    const safeUser = user || parseStoredUser();
    const name = getDisplayName(safeUser);
    const avatar = document.getElementById('profileAvatar');
    const emailText = document.getElementById('profileEmailText');
    const firstName = document.getElementById('profileFirstName');
    const lastName = document.getElementById('profileLastName');
    const email = document.getElementById('profileEmail');
    const phone = document.getElementById('profilePhone');
    const photoActionText = document.getElementById('profilePhotoActionText');
    const removePhotoButton = document.getElementById('removeProfilePhoto');
    const isGoogleAccount = safeUser.authProvider === 'google' || !safeUser.hasPassword;

    if (photoActionText) photoActionText.textContent = safeUser.profilePhoto ? 'Change Photo' : 'Add Photo';
    if (removePhotoButton) removePhotoButton.hidden = !safeUser.profilePhoto;

    if (avatar) renderProfileAvatar(avatar, safeUser, name);
    const photoPreview = document.getElementById('profilePhotoPreview');
    if (photoPreview) renderProfileAvatar(photoPreview, safeUser, name);
    if (emailText) emailText.textContent = safeUser.email || 'No email available';
    if (firstName) firstName.value = safeUser.firstName || '';
    if (lastName) lastName.value = safeUser.lastName || '';
    if (email) email.value = safeUser.email || '';
    if (phone) phone.value = safeUser.phone || '';

    // Settings tab: Password form vs Google account banner
    const hasPassword = Boolean(safeUser.hasPassword || safeUser.onboarding?.hasPassword);
    const passwordForm = document.getElementById('dashboardPasswordForm');
    const createPasswordForm = document.getElementById('dashboardCreatePasswordForm');
    let googleNotice = document.getElementById('dashboardGooglePasswordNotice');

    if (!hasPassword) {
      if (passwordForm) passwordForm.style.display = 'none';
      if (createPasswordForm) createPasswordForm.style.display = 'block';

      if (!googleNotice && passwordForm) {
        googleNotice = document.createElement('div');
        googleNotice.id = 'dashboardGooglePasswordNotice';
        googleNotice.style.cssText = 'padding:14px 16px; background:var(--bg); border:1px solid var(--border); border-radius:12px; margin-bottom:16px; font-size:13px; color:var(--text-muted); display:flex; align-items:center; gap:10px;';
        googleNotice.innerHTML = `<i class="fa-solid fa-circle-info" style="color:var(--primary); font-size:16px;"></i> <span>Your account uses Google Sign-In. You can also create a CarryParcel password to log in using your registered email address.</span>`;
        passwordForm.parentNode.insertBefore(googleNotice, passwordForm);
      } else if (googleNotice) {
        googleNotice.innerHTML = `<i class="fa-solid fa-circle-info" style="color:var(--primary); font-size:16px;"></i> <span>Your account uses Google Sign-In. You can also create a CarryParcel password to log in using your registered email address.</span>`;
        googleNotice.style.display = 'flex';
      }
    } else {
      if (passwordForm) passwordForm.style.display = 'block';
      if (createPasswordForm) createPasswordForm.style.display = 'none';
      if (googleNotice) googleNotice.style.display = 'none';
    }
  }

  function setProfileTab(tabName) {
    document.querySelectorAll('[data-profile-tab]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.profileTab === tabName);
    });
    document.getElementById('profileTabProfile')?.classList.toggle('hidden', tabName !== 'profile');
    document.getElementById('profileTabDetails')?.classList.toggle('hidden', tabName !== 'details');
    document.getElementById('profileTabSettings')?.classList.toggle('hidden', tabName !== 'settings');
  }

  async function openProfileModal(tabName) {
    createProfileModal();
    const safeUser = parseStoredUser();
    populateProfileForms(safeUser);
    setProfileTab(tabName || 'profile');
    const overlay = document.getElementById('profileModalOverlay');
    if (overlay) {
      overlay.classList.remove('hidden');
      document.body.classList.add('modal-open');
    }
    document.getElementById(tabName === 'settings' ? 'currentPassword' : tabName === 'details' ? 'profileFirstName' : 'profilePhotoInput')?.focus();

    // Async background refresh to keep profile data updated with server
    if (window.CarryParcel?.getCurrentUser) {
      try {
        const fresh = await window.CarryParcel.getCurrentUser();
        if (fresh && fresh.id) {
          populateProfileForms(fresh);
        }
      } catch (e) {}
    }
  }

  function closeProfileModal() {
    const overlay = document.getElementById('profileModalOverlay');
    if (overlay) {
      overlay.classList.add('hidden');
      document.body.classList.remove('modal-open');
    }
  }

  async function logoutNow(){
    try{await window.CarryParcelAuth?.logout();}catch{}
    localStorage.removeItem('carryParcelUser');
    clearClientCache();
    document.body.classList.remove('modal-open');
    showToast('Logged out successfully.','success');
    setTimeout(()=>{window.location.href='../login/login.html';},500);
  }

  function bindProfileModal() {
    const overlay = document.getElementById('profileModalOverlay');
    if (!overlay || overlay.dataset.bound === 'true') return;
    overlay.dataset.bound = 'true';

    // Scoped close button and backdrop click handler
    overlay.addEventListener('click', (e) => {
      const closeBtn = e.target.closest('.modal-close, #myProfileModalClose, #profileModalClose');
      if (closeBtn) {
        e.preventDefault();
        e.stopPropagation();
        closeProfileModal();
        return;
      }
      if (e.target === overlay) {
        closeProfileModal();
      }
    });

    // Delegated tab switching
    overlay.querySelector('.profile-tabs')?.addEventListener('click', (e) => {
      const tabBtn = e.target.closest('[data-profile-tab]');
      if (tabBtn) {
        e.preventDefault();
        setProfileTab(tabBtn.dataset.profileTab);
      }
    });

    // Details form submission
    overlay.querySelector('#dashboardProfileForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const submitBtn = e.currentTarget.querySelector('.btn-primary');
      const safeUser = parseStoredUser();
      const payload = {
        firstName: document.getElementById('profileFirstName').value.trim(),
        lastName: document.getElementById('profileLastName').value.trim(),
        phone: document.getElementById('profilePhone').value.trim(),
        profilePhoto: safeUser.profilePhoto || '',
      };

      if (!payload.firstName || !payload.lastName) {
        showToast('First name and last name are required.', 'error');
        return;
      }

      setButtonLoading(submitBtn, true);
      try {
        const res = await fetch(`${API_ORIGIN}/api/auth/me`, authFetchOptions({
          method: 'PUT',
          body: JSON.stringify(payload),
        }));
        const data = await parseJsonSafe(res);
        if (!res.ok) {
          showToast(data.error || 'Could not update profile.', 'error');
          return;
        }
        updateDashboardUser(data.user);
        showToast('Profile updated successfully.', 'success');
      } catch (err) {
        console.error(err);
        showToast('Unable to connect to the server.', 'error');
      } finally {
        setButtonLoading(submitBtn, false);
      }
    });

    // Create password form submission
    overlay.querySelector('#dashboardCreatePasswordForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const submitBtn = e.currentTarget.querySelector('.btn-primary');
      const password = document.getElementById('createPasswordInput').value;
      const confirmPassword = document.getElementById('createConfirmPasswordInput').value;

      if (!password || password.length < 8) {
        showToast('Password must be at least 8 characters long.', 'error');
        return;
      }
      if (password !== confirmPassword) {
        showToast('Passwords do not match.', 'error');
        return;
      }

      setButtonLoading(submitBtn, true);
      try {
        const res = await fetch(`${API_ORIGIN}/api/auth/onboarding/create-password`, authFetchOptions({
          method: 'POST',
          body: JSON.stringify({ password, confirmPassword }),
        }));
        const data = await parseJsonSafe(res);
        if (!res.ok) {
          showToast(data.error || 'Could not create password.', 'error');
          return;
        }
        e.currentTarget.reset();
        showToast('Password created successfully! You can now log in using email & password or Google.', 'success');
        if (data.user) {
          updateDashboardUser(data.user);
        } else {
          const u = parseStoredUser();
          u.hasPassword = true;
          updateDashboardUser(u);
        }
      } catch (err) {
        console.error(err);
        showToast('Unable to connect to the server.', 'error');
      } finally {
        setButtonLoading(submitBtn, false);
      }
    });

    // Password form submission
    overlay.querySelector('#dashboardPasswordForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const submitBtn = e.currentTarget.querySelector('.btn-primary');
      const currentPassword = document.getElementById('currentPassword').value;
      const newPassword = document.getElementById('newPassword').value;

      if (!currentPassword || !newPassword) {
        showToast('Enter current and new password.', 'error');
        return;
      }
      if (newPassword.length < 8) {
        showToast('New password must be at least 8 characters.', 'error');
        return;
      }

      setButtonLoading(submitBtn, true);
      try {
        const res = await fetch(`${API_ORIGIN}/api/auth/me/password`, authFetchOptions({
          method: 'PUT',
          body: JSON.stringify({ currentPassword, newPassword }),
        }));
        const data = await parseJsonSafe(res);
        if (!res.ok) {
          showToast(data.error || requestErrorMessage(res.status, 'Could not change password.'), 'error');
          return;
        }
        e.currentTarget.reset();
        showToast('Password changed successfully.', 'success');
      } catch (err) {
        console.error(err);
        showToast('Unable to connect to the server.', 'error');
      } finally {
        setButtonLoading(submitBtn, false);
      }
    });

    // Logout button inside modal
    overlay.querySelector('#profileLogoutBtn')?.addEventListener('click', logoutNow);
  }

  /*
  document.querySelectorAll('.user-menu a').forEach((link) => {
    // ...
  });
  */

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    closeSidebar();
    closeUserMenu();
    closeProfileModal();
  });

  document.addEventListener('DOMContentLoaded', () => {
    if (window.CarryParcelSocket) {
      const socket = window.CarryParcelSocket.root || window.CarryParcelSocket.connect('/');
      if (socket) {
        socket.on('profile_update', (data) => {
          if (data && data.user) {
            console.log('[Realtime] Profile update received from server:', data.user);
            if (data.user.profilePhoto) {
              profilePhotoCacheBust = { path: data.user.profilePhoto, value: Date.now() };
            }
            updateDashboardUser(data.user);
          }
        });
      }
    }
  });

  /*
  const globalSearch = document.getElementById('globalSearch');
  if (globalSearch) {
    // ...
  }
  */

  /*
  document.querySelectorAll('.user-menu a[href="../login/login.html"]').forEach((link) => {
    // ...
  });
  */

  /*
  const logoutBtn = document.getElementById('logoutBtn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', logoutNow);
  }
  */

  function initImageSkeletons() {
    if (!window.CarryParcelSkeleton) return;
    document.querySelectorAll('img[data-skeleton="true"]').forEach(img => {
      window.CarryParcelSkeleton.handleImage(img);
    });
  }

  if (isAiAssistantEnabled()) {
    loadAsset('/shared/ai-assistant.css', 'css');
    loadAsset('/shared/ai-assistant.js', 'js');
  }
  highlightActiveNav();
  refreshCurrentUser();
  refreshMessageBadge();
  refreshNotifBadge();
  connectNotificationSocket();
  initImageSkeletons();
})();
