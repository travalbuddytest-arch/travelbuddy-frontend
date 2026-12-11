(function () {
  'use strict';

  const { API_ORIGIN, authHeaders } = window.CarryParcel;
  const API_BASE = `${API_ORIGIN}/api/postparcel`;
  const CACHE_KEY = 'cp_dashboard_data';

  async function loadDashboard() {
    let storedUser = {};
    try {
      storedUser = JSON.parse(localStorage.getItem('carryParcelUser') || '{}');
    } catch (e) {}

    const cached = localStorage.getItem(CACHE_KEY);
    if (cached) {
      try {
        const data = JSON.parse(cached);
        if (data.user && storedUser.id && String(data.user.id) !== String(storedUser.id)) {
          localStorage.removeItem(CACHE_KEY);
        } else {
          applyDashboardData(data, true);
        }
      } catch (e) { localStorage.removeItem(CACHE_KEY); }
    } else {
      // No cache: Show skeletons for initial load
      if (window.CarryParcelSkeleton) {
        document.querySelectorAll('.tb-metric-card').forEach(card => card.classList.add('is-loading'));
      }
    }

    // 2. Fetch fresh data
    try {
      const fetchOpts = { headers: authHeaders() };
      // Use fetchWithCache with 60s TTL for dashboard aggregator
      const res = await window.CarryParcel.fetchWithCache(`${API_ORIGIN}/api/postparcel/dashboard-aggregator`, fetchOpts, 60000);
      const data = await res.json();
      if (res.ok) {
        if (!storedUser.id || !data.user || String(data.user.id) === String(storedUser.id)) {
          localStorage.setItem(CACHE_KEY, JSON.stringify(data));
        }
        applyDashboardData(data, false);
      } else {
        console.error('Aggregator error:', data.error);
        if (!cached) showOverviewError(data.error || 'Failed to load dashboard data.');
      }
    } catch (err) {
      console.error('Aggregator fetch failed:', err);
      if (!cached) showOverviewError('Could not reach the server.');
    } finally {
      document.querySelectorAll('.tb-metric-card').forEach(card => card.classList.remove('is-loading'));
    }
  }

  function showOverviewError(msg) {
    window.showToast(msg, 'error');
    document.querySelectorAll('.tb-metric-value').forEach(el => {
       if (el.textContent === '0' || el.textContent === 'Rs. 0') el.textContent = '---';
    });
  }

  function applyDashboardData(data, isCached) {
    if (!data) return;

    // Apply User data
    if (data.user) {
      saveStoredUser(data.user);
      personalizeUser();
    }

    // Apply Unread counts
    if (data.unread) {
      setNotifBadge(data.unread.notifications || 0);
      const msgBadge = document.getElementById('navMsgBadge');
      if (msgBadge) {
        msgBadge.textContent = data.unread.messages || 0;
        msgBadge.style.display = data.unread.messages ? '' : 'none';
      }
    }

    // Apply Stats with animation
    if (data.stats) {
      if (isCached) {
        document.getElementById('statActiveParcels').textContent = (data.stats.activeParcels || 0).toLocaleString();
        document.getElementById('statCompletedDeliveries').textContent = (data.stats.completedDeliveries || 0).toLocaleString();
        document.getElementById('statTripsPosted').textContent = (data.stats.tripsPosted || 0).toLocaleString();
        document.getElementById('statTotalEarnings').textContent = window.CarryParcel.formatPaise(data.stats.totalEarnings || 0);
      } else {
        animateCount(document.getElementById('statActiveParcels'), data.stats.activeParcels || 0, false);
        animateCount(document.getElementById('statCompletedDeliveries'), data.stats.completedDeliveries || 0, false);
        animateCount(document.getElementById('statTripsPosted'), data.stats.tripsPosted || 0, false);
        animateCount(document.getElementById('statTotalEarnings'), data.stats.totalEarnings || 0, true, '₹');
      }

      const earningsEl = document.getElementById('walletEarningsValue');
      if (earningsEl) earningsEl.textContent = window.CarryParcel.formatPaise(data.stats.totalEarnings || 0);
    }

    // Apply Wallet
    const heroValue = document.getElementById('heroWalletValue');
    const balanceValue = document.getElementById('walletBalanceValue');
    const lockedValue = document.getElementById('walletLockedValue');
    const isPrivate = window.CarryParcel.isPrivacyMode();

    if (data.user) {
      const balanceText = isPrivate ? '••••' : window.CarryParcel.formatPaise(data.user.walletBalance || 0);
      const lockedText = isPrivate ? '••••' : window.CarryParcel.formatPaise(data.user.lockedBalance || 0);
      if (heroValue) heroValue.textContent = balanceText;
      if (balanceValue) balanceValue.textContent = balanceText;
      if (lockedValue) lockedValue.textContent = lockedText;
    }

    // Apply Activity Timeline
    renderActivityTimeline(data.activity || []);

    // Apply Recent Messages
    renderRecentMessages(data.recentMessages || []);
  }

  function renderActivityTimeline(activities) {
    const container = document.getElementById('activityTimeline');
    if (!container) return;

    if (!activities || activities.length === 0) {
      container.innerHTML = `
        <div class="tb-empty-state" style="padding: 30px 0; border: none; box-shadow: none; background: transparent;">
          <i class="fa-solid fa-clock-rotate-left tb-empty-icon" style="font-size: 2rem;"></i>
          <h3 class="tb-empty-title" style="font-size: 1rem;">No Recent Activity</h3>
          <p class="tb-empty-desc" style="font-size: 0.8rem;">Your journey updates will appear here.</p>
        </div>
      `;
      return;
    }

    container.innerHTML = activities.map(act => `
      <div class="activity-item">
        <div class="activity-icon">
          <i class="fa-solid ${window.CarryParcel.escapeHTML(act.icon || 'fa-bell')}"></i>
        </div>
        <div class="activity-content">
          <strong class="activity-title">${window.CarryParcel.escapeHTML(act.title)}</strong>
          <span class="activity-desc">${window.CarryParcel.escapeHTML(act.description)}</span>
          <span class="activity-time">${window.CarryParcel.formatDate(act.timestamp)}</span>
        </div>
      </div>
    `).join('');
  }

  function renderRecentMessages(messages) {
    const container = document.getElementById('recentMessages');
    if (!container) return;

    if (!messages || messages.length === 0) {
      container.innerHTML = `
        <div class="tb-empty-state" style="padding: 30px 0; border: none; box-shadow: none; background: transparent;">
          <i class="fa-solid fa-comments tb-empty-icon" style="font-size: 2rem;"></i>
          <h3 class="tb-empty-title" style="font-size: 1rem;">No Messages</h3>
          <p class="tb-empty-desc" style="font-size: 0.8rem;">Connect with travelers or senders via chat.</p>
        </div>
      `;
      return;
    }

    container.innerHTML = messages.map(msg => `
      <a href="messages.html?conversation=${window.CarryParcel.escapeHTML(msg.id)}" class="msg-thread-item">
        <div class="avatar avatar--sm">${window.CarryParcel.escapeHTML((msg.other?.label || 'CP')[0].toUpperCase())}</div>
        <div class="msg-thread-info">
          <div class="msg-thread-header">
            <span class="msg-thread-name">${window.CarryParcel.escapeHTML(msg.other?.label)}</span>
            <span class="msg-thread-date">${window.CarryParcel.formatDate(msg.lastMessageAt)}</span>
          </div>
          <span class="msg-thread-snippet">${window.CarryParcel.escapeHTML(msg.lastMessage || 'No messages yet')}</span>
        </div>
        ${msg.unreadCount > 0 ? '<span class="msg-unread-dot"></span>' : ''}
      </a>
    `).join('');
  }

  function saveStoredUser(user) {
    if (window.CarryParcel.saveStoredUser) {
      window.CarryParcel.saveStoredUser(user);
    } else {
      localStorage.setItem('carryParcelUser', JSON.stringify(user || {}));
    }
  }

  function personalizeUser() {
     if (window.personalizeUser) window.personalizeUser();
     else if (window.CarryParcel.personalizeUser) window.CarryParcel.personalizeUser();
  }

  function setNotifBadge(count) {
     if (window.CarryParcel.setNotifBadge) window.CarryParcel.setNotifBadge(count);
  }

  // Real-time updates
  const handleRealtimeDashboardRefresh = (eventName) => (e) => {
    if (!e.detail) return;
    console.log(`[Overview] ${eventName} received, refreshing dashboard...`);
    loadDashboard();
  };

  document.addEventListener('travelbuddy:notification', handleRealtimeDashboardRefresh('travelbuddy:notification'));
  document.addEventListener('carryparcel:notification', handleRealtimeDashboardRefresh('carryparcel:notification'));
  document.addEventListener('travelbuddy:parcel-status', handleRealtimeDashboardRefresh('travelbuddy:parcel-status'));
  document.addEventListener('carryparcel:parcel-status', handleRealtimeDashboardRefresh('carryparcel:parcel-status'));

  function animateCount(el, target, isCurrency, prefix) {
    if (!el) return;
    const duration = 900;
    const start = performance.now();
    const safeTarget = Number(target) || 0;
    const labelPrefix = prefix || '';

    function tick(now) {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const isPrivate = window.CarryParcel.isPrivacyMode();

      if (isCurrency) {
        if (isPrivate) {
          el.textContent = '••••';
          return;
        }
        const value = (safeTarget * eased) / 100;
        el.textContent = labelPrefix + value.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      } else {
        const value = Math.round(safeTarget * eased);
        el.textContent = labelPrefix + value.toLocaleString('en-IN');
      }
      if (progress < 1) requestAnimationFrame(tick);
    }

    requestAnimationFrame(tick);
  }

  async function loadStats() {
    document.querySelectorAll('.stat-card').forEach((card) => card.classList.add('is-loading'));

    try {
      const res = await fetch(`${API_BASE}/stats`, { headers: authHeaders() });
      const data = await res.json();

      if (!res.ok) {
        window.showToast(data.error || 'Could not load your stats.', 'error');
        return;
      }

      animateCount(document.getElementById('statActiveParcels'), data.activeParcels, false);
      animateCount(document.getElementById('statCompletedDeliveries'), data.completedDeliveries, false);
      animateCount(document.getElementById('statTripsPosted'), data.tripsPosted, false);
      animateCount(document.getElementById('statTotalEarnings'), data.totalEarnings, true, '₹');

      const earningsEl = document.getElementById('walletEarningsValue');
      if (earningsEl) earningsEl.textContent = window.CarryParcel.formatPaise(data.totalEarnings || 0);
    } catch (err) {
      console.error(err);
      window.showToast('Could not reach the server.', 'error');
    } finally {
      document.querySelectorAll('.stat-card').forEach((card) => card.classList.remove('is-loading'));
    }
  }

  async function loadWallet() {
    const heroValue = document.getElementById('heroWalletValue');
    const balanceValue = document.getElementById('walletBalanceValue');
    const lockedValue = document.getElementById('walletLockedValue');
    const earningsValue = document.getElementById('walletEarningsValue');
    const isPrivate = window.CarryParcel.isPrivacyMode();

    try {
      const res = await fetch(`${API_ORIGIN}/api/payments/wallet-summary`, { headers: authHeaders() });
      if (res.ok) {
        const data = await res.json();
        if (heroValue) heroValue.textContent = isPrivate ? '••••' : window.CarryParcel.formatPaise(data.walletBalance || 0);
        if (balanceValue) balanceValue.textContent = isPrivate ? '••••' : window.CarryParcel.formatPaise(data.walletBalance || 0);
        if (lockedValue) lockedValue.textContent = isPrivate ? '••••' : window.CarryParcel.formatPaise(data.lockedBalance || 0);
        if (earningsValue) earningsValue.textContent = isPrivate ? '••••' : window.CarryParcel.formatPaise(data.totalEarnings || 0);
        return;
      }
    } catch (e) {
      console.warn('wallet-summary fetch failed, falling back to profile', e);
    }

    try {
      const user = await window.CarryParcel.getCurrentUser();
      if (!user) return;
      const balance = isPrivate ? '••••' : window.CarryParcel.formatPaise(user.walletBalance || 0);
      const locked = isPrivate ? '••••' : window.CarryParcel.formatPaise(user.lockedBalance || 0);
      if (heroValue) heroValue.textContent = balance;
      if (balanceValue) balanceValue.textContent = balance;
      if (lockedValue) lockedValue.textContent = locked;
    } catch (err) {
      console.error('load wallet failed:', err);
    }
  }

  document.addEventListener('carryparcel:privacy-toggled', () => {
    loadWallet();
    loadStats();
  });

  loadDashboard();


  const orderSearch = document.getElementById('globalSearch');
  if (orderSearch) {
    orderSearch.placeholder = 'Enter Order ID, e.g. TB-20260709-A7K2P';
    orderSearch.closest('.search-wrap')?.classList.add('is-order-search');
    const goTrack = () => {
      const value = orderSearch.value.trim().toUpperCase();
      if (!value) return window.showToast('Enter your Order ID.', 'error');
      if (!/^TB-\d{8}-[A-Z0-9]{5}$/.test(value)) return window.showToast('Enter a valid Order ID.', 'error');
      window.location.href = `track.html?orderId=${encodeURIComponent(value)}`;
    };
    orderSearch.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); goTrack(); } });
    orderSearch.closest('.search-wrap')?.addEventListener('click', (e) => { if (e.target.tagName === 'I') goTrack(); });
  }

})();
