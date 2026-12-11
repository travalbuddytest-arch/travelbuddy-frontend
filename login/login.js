(function () {
  'use strict';

  // The address of your running backend server (same one register.js talks to).
  // Update this later when you deploy the backend online.
  const API_BASE = `${APP_CONFIG.API_BASE_URL}/api/auth`;

  const form = document.getElementById('loginForm');
  const emailInput = document.getElementById('email');
  const passwordInput = document.getElementById('password');
  const rememberInput = document.getElementById('remember');
  const togglePass = document.getElementById('togglePass');
  const loginBtn = document.getElementById('loginBtn');
  const toast = document.getElementById('toast');
  const googleBtn = document.getElementById('googleBtn');
  const forgotLink = document.getElementById('forgotLink');
  const createAccount = document.getElementById('createAccount');
  const backBtn = document.getElementById('backBtn');
  const LOGIN_STATE_KEY = 'carryParcelLoginState';
  let loginSubmissionInFlight = false;
  let googleSubmissionInFlight = false;

  // Where auth-guard.js sent the visitor from before bouncing them here
  // (see shared/auth-guard.js). Only ever a same-site relative path into
  // user-dashboard/*, never used for admin — open-redirect guard below.
  function getSafeRedirectTarget() {
    try {
      const raw = new URLSearchParams(window.location.search).get('redirect');
      if (!raw) return null;
      const decoded = decodeURIComponent(raw);
      // Must be a relative path back into the protected user-dashboard
      // area — reject absolute/protocol-relative URLs and anything else
      // to prevent this becoming an open redirect.
      if (!/^\/user-dashboard\//.test(decoded)) return null;
      return `..${decoded}`;
    } catch (err) {
      return null;
    }
  }

  function saveLoginState() {
    const state = {
      email: emailInput.value,
      remember: rememberInput.checked,
    };

    sessionStorage.setItem(LOGIN_STATE_KEY, JSON.stringify(state));
  }

  function restoreLoginState() {
    const rawState = sessionStorage.getItem(LOGIN_STATE_KEY);
    if (!rawState) return;

    try {
      const state = JSON.parse(rawState);
      if (typeof state.email === 'string') {
        emailInput.value = state.email;
      }
      if (typeof state.remember === 'boolean') {
        rememberInput.checked = state.remember;
      }
    } catch (err) {
      sessionStorage.removeItem(LOGIN_STATE_KEY);
    }
  }

  function clearLoginState() {
    sessionStorage.removeItem(LOGIN_STATE_KEY);
  }

  // BUG FIX: each of the three login flows (password, Google, OTP) used to
  // duplicate its own "setTimeout(() => window.location.href = ...)" call.
  // If localStorage.setItem() threw above (private browsing / storage full)
  // the code never even reached this point, so nothing looked broken from
  // the outside except that the user stayed stuck on the login page after
  // seeing the "success" toast. goToDashboard() centralizes the redirect,
  // wraps it in try/catch so a storage error can't silently cancel the
  // navigation, and uses location.replace() so the old login page (with its
  // "loading" button state) isn't left in the browser's back-button history.
  function goToDashboard(delay) {
    const destination = getSafeRedirectTarget() || '../user-dashboard/overview.html';
    setTimeout(() => {
      try {
        window.location.replace(destination);
      } catch (err) {
        window.location.href = destination;
      }
    }, delay);
  }

  // Used only by the unified password-login flow below, since that's the
  // only flow that can resolve to either a user or an admin account. Google
  // and OTP login stay user-only, so they keep calling goToDashboard() as-is.
  function goToRoleDashboard(role, delay) {
    const destination = role === 'admin'
      ? '../admin_dashboard/html/admin.html'
      : (getSafeRedirectTarget() || '../user-dashboard/overview.html');
    setTimeout(() => {
      try {
        window.location.replace(destination);
      } catch (err) {
        window.location.href = destination;
      }
    }, delay);
  }

  async function verifyAdminSession(explicitToken) {
    const headers = { 'X-CP-Admin-Request': 'true' };
    const adminToken = explicitToken || localStorage.getItem('carryParcelAdminToken') || localStorage.getItem('admin_token');
    if (adminToken) {
      headers['Authorization'] = `Bearer ${adminToken}`;
    }
    const response = await fetch(`${APP_CONFIG.API_BASE_URL}/api/admin/profile`, {
      credentials: 'include',
      headers,
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.admin) {
      const error = new Error(data.error || 'Admin session could not be verified.');
      error.status = response.status;
      throw error;
    }
    return data.admin;
  }

  restoreLoginState();

  // ---------- Toast ----------
  let toastTimer;
  function showToast(message, type) {
    clearTimeout(toastTimer);
    toast.textContent = message;
    toast.className = 'toast show' + (type ? ' ' + type : '');
    toastTimer = setTimeout(() => {
      toast.classList.remove('show');
    }, 2800);
  }

  // ---------- Validation ----------
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  function setFieldError(fieldEl, errorEl, message) {
    fieldEl.classList.add('has-error');
    errorEl.textContent = message;
  }

  function clearFieldError(fieldEl, errorEl) {
    fieldEl.classList.remove('has-error');
    errorEl.textContent = '';
  }

  function validateEmail(showError) {
    const field = emailInput.closest('.field');
    const errorEl = document.getElementById('emailError');
    const value = emailInput.value.trim();

    if (!value) {
      if (showError) setFieldError(field, errorEl, 'Email is required.');
      return false;
    }
    if (!EMAIL_RE.test(value)) {
      if (showError) setFieldError(field, errorEl, 'Enter a valid email address.');
      return false;
    }
    clearFieldError(field, errorEl);
    return true;
  }

  function validatePassword(showError) {
    const field = passwordInput.closest('.field');
    const errorEl = document.getElementById('passwordError');
    const value = passwordInput.value;

    if (!value) {
      if (showError) setFieldError(field, errorEl, 'Password is required.');
      return false;
    }
    if (value.length < 8) {
      if (showError) setFieldError(field, errorEl, 'Password must be at least 8 characters.');
      return false;
    }
    clearFieldError(field, errorEl);
    return true;
  }

  emailInput.addEventListener('blur', () => validateEmail(true));
  emailInput.addEventListener('input', () => {
    if (emailInput.closest('.field').classList.contains('has-error')) validateEmail(true);
    saveLoginState();
  });

  passwordInput.addEventListener('blur', () => validatePassword(true));
  passwordInput.addEventListener('input', () => {
    if (passwordInput.closest('.field').classList.contains('has-error')) validatePassword(true);
    saveLoginState();
  });

  rememberInput.addEventListener('change', () => {
    if (rememberInput.checked) {
      saveLoginState();
      return;
    }

    const rawState = sessionStorage.getItem(LOGIN_STATE_KEY);
    if (!rawState) return;

    try {
      const state = JSON.parse(rawState);
      delete state.password;
      state.remember = false;
      sessionStorage.setItem(LOGIN_STATE_KEY, JSON.stringify(state));
    } catch (err) {
      sessionStorage.removeItem(LOGIN_STATE_KEY);
    }
  });

  // ---------- Show / hide password ----------
  togglePass.addEventListener('click', () => {
    const isHidden = passwordInput.type === 'password';
    passwordInput.type = isHidden ? 'text' : 'password';
    togglePass.setAttribute('aria-pressed', String(isHidden));
    togglePass.setAttribute('aria-label', isHidden ? 'Hide password' : 'Show password');
    togglePass.querySelector('.eye-open').hidden = isHidden;
    togglePass.querySelector('.eye-closed').hidden = !isHidden;
    passwordInput.focus({ preventScroll: true });
  });

  // ---------- Ripple effect ----------
  function attachRipple(button) {
    button.addEventListener('click', function (e) {
      const rect = button.getBoundingClientRect();
      const ripple = document.createElement('span');
      const size = Math.max(rect.width, rect.height);
      ripple.className = 'ripple';
      ripple.style.width = ripple.style.height = size + 'px';
      ripple.style.left = (e.clientX - rect.left - size / 2) + 'px';
      ripple.style.top = (e.clientY - rect.top - size / 2) + 'px';
      button.appendChild(ripple);
      ripple.addEventListener('animationend', () => ripple.remove());
    });
  }
  [loginBtn, googleBtn].forEach(attachRipple);

  // ---------- Submit ----------
  form.addEventListener('submit', async function (e) {
    e.preventDefault();

    if (loginSubmissionInFlight) return;

    const emailOk = validateEmail(true);
    const passOk = validatePassword(true);

    if (!emailOk || !passOk) {
      showToast('Please fix the highlighted fields.', 'error');
      const firstError = form.querySelector('.has-error input');
      if (firstError) firstError.focus();
      return;
    }

    loginSubmissionInFlight = true;
    loginBtn.disabled = true;
    (window.CarryParcel?.FormLock || window.CarryParcelValidation?.FormLock)(form, true, { loadingText: 'Logging in...' });

    try {
      // Single unified endpoint for both users and admins - the backend
      // figures out which collection the email belongs to. credentials:
      // 'include' is kept so the admin session cookie gets set too, since
      // some admin dashboard pages read it as a fallback to the Bearer token.
      const resp = await fetch(`${API_BASE}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: emailInput.value.trim(),
          password: passwordInput.value,
          rememberMe: rememberInput.checked,
        }),
        credentials: 'include',
      });

      const data = await resp.json();

      if (!resp.ok) {
        showToast(
          resp.status === 429
            ? 'Too many login attempts. Please wait a moment and try again.'
            : (data.error || 'Login failed. Please try again.'),
          'error'
        );
        return;
      }

      try {
        // Clear all previous session/user caches before writing new user state
        localStorage.removeItem('carryParcelUser');
        localStorage.removeItem('carryParcelToken');
        localStorage.removeItem('carryParcelAdminToken');
        localStorage.removeItem('admin_token');
        localStorage.removeItem('admin_user');
        localStorage.removeItem('carryParcelLoggedIn');
        localStorage.removeItem('carryParcelAdminLoggedIn');
        localStorage.removeItem('cp_dashboard_data');
        localStorage.removeItem('tb_parcels_cache');
        if (window.CarryParcel && typeof window.CarryParcel.clearAllUserCaches === 'function') {
          window.CarryParcel.clearAllUserCaches();
        }

        if (data.role === 'admin') {
          if (data.admin) {
            const adminObj = { ...data.admin, role: 'admin' };
            localStorage.setItem('carryParcelUser', JSON.stringify(adminObj));
            localStorage.setItem('carryParcelAdmin', JSON.stringify(adminObj));
            if (data.token) {
              localStorage.setItem('carryParcelAdminToken', data.token);
              localStorage.setItem('admin_token', data.token);
            }
            localStorage.setItem('carryParcelAdminLoggedIn', 'true');
          }
        } else {
          if (data.user) {
            const userObj = { ...data.user, role: data.role || 'user' };
            localStorage.setItem('carryParcelUser', JSON.stringify(userObj));
            if (data.token) {
              localStorage.setItem('carryParcelToken', data.token);
            }
            localStorage.setItem('carryParcelLoggedIn', 'true');
          }
        }

      } catch (storageErr) {
        console.error('Could not persist login session:', storageErr);
      }

      if (data.role === 'admin') {
        try {
          const verifiedAdmin = await verifyAdminSession(data.token);
          localStorage.setItem('carryParcelAdmin', JSON.stringify({ ...verifiedAdmin, role: 'admin' }));
        } catch (sessionError) {
          localStorage.removeItem('carryParcelAdminLoggedIn');
          localStorage.removeItem('carryParcelAdmin');
          localStorage.removeItem('carryParcelAdminToken');
          localStorage.removeItem('admin_token');
          localStorage.removeItem('carryParcelUser');
          showToast(
            sessionError.message || 'Authentication succeeded, but the admin session could not be verified. Please try again.',
            'error'
          );
          return;
        }
      }

      clearLoginState();

      window.CarryParcel.showLoginSuccess({
        user: data.role === 'admin' ? data.admin : data.user,
        method: 'EMAIL',
        onComplete: () => {
          goToRoleDashboard(data.role, 0);
        }
      });
    } catch (err) {
      showToast('Could not reach the server. Is it running?', 'error');
    } finally {
      (window.CarryParcel?.FormLock || window.CarryParcelValidation?.FormLock)(form, false);
      loginBtn.disabled = false;
      loginSubmissionInFlight = false;
    }
  });

  // ---------- Google login ----------
  async function handleGoogleCredential(idToken) {
    try {
      // credentials: 'include' is REQUIRED here. The API is cross-origin
      // (api.carryparcel.in), so without it the browser silently discards the
      // Set-Cookie: carryparcel_session=... on the response. The whole session
      // model is cookie-only (see authHeaders() in user-dashboard/js/common.js —
      // no Authorization header is sent), so the user would land on the
      // dashboard with no session and get bounced straight back to login.
      const apiResponse = await fetch(`${API_BASE}/google`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
        credentials: 'include',
      });
      const data = await parseResponse(apiResponse);
      if (!apiResponse.ok) {
        showToast(data.error || 'Google login failed.', 'error');
        return;
      }
      try {
        localStorage.removeItem('carryParcelUser');
        localStorage.removeItem('carryParcelToken');
        localStorage.removeItem('carryParcelAdminToken');
        localStorage.removeItem('admin_token');
        localStorage.removeItem('admin_user');
        localStorage.removeItem('carryParcelLoggedIn');
        localStorage.removeItem('carryParcelAdminLoggedIn');
        localStorage.removeItem('cp_dashboard_data');
        localStorage.removeItem('tb_parcels_cache');
        if (window.CarryParcel && typeof window.CarryParcel.clearAllUserCaches === 'function') {
          window.CarryParcel.clearAllUserCaches();
        }

        if (data.role === 'admin') {
          if (data.admin) {
            const adminObj = { ...data.admin, role: 'admin' };
            localStorage.setItem('carryParcelUser', JSON.stringify(adminObj));
            localStorage.setItem('carryParcelAdmin', JSON.stringify(adminObj));
            if (data.token) {
              localStorage.setItem('carryParcelAdminToken', data.token);
              localStorage.setItem('admin_token', data.token);
            }
            localStorage.setItem('carryParcelAdminLoggedIn', 'true');
          }
        } else {
          if (data.user) {
            const userObj = { ...data.user, role: data.role || 'user' };
            localStorage.setItem('carryParcelUser', JSON.stringify(userObj));
            if (data.token) {
              localStorage.setItem('carryParcelToken', data.token);
            }
            localStorage.setItem('carryParcelLoggedIn', 'true');
          }
        }
        clearLoginState();
      } catch (storageErr) {
        console.error('Could not persist login session:', storageErr);
      }

      if (data.role === 'admin') {
        try {
          const verifiedAdmin = await verifyAdminSession(data.token);
          localStorage.setItem('carryParcelAdmin', JSON.stringify({ ...verifiedAdmin, role: 'admin' }));
        } catch (sessionError) {
          localStorage.removeItem('carryParcelAdminLoggedIn');
          localStorage.removeItem('carryParcelAdmin');
          localStorage.removeItem('carryParcelAdminToken');
          localStorage.removeItem('admin_token');
          localStorage.removeItem('carryParcelUser');
          showToast(
            sessionError.message || 'Authentication succeeded, but the admin session could not be verified. Please try again.',
            'error'
          );
          return;
        }

        window.CarryParcel.showLoginSuccess({
          user: data.admin,
          method: 'GOOGLE',
          onComplete: () => {
            goToRoleDashboard('admin', 0);
          }
        });
        return;
      }

      window.CarryParcel.showLoginSuccess({
        user: data.user,
        method: 'GOOGLE',
        onComplete: () => {
          const isMobileVerified = Boolean(
            data.user && (data.user.isPhoneVerified || (data.onboarding && !data.onboarding.mobileVerificationRequired))
          );
          if (!isMobileVerified) {
            const redirectTarget = getSafeRedirectTarget();
            const targetUrl = `../mobile-verification/index.html${redirectTarget ? `?redirect=${encodeURIComponent(redirectTarget.replace(/^\.\./, ''))}` : ''}`;
            window.location.replace(targetUrl);
          } else {
            goToDashboard(0);
          }
        }
      });
    } catch (err) {
      showToast('Could not reach the server. Is it running?', 'error');
    }
  }

  async function initializeGoogleLogin() {
    const firebaseConfig = window.CarryParcelFirebaseConfig || {};

    if (!window.firebase) {
      googleBtn.disabled = true;
      showToast('Firebase could not be loaded.', 'error');
      return;
    }

    if (!firebase.apps.length) firebase.initializeApp(firebaseConfig);
    const auth = firebase.auth();
    const provider = new firebase.auth.GoogleAuthProvider();

    const googleErrorMessage = (err) => {
      switch (err?.code) {
        case 'auth/popup-blocked':
          return 'Your browser blocked the Google sign-in window. Redirecting to Google sign-in.';
        case 'auth/popup-closed-by-user':
          return 'Google sign-in was cancelled.';
        case 'auth/cancelled-popup-request':
          return 'Another Google sign-in request is already in progress.';
        case 'auth/unauthorized-domain':
          return 'Google sign-in is not enabled for this website domain.';
        case 'auth/operation-not-allowed':
          return 'Google sign-in is currently unavailable.';
        case 'auth/network-request-failed':
          return 'The network request failed. Check your connection and try again.';
        default:
          return 'Google sign-in failed. Please try again.';
      }
    };

    const processRedirectResult = async () => {
      try {
        const result = await auth.getRedirectResult();
        if (!result?.user || googleSubmissionInFlight) return;
        googleSubmissionInFlight = true;
        setButtonLoading(googleBtn, true);
        const idToken = await result.user.getIdToken(true);
        await handleGoogleCredential(idToken);
      } catch (err) {
        console.error('Firebase Google redirect failed:', err);
        showToast(googleErrorMessage(err), 'error');
      } finally {
        googleSubmissionInFlight = false;
        setButtonLoading(googleBtn, false);
      }
    };

    await processRedirectResult();

    googleBtn.addEventListener('click', async () => {
      if (googleSubmissionInFlight) return;
      googleSubmissionInFlight = true;
      setButtonLoading(googleBtn, true);
      try {
        const result = await auth.signInWithPopup(provider);
        const idToken = await result.user.getIdToken(true);
        await handleGoogleCredential(idToken);
      } catch (err) {
        console.error('Firebase Google login failed:', err);
        const isPopupOrCoopError =
          err?.code === 'auth/popup-blocked' ||
          err?.code === 'auth/popup-closed-by-user' ||
          err?.code === 'auth/cancelled-popup-request' ||
          String(err?.message || '').includes('Cross-Origin-Opener-Policy') ||
          String(err?.message || '').includes('closed');

        if (isPopupOrCoopError) {
          try {
            showToast('Opening Google sign-in redirect...', 'info');
            await auth.signInWithRedirect(provider);
            return;
          } catch (redirectErr) {
            console.error('Firebase Google redirect start failed:', redirectErr);
            showToast(googleErrorMessage(redirectErr), 'error');
          }
        } else {
          showToast(googleErrorMessage(err), 'error');
        }
      } finally {
        googleSubmissionInFlight = false;
        setButtonLoading(googleBtn, false);
      }
    });
  }

  // ---------- Secondary actions ----------
  forgotLink.addEventListener('click', () => {
    window.location.href = '../forgot-password/forgot-password.html';
  });
  backBtn.addEventListener('click', (e) => {
  });

  // ---------- Keyboard: Enter in email moves to password ----------
  emailInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      passwordInput.focus();
    }
  });

  function setButtonLoading(button, isLoading) {
    button.classList.toggle('loading', isLoading);
    button.disabled = isLoading;
  }

  async function parseResponse(response) {
    const contentType = response.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      return response.json();
    }
    const text = await response.text();
    return { __raw: text };
  }

  function setView(view) {
  }

  initializeGoogleLogin();
})();

