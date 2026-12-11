(function () {
  'use strict';

  const { API_ORIGIN, authHeaders, setButtonLoading } = window.TravelBuddy;

  // Password Elements
  const changePasswordForm = document.getElementById('changePasswordForm');
  const currentPasswordInput = document.getElementById('currentPasswordInput');
  const newPasswordInput = document.getElementById('newPasswordInput');
  const confirmPasswordInput = document.getElementById('confirmPasswordInput');
  const savePasswordBtn = document.getElementById('savePasswordBtn');

  // 2FA Elements
  const toggle2faCheck = document.getElementById('toggle2faCheck');

  // Recovery Email Elements
  const recoveryEmailForm = document.getElementById('recoveryEmailForm');
  const recoveryEmailInput = document.getElementById('recoveryEmailInput');
  const saveRecoveryBtn = document.getElementById('saveRecoveryBtn');

  async function loadSecuritySettings() {
    try {
      const res = await fetch(`${API_ORIGIN}/api/auth/me`, { headers: authHeaders() });
      const data = await res.json();

      if (!res.ok || !data.user) return;
      const user = data.user;

      if (toggle2faCheck) {
        toggle2faCheck.checked = Boolean(user.twoStepEnabled);
      }

      if (recoveryEmailInput) {
        recoveryEmailInput.value = user.recoveryEmail || '';
      }
    } catch (err) {
      console.error('Failed to load security settings:', err);
    }
  }

  // Change Password
  if (changePasswordForm) {
    changePasswordForm.addEventListener('submit', async (e) => {
      e.preventDefault();

      const currentPassword = currentPasswordInput.value;
      const newPassword = newPasswordInput.value;
      const confirmPassword = confirmPasswordInput.value;

      if (!currentPassword || !newPassword) {
        window.showToast('Please enter both current and new passwords.', 'warning');
        return;
      }

      if (newPassword.length < 8) {
        window.showToast('New password must be at least 8 characters.', 'warning');
        newPasswordInput.focus();
        return;
      }

      if (newPassword !== confirmPassword) {
        window.showToast('New passwords do not match.', 'error');
        confirmPasswordInput.focus();
        return;
      }

      window.TravelBuddy.FormLock(changePasswordForm, true, { loadingText: 'Updating Password...' });

      try {
        const res = await fetch(`${API_ORIGIN}/api/auth/me/password`, {
          method: 'PUT',
          headers: authHeaders(),
          body: JSON.stringify({ currentPassword, newPassword })
        });
        const data = await res.json();

        if (!res.ok) {
          window.showToast(data.error || 'Failed to update password.', 'error');
          return;
        }

        window.showToast(data.message || 'Password updated successfully!', 'success');
        changePasswordForm.reset();
      } catch (err) {
        console.error(err);
        window.showToast('Network error updating password.', 'error');
      } finally {
        window.TravelBuddy.FormLock(changePasswordForm, false);
      }
    });
  }

  // 2FA Toggle
  if (toggle2faCheck) {
    toggle2faCheck.addEventListener('change', async () => {
      const enabled = toggle2faCheck.checked;

      try {
        const res = await fetch(`${API_ORIGIN}/api/settings/2fa`, {
          method: 'PATCH',
          headers: authHeaders(),
          body: JSON.stringify({ enabled })
        });
        const data = await res.json();

        if (!res.ok) {
          window.showToast(data.error || 'Failed to update 2FA.', 'error');
          toggle2faCheck.checked = !enabled;
          return;
        }

        window.showToast(data.message || `Two-step authentication ${enabled ? 'enabled' : 'disabled'}.`, 'success');
      } catch (err) {
        console.error(err);
        window.showToast('Could not reach server to update 2FA.', 'error');
        toggle2faCheck.checked = !enabled;
      }
    });
  }

  // Recovery Email
  if (recoveryEmailForm) {
    recoveryEmailForm.addEventListener('submit', async (e) => {
      e.preventDefault();

      const email = recoveryEmailInput.value.trim();
      if (!email || !email.includes('@')) {
        window.showToast('Please enter a valid email address.', 'warning');
        recoveryEmailInput.focus();
        return;
      }

      window.TravelBuddy.FormLock(recoveryEmailForm, true, { loadingText: 'Saving...' });

      try {
        const res = await fetch(`${API_ORIGIN}/api/settings/recovery-email`, {
          method: 'PATCH',
          headers: authHeaders(),
          body: JSON.stringify({ email })
        });
        const data = await res.json();

        if (!res.ok) {
          window.showToast(data.error || 'Failed to save recovery email.', 'error');
          return;
        }

        window.showToast(data.message || 'Recovery email saved successfully!', 'success');
      } catch (err) {
        console.error(err);
        window.showToast('Network error saving recovery email.', 'error');
      } finally {
        window.TravelBuddy.FormLock(recoveryEmailForm, false);
      }
    });
  }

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
    if (!readiness) return;
    const { isReadyForDeletion, checklist } = readiness;
    if (requiredActionsList) requiredActionsList.innerHTML = '';

    if (!isReadyForDeletion && checklist && checklist.requiredUserActions && checklist.requiredUserActions.length > 0) {
      checklist.requiredUserActions.forEach(action => {
        const li = document.createElement('li');
        li.textContent = action;
        if (requiredActionsList) requiredActionsList.appendChild(li);
      });
      if (deletionBlockersAlert) deletionBlockersAlert.style.display = 'block';
      if (deletionReadyNotice) deletionReadyNotice.style.display = 'none';
      if (submitDeleteAccountBtn) submitDeleteAccountBtn.disabled = true;
    } else {
      if (deletionBlockersAlert) deletionBlockersAlert.style.display = 'none';
      if (deletionReadyNotice) deletionReadyNotice.style.display = 'block';
      if (submitDeleteAccountBtn) submitDeleteAccountBtn.disabled = false;
    }

    // Check user authProvider
    let storedUser = {};
    try {
      storedUser = JSON.parse(localStorage.getItem('carryParcelUser') || '{}');
    } catch (e) {}

    if (storedUser && storedUser.authProvider === 'google') {
      if (localReauthBox) localReauthBox.style.display = 'none';
      if (googleReauthBox) googleReauthBox.style.display = 'block';
    } else {
      if (localReauthBox) localReauthBox.style.display = 'block';
      if (googleReauthBox) googleReauthBox.style.display = 'none';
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
          if (window.CarryParcelAuth && typeof window.CarryParcelAuth.logout === 'function') {
            window.CarryParcelAuth.logout();
          }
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

  loadSecuritySettings();
})();
