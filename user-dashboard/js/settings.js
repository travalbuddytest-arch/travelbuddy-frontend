(function () {
  'use strict';

  const { API_ORIGIN, authHeaders, escapeHTML, setButtonLoading } = window.TravelBuddy;

  // Feedback Elements
  const feedbackForm = document.getElementById('feedbackForm');
  const feedbackRatingSelect = document.getElementById('feedbackRatingSelect');
  const feedbackCommentInput = document.getElementById('feedbackCommentInput');
  const submitFeedbackBtn = document.getElementById('submitFeedbackBtn');

  // Privacy Elements
  const manageCookiesBtn = document.getElementById('manageCookiesBtn');

  // Feedback Form
  if (feedbackForm) {
    feedbackForm.addEventListener('submit', async (e) => {
      e.preventDefault();

      const rating = Number(feedbackRatingSelect.value);
      const comment = feedbackCommentInput.value.trim();

      if (!comment) {
        window.showToast('Please write your feedback comment.', 'warning');
        return;
      }

      window.TravelBuddy.FormLock(feedbackForm, true, { loadingText: 'Submitting...' });

      try {
        const res = await fetch(`${API_ORIGIN}/api/settings/feedback`, {
          method: 'POST',
          headers: authHeaders(),
          body: JSON.stringify({ rating, comment })
        });
        const data = await res.json();

        if (!res.ok) {
          window.showToast(data.error || 'Failed to submit feedback.', 'error');
          return;
        }

        window.showToast('Thank you! Your feedback helps us make CarryParcel better.', 'success');
        feedbackForm.reset();
      } catch (err) {
        console.error(err);
        window.showToast('Could not reach server to submit feedback.', 'error');
      } finally {
        window.TravelBuddy.FormLock(feedbackForm, false);
      }
    });
  }

  // Privacy & Cookies
  if (manageCookiesBtn) {
    manageCookiesBtn.addEventListener('click', () => {
      if (window.TravelBuddyCookies && typeof window.TravelBuddyCookies.open === 'function') {
        window.TravelBuddyCookies.open();
      } else {
        window.showToast('Cookie management is currently unavailable.', 'warning');
      }
    });
  }

  // Appearance & preference toggles (dark mode, AI assistant, privacy mode)
  const themeToggle = document.getElementById('themeToggle');
  const aiAssistantToggle = document.getElementById('aiAssistantToggle');
  const privacyModeToggle = document.getElementById('privacyModeToggle');

  if (themeToggle) {
    themeToggle.checked = window.TravelBuddy.getEffectiveTheme() === 'dark';
    themeToggle.addEventListener('change', () => {
      window.TravelBuddy.setTheme(themeToggle.checked ? 'dark' : 'light');
    });
  }

  if (aiAssistantToggle) {
    aiAssistantToggle.checked = window.TravelBuddy.isAiAssistantEnabled();
    aiAssistantToggle.addEventListener('change', () => {
      window.TravelBuddy.setAiAssistantEnabled(aiAssistantToggle.checked);
    });
  }

  if (privacyModeToggle) {
    privacyModeToggle.checked = window.TravelBuddy.isPrivacyMode();
    privacyModeToggle.addEventListener('change', () => {
      window.TravelBuddy.setPrivacyMode(privacyModeToggle.checked);
    });
    // Keep this switch in sync when privacy mode is toggled from the user menu.
    document.addEventListener('travelbuddy:privacy-toggled', () => {
      privacyModeToggle.checked = window.TravelBuddy.isPrivacyMode();
    });
  }

  // Reminder Preferences Handlers
  const postRemindersToggle = document.getElementById('postRemindersToggle');
  const travelerRemindersToggle = document.getElementById('travelerRemindersToggle');

  async function loadReminderPreferences() {
    try {
      const res = await fetch(`${API_ORIGIN}/api/reminders/preferences`, { headers: authHeaders() });
      const data = await res.json();
      if (res.ok && data.preferences) {
        if (postRemindersToggle) postRemindersToggle.checked = data.preferences.postParcelReminders !== false;
        if (travelerRemindersToggle) travelerRemindersToggle.checked = data.preferences.travelerReminders !== false;
      }
    } catch (e) {
      console.error('Failed to load reminder preferences:', e);
    }
  }

  async function updateReminderPreference(key, value) {
    try {
      await fetch(`${API_ORIGIN}/api/reminders/preferences`, {
        method: 'PATCH',
        headers: authHeaders(),
        body: JSON.stringify({ [key]: value })
      });
      window.showToast('Reminder preferences updated.', 'success');
    } catch (e) {
      window.showToast('Failed to update preference.', 'error');
    }
  }

  if (postRemindersToggle) {
    postRemindersToggle.addEventListener('change', () => {
      updateReminderPreference('postParcelReminders', postRemindersToggle.checked);
    });
  }

  if (travelerRemindersToggle) {
    travelerRemindersToggle.addEventListener('change', () => {
      updateReminderPreference('travelerReminders', travelerRemindersToggle.checked);
    });
  }

  loadReminderPreferences();

  // ── Account Deletion & Readiness Checklist Flow ─────────────────────────
  const openDeleteAccountBtn = document.getElementById('openDeleteAccountBtn');
  const deleteAccountModal = document.getElementById('deleteAccountModal');
  const closeDeleteModalBtn = document.getElementById('closeDeleteModalBtn');
  const cancelDeleteModalBtn = document.getElementById('cancelDeleteModalBtn');
  const deletionReadinessLoading = document.getElementById('deletionReadinessLoading');
  const deletionReadinessContent = document.getElementById('deletionReadinessContent');
  const deletionBlockersAlert = document.getElementById('deletionBlockersAlert');
  const deletionReadyNotice = document.getElementById('deletionReadyNotice');
  const requiredActionsList = document.getElementById('requiredActionsList');
  const submitDeleteAccountBtn = document.getElementById('submitDeleteAccountBtn');
  const deleteConfirmPassword = document.getElementById('deleteConfirmPassword');
  const deleteConfirmText = document.getElementById('deleteConfirmText');
  const localReauthBox = document.getElementById('localReauthBox');
  const googleReauthBox = document.getElementById('googleReauthBox');

  let currentReadiness = null;

  async function loadDeletionReadiness() {
    if (!deleteAccountModal) return;
    deletionReadinessLoading.style.display = 'block';
    deletionReadinessContent.style.display = 'none';

    try {
      const res = await fetch(`${API_ORIGIN}/api/account/deletion/readiness`, {
        headers: authHeaders()
      });
      const data = await res.json();
      if (!res.ok) {
        window.showToast(data.error || 'Failed to load account deletion readiness.', 'error');
        return;
      }

      currentReadiness = data.readiness;
      renderReadinessUI(data.readiness);
    } catch (err) {
      console.error(err);
      window.showToast('Could not reach server to evaluate deletion readiness.', 'error');
    } finally {
      deletionReadinessLoading.style.display = 'none';
      deletionReadinessContent.style.display = 'block';
    }
  }

  function renderReadinessUI(readiness) {
    const { isReadyForDeletion, checklist } = readiness;
    requiredActionsList.innerHTML = '';

    if (!isReadyForDeletion && checklist.requiredUserActions.length > 0) {
      checklist.requiredUserActions.forEach(action => {
        const li = document.createElement('li');
        li.textContent = action;
        requiredActionsList.appendChild(li);
      });
      deletionBlockersAlert.style.display = 'block';
      deletionReadyNotice.style.display = 'none';
      submitDeleteAccountBtn.disabled = true;
    } else {
      deletionBlockersAlert.style.display = 'none';
      deletionReadyNotice.style.display = 'block';
      submitDeleteAccountBtn.disabled = false;
    }

    // Check current user auth provider
    let storedUser = {};
    try {
      storedUser = JSON.parse(localStorage.getItem('carryParcelUser') || '{}');
    } catch (e) {}

    if (storedUser && storedUser.authProvider === 'google') {
      localReauthBox.style.display = 'none';
      googleReauthBox.style.display = 'block';
    } else {
      localReauthBox.style.display = 'block';
      googleReauthBox.style.display = 'none';
    }
  }

  if (openDeleteAccountBtn) {
    openDeleteAccountBtn.addEventListener('click', () => {
      deleteAccountModal.style.display = 'flex';
      loadDeletionReadiness();
    });
  }

  function closeDeleteModal() {
    if (deleteAccountModal) deleteAccountModal.style.display = 'none';
  }

  if (closeDeleteModalBtn) closeDeleteModalBtn.addEventListener('click', closeDeleteModal);
  if (cancelDeleteModalBtn) cancelDeleteModalBtn.addEventListener('click', closeDeleteModal);

  if (submitDeleteAccountBtn) {
    submitDeleteAccountBtn.addEventListener('click', async () => {
      const password = deleteConfirmPassword ? deleteConfirmPassword.value : '';
      const confirmationText = deleteConfirmText ? deleteConfirmText.value.trim() : '';

      if (submitDeleteAccountBtn.disabled) return;

      if (!confirm('ARE YOU ABSOLUTELY SURE? This operation is permanent and irreversible.')) {
        return;
      }

      setButtonLoading(submitDeleteAccountBtn, true, 'Deleting Account...');

      try {
        const res = await fetch(`${API_ORIGIN}/api/account/deletion/confirm`, {
          method: 'POST',
          headers: authHeaders(),
          body: JSON.stringify({ password, confirmationText })
        });
        const data = await res.json();

        if (!res.ok) {
          window.showToast(data.error || 'Failed to complete account deletion.', 'error');
          return;
        }

        window.showToast('Account deleted successfully. Logging out...', 'success');
        setTimeout(() => {
          window.location.href = '../index.html';
        }, 1500);
      } catch (err) {
        console.error(err);
        window.showToast('Network error while deleting account.', 'error');
      } finally {
        setButtonLoading(submitDeleteAccountBtn, false);
      }
    });
  }

})();

