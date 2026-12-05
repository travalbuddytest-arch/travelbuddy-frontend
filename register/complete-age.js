(function () {
  'use strict';

  const API_BASE = `${window.APP_CONFIG ? window.APP_CONFIG.API_BASE_URL : ''}/api/auth`;
  const toast = document.getElementById('toast');
  const completeAgeForm = document.getElementById('completeAgeForm');
  const dateOfBirthInput = document.getElementById('dateOfBirth');
  const calculatedAgeDisplay = document.getElementById('calculatedAgeDisplay');
  const toggleDobDisplayBtn = document.getElementById('toggleDobDisplayBtn');
  const dobToggleLabel = document.getElementById('dobToggleLabel');
  const dobToggleIcon = document.getElementById('dobToggleIcon');
  const ageDeclarationCheck = document.getElementById('ageDeclarationCheck');
  const submitAgeBtn = document.getElementById('submitAgeBtn');

  let isShowingAgeMode = true;

  function calculateAgeYears(dobStr) {
    if (!dobStr) return null;
    const dob = new Date(dobStr);
    if (isNaN(dob.getTime())) return null;
    const now = new Date();
    let age = now.getFullYear() - dob.getFullYear();
    const monthDiff = now.getMonth() - dob.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < dob.getDate())) age--;
    return age;
  }

  function updateDobDisplay() {
    if (!dateOfBirthInput || !calculatedAgeDisplay) return;
    const dobVal = dateOfBirthInput.value;
    if (!dobVal) {
      if (toggleDobDisplayBtn) toggleDobDisplayBtn.style.display = 'none';
      calculatedAgeDisplay.style.display = 'none';
      dateOfBirthInput.style.display = 'block';
      return;
    }

    const age = calculateAgeYears(dobVal);
    if (age === null) return;

    if (toggleDobDisplayBtn) toggleDobDisplayBtn.style.display = 'inline-flex';

    if (isShowingAgeMode) {
      calculatedAgeDisplay.value = `${age} years old (${dobVal})`;
      calculatedAgeDisplay.style.display = 'block';
      dateOfBirthInput.style.display = 'none';
      if (dobToggleLabel) dobToggleLabel.textContent = 'Show Date';
      if (dobToggleIcon) dobToggleIcon.className = 'fa-solid fa-calendar';
    } else {
      calculatedAgeDisplay.style.display = 'none';
      dateOfBirthInput.style.display = 'block';
      if (dobToggleLabel) dobToggleLabel.textContent = 'Show Age';
      if (dobToggleIcon) dobToggleIcon.className = 'fa-solid fa-user-check';
    }
  }

  if (dateOfBirthInput) {
    dateOfBirthInput.addEventListener('change', () => {
      isShowingAgeMode = true;
      updateDobDisplay();
    });
  }

  if (toggleDobDisplayBtn) {
    toggleDobDisplayBtn.addEventListener('click', () => {
      isShowingAgeMode = !isShowingAgeMode;
      updateDobDisplay();
    });
  }

  if (calculatedAgeDisplay) {
    calculatedAgeDisplay.addEventListener('click', () => {
      isShowingAgeMode = false;
      updateDobDisplay();
      dateOfBirthInput.focus();
    });
  }

  let toastTimer;
  function showToast(message, type) {
    clearTimeout(toastTimer);
    if (!toast) return;
    toast.textContent = message;
    toast.className = 'toast show' + (type ? ' ' + type : '');
    toastTimer = setTimeout(() => toast.classList.remove('show'), 3500);
  }

  function getStoredToken() {
    return localStorage.getItem('carryparcel_token') || sessionStorage.getItem('carryparcel_token') || '';
  }

  if (completeAgeForm) {
    completeAgeForm.addEventListener('submit', async (e) => {
      e.preventDefault();

      if (!dateOfBirthInput.value) {
        showToast('Please enter your date of birth to continue.', 'error');
        dateOfBirthInput.focus();
        return;
      }

      if (!ageDeclarationCheck.checked) {
        showToast('Please confirm that you have completed 18 years of age.', 'error');
        ageDeclarationCheck.focus();
        return;
      }

      // Client-side 18+ pre-check
      const dob = new Date(dateOfBirthInput.value);
      const now = new Date();
      let age = now.getFullYear() - dob.getFullYear();
      const monthDiff = now.getMonth() - dob.getMonth();
      if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < dob.getDate())) age--;

      if (age < 18) {
        showToast('Sorry! CarryParcel is available only to individuals who have completed 18 years of age. You must be at least 18 years old to create an account.', 'error');
        return;
      }

      if (submitAgeBtn) submitAgeBtn.disabled = true;

      try {
        const token = getStoredToken();
        const response = await fetch(`${API_BASE}/complete-age-verification`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({
            dateOfBirth: dateOfBirthInput.value,
            ageDeclarationAccepted: true
          }),
        });

        const data = await response.json();

        if (!response.ok) {
          showToast(data.error || 'Sorry! CarryParcel is available only to individuals who have completed 18 years of age.', 'error');
          return;
        }

        if (data.token) {
          localStorage.setItem('carryparcel_token', data.token);
        }

        showToast('Age verification completed! Activating your account...', 'success');
        setTimeout(() => {
          window.location.href = '../user-dashboard/overview.html';
        }, 1200);

      } catch (err) {
        console.error('Age verification error:', err);
        showToast('Network error while verifying age.', 'error');
      } finally {
        if (submitAgeBtn) submitAgeBtn.disabled = false;
      }
    });
  }
})();
