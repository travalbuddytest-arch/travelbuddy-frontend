/* ========================================
   Admin Dashboard JavaScript (formatted)
   ======================================== */

/* ---------- Configuration & Data ---------- */
const dashboardInfo = {
  command: ['Command Center', 'Live overview of your CarryParcel platform'],
  users: ['User Management', 'Complete user profiles, activity and account controls'],
  'active-users': ['Active Users', "Who's on CarryParcel right now, and who visited recently"],
  'user-activity': ['User Activity', 'Real-time feed of all user actions across the platform'],
  verification: ['Identity Verification', 'Review and approve user identity documents'],
  parcels: ['Parcel Control', 'Search, inspect and manage every parcel journey'],
  'live-tracking': ['Live Parcel Tracking', 'Authorized live location monitoring for active parcels'],
  trips: ['Traveler Trips', 'Manage and monitor all traveler routes posted on the platform'],
  cancellations: ['Parcel Outcomes', 'Deliveries and cancellations side by side — success rate, fees, revenue and reasons'],
  incidents: ['Parcel Incidents', 'Investigation hub for suspected theft, loss, or serious disputes'],
  wallet: ['Wallet', 'Financial ledger, platform revenue, and transaction history'],
  withdrawals: ['Withdrawals', 'Process and manage user fund withdrawal requests'],
  messages: ['Messages', 'Oversight of user conversations for support and safety'],
  'support-reports': ['Support & Reports', 'Manage user support tickets and general reports'],
  'contact-messages': ['Contact Messages', 'Manage inquiries submitted via the public contact form'],
  notifications: ['Notifications', 'Review platform notification activity and delivery'],
  reviews: ['Reviews', 'Oversight and moderation of user ratings and reviews'],
  'reports-disputes': ['Reports & Disputes', 'Resolution center for user, parcel and safety reports'],
  analytics: ['Analytics', 'Platform growth, performance and behavioral insights'],
  'audit-logs': ['Audit Logs', 'Complete trail of administrative actions performed'],
  system: ['System Health', 'API, database, and background service monitoring'],
  'system-settings': ['System Settings', 'Platform-wide configuration and environment overview'],
};

const infoCards = {
  parcels: [
    ['fa-box-open', 'Parcel 360°', 'Inspect the complete journey, users, payment, OTP events and timeline.'],
    ['fa-sliders', 'Smart Filters', 'Filter by status, city, date, risk and payment type.'],
    ['fa-clock-rotate-left', 'Full Timeline', 'See every action and status change with exact timestamps.'],
  ],
  users: [
    ['fa-user-shield', 'User 360°', 'View account, parcels, wallet, ratings, disputes and activity.'],
    ['fa-user-lock', 'Account Controls', 'Warn, restrict, suspend or require verification.'],
    ['fa-chart-simple', 'Behavior Insights', 'Detect unusual cancellations and risky behavior.'],
  ],
  'active-users': [
    ['fa-circle-dot', 'Who\'s Online', 'See every user connected to CarryParcel right now.'],
    ['fa-clock-rotate-left', 'Visit Log', 'Browse recent site visits sorted by most recent activity.'],
    ['fa-chart-line', 'Traffic Timeline', 'Spot when visits peak across the day.'],
  ],
  'user-activity': [
    ['fa-eye', 'Activity Stream', 'Monitor login, posting and payment events as they happen.'],
    ['fa-fingerprint', 'IP Tracking', 'Trace actions back to originating IP addresses.'],
    ['fa-filter', 'Deep Filtering', 'Filter logs by specific actions or user email.'],
  ],
  verification: [
    ['fa-id-card', 'Identity Review', 'Inspect government-issued ID documents and selfies.'],
    ['fa-check-double', 'Instant Approval', 'One-click verification for trusted submissions.'],
    ['fa-ban', 'Rejection Flow', 'Provide clear reasons when rejecting verification attempts.'],
  ],
  'live-tracking': [
    ['fa-map-location-dot', 'Real-Time Map', 'Watch parcels move across the country via Firestore.'],
    ['fa-gauge-high', 'Speed & Telemetry', 'Monitor traveler speed and last-update freshness.'],
    ['fa-shield-halved', 'Authorized Access', 'Strict admin-only access to live location data.'],
  ],
  incidents: [
    ['fa-magnifying-glass', 'Investigations', 'Resolve theft, loss and damage reports with full context.'],
    ['fa-link', 'Contextual Links', 'Jump directly to tracking, messages and user profiles.'],
    ['fa-scale-balanced', 'Resolution', 'Finalize incidents with audited administrative decisions.'],
  ],
  withdrawals: [
    ['fa-money-check-dollar', 'Payout Queue', 'Process pending fund withdrawal requests efficiently.'],
    ['fa-building-columns', 'Bank Verification', 'Verify provided account details before sending funds.'],
    ['fa-check-to-slot', 'Audit Trail', 'Every approval or rejection is logged with a mandatory note.'],
  ],
  cancellations: [
    ['fa-circle-check', 'Delivery Success Rate', 'Compare delivered vs. cancelled outcomes over the last 30 days.'],
    ['fa-ban', 'Cancellation Overview', 'Monitor cancellations, actor and journey stage.'],
    ['fa-indian-rupee-sign', 'Revenue & Fee Intelligence', 'See delivered revenue, cancellation fees and platform share.'],
    ['fa-triangle-exclamation', 'Pattern Detection', 'Flag repeated or suspicious cancellations.'],
  ],
  wallet: [
    ['fa-book', 'Financial Ledger', 'Trace every rupee with reason and before/after balance.'],
    ['fa-money-bill-transfer', 'Settlements', 'Monitor pending, completed and failed settlements.'],
    ['fa-rotate-left', 'Refund Control', 'Controlled adjustments with mandatory reasons.'],
  ],
  analytics: [
    ['fa-arrow-trend-up', 'Growth Analytics', 'Track users, parcels, deliveries and revenue.'],
    ['fa-map-location-dot', 'Route Intelligence', 'Discover popular routes and demand gaps.'],
    ['fa-chart-pie', 'Marketplace Health', 'Compare acceptance, completion and cancellation rates.'],
  ],
  system: [
    ['fa-server', 'API Health', 'Monitor response time and backend availability.'],
    ['fa-database', 'Database Health', 'Track MongoDB connection and status.'],
    ['fa-envelope-circle-check', 'OTP & Email', 'Watch email delivery and OTP failures.'],
  ],
  'contact-messages': [
    ['fa-envelope-open-text', 'Public Inquiries', 'Manage messages from potential customers and visitors.'],
    ['fa-user-tag', 'Lead Tracking', 'Identify inquiries from registered vs. anonymous users.'],
    ['fa-check-double', 'Status Control', 'Track inquiries from Unread to Closed with admin notes.'],
  ],
};

const statisticCards = [];
const activityFeed = [];
const riskItems = [];
const journeyStats = [];
const revenueData = [];
const activeJourneys = [];
const searchData = [];

/* ---------- API Helpers ---------- */
function fmtMoney(n) {
  return '₹' + ((n || 0) / 100).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

const API_ORIGIN = APP_CONFIG.API_BASE_URL;
window.API_ORIGIN = API_ORIGIN;

async function apiGet(url) {
  const headers = { 'X-CP-Admin-Request': 'true' };
  const res = await fetch(`${API_ORIGIN}${url}`, { headers, credentials: 'include' });
  let data;
  try {
    data = await res.json();
  } catch (e) {
    data = { error: 'Invalid JSON response from server' };
  }
  if (!res.ok) throw { status: res.status, data };
  return data;
}

async function apiPut(url, body) {
  const headers = {
    'Content-Type': 'application/json',
    'X-CP-Admin-Request': 'true'
  };
  const res = await fetch(`${API_ORIGIN}${url}`, { method: 'PUT', headers, credentials: 'include', body: JSON.stringify(body) });
  let data;
  try {
    data = await res.json();
  } catch (e) {
    data = { error: 'Invalid JSON response from server' };
  }
  if (!res.ok) throw { status: res.status, data };
  return data;
}

async function apiPatch(url, body) {
  const headers = {
    'Content-Type': 'application/json',
    'X-CP-Admin-Request': 'true'
  };
  const res = await fetch(`${API_ORIGIN}${url}`, { method: 'PATCH', headers, credentials: 'include', body: JSON.stringify(body) });
  let data;
  try {
    data = await res.json();
  } catch (e) {
    data = { error: 'Invalid JSON response from server' };
  }
  if (!res.ok) throw { status: res.status, data };
  return data;
}

async function fetchDashboardData() {
  return apiGet('/api/admin/dashboard');
}

/* ---------- DOM Elements ---------- */
const modal = document.getElementById('modal');
const openSearchButton = document.getElementById('openSearch');
const queryInput = document.getElementById('query');
const resultsContainer = document.getElementById('results');
const closeButton = document.getElementById('close');
const menuButton = document.getElementById('menu');
const sidebar = document.getElementById('side');
const overlay = document.getElementById('overlay');
const pageTitle = document.getElementById('title');
const pageSubtitle = document.getElementById('sub');
const toastBar = document.getElementById('toast');
const pageButtons = document.querySelectorAll('nav button');
const drawerEl = document.getElementById('userDrawer');
const drawerOverlay = document.getElementById('drawerOverlay');
const drawerBody = document.getElementById('drawerBody');
const drawerClose = document.getElementById('drawerClose');
const adminChip = document.getElementById('adminChip');
const adminMenu = document.getElementById('adminMenu');
const adminProfileBtn = document.getElementById('adminProfileBtn');
const adminSettingsBtn = document.getElementById('adminSettingsBtn');
const adminLogoutBtn = document.getElementById('adminLogoutBtn');

function getEl(id) {
  return document.getElementById(id);
}

/* ---------- Navigation State Persistence ----------
   Fixes: refreshing the dashboard (F5 / Ctrl+R) always dropped the admin
   back on Command Center, even if they were deep in Users, Parcels,
   Analytics, etc.

   How it works:
   - The active page id is the single source of truth for: sidebar
     highlight, page title/subtitle, which <section> is visible, the URL
     hash (#users, #parcels, ...) and sessionStorage.
   - sessionStorage (not localStorage) is used on purpose: it survives a
     refresh/reload of the tab (exactly the bug being fixed) but does not
     leak a stale "last page" into a brand new tab/window or a different
     admin session on a shared machine.
   - The URL hash is kept in sync via the History API (pushState on real
     navigation, replaceState on restore) so refreshing re-requests the
     same URL and the hash alone is enough to restore the page even if
     sessionStorage were ever unavailable (e.g. private browsing).
   - Every restore is validated against the actual set of known pages so a
     stale/tampered value can never point at a page that no longer exists;
     it safely falls back to Command Center instead. */
const NAV_STORAGE_KEY = 'carryParcelAdminActivePage';
const NAV_SCROLL_KEY = 'carryParcelAdminScrollPositions';
const NAV_SUBSTATE_PREFIX = 'carryParcelAdminSubState:';
const VALID_PAGES = Object.keys(dashboardInfo);
const DEFAULT_PAGE = 'command';

function isValidPage(id) {
  return typeof id === 'string' && VALID_PAGES.includes(id) && !!document.getElementById(id);
}

function getSavedPage() {
  try {
    return sessionStorage.getItem(NAV_STORAGE_KEY);
  } catch {
    return null;
  }
}

function savePage(id) {
  try {
    sessionStorage.setItem(NAV_STORAGE_KEY, id);
  } catch {
    /* sessionStorage unavailable (e.g. private mode) — degrade gracefully, URL hash still works */
  }
}

function getScrollMap() {
  try {
    return JSON.parse(sessionStorage.getItem(NAV_SCROLL_KEY) || '{}');
  } catch {
    return {};
  }
}

function saveScrollPosition(id, y) {
  try {
    const map = getScrollMap();
    map[id] = y;
    sessionStorage.setItem(NAV_SCROLL_KEY, JSON.stringify(map));
  } catch {
    /* non-fatal */
  }
}

function getScrollPosition(id) {
  const map = getScrollMap();
  return typeof map[id] === 'number' ? map[id] : 0;
}

// Small pub/sub other page modules (users.js, parcels.js, ...) can use to
// remember "sub-state" inside a page across a refresh — e.g. which drawer
// tab was open. Kept generic and page-scoped so any lazy-loaded page can
// opt in without admin.js needing to know its internals.
window.AdminNav = {
  getSubState(pageId) {
    try {
      const raw = sessionStorage.getItem(NAV_SUBSTATE_PREFIX + pageId);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },
  setSubState(pageId, data) {
    try {
      sessionStorage.setItem(NAV_SUBSTATE_PREFIX + pageId, JSON.stringify(data));
    } catch {
      /* non-fatal */
    }
  },
  clearSubState(pageId) {
    try {
      sessionStorage.removeItem(NAV_SUBSTATE_PREFIX + pageId);
    } catch {
      /* non-fatal */
    }
  },
};

function resolveInitialPage() {
  const hash = (location.hash || '').replace(/^#/, '');
  const fromHash = hash.split('?')[0];
  if (isValidPage(fromHash)) return fromHash;
  const fromStorage = getSavedPage();
  if (isValidPage(fromStorage)) return fromStorage;
  return DEFAULT_PAGE;
}

let currentPageId = null;

/* Central place that actually switches the visible page. Used by sidebar
   clicks, KPI shortcuts, initial load and browser back/forward — so all of
   them stay in sync instead of each hand-rolling the same DOM toggles. */
function activatePage(id, { historyMode = 'push', restoreScroll = false } = {}) {
  if (!isValidPage(id)) id = DEFAULT_PAGE;
  if (!isValidPage(id)) return;

  // Persist the scroll position of the page we're leaving before we switch.
  if (currentPageId && currentPageId !== id) {
    saveScrollPosition(currentPageId, window.scrollY || 0);

    if (currentPageId === 'support-reports' && typeof window.destroySupportReports === 'function') {
      window.destroySupportReports();
    }
    if (currentPageId === 'live-tracking' && typeof window.destroyLiveTracking === 'function') {
      window.destroyLiveTracking();
    }
  }

  document.querySelectorAll('nav button.active').forEach(b => b.classList.remove('active'));
  document.querySelectorAll('main section.page, main section.panel').forEach(p => {
    p.classList.remove('active');
    if (p.style) p.style.display = '';
  });

  const btn = document.querySelector(`nav button[data-page="${id}"]`);
  const target = document.getElementById(id);
  if (!target) return;

  btn?.classList.add('active');
  target.classList.add('active');
  pageTitle.textContent = dashboardInfo[id][0];
  pageSubtitle.textContent = dashboardInfo[id][1];
  sidebar.classList.remove('open');
  overlay.classList.remove('show');

  if (target.dataset.loaded === 'false') {
    loadPageFragment(id, target);
  } else {
    // If already loaded, re-run initialization if an init function exists on window.
    // Named pattern: window.init{CamelCaseId}
    const initName = 'init' + id.split('-').map(part => part.charAt(0).toUpperCase() + part.slice(1)).join('');
    if (typeof window[initName] === 'function') {
      try { window[initName](); } catch (e) { console.warn(`Re-init failed for ${id}`, e); }
    }
  }

  currentPageId = id;
  savePage(id);

  if (historyMode !== 'none') {
    const url = `${location.pathname}${location.search}#${id}`;
    if (historyMode === 'replace') {
      history.replaceState({ page: id }, '', url);
    } else {
      history.pushState({ page: id }, '', url);
    }
  }

  if (restoreScroll) {
    // Wait a tick so lazy-loaded content (and its layout) is in the DOM
    // before we try to scroll to a saved position.
    requestAnimationFrame(() => {
      requestAnimationFrame(() => window.scrollTo(0, getScrollPosition(id)));
    });
  } else {
    window.scrollTo(0, 0);
  }
}

window.activatePage = activatePage;

function initializeScrollPersistence() {
  let saveTimer = null;
  window.addEventListener('scroll', () => {
    if (!currentPageId) return;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => saveScrollPosition(currentPageId, window.scrollY || 0), 150);
  }, { passive: true });

  // Safety net: also capture on unload in case the debounce timer above
  // didn't get to fire (e.g. the admin hits refresh mid-scroll).
  window.addEventListener('beforeunload', () => {
    if (currentPageId) saveScrollPosition(currentPageId, window.scrollY || 0);
  });
}

function initializeHistoryNavigation() {
  window.addEventListener('popstate', (e) => {
    const id = (e.state && e.state.page) || (location.hash || '').replace(/^#/, '') || DEFAULT_PAGE;
    activatePage(id, { historyMode: 'none', restoreScroll: true });
  });
}

/* ---------- Render Helpers ---------- */
function renderStatisticCards(data) {
  const kpisContainer = getEl('kpis');
  if (!kpisContainer) return;
  const items = data || statisticCards;
  kpisContainer.innerHTML = items
    .map(([icon, label, value, detail, page]) => `
      <article class="kpi${page ? ' kpi-clickable' : ''}"${page ? ` data-page-link="${escHtml(page)}" role="button" tabindex="0" title="View ${escHtml(label)}"` : ''}>
        <i class="ki fa-solid ${escHtml(icon)}"></i>
        <div>
          <span>${escHtml(label)}</span>
          <strong>${escHtml(value)}</strong>
          <small>${escHtml(detail)}</small>
        </div>
      </article>
    `)
    .join('');

  // Wire up clickable KPIs to jump to their related page
  kpisContainer.querySelectorAll('.kpi-clickable').forEach(card => {
    const go = () => {
      const id = card.dataset.pageLink;
      const btn = document.querySelector(`nav button[data-page="${id}"]`);
      btn?.click();
    };
    card.addEventListener('click', go);
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); }
    });
  });
}

function renderActivityFeed(data) {
  const activityContainer = getEl('activity');
  if (!activityContainer) return;
  const items = data || activityFeed;
  activityContainer.innerHTML = items
    .map(([icon, title, desc, timeLabel]) => `
      <div class="activity">
        <i class="fa-solid ${escHtml(icon)}"></i>
        <div>
          <b>${escHtml(title)}</b>
          <p>${escHtml(desc)}</p>
        </div>
        <time>${escHtml(timeLabel)}</time>
      </div>
    `)
    .join('');
}

function renderRiskCards(data) {
  const risksContainer = getEl('risks');
  if (!risksContainer) return;
  const items = data || riskItems;
  risksContainer.innerHTML = items
    .map(([icon, title, desc, sev, orderId]) => `
      <div class="risk"${orderId ? ` data-order-id="${escHtml(orderId)}" title="View ${escHtml(orderId)} in Parcels" style="cursor:pointer"` : ''}>
        <i class="fa-solid ${escHtml(icon)}"></i>
        <div>
          <b>${escHtml(title)}</b>
          <p>${escHtml(desc)}</p>
        </div>
        <em class="sev-${sev ? escHtml(sev.toLowerCase()) : 'medium'}">${escHtml(sev || 'Medium')}</em>
      </div>
    `)
    .join('');
}

// Switch to Parcels and pre-fill its search box with an order id. The
// Parcels fragment/script loads async (lazy-loaded + module script), so we
// poll briefly for #pcSearch to show up rather than assuming it's ready
// the instant the nav click fires.
function goToParcel(orderId) {
  const btn = document.querySelector('nav button[data-page="parcels"]');
  if (btn) btn.click();
  const trySearch = (attempts = 0) => {
    const input = document.getElementById('pcSearch');
    if (input) {
      input.value = orderId;
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.focus();
    } else if (attempts < 20) {
      setTimeout(() => trySearch(attempts + 1), 100);
    }
  };
  trySearch();
}

function renderJourneyDistribution(data) {
  const journeysContainer = getEl('journeys');
  if (!journeysContainer) return;
  const items = data || journeyStats;
  // Normalize bar widths to percentages — find max to compute relative
  const maxVal = Math.max(...items.map(([, v]) => v), 1);
  journeysContainer.innerHTML = items
    .map(([label, count]) => {
      const pct = Math.round((count / maxVal) * 100);
      return `
        <div>
          <span>${label} <b>${count}</b></span>
          <i><u style="--w:${pct}%"></u></i>
        </div>
      `;
    })
    .join('');
}

function renderRevenueChart(data) {
  const chartContainer = getEl('chart');
  if (!chartContainer) return;
  const items = data || revenueData;
  // data can be an array of percentages (old format) or an array of {day, amount, percent} (API format)
  const bars = Array.isArray(items) ? items.map(v => typeof v === 'number' ? v : (v.percent || 0)) : [];
  chartContainer.innerHTML = bars.map(v => `<i class="bar" style="height:${v}%"></i>`).join('');
}

function renderActiveJourneys(data) {
  const activeJourneysContainer = getEl('activeJourneys');
  if (!activeJourneysContainer) return;
  const items = data || activeJourneys;
  activeJourneysContainer.innerHTML = items
    .map(([id, route, prog]) => `
      <div class="jr">
        <b>${escHtml(id)}</b>
        <p>${escHtml(route)} • Live journey</p>
        <div class="progress"><i style="width:${escHtml(Math.min(prog, 100))}%"></i></div>
      </div>
    `)
    .join('');
}

function renderOverviewCards() {
  Object.keys(infoCards).forEach(sectionId => {
    const el = document.getElementById(sectionId);
    if (!el) return;
    el.innerHTML = `
      <div class="intro">
        <h2>${escHtml(dashboardInfo[sectionId][0])}</h2>
        <p>${escHtml(dashboardInfo[sectionId][1])}</p>
      </div>
      <div class="cards">
        ${infoCards[sectionId].map(([icon, h, d]) => `
          <article class="card">
            <i class="fa-solid ${escHtml(icon)}"></i>
            <h3>${escHtml(h)}</h3>
            <p>${escHtml(d)}</p>
          </article>
        `).join('')}
      </div>
    `;
  });
}

/* ---------- Search Helpers ---------- */
let searchDebounce = null;

function openSearchModal() {
  modal.classList.add('show');
  // Show recent/default results on open
  if (resultsContainer) resultsContainer.innerHTML = '<div class="result" style="justify-content:center;color:#98a2b3;font-size:10px;">Type at least 2 characters to search</div>';
  setTimeout(() => queryInput?.focus(), 50);
}

function closeSearchModal() {
  modal.classList.remove('show');
  if (queryInput) queryInput.value = '';
}

async function renderSearchResults(q = '') {
  if (!resultsContainer) return;
  const query = String(q).trim();

  if (!query || query.length < 2) {
    resultsContainer.innerHTML = '<div class="result" style="justify-content:center;color:#98a2b3;font-size:10px;">Type at least 2 characters to search</div>';
    return;
  }

  // Show loading state
  resultsContainer.innerHTML = '<div class="result" style="justify-content:center;color:#98a2b3;font-size:10px;"><i class="fa-solid fa-spinner fa-spin" style="margin-right:6px"></i> Searching...</div>';

  try {
    const data = await apiGet(`/api/admin/search?q=${encodeURIComponent(query)}`);

    if (!data || data.total === 0) {
      resultsContainer.innerHTML = `<div class="result" style="justify-content:center;color:#98a2b3;font-size:10px;">No results for "${escHtml(query)}"</div>`;
      return;
    }

    // Build sections for each type that has results
    let html = '';

    if (data.parcels && data.parcels.length) {
      html += '<div class="search-section"><span class="search-section-label">Parcels</span></div>';
      html += data.parcels.map(p => `
        <div class="result" data-type="parcel" data-id="${escHtml(String(p._id || ''))}" data-order-id="${escHtml(String(p.orderId || ''))}">
          <i class="fa-solid ${escHtml(p.icon || 'fa-box')}"></i>
          <div><b>${escHtml(p.label || p.orderId || '')}</b><span>${escHtml(p.subtitle || '')} • ${escHtml(p.detail || '')}</span></div>
        </div>
      `).join('');
    }

    if (data.users && data.users.length) {
      html += '<div class="search-section"><span class="search-section-label">Users</span></div>';
      html += data.users.map(u => `
        <div class="result" data-type="user" data-id="${escHtml(String(u._id || ''))}">
          <i class="fa-solid ${escHtml(u.icon || 'fa-user')}"></i>
          <div><b>${escHtml(u.label || '')}</b><span>${escHtml(u.subtitle || '')}${u.detail ? ` • ${escHtml(u.detail)}` : ''}</span></div>
        </div>
      `).join('');
    }

    if (data.travelers && data.travelers.length) {
      html += '<div class="search-section"><span class="search-section-label">Travelers</span></div>';
      html += data.travelers.map(t => `
        <div class="result" data-type="traveler" data-id="${escHtml(String(t._id || ''))}">
          <i class="fa-solid ${escHtml(t.icon || 'fa-person-walking-luggage')}"></i>
          <div><b>${escHtml(t.label || '')}</b><span>${escHtml(t.subtitle || '')}${t.detail ? ` • ${escHtml(t.detail)}` : ''}</span></div>
        </div>
      `).join('');
    }

    resultsContainer.innerHTML = html;

    // Add click handlers to result items
    resultsContainer.querySelectorAll('.result').forEach(el => {
      el.addEventListener('click', () => {
        const type = el.dataset.type;
        const id = el.dataset.id;
        if (type === 'parcel') {
          const orderId = el.dataset.orderId;
          closeSearchModal();
          if (orderId) goToParcel(orderId);
          else showToast('This parcel has no order ID to search for');
        } else if ((type === 'user' || type === 'traveler') && id) {
          closeSearchModal();
          fetchUserDetail(id);
        } else {
          showToast('Navigate to detail view');
          closeSearchModal();
        }
      });
    });
  } catch (err) {
    console.warn('Search failed:', err);
    resultsContainer.innerHTML = `
      <div class="result" style="justify-content:center;color:#f04438;font-size:10px;">
        <i class="fa-solid fa-cloud-exclamation" style="margin-right:6px"></i> Search failed.
        <button onclick="renderSearchResults('${escHtml(query)}')" class="retry-inline">Retry</button>
      </div>
    `;
  }
}

function escHtml(s) {
  if (!s) return '';
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function showToast(msg) { toastBar.textContent = msg; toastBar.classList.add('show'); setTimeout(() => toastBar.classList.remove('show'), 2000); }

/* ---------- User Detail Drawer ---------- */
function openDrawer() {
  drawerEl.classList.add('open');
  drawerOverlay.classList.add('show');
  document.body.style.overflow = 'hidden';
}

function closeDrawer() {
  drawerEl.classList.remove('open');
  drawerOverlay.classList.remove('show');
  document.body.style.overflow = '';
}

async function fetchUserDetail(userId) {
  if (!drawerBody) return;
  drawerBody.innerHTML = '<div class="drawer-loading"><i class="fa-solid fa-spinner fa-spin" style="margin-right:6px"></i> Loading user details...</div>';
  openDrawer();

  try {
    const data = await apiGet(`/api/admin/users/${userId}`);
    renderUserDetail(data);
  } catch (err) {
    console.warn('Failed to load user detail:', err);
    drawerBody.innerHTML = `
      <div class="drawer-error">
        <i class="fa-solid fa-cloud-exclamation"></i> Could not load user details.
        <button onclick="fetchUserDetail('${userId}')" class="retry-inline">Retry</button>
      </div>
    `;
  }
}

function renderUserDetail(data) {
  if (!drawerBody || !data || !data.user) return;

  const u = data.user;
  const name = `${u.firstName || ''} ${u.lastName || ''}`.trim() || 'Unknown';
  const initials = (u.firstName?.[0] || '') + (u.lastName?.[0] || '');
  const formatDateStr = d => window.CarryParcelDate ? window.CarryParcelDate.formatDateTime(d) : formatDate(d);

  let html = `
    <div class="dp-card">
      <div class="dp-avatar">${escHtml(initials || 'U')}</div>
      <div class="dp-info">
        <strong>${escHtml(name)}</strong>
        <span>${escHtml(u.email || '')}${u.phone ? ` • ${escHtml(u.phone)}` : ''}</span>
        <div class="dp-meta">
          <div class="dp-meta-item"><span>Balance</span><strong>${fmtMoney(u.walletBalance || 0)}</strong></div>
          <div class="dp-meta-item"><span>Rating</span><strong>${(u.rating || 0).toFixed(1)}</strong></div>
          <div class="dp-meta-item"><span>Risk</span><strong class="${u.riskScore > 40 ? 'danger-text' : u.riskScore > 15 ? 'warning-text' : 'success-text'}">${u.riskScore || 0}</strong></div>
          <div class="dp-meta-item"><span>Status</span><span class="status-tag ${escHtml(u.status)}">${escHtml(u.status)}</span></div>
        </div>
        <div class="dp-admin-actions" style="margin-top:10px; display:flex; gap:6px; flex-wrap:wrap;">
          <button class="btn sm secondary" onclick="window.adminAdjustWallet('${u._id}', '${escHtml(name)}')"><i class="fa-solid fa-wallet"></i> Adjust Wallet</button>
          <button class="btn sm secondary" onclick="window.adminChangeUserStatus('${u._id}', '${escHtml(u.status)}')"><i class="fa-solid fa-user-gear"></i> Status</button>
          <button class="btn sm primary" onclick="window.adminCreateParcelForUser('${u._id}')"><i class="fa-solid fa-plus"></i> Post Parcel</button>
          <button class="btn sm primary" onclick="window.adminCreateTripForUser('${u._id}')"><i class="fa-solid fa-route"></i> Post Trip</button>
        </div>
      </div>
    </div>

    <div class="drawer-tabs">
      <button class="drawer-tab active" data-tab="overview">Overview</button>
      <button class="drawer-tab" data-tab="activity">Activity</button>
      <button class="drawer-tab" data-tab="parcels">Parcels</button>
      <button class="drawer-tab" data-tab="trips">Trips</button>
      <button class="drawer-tab" data-tab="wallet">Wallet</button>
      <button class="drawer-tab" data-tab="verification">KYC</button>
      <button class="drawer-tab" data-tab="security">Security</button>
      <button class="drawer-tab" data-tab="reviews">Reviews</button>
      <button class="drawer-tab" data-tab="admin">Admin</button>
    </div>

    <div class="drawer-content">
      <!-- Overview Tab -->
      <div class="tab-pane active" id="tab-overview">
        <div class="drawer-section">
          <h3>Performance</h3>
          <div class="dp-meta" style="margin-bottom:15px;">
            <div class="dp-meta-item"><span>Posted</span><strong>${data.performance?.postedParcels || 0}</strong></div>
            <div class="dp-meta-item"><span>Carried</span><strong>${data.performance?.acceptedDeliveries || 0}</strong></div>
            <div class="dp-meta-item"><span>Success</span><strong>${data.performance?.completionRate != null ? data.performance.completionRate + '%' : '—'}</strong></div>
            <div class="dp-meta-item"><span>Cancel %</span><strong class="${data.performance?.cancellationRate > 20 ? 'danger-text' : ''}">${data.performance?.cancellationRate || 0}%</strong></div>
          </div>
          <h3>Account Info</h3>
          <div class="detail-row"><span>User ID</span><span class="cell-mono">${escHtml(u._id || '')}</span></div>
          <div class="detail-row"><span>Public ID</span><span class="cell-mono">${escHtml(u.senderPublicId || u.travelerPublicId || '—')}</span></div>
          <div class="detail-row"><span>Auth Provider</span><span>${escHtml(u.authProvider || 'local')}</span></div>
          <div class="detail-row"><span>Joined</span><span>${formatDateStr(u.createdAt)}</span></div>
          <div class="detail-row"><span>Last Seen</span><span>${u.lastSeenAt ? formatDateStr(u.lastSeenAt) : '—'}</span></div>
          <div class="detail-row"><span>KYC Status</span><span>${escHtml(u.verification?.governmentId || 'not_submitted')}</span></div>
        </div>

        ${u.riskFlags && u.riskFlags.length ? `
          <div class="drawer-section">
            <h3 class="danger-text">Risk Flags</h3>
            <div class="risk-flags">
              ${u.riskFlags.map(f => `<span class="status-tag danger">${escHtml(f.replace(/_/g, ' '))}</span>`).join('')}
            </div>
          </div>
        ` : ''}
      </div>

      <!-- Activity Tab (Timeline) -->
      <div class="tab-pane" id="tab-activity">
        <div class="timeline-360">
          ${(data.timeline || []).map(item => `
            <div class="tl-item ${item.type}">
              <div class="tl-dot"></div>
              <div class="tl-content">
                <span class="tl-time">${timeAgoShort(item.at)}</span>
                <span class="tl-label">${escHtml(item.label)}</span>
                ${item.meta?.reason ? `<small style="color:var(--m);font-size:8px;">Reason: ${escHtml(item.meta.reason)}</small>` : ''}
              </div>
            </div>
          `).join('') || '<div class="drawer-empty">No recent activity</div>'}
        </div>
      </div>

      <!-- Parcels Tab -->
      <div class="tab-pane" id="tab-parcels">
        <div class="drawer-section">
          <h3>Parcels Sent (${(data.sentParcels || []).length})</h3>
          ${data.sentParcels?.length ? `
            <table class="drawer-table">
              <thead><tr><th>Order</th><th>Route</th><th>Status</th></tr></thead>
              <tbody>
                ${data.sentParcels.map(p => `
                  <tr>
                    <td class="cell-mono">${escHtml(p.orderId || '—')}</td>
                    <td>${escHtml(p.fromCity)} → ${escHtml(p.toCity)}</td>
                    <td><span class="status-tag ${escHtml(p.status)}">${escHtml(p.status)}</span></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          ` : '<div class="drawer-empty">No parcels sent</div>'}
        </div>
        <div class="drawer-section">
          <h3>Deliveries Carried (${(data.travelerParcels || []).length})</h3>
          ${data.travelerParcels?.length ? `
            <table class="drawer-table">
              <thead><tr><th>Order</th><th>Route</th><th>Status</th></tr></thead>
              <tbody>
                ${data.travelerParcels.map(p => `
                  <tr>
                    <td class="cell-mono">${escHtml(p.orderId || '—')}</td>
                    <td>${escHtml(p.fromCity)} → ${escHtml(p.toCity)}</td>
                    <td><span class="status-tag ${escHtml(p.status)}">${escHtml(p.status)}</span></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          ` : '<div class="drawer-empty">No deliveries</div>'}
        </div>
      </div>

      <!-- Trips Tab -->
      <div class="tab-pane" id="tab-trips">
        <div class="drawer-section">
          <h3>Posted Trips</h3>
          ${data.trips?.length ? `
            <table class="drawer-table">
              <thead><tr><th>Route</th><th>Date</th><th>Status</th></tr></thead>
              <tbody>
                ${data.trips.map(t => `
                  <tr>
                    <td>${escHtml(t.fromCity)} → ${escHtml(t.toCity)}</td>
                    <td>${new Date(t.travelDate).toLocaleDateString()}</td>
                    <td><span class="status-tag ${escHtml(t.status)}">${escHtml(t.status)}</span></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          ` : '<div class="drawer-empty">No trips posted</div>'}
        </div>
      </div>

      <!-- Wallet Tab -->
      <div class="tab-pane" id="tab-wallet">
        <div class="drawer-section">
          <h3>Financial Summary</h3>
          <div class="dp-meta" style="margin-bottom:15px;">
            <div class="dp-meta-item"><span>Available</span><strong>${fmtMoney(u.walletBalance || 0)}</strong></div>
            <div class="dp-meta-item"><span>Pending</span><strong>${fmtMoney(u.lockedBalance || 0)}</strong></div>
            <div class="dp-meta-item"><span>Withdrawals</span><strong>${(data.withdrawals || []).length}</strong></div>
          </div>
          <h3>Ledger (Last 20)</h3>
          ${data.wallet?.transactions?.length ? `
            <table class="drawer-table">
              <thead><tr><th>Date</th><th>Type</th><th>Amount</th></tr></thead>
              <tbody>
                ${data.wallet.transactions.slice(0, 20).map(tx => `
                  <tr>
                    <td style="font-size:8px;color:var(--m)">${new Date(tx.createdAt).toLocaleDateString()}</td>
                    <td style="font-size:8px">${escHtml(tx.type)}</td>
                    <td class="cell-mono" style="color:${tx.direction === 'credit' ? 'var(--g)' : tx.direction === 'debit' ? 'var(--r)' : 'inherit'}">
                      ${tx.direction === 'debit' ? '-' : '+'}${fmtMoney(tx.amount)}
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          ` : '<div class="drawer-empty">No transactions</div>'}
        </div>
      </div>

      <!-- Verification Tab -->
      <div class="tab-pane" id="tab-verification">
        <div class="drawer-section">
          <h3>Verification Status</h3>
          <div class="detail-row"><span>Government ID</span><span class="status-tag ${u.verification.governmentId}">${u.verification.governmentId}</span></div>
          <div class="detail-row"><span>Face Verification</span><span class="status-tag ${u.verification.selfie}">${u.verification.selfie}</span></div>
          <div class="detail-row"><span>Address Proof</span><span class="status-tag ${u.verification.address}">${u.verification.address}</span></div>
          <p style="font-size:9px;color:var(--m);margin-top:10px;">Review documents in the Documents section of the user profile.</p>
        </div>
      </div>

      <!-- Security Tab -->
      <div class="tab-pane" id="tab-security">
        <div class="drawer-section">
          <h3>Security Settings</h3>
          <div class="detail-row"><span>2FA Enabled</span><strong>${u.twoStepEnabled ? 'Yes' : 'No'}</strong></div>
          <div class="detail-row"><span>Recovery Email</span><span>${escHtml(u.recoveryEmail || '—')}</span></div>
          <div class="detail-row"><span>Active Sessions</span><strong>${(u.devices || []).length}</strong></div>
        </div>
      </div>

      <!-- Reviews Tab -->
      <div class="tab-pane" id="tab-reviews">
        <div class="drawer-section">
          <h3>Reviews Received</h3>
          ${data.reviewsReceived?.length ? data.reviewsReceived.map(r => `
            <div class="tl-item">
              <div class="tl-content">
                <span class="tl-time">${new Date(r.createdAt).toLocaleDateString()}</span>
                <span class="tl-label">★ ${r.score} — From ${escHtml(r.fromUserId?.firstName)}</span>
                <p style="font-size:10px;margin-top:4px;">${escHtml(r.comment)}</p>
              </div>
            </div>
          `).join('') : '<div class="drawer-empty">No reviews yet</div>'}
        </div>
      </div>

      <!-- Admin Tab -->
      <div class="tab-pane" id="tab-admin">
        <div class="drawer-section">
          <h3>Admin Notes</h3>
          ${data.adminNotes?.length ? `
            <div class="admin-notes-list">
              ${data.adminNotes.map(n => `
                <div class="admin-note-item" style="padding:10px;background:#f9fafb;border-radius:8px;margin-bottom:8px;border:1px solid var(--l)">
                  <p style="font-size:10px;margin-bottom:4px;">${escHtml(n.note)}</p>
                  <div style="display:flex;justify-content:space-between;font-size:8px;color:var(--m)">
                    <span>${escHtml(n.adminName)}</span>
                    <span>${formatDateStr(n.createdAt)}</span>
                  </div>
                </div>
              `).join('')}
            </div>
          ` : '<div class="drawer-empty">No admin notes</div>'}
        </div>
        <div class="drawer-section">
          <h3>Open Reports (${(data.reports || []).filter(r => r.status === 'open').length})</h3>
          ${data.reports?.length ? `
             <div class="admin-reports-list">
              ${data.reports.map(r => `
                <div class="report-item" style="padding:10px;border:1px solid var(--l);border-radius:8px;margin-bottom:8px;">
                  <b style="font-size:10px;display:block;">${escHtml(r.reason)}</b>
                  <p style="font-size:9px;color:var(--m);margin-top:4px;">${escHtml(r.description)}</p>
                  <span class="status-tag ${escHtml(r.status)}" style="margin-top:5px;">${escHtml(r.status)}</span>
                </div>
              `).join('')}
             </div>
          ` : '<div class="drawer-empty">No reports filed</div>'}
        </div>
      </div>
    </div>
  `;

  drawerBody.innerHTML = html;

  // Wire up tab switching
  drawerBody.querySelectorAll('.drawer-tab').forEach(btn => {
    btn.addEventListener('click', () => {
      drawerBody.querySelectorAll('.drawer-tab').forEach(b => b.classList.remove('active'));
      drawerBody.querySelectorAll('.tab-pane').forEach(p => p.classList.remove('active'));
      btn.classList.add('active');
      const tabId = btn.dataset.tab;
      const pane = drawerBody.querySelector(`#tab-${tabId}`);
      if (pane) pane.classList.add('active');
    });
  });
}

function timeAgoShort(iso) {
  if (!iso) return '—';
  const seconds = Math.floor((Date.now() - new Date(iso)) / 1000);
  if (seconds < 60) return 'now';
  const intervals = { yr: 31536000, mo: 2592000, wk: 604800, d: 86400, h: 3600, m: 60 };
  for (let key in intervals) {
    const counter = Math.floor(seconds / intervals[key]);
    if (counter > 0) return `${counter}${key}`;
  }
  return 'now';
}

function formatDate(d) {
  if (window.CarryParcelDate) return window.CarryParcelDate.formatDateTime(d);
  if (!d) return '—';
  return new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}
function updateDateLabel() {
  const dateLabel = getEl('date');
  if (dateLabel) {
    if (window.CarryParcelDate) {
      dateLabel.textContent = window.CarryParcelDate.formatDate(new Date());
    } else {
      dateLabel.textContent = new Date().toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
    }
  }
}

/* ---------- Dashboard Data Loading ---------- */
function showDashboardSkeleton() {
  if (window.CarryParcelSkeleton) {
    window.CarryParcelSkeleton.show('#kpis', 'kpi', 6);
    window.CarryParcelSkeleton.show('#activity', 'list-item', 5);
    window.CarryParcelSkeleton.show('#risks', 'list-item', 3);

    // Custom inline skeletons for specialized panels
    const jrn = document.getElementById('journeys');
    if (jrn) {
      jrn.innerHTML = Array(4).fill('').map(() => `
        <div style="margin-bottom:12px">
          <div class="tb-skeleton" style="width:40%; height:12px; margin-bottom:6px"></div>
          <div class="tb-skeleton" style="width:100%; height:8px; border-radius:4px"></div>
        </div>
      `).join('');
    }
    const chart = document.getElementById('chart');
    if (chart) {
      chart.innerHTML = `<div class="tb-skeleton" style="width:100%; height:120px; border-radius:12px"></div>`;
    }
    return;
  }

  // Fallback for old skeleton logic if needed
  const kpisContainer = getEl('kpis');
  if (kpisContainer) kpisContainer.innerHTML = '';
}

function showDashboardError(err) {
  const msg = (err && (err.data && err.data.error || err.message)) || 'Dashboard data unavailable';
  // Replace all panels with a centered error card
  const kpisContainer = getEl('kpis');
  if (kpisContainer) {
    kpisContainer.innerHTML = `
      <div class="dashboard-error" style="grid-column:1/-1;text-align:center;padding:40px 20px;background:#fff;border:1px solid #fee4e2;border-radius:14px;">
        <i class="fa-solid fa-cloud-exclamation" style="font-size:32px;color:#f04438;margin-bottom:12px;"></i>
        <h3 style="margin:0 0 6px;font-size:15px;">Could not load dashboard</h3>
        <p style="font-size:11px;color:#667085;margin:0 0 16px;">${msg}</p>
        <button onclick="loadCommandData()" class="retry-btn" style="background:#1769ff;color:#fff;border:0;border-radius:8px;padding:8px 18px;font-weight:600;font-size:11px;cursor:pointer;">
          <i class="fa-solid fa-arrows-rotate"></i> Retry
        </button>
      </div>
    `;
  }
  // Hide skeleton in other panels
  ['activity', 'risks', 'journeys', 'chart'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.innerHTML = '<p style="font-size:10px;color:#98a2b3;padding:12px;">Unable to load data at this time.</p>';
  });
}

function renderRealDashboardData(data) {
  if (!data) return;
  const { stats, trends, journeyDistribution, revenueByDay, activity, risks, activeJourneys } = data;

  // Update the revenue total in the panel header
  const moneySpan = document.querySelector('.lower .money');
  if (moneySpan && stats) {
    moneySpan.textContent = fmtMoney(stats.platformRevenue || 0);
  }

  // Build KPI card data
  const kpiData = [
    ['fa-users', 'Total Users', (stats.totalUsers || 0).toLocaleString(), (trends && trends.usersGrowth != null) ? `↑ ${trends.usersGrowth}% this month` : 'No data', 'users'],
    ['fa-circle-dot', 'Active Now', (stats.activeNow || 0).toLocaleString(), 'Live users', 'active-users'],
    ['fa-box', 'Parcels Today', (stats.parcelsToday || 0).toLocaleString(), (trends && trends.parcelsGrowth != null) ? `↑ ${trends.parcelsGrowth}% vs yesterday` : 'No data', 'parcels'],
    ['fa-truck-fast', 'Active Deliveries', (stats.activeDeliveries || 0).toLocaleString(), 'Currently moving', 'parcels'],
    ['fa-indian-rupee-sign', 'Platform Revenue', fmtMoney(stats.platformRevenue || 0), (trends && trends.revenueGrowth != null) ? `↑ ${trends.revenueGrowth}% this month` : 'No data'],
    ['fa-triangle-exclamation', 'Needs Attention', (stats.needsAttention || 0).toString(), (stats.needsAttention > 0) ? `${stats.needsAttention > 5 ? 'Critical issues' : 'Needs review'}` : 'All clear'],
  ];
  renderStatisticCards(kpiData);

  // Activity feed
  if (activity && activity.length) {
    renderActivityFeed(activity.map(a => [a.icon, a.title, a.description, a.timeLabel]));
  } else {
    renderActivityFeed([['fa-circle-info', 'No recent activity', 'Waiting for platform events', '—']]);
  }

  // Risk queue
  if (risks && risks.length) {
    renderRiskCards(risks.map(r => [r.icon, r.title, r.description, r.severity, r.orderId]));
  } else {
    const riskParent = document.getElementById('risks');
    if (riskParent) riskParent.innerHTML = '<p style="font-size:10px;color:#12b76a;padding:12px;"><i class="fa-solid fa-circle-check"></i> No issues detected</p>';
  }

  // Journey distribution
  if (journeyDistribution) {
    const jData = [
      ['Waiting for traveler', journeyDistribution.pending || 0],
      ['Accepted', journeyDistribution.accepted || 0],
      ['Pickup confirmed', journeyDistribution.pickup_confirmed || 0],
      ['In transit', journeyDistribution.in_transit || 0],
      ['Delivered today', stats.deliveredToday || 0],
    ];
    renderJourneyDistribution(jData);
  }

  // Revenue chart
  if (revenueByDay && revenueByDay.length) {
    renderRevenueChart(revenueByDay);
    // Update day labels
    const daysContainer = document.querySelector('.days');
    if (daysContainer) {
      daysContainer.innerHTML = revenueByDay.map(d => `<span>${d.day}</span>`).join('');
    }
  }

  // Active journeys
  if (activeJourneys && activeJourneys.length) {
    renderActiveJourneys(activeJourneys.map(j => [j.orderId, j.route, j.progress]));
  } else {
    const activeJourneysContainer = getEl('activeJourneys');
    if (activeJourneysContainer) activeJourneysContainer.innerHTML = '<p style="font-size:10px;color:#98a2b3;padding:8px;">No active journeys right now.</p>';
  }
}

async function loadCommandData() {
  updateDateLabel();
  showDashboardSkeleton();

  try {
    const data = await fetchDashboardData();
    renderRealDashboardData(data);
  } catch (err) {
    console.warn('Dashboard fetch failed:', err);
    showDashboardError(err);
  }
}

/* ---------- Navigation & Events ---------- */
function initializeNavigation() {
  pageButtons.forEach(btn => btn.addEventListener('click', () => {
    activatePage(btn.dataset.page, { historyMode: 'push', restoreScroll: false });
  }));
}

function initializeSidebarToggle() {
  // Use event delegation for robust mobile menu handling in the admin dashboard
  document.body.addEventListener('click', (e) => {
    const target = e.target;

    // Toggle Sidebar (Open/Overlay)
    if (target.closest('#menu')) {
      sidebar.classList.add('open');
      overlay.classList.add('show');
      document.body.classList.add('sidebar-is-open');
    }

    // Close Sidebar (Overlay click)
    if (target.closest('#overlay')) {
      sidebar.classList.remove('open');
      overlay.classList.remove('show');
      document.body.classList.remove('sidebar-is-open');
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && sidebar?.classList.contains('open')) {
      sidebar.classList.remove('open');
      overlay.classList.remove('show');
      document.body.classList.remove('sidebar-is-open');
    }
  });

  // Initialize Collapsible Sidebar System for Admin Dashboard
  function runAdminSidebarInit() {
    window.CarryParcelSidebarCollapse?.init({
      sidebarId: 'side',
      toggleBtnId: 'adminSidebarToggle',
      storageKey: 'carryparcel_admin_sidebar_collapsed',
      navItemSelector: 'nav button, #adminChip',
      collapsedClass: 'sidebar-collapsed'
    });
  }

  if (window.CarryParcelSidebarCollapse) {
    runAdminSidebarInit();
  } else {
    const script = document.createElement('script');
    script.src = '../../shared/sidebar-collapse.js?v=1';
    script.onload = runAdminSidebarInit;
    document.head.appendChild(script);
  }
}

function initializeSearch() {
  openSearchButton?.addEventListener('click', openSearchModal);
  closeButton?.addEventListener('click', closeSearchModal);
  // Tap-outside-to-close: the "ESC" chip is a small target and means nothing
  // on a touch device with no keyboard, so give mobile users a way to
  // dismiss the modal by tapping the backdrop, same as the other modals.
  modal?.addEventListener('click', (e) => { if (e.target === modal) closeSearchModal(); });
  queryInput?.addEventListener('input', (e) => {
    clearTimeout(searchDebounce);
    searchDebounce = setTimeout(() => renderSearchResults(e.target.value), 250);
  });
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'k') { e.preventDefault(); openSearchModal(); }
    if (e.key === 'Escape') {
      if (drawerEl?.classList.contains('open')) { closeDrawer(); return; }
      if (modal?.classList.contains('show')) closeSearchModal();
    }
  });
}

function initializeInteractions() {
  document.addEventListener('click', (e) => {
    const risk = e.target.closest('.risk-item');
    if (risk) {
      // Handled by inline onclick in command.js but this is a fallback
      return;
    }
    const card = e.target.closest('.kpi');
    if (card) {
        // Handled by inline onclick in command.js
        return;
    }
  });

  // Refresh button lives inside the lazy-loaded command.html fragment, so
  // use delegation rather than binding once at startup.
  document.addEventListener('click', (e) => {
    if (e.target.closest('#refreshCommand')) {
      if (typeof loadCommandData === 'function') loadCommandData();
    }
  });
}

function initializeAdminMenu() {
  if (!adminChip || !adminMenu) return;

  adminChip.addEventListener('click', (e) => {
    // Don't toggle when clicking an item inside the already-open menu;
    // let its own handler run and close the menu afterwards.
    if (e.target.closest('.admin-menu')) return;
    adminMenu.classList.toggle('open');
  });

  document.addEventListener('click', (e) => {
    if (!adminChip.contains(e.target)) adminMenu.classList.remove('open');
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') adminMenu.classList.remove('open');
  });

  adminProfileBtn?.addEventListener('click', () => {
    adminMenu.classList.remove('open');
    openAdminProfileModal('photo');
  });

  adminSettingsBtn?.addEventListener('click', () => {
    adminMenu.classList.remove('open');
    openAdminProfileModal('security');
  });

  adminLogoutBtn?.addEventListener('click', () => {
    adminMenu.classList.remove('open');
    localStorage.removeItem('admin_token');
    localStorage.removeItem('admin_user');
    localStorage.removeItem('carryParcelAdminToken');
    // BUG FIX: 'carryParcelAdmin' (used by the shared navbar on Home/Support/
    // About to decide whether to show the admin chip) was never cleared here.
    // Logging out from inside the admin dashboard left it behind, so those
    // pages kept showing "Super Admin" as still logged in.
    localStorage.removeItem('carryParcelAdmin');
    localStorage.removeItem('carryParcelAdminLoggedIn');
    window.location.href = '/login/login.html';
  });
}

/* ---------- Lazy page loader (simple) ---------- */
async function loadPageFragment(id, targetEl) {
  if (window.CarryParcelSkeleton) {
    window.CarryParcelSkeleton.show(targetEl, 'card');
  }
  try {
    const resp = await fetch(`./${id}.html`, { cache: 'no-store' });
    if (!resp.ok) throw new Error('Not found');
    const html = await resp.text();
    targetEl.innerHTML = html;
    // BUG FIX (critical): browsers do NOT execute <script> elements inserted via
    // innerHTML. Every fragment has `<script type="module" src="../js/{page}.js">`
    // which means the JS logic (fetching real data from the backend, populating
    // tables, rendering charts, etc.) never ran — all 10 lazy-loaded sections
    // appeared as empty shells with skeleton loaders that never resolved.
    // Fix: extract every <script> from the injected HTML and replace it with a
    // freshly created <script> element that the browser WILL execute.
    targetEl.querySelectorAll('script').forEach(function (oldScript) {
      var newScript = document.createElement('script');
      // Copy all attributes (typically type="module" and src="...")
      for (var i = 0; i < oldScript.attributes.length; i++) {
        var attr = oldScript.attributes[i];
        newScript.setAttribute(attr.name, attr.value);
      }
      // Copy inline code (none of the current fragments use this, but stay safe)
      if (oldScript.textContent) newScript.textContent = oldScript.textContent;
      oldScript.parentNode.replaceChild(newScript, oldScript);
    });
    targetEl.dataset.loaded = 'true';
    if (id === 'command') {
      loadCommandData();
    }
  } catch (err) {
    // Fallback: render overview cards for sections without fragment
    if (id === 'command') {
      targetEl.innerHTML = `
        <div class="welcome"><div><h2>Good evening, Admin 👋</h2><p>Here is what is happening across CarryParcel right now.</p></div><span id="date"></span></div>
        <div class="kpis" id="kpis"></div>
        <div class="grid"><article class="panel"><div class="head"><div><h3>Live Activity</h3><p>Real-time platform events</p></div><span class="live-tag">● LIVE</span></div><div id="activity"></div></article><article class="panel"><div class="head"><div><h3>Attention Required</h3><p>Prioritized by risk level</p></div><a>View queue</a></div><div id="risks"></div></article></div>
        <div class="grid lower"><article class="panel"><div class="head"><div><h3>Parcel Journey Overview</h3><p>Current parcel distribution</p></div><select><option>Today</option></select></div><div class="journeys" id="journeys"></div></article><article class="panel"><div class="head"><div><h3>Revenue Snapshot</h3><p>Last 7 days</p></div><strong class="money">₹—</strong></div><div class="chart" id="chart"></div><div class="days"><span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span><span>Sun</span></div></article></div>
        <div class="grid lower" style="grid-template-columns:1fr;"><article class="panel"><div class="head"><div><h3>Active Journeys</h3><p>Currently in-progress deliveries</p></div></div><div id="activeJourneys"></div></article></div>
      `;
      targetEl.dataset.loaded = 'true';
      loadCommandData();
    } else {
      targetEl.innerHTML = `<div class="panel"><div class="head"><h3>${dashboardInfo[id][0]}</h3></div><p>${dashboardInfo[id][1]}</p><div class="cards"></div></div>`;
      targetEl.dataset.loaded = 'true';
      renderOverviewCards();
    }
  }
}

/* ---------- Initialize Drawer ---------- */
function initializeDrawer() {
  drawerClose?.addEventListener('click', closeDrawer);
  drawerOverlay?.addEventListener('click', closeDrawer);
}

/* ---------- Admin Profile / Settings Modal ---------- */
function initials(name) {
  return String(name || '').split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('') || 'AD';
}

function fullAdminName(admin) {
  return `${admin.firstName || ''} ${admin.lastName || ''}`.trim() || admin.name || 'Admin';
}

function renderAdminAvatar(el, admin, name) {
  if (!el) return;
  if (admin.profilePhoto) {
    el.textContent = '';
    el.style.backgroundImage = `url(${admin.profilePhoto})`;
    el.classList.add('has-photo');
  } else {
    el.style.backgroundImage = '';
    el.classList.remove('has-photo');
    el.textContent = initials(name);
  }
}

function resizeAdminPhoto(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => {
      const img = new Image();
      img.onerror = reject;
      img.onload = () => {
        const size = 320;
        const c = document.createElement('canvas');
        c.width = size; c.height = size;
        const ctx = c.getContext('2d');
        const side = Math.min(img.width, img.height);
        const sx = (img.width - side) / 2, sy = (img.height - side) / 2;
        ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);
        resolve(c.toDataURL('image/jpeg', 0.82));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function initAdminProfileModal() {
  const overlay = document.getElementById('adminProfileModal');
  if (!overlay) return;
  const closeBtn = document.getElementById('adminProfileClose');
  const tabs = overlay.querySelectorAll('[data-admin-tab]');
  const panels = {
    photo: document.getElementById('adminPhotoPanel'),
    details: document.getElementById('adminDetailsPanel'),
    security: document.getElementById('adminSecurityPanel'),
    privacy: document.getElementById('adminPrivacyPanel'),
  };

  function setTab(tab) {
    tabs.forEach((b) => b.classList.toggle('active', b.dataset.adminTab === tab));
    Object.entries(panels).forEach(([key, el]) => el && el.classList.toggle('hidden', key !== tab));
  }

  function getStoredAdmin() {
    return window.ADMIN || (() => { try { return JSON.parse(localStorage.getItem('carryParcelAdmin') || '{}'); } catch { return {}; } })();
  }

  function persistAdmin(admin) {
    window.ADMIN = admin;
    localStorage.setItem('carryParcelAdmin', JSON.stringify(admin));
  }

  function populate() {
    const admin = getStoredAdmin();
    const name = fullAdminName(admin);
    renderAdminAvatar(document.getElementById('adminProfileAvatar'), admin, name);
    renderAdminAvatar(document.getElementById('adminPhotoPreview'), admin, name);
    const photoActionText = document.getElementById('adminPhotoActionText');
    const removePhotoBtn = document.getElementById('adminRemovePhoto');
    if (photoActionText) photoActionText.textContent = admin.profilePhoto ? 'Change Photo' : 'Add Photo';
    if (removePhotoBtn) removePhotoBtn.hidden = !admin.profilePhoto;
    document.getElementById('adminProfileEmailText').textContent = admin.email || 'Signed in admin';
    document.getElementById('adminFirstName').value = admin.firstName || '';
    document.getElementById('adminLastName').value = admin.lastName || '';
    document.getElementById('adminProfileEmailInput').value = admin.email || '';
    document.getElementById('adminProfileRole').value = admin.role ? admin.role.charAt(0).toUpperCase() + admin.role.slice(1) : 'Admin';
  }

  function refreshSidebarChip(admin) {
    const name = fullAdminName(admin);
    const adminSpan = document.querySelector('.admin > span');
    const nameNode = document.querySelector('.admin b');
    if (adminSpan) adminSpan.textContent = initials(name);
    if (nameNode) nameNode.textContent = name;
  }

  window.openAdminProfileModal = function (tab = 'photo') {
    populate();
    setTab(tab);
    overlay.classList.add('show');
  };
  function closeModal() { overlay.classList.remove('show'); }
  closeBtn?.addEventListener('click', closeModal);
  overlay.addEventListener('click', (e) => { if (e.target === overlay) closeModal(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && overlay.classList.contains('show')) closeModal(); });
  tabs.forEach((btn) => btn.addEventListener('click', () => setTab(btn.dataset.adminTab)));

  async function savePhoto(profilePhoto) {
    const current = getStoredAdmin();
    const data = await apiPut('/api/admin/profile', {
      firstName: current.firstName || 'Admin',
      lastName: current.lastName || '',
      profilePhoto,
    });
    persistAdmin(data.admin);
    refreshSidebarChip(data.admin);
    populate();
  }

  document.getElementById('adminProfilePhotoInput')?.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    // Validate file type - only JPG/JPEG/PNG allowed
    const validMimes = ['image/jpeg', 'image/png'];
    const validExts = ['.jpg', '.jpeg', '.png'];
    const hasValidMime = validMimes.includes(file.type);
    const hasValidExt = validExts.some(ext => file.name.toLowerCase().endsWith(ext));
    
    if (!hasValidMime || !hasValidExt) {
      showToast('Invalid image format. Please upload a JPG, JPEG, or PNG image.', 'error');
      e.target.value = '';
      return;
    }
    
    if (file.size > 5 * 1024 * 1024) {
      showToast('Image is too large. Please select an image smaller than 5 MB.', 'error');
      e.target.value = '';
      return;
    }
    
    try {
      await savePhoto(await resizeAdminPhoto(file));
      showToast('Photo updated', 'success');
    } catch (err) {
      showToast(err?.data?.error || 'Could not save photo.', 'error');
    }
    e.target.value = '';
  });

  document.getElementById('adminRemovePhoto')?.addEventListener('click', async () => {
    try {
      await savePhoto('');
      showToast('Photo removed');
    } catch (err) {
      showToast(err?.data?.error || 'Could not remove photo.');
    }
  });

  document.getElementById('adminProfileForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const firstName = document.getElementById('adminFirstName').value.trim();
    const lastName = document.getElementById('adminLastName').value.trim();
    if (!firstName || !lastName) { showToast('First name and last name are required.'); return; }
    const current = getStoredAdmin();
    try {
      const data = await apiPut('/api/admin/profile', { firstName, lastName, profilePhoto: current.profilePhoto || '' });
      persistAdmin(data.admin);
      refreshSidebarChip(data.admin);
      populate();
      showToast('Profile updated successfully');
    } catch (err) {
      showToast(err?.data?.error || 'Could not update profile.');
    }
  });

  document.getElementById('adminPasswordForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const currentPassword = document.getElementById('adminCurrentPassword').value;
    const newPassword = document.getElementById('adminNewPassword').value;
    if (!currentPassword || !newPassword) { showToast('Enter current and new password.'); return; }
    if (newPassword.length < 8) { showToast('New password must be at least 8 characters.'); return; }
    try {
      await apiPut('/api/admin/profile/password', { currentPassword, newPassword });
      e.currentTarget.reset();
      showToast('Password changed successfully');
    } catch (err) {
      showToast(err?.data?.error || 'Could not change password.');
    }
  });

  document.getElementById('adminManageCookiesBtn')?.addEventListener('click', () => {
    if (window.CarryParcelCookies && typeof window.CarryParcelCookies.open === 'function') {
      // Close the profile modal first to show the cookie modal clearly
      document.getElementById('adminProfileModal')?.classList.remove('show');
      window.CarryParcelCookies.open();
    } else {
      showToast('Cookie management is currently unavailable.', 'error');
    }
  });
}

initAdminProfileModal();

/* ---------- Sidebar live badge + notification bell ----------
   One persistent connection to the /admin Socket.IO namespace, opened at
   dashboard load, does two jobs:
   1. admin:stats -> updates the active parcel counts in the sidebar/Command Center.
   2. admin:alert -> the same events postParcel.js already emits (delivered, pickup confirmed, cancelled,
      etc.) now also feed the notification bell.
   Note: bell state is kept in memory only (resets on page reload / not shared
   across admins). If you want it to persist and survive refresh, the
   Notification model + notifyUser service already built for the user
   dashboard could be extended to admins instead — this is the quick,
   already-flowing-data version. */
const bellAlerts = [];
const BELL_MAX = 20;

function timeAgoShort(iso) {
  if (window.CarryParcelDate) return window.CarryParcelDate.formatRelative(iso);
  if (!iso) return '';
  const diffMs = Date.now() - +new Date(iso);
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'now';
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h`;
  return `${Math.floor(hrs / 24)}d`;
}

function renderBellMenu() {
  const list = document.getElementById('bellMenuList');
  if (!list) return;
  if (!bellAlerts.length) {
    list.innerHTML = '<div class="bell-empty">You\'re all caught up.</div>';
    return;
  }
  list.innerHTML = bellAlerts.map(a => {
    const sevClass = a.severity === 'high' ? 'sev-high' : a.severity === 'warning' ? 'sev-warning' : '';
    const iconMap = { delivered: 'fa-circle-check', pickup_confirmed: 'fa-qrcode', cancelled: 'fa-ban', otp_failures: 'fa-triangle-exclamation', fraud_risk: 'fa-shield-halved', payment_failed: 'fa-credit-card' };
    const icon = iconMap[a.type] || 'fa-circle-info';
    return `
      <div class="bell-item ${sevClass}">
        <i class="fa-solid ${escHtml(icon)}"></i>
        <div>
          <b>${escHtml(a.title || 'Update')}</b>
          <p>${escHtml(a.description || '')}</p>
        </div>
        <span>${escHtml(timeAgoShort(a.timestamp))}</span>
      </div>
    `;
  }).join('');
}

function updateBellDot() {
  const dot = document.getElementById('bellDot');
  if (dot) dot.hidden = bellAlerts.length === 0;
}

function addBellAlert(alert) {
  bellAlerts.unshift(alert);
  if (bellAlerts.length > BELL_MAX) bellAlerts.length = BELL_MAX;
  updateBellDot();
  renderBellMenu();
}

function initBellDropdown() {
  const wrap = document.getElementById('bellWrap');
  const btn = document.getElementById('bellBtn');
  const menu = document.getElementById('bellMenu');
  const clearBtn = document.getElementById('bellClearBtn');
  if (!wrap || !btn || !menu) return;

  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    menu.classList.toggle('open');
    if (menu.classList.contains('open')) {
      // Opening the panel counts as "seen" — clear the unread dot,
      // but keep the list itself until the admin clears it.
      const dot = document.getElementById('bellDot');
      if (dot) dot.hidden = true;
    }
  });

  document.addEventListener('click', (e) => {
    if (!wrap.contains(e.target)) menu.classList.remove('open');
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') menu.classList.remove('open');
  });

  clearBtn?.addEventListener('click', () => {
    bellAlerts.length = 0;
    renderBellMenu();
    updateBellDot();
  });
}

function initAdminLiveSocket() {
  const liveIndicator = document.querySelector('.tools .live');

  const isLoggedIn = Boolean(localStorage.getItem('carryParcelAdminLoggedIn'));
  if (!isLoggedIn || !window.CarryParcelSocket) return;

  const liveSocket = CarryParcelSocket.connect('/admin');
  if (!liveSocket) return;

  const updateIndicator = (state) => {
    if (!liveIndicator) return;
    const { status, timestamp } = state;

    if (status === 'connected') {
        liveIndicator.innerHTML = '<i></i>System Live';
        liveIndicator.classList.remove('offline', 'connecting');
        liveIndicator.title = `Last heartbeat: ${new Date(timestamp).toLocaleTimeString()}`;
    } else if (status === 'connecting') {
        liveIndicator.innerHTML = '<i></i>Connecting...';
        liveIndicator.classList.add('connecting');
        liveIndicator.classList.remove('offline');
    } else {
        liveIndicator.innerHTML = '<i></i>Offline';
        liveIndicator.classList.add('offline');
        liveIndicator.classList.remove('connecting');
    }
  };

  CarryParcelSocket.onStatus((state) => {
    if (state.namespace === '/admin') {
      updateIndicator(state);
    }
  });

  liveSocket.on('admin:stats', (stats) => {
    if (stats && stats.totalActive != null) {
      // Authoritative KPI update for Command Center
      if (currentPageId === 'command') {
        const activeCard = document.querySelector('.kpi[data-page-link="parcels"] strong');
        if (activeCard) activeCard.textContent = stats.totalActive.toLocaleString();
      }
    }
  });

  liveSocket.on('admin:alert', (alert) => {
    addBellAlert(alert);
    if (alert.severity === 'high' || alert.severity === 'critical') {
      showToast(`⚠️ ${alert.title}: ${alert.description}`);
    }
  });
}

function hydrateAdminChip() {
  try {
    const admin = JSON.parse(localStorage.getItem('carryParcelAdmin') || '{}');
    if (admin && admin.firstName) {
      const initials = (admin.firstName[0] + (admin.lastName ? admin.lastName[0] : '')).toUpperCase();
      const chip = document.getElementById('adminChip');
      if (chip) {
        chip.querySelector('span').textContent = initials;
        chip.querySelector('b').textContent = `${admin.firstName} ${admin.lastName}`;
        chip.querySelector('small').textContent = admin.role ? admin.role.charAt(0).toUpperCase() + admin.role.slice(1) : 'Admin';
      }
    }
  } catch (e) {}
}

window.fetchUserDetail = function(userId) {
  if (typeof window.openUserProfileView === 'function') {
    window.openUserProfileView(userId);
  } else {
    fetchUserDetail(userId);
  }
};

/* ---------- Super Admin Action Modal Helper ---------- */
function openSuperAdminModal({ title, sub, icon, fieldsHtml, onSubmit }) {
  const modal = document.getElementById('superAdminActionModal');
  const titleEl = document.getElementById('superAdminModalTitle');
  const subEl = document.getElementById('superAdminModalSub');
  const iconEl = document.getElementById('superAdminModalIcon');
  const fieldsEl = document.getElementById('superAdminModalFields');
  const form = document.getElementById('superAdminModalForm');

  if (!modal || !form || !fieldsEl) return;

  if (titleEl) titleEl.textContent = title;
  if (subEl) subEl.textContent = sub || 'Super Admin Administrative Task';
  if (iconEl && icon) iconEl.innerHTML = `<i class="fa-solid ${icon}"></i>`;
  fieldsEl.innerHTML = fieldsHtml;

  const closeModal = () => {
    modal.style.display = 'none';
    modal.classList.remove('show');
  };

  const closeBtn = document.getElementById('superAdminModalClose');
  const cancelBtn = document.getElementById('superAdminModalCancel');
  if (closeBtn) closeBtn.onclick = closeModal;
  if (cancelBtn) cancelBtn.onclick = closeModal;

  form.onsubmit = async (e) => {
    e.preventDefault();
    try {
      await onSubmit(form);
      closeModal();
    } catch (err) {
      console.error(err);
    }
  };

  modal.style.display = 'flex';
  modal.classList.add('show');
}

/* ---------- Super Admin Actions On Behalf of Users ---------- */
window.adminAdjustWallet = function(userId, userName) {
  openSuperAdminModal({
    title: `Adjust Wallet Balance`,
    sub: `Adjusting wallet balance for ${userName || 'User'}`,
    icon: 'fa-wallet',
    fieldsHtml: `
      <div class="admin-profile-field" style="margin-bottom:12px;">
        <label>Adjustment Type</label>
        <select name="direction" class="pc-filter-input" style="width:100%; padding:8px;" required>
          <option value="credit">Credit (+) — Add funds to user wallet</option>
          <option value="debit">Debit (-) — Deduct funds from user wallet</option>
        </select>
      </div>
      <div class="admin-profile-field" style="margin-bottom:12px;">
        <label>Amount (in ₹ Rupees)</label>
        <input name="amount" type="number" step="0.01" min="1" placeholder="e.g. 150" style="width:100%; padding:8px;" required>
      </div>
      <div class="admin-profile-field">
        <label>Mandatory Audit Reason</label>
        <textarea name="reason" rows="3" placeholder="Reason for balance correction..." style="width:100%; padding:8px;" required></textarea>
      </div>
    `,
    onSubmit: async (form) => {
      const direction = form.direction.value;
      const amount = Number(form.amount.value);
      const reason = form.reason.value.trim();
      if (!amount || amount <= 0 || !reason) {
        showToast('Valid amount and reason are required.', 'error');
        return;
      }
      const res = await apiPost(`/api/admin/users/${userId}/adjust-wallet`, { amountRupees: amount, direction, reason });
      showToast(res.message || 'Wallet balance adjusted.', 'success');
      if (typeof window.fetchUserDetail === 'function') window.fetchUserDetail(userId);
    }
  });
};

window.adminChangeUserStatus = function(userId, currentStatus) {
  openSuperAdminModal({
    title: `Change Account Status`,
    sub: `Current status: ${currentStatus}`,
    icon: 'fa-user-gear',
    fieldsHtml: `
      <div class="admin-profile-field" style="margin-bottom:12px;">
        <label>New Account Status</label>
        <select name="status" class="pc-filter-input" style="width:100%; padding:8px;" required>
          <option value="active" ${currentStatus === 'active' ? 'selected' : ''}>Active — Normal access</option>
          <option value="suspended" ${currentStatus === 'suspended' ? 'selected' : ''}>Suspended — Temporary lock</option>
          <option value="blocked" ${currentStatus === 'blocked' ? 'selected' : ''}>Blocked — Permanent block</option>
        </select>
      </div>
      <div class="admin-profile-field">
        <label>Mandatory Status Change Reason</label>
        <textarea name="reason" rows="3" placeholder="Reason for status change..." style="width:100%; padding:8px;" required></textarea>
      </div>
    `,
    onSubmit: async (form) => {
      const status = form.status.value;
      const reason = form.reason.value.trim();
      if (!reason) {
        showToast('Reason is required.', 'error');
        return;
      }
      const res = await apiPatch(`/api/admin/users/${userId}/status`, { status, reason });
      showToast(res.message || 'User status updated.', 'success');
      if (typeof window.fetchUserDetail === 'function') window.fetchUserDetail(userId);
    }
  });
};

window.adminCreateParcelForUser = function(senderId) {
  openSuperAdminModal({
    title: `Create Parcel for Sender`,
    sub: `Posting parcel on behalf of User ID: ${senderId}`,
    icon: 'fa-box',
    fieldsHtml: `
      <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; margin-bottom:12px;">
        <div class="admin-profile-field"><label>Pickup City</label><input name="from" placeholder="e.g. Mumbai" required style="padding:8px;"></div>
        <div class="admin-profile-field"><label>Destination City</label><input name="to" placeholder="e.g. Pune" required style="padding:8px;"></div>
      </div>
      <div class="admin-profile-field" style="margin-bottom:12px;"><label>Parcel Description & Category</label><input name="desc" placeholder="e.g. Laptops & Electronics [Electronics]" required style="padding:8px;"></div>
      <div style="display:grid; grid-template-columns:1fr 1fr 1fr; gap:10px; margin-bottom:12px;">
        <div class="admin-profile-field"><label>Weight (kg)</label><input name="weight" type="number" step="0.1" min="0.1" placeholder="2.5" required style="padding:8px;"></div>
        <div class="admin-profile-field"><label>Price (₹)</label><input name="price" type="number" step="1" min="50" placeholder="300" required style="padding:8px;"></div>
        <div class="admin-profile-field"><label>Pickup Date</label><input name="date" type="date" value="${new Date().toISOString().slice(0,10)}" required style="padding:8px;"></div>
      </div>
    `,
    onSubmit: async (form) => {
      const res = await apiPost('/api/admin/parcels/create-for-user', {
        senderId,
        from: form.from.value.trim(),
        to: form.to.value.trim(),
        desc: form.desc.value.trim(),
        weight: Number(form.weight.value),
        price: Number(form.price.value),
        date: form.date.value
      });
      showToast(res.message || 'Parcel created for user.', 'success');
      if (typeof window.fetchUserDetail === 'function') window.fetchUserDetail(senderId);
    }
  });
};

window.adminCreateTripForUser = function(travelerId) {
  openSuperAdminModal({
    title: `Create Travel Route for Traveler`,
    sub: `Posting trip on behalf of User ID: ${travelerId}`,
    icon: 'fa-route',
    fieldsHtml: `
      <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; margin-bottom:12px;">
        <div class="admin-profile-field"><label>Starting City</label><input name="from" placeholder="e.g. Delhi" required style="padding:8px;"></div>
        <div class="admin-profile-field"><label>Destination City</label><input name="to" placeholder="e.g. Jaipur" required style="padding:8px;"></div>
      </div>
      <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; margin-bottom:12px;">
        <div class="admin-profile-field"><label>Travel Date</label><input name="date" type="date" value="${new Date().toISOString().slice(0,10)}" required style="padding:8px;"></div>
        <div class="admin-profile-field"><label>Capacity (kg)</label><input name="capacity" type="number" min="1" value="5" required style="padding:8px;"></div>
      </div>
      <div class="admin-profile-field"><label>Trip Notes</label><input name="notes" placeholder="e.g. Travelling by train morning slot..." style="padding:8px;"></div>
    `,
    onSubmit: async (form) => {
      const res = await apiPost('/api/admin/trips/create-for-user', {
        travelerId,
        from: form.from.value.trim(),
        to: form.to.value.trim(),
        date: form.date.value,
        capacityKg: Number(form.capacity.value || 5),
        notes: form.notes.value.trim()
      });
      showToast(res.message || 'Travel route created.', 'success');
      if (typeof window.fetchUserDetail === 'function') window.fetchUserDetail(travelerId);
    }
  });
};

window.adminOverrideParcelStatus = function(parcelId, currentStatus) {
  openSuperAdminModal({
    title: `Override Parcel Status`,
    sub: `Parcel ID: ${parcelId} (Current: ${currentStatus || 'pending'})`,
    icon: 'fa-pen-to-square',
    fieldsHtml: `
      <div class="admin-profile-field" style="margin-bottom:12px;">
        <label>New Operational Stage</label>
        <select name="newStatus" class="pc-filter-input" style="width:100%; padding:8px;" required>
          <option value="pending">pending — Awaiting Traveler</option>
          <option value="accepted">accepted — Traveler Accepted</option>
          <option value="pickup_point_pending">pickup_point_pending — Select Pickup Point</option>
          <option value="pickup_confirmed">pickup_confirmed — Pickup Confirmed</option>
          <option value="in_transit">in_transit — In Transit</option>
          <option value="delivery_point_pending">delivery_point_pending — Select Delivery Point</option>
          <option value="delivered">delivered — Delivered</option>
          <option value="cancelled">cancelled — Cancelled</option>
        </select>
      </div>
      <div class="admin-profile-field" style="margin-bottom:12px;">
        <label>Mandatory Operational Reason</label>
        <textarea name="reason" rows="2" placeholder="Explain why status override is required..." style="width:100%; padding:8px;" required></textarea>
      </div>
      <div class="admin-profile-field">
        <label>Evidence Reference (Optional)</label>
        <input name="evidence" placeholder="e.g. Ticket #1042 / Verified by Support Phone Call" style="width:100%; padding:8px;">
      </div>
    `,
    onSubmit: async (form) => {
      const newStatus = form.newStatus.value;
      const reason = form.reason.value.trim();
      const evidence = form.evidence.value.trim();
      if (!reason) {
        showToast('Mandatory reason is required.', 'error');
        return;
      }
      const res = await apiPatch(`/api/admin/parcels/${parcelId}/override-status`, {
        newStatus,
        reason,
        evidenceNote: evidence || null
      });
      showToast(res.message || 'Parcel status updated.', 'success');
      if (typeof window.loadParcels === 'function') window.loadParcels();
    }
  });
};

window.adminBroadcastNotification = function() {
  openSuperAdminModal({
    title: `Broadcast Announcement`,
    sub: `Send in-app & push notifications to platform users`,
    icon: 'fa-bullhorn',
    fieldsHtml: `
      <div class="admin-profile-field" style="margin-bottom:12px;">
        <label>Recipient Target</label>
        <select name="recipientType" class="pc-filter-input" style="width:100%; padding:8px;" required>
          <option value="all">All Active Platform Users</option>
        </select>
      </div>
      <div class="admin-profile-field" style="margin-bottom:12px;">
        <label>Announcement Title</label>
        <input name="title" placeholder="e.g. System Maintenance Notice" style="width:100%; padding:8px;" required>
      </div>
      <div class="admin-profile-field">
        <label>Message Body</label>
        <textarea name="body" rows="3" placeholder="Write announcement details..." style="width:100%; padding:8px;" required></textarea>
      </div>
    `,
    onSubmit: async (form) => {
      const title = form.title.value.trim();
      const body = form.body.value.trim();
      const recipientType = form.recipientType.value;
      if (!title || !body) {
        showToast('Title and body are required.', 'error');
        return;
      }
      const res = await apiPost('/api/admin/notifications/broadcast', { title, body, recipientType });
      showToast(res.message || 'Broadcast announcement sent.', 'success');
    }
  });
};

/* ---------- Initialize Dashboard ---------- */
function initializeDashboard() {
  hydrateAdminChip();
  // Restore whichever page the admin was last on (URL hash first, then
  // sessionStorage), instead of always forcing Command Center. Falls back
  // to Command Center on first visit or if the saved page no longer exists.
  const startPage = resolveInitialPage();
  activatePage(startPage, { historyMode: 'replace', restoreScroll: true });

  initializeNavigation();
  initializeSidebarToggle();
  initializeSearch();
  initializeInteractions();
  initializeDrawer();
  initializeAdminMenu();
  initBellDropdown();
  initAdminLiveSocket();
  initializeHistoryNavigation();
  initializeScrollPersistence();
}

initializeDashboard();
