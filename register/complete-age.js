(function () {
  'use strict';

  const API_BASE = `${window.APP_CONFIG ? window.APP_CONFIG.API_BASE_URL : ''}/api/auth`;
  const toast = document.getElementById('toast');

  // Panels
  const combinedGooglePanel = document.getElementById('combinedGooglePanel');
  const mobilePanel = document.getElementById('mobilePanel');
  const agePanel = document.getElementById('agePanel');
  const parentalConsentPanel = document.getElementById('parentalConsentPanel');

  // Combined Google Panel Elements
  const combinedGoogleForm = document.getElementById('combinedGoogleForm');
  const googleCountrySelect = document.getElementById('googleCountrySelect');
  const googleMobileInput = document.getElementById('googleMobileInput');
  const googleSendMobileOtpBtn = document.getElementById('googleSendMobileOtpBtn');
  const googleMobileOtpWrap = document.getElementById('googleMobileOtpWrap');
  const googleMobileOtpInput = document.getElementById('googleMobileOtpInput');
  const googleVerifyMobileOtpBtn = document.getElementById('googleVerifyMobileOtpBtn');
  const googleDobInput = document.getElementById('googleDobInput');
  const googleAgeCheck = document.getElementById('googleAgeCheck');
  const googleSubmitAgeBtn = document.getElementById('googleSubmitAgeBtn');

  // Step 1 Mobile Elements
  const mobileVerifyForm = document.getElementById('mobileVerifyForm');
  const countryCodeSelect = document.getElementById('countryCodeSelect');
  const mobileInput = document.getElementById('mobileInput');
  const sendMobileOtpBtn = document.getElementById('sendMobileOtpBtn');
  const mobileOtpWrap = document.getElementById('mobileOtpWrap');
  const mobileOtpInput = document.getElementById('mobileOtpInput');
  const verifyMobileOtpBtn = document.getElementById('verifyMobileOtpBtn');
  const resendMobileOtpBtn = document.getElementById('resendMobileOtpBtn');

  // Step 2 Age Elements
  const completeAgeForm = document.getElementById('completeAgeForm');
  const dateOfBirthInput = document.getElementById('dateOfBirth');
  const calculatedAgeDisplay = document.getElementById('calculatedAgeDisplay');
  const toggleDobDisplayBtn = document.getElementById('toggleDobDisplayBtn');
  const dobToggleLabel = document.getElementById('dobToggleLabel');
  const dobToggleIcon = document.getElementById('dobToggleIcon');
  const ageDeclarationCheck = document.getElementById('ageDeclarationCheck');
  const submitAgeBtn = document.getElementById('submitAgeBtn');

  // Step 3 Parental Consent Elements
  const parentalConsentForm = document.getElementById('parentalConsentForm');
  const guardianName = document.getElementById('guardianName');
  const guardianRelationship = document.getElementById('guardianRelationship');
  const guardianEmail = document.getElementById('guardianEmail');
  const guardianPhone = document.getElementById('guardianPhone');
  const guardianDeclarationCheck = document.getElementById('guardianDeclarationCheck');
  const sendGuardianEmailOtpBtn = document.getElementById('sendGuardianEmailOtpBtn');
  const guardianOtpWrap = document.getElementById('guardianOtpWrap');
  const guardianOtpInput = document.getElementById('guardianOtpInput');
  const verifyGuardianOtpBtn = document.getElementById('verifyGuardianOtpBtn');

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

  function activatePanel(panel) {
    [combinedGooglePanel, mobilePanel, agePanel, parentalConsentPanel].forEach(p => {
      if (p) p.classList.remove('active');
    });
    if (panel) panel.classList.add('active');
  }

  let currentUser = null;
  let isGoogleUser = false;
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

  async function checkUserOnboardingState() {
    const token = getStoredToken();
    if (!token) {
      window.location.href = '../login/login.html';
      return;
    }

    try {
      const res = await fetch(`${API_BASE}/me`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (!res.ok || !data.user) {
        window.location.href = '../login/login.html';
        return;
      }

      currentUser = data.user;
      isGoogleUser = currentUser.authProvider === 'google';
      const isMobileVerified = Boolean(currentUser.isPhoneVerified || currentUser.mobileVerificationStatus === 'VERIFIED');
      const isAgeVerified = currentUser.ageEligibilityStatus === 'AGE_VERIFIED';
      const status = currentUser.accountActivationStatus || 'PENDING_MOBILE';

      if (status === 'ACTIVE' && isMobileVerified && isAgeVerified) {
        window.location.href = '../user-dashboard/overview.html';
        return;
      }

      // Check Google Verification Card Rules (Google Sign-Up Users Only)
      if (isGoogleUser) {
        if (!isMobileVerified && !isAgeVerified) {
          // Case A: Neither mobile nor age verified -> Combined Card
          activatePanel(combinedGooglePanel);
          return;
        } else if (!isMobileVerified && isAgeVerified) {
          // Case B: Mobile not verified, age verified -> Mobile Card Only
          activatePanel(mobilePanel);
          return;
        } else if (isMobileVerified && !isAgeVerified) {
          // Case C: Mobile verified, age not verified -> Age Card Only
          activatePanel(agePanel);
          return;
        } else if (isMobileVerified && isAgeVerified) {
          // Case D: Both verified -> Overview
          window.location.href = '../user-dashboard/overview.html';
          return;
        }
      }

      // Standard Registration Users Flow
      if (status === 'PENDING_MOBILE' || !isMobileVerified) {
        if (currentUser.phone && mobileInput) {
          mobileInput.value = currentUser.phone.replace(/^\+\d{1,3}/, '');
        }
        activatePanel(mobilePanel);
      } else if (status === 'PENDING_AGE' || !isAgeVerified) {
        activatePanel(agePanel);
      } else if (status === 'PENDING_PARENTAL_CONSENT' || currentUser.ageEligibilityStatus === 'PARENTAL_CONSENT_REQUIRED') {
        activatePanel(parentalConsentPanel);
      } else {
        activatePanel(mobilePanel);
      }
    } catch (err) {
      console.error('Onboarding check failed:', err);
    }
  }

  // --- Combined Google Panel Handlers ---
  if (googleSendMobileOtpBtn) {
    googleSendMobileOtpBtn.addEventListener('click', async () => {
      const phoneVal = googleMobileInput.value.trim();
      if (!phoneVal) { showToast('Please enter your mobile number.', 'error'); return; }
      const fullPhone = `${googleCountrySelect.value}${phoneVal.replace(/^0+/, '')}`;

      try {
        const token = getStoredToken();
        const res = await fetch(`${API_BASE}/mobile/send-otp`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
          body: JSON.stringify({ phone: fullPhone })
        });
        const data = await res.json();
        if (!res.ok) { showToast(data.error || 'Failed to send Mobile OTP.', 'error'); return; }
        showToast('Mobile OTP sent successfully!', 'success');
        if (googleMobileOtpWrap) googleMobileOtpWrap.style.display = 'block';
      } catch (err) { showToast('Network error sending OTP.', 'error'); }
    });
  }

  if (googleVerifyMobileOtpBtn) {
    googleVerifyMobileOtpBtn.addEventListener('click', async () => {
      const otpVal = googleMobileOtpInput.value.trim();
      const phoneVal = googleMobileInput.value.trim();
      const fullPhone = `${googleCountrySelect.value}${phoneVal.replace(/^0+/, '')}`;
      if (!otpVal) { showToast('Please enter mobile OTP.', 'error'); return; }

      try {
        const token = getStoredToken();
        const res = await fetch(`${API_BASE}/mobile/verify-otp`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
          body: JSON.stringify({ phone: fullPhone, otp: otpVal })
        });
        const data = await res.json();
        if (!res.ok) { showToast(data.error || 'Incorrect OTP.', 'error'); return; }
        showToast('Mobile number verified!', 'success');
        checkUserOnboardingState();
      } catch (err) { showToast('Network error verifying OTP.', 'error'); }
    });
  }

  if (combinedGoogleForm) {
    combinedGoogleForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!googleDobInput.value) { showToast('Please select your date of birth.', 'error'); return; }
      if (!googleAgeCheck.checked) { showToast('Please confirm your date of birth declaration.', 'error'); return; }

      try {
        const token = getStoredToken();
        const res = await fetch(`${API_BASE}/complete-age-verification`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
          body: JSON.stringify({ dateOfBirth: googleDobInput.value, ageDeclarationAccepted: true })
        });
        const data = await res.json();
        if (!res.ok) { showToast(data.error || 'Age verification failed.', 'error'); return; }

        if (data.requiresParentalConsent) {
          showToast('Account requires parent/guardian consent.', 'warning');
          activatePanel(parentalConsentPanel);
        } else {
          showToast('Account verification complete!', 'success');
          setTimeout(() => { window.location.href = '../user-dashboard/overview.html'; }, 1000);
        }
      } catch (err) { showToast('Network error verifying age.', 'error'); }
    });
  }

  // --- Step 1: Mobile Verification Handlers ---
  async function handleSendMobileOtp() {
    const phoneVal = mobileInput.value.trim();
    if (!phoneVal) { showToast('Please enter your mobile number.', 'error'); mobileInput.focus(); return; }
    const fullPhone = `${countryCodeSelect.value}${phoneVal.replace(/^0+/, '')}`;
    if (sendMobileOtpBtn) sendMobileOtpBtn.disabled = true;

    try {
      const token = getStoredToken();
      const res = await fetch(`${API_BASE}/mobile/send-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ phone: fullPhone })
      });
      const data = await res.json();
      if (!res.ok) { showToast(data.error || 'Failed to send mobile OTP.', 'error'); return; }
      showToast('Verification code sent to your mobile number!', 'success');
      if (mobileOtpWrap) mobileOtpWrap.style.display = 'block';
      if (mobileOtpInput) mobileOtpInput.focus();
    } catch (err) { showToast('Network error sending OTP.', 'error'); }
    finally { if (sendMobileOtpBtn) sendMobileOtpBtn.disabled = false; }
  }

  if (sendMobileOtpBtn) sendMobileOtpBtn.addEventListener('click', handleSendMobileOtp);
  if (resendMobileOtpBtn) resendMobileOtpBtn.addEventListener('click', handleSendMobileOtp);

  if (mobileVerifyForm) {
    mobileVerifyForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const otpVal = mobileOtpInput.value.trim();
      const phoneVal = mobileInput.value.trim();
      const fullPhone = `${countryCodeSelect.value}${phoneVal.replace(/^0+/, '')}`;

      if (!otpVal) { showToast('Please enter the 6-digit verification code.', 'error'); return; }
      if (verifyMobileOtpBtn) verifyMobileOtpBtn.disabled = true;

      try {
        const token = getStoredToken();
        const res = await fetch(`${API_BASE}/mobile/verify-otp`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
          body: JSON.stringify({ phone: fullPhone, otp: otpVal })
        });
        const data = await res.json();
        if (!res.ok) { showToast(data.error || 'Incorrect OTP.', 'error'); return; }

        showToast('Mobile number verified successfully!', 'success');
        activatePanel(agePanel);
      } catch (err) { showToast('Network error verifying OTP.', 'error'); }
      finally { if (verifyMobileOtpBtn) verifyMobileOtpBtn.disabled = false; }
    });
  }

  // --- Step 2: Age Verification Handlers ---
  if (dateOfBirthInput) {
    dateOfBirthInput.addEventListener('change', () => { isShowingAgeMode = true; updateDobDisplay(); });
  }

  if (toggleDobDisplayBtn) {
    toggleDobDisplayBtn.addEventListener('click', () => { isShowingAgeMode = !isShowingAgeMode; updateDobDisplay(); });
  }

  if (completeAgeForm) {
    completeAgeForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!dateOfBirthInput.value) { showToast('Please enter your date of birth.', 'error'); return; }
      if (!ageDeclarationCheck.checked) { showToast('Please confirm your date of birth declaration.', 'error'); return; }
      if (submitAgeBtn) submitAgeBtn.disabled = true;

      try {
        const token = getStoredToken();
        const res = await fetch(`${API_BASE}/complete-age-verification`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
          body: JSON.stringify({ dateOfBirth: dateOfBirthInput.value, ageDeclarationAccepted: true })
        });
        const data = await res.json();
        if (!res.ok) { showToast(data.error || 'Age verification failed.', 'error'); return; }

        if (data.requiresParentalConsent) {
          showToast('Account requires parent/guardian consent.', 'warning');
          activatePanel(parentalConsentPanel);
        } else {
          showToast('Account activated successfully!', 'success');
          setTimeout(() => { window.location.href = '../user-dashboard/overview.html'; }, 1000);
        }
      } catch (err) { showToast('Network error during age verification.', 'error'); }
      finally { if (submitAgeBtn) submitAgeBtn.disabled = false; }
    });
  }

  // --- Step 3: Parental Email OTP Consent Handlers ---
  if (sendGuardianEmailOtpBtn) {
    sendGuardianEmailOtpBtn.addEventListener('click', async () => {
      const gName = guardianName.value.trim();
      const gRel = guardianRelationship.value;
      const gEmail = guardianEmail.value.trim();
      const gPhone = guardianPhone.value.trim();

      if (!gName || !gEmail) {
        showToast('Please enter parent/guardian full name and valid email address.', 'error');
        return;
      }

      if (!guardianDeclarationCheck.checked) {
        showToast('Please confirm the parental consent declaration.', 'error');
        return;
      }

      if (currentUser && currentUser.email && gEmail.toLowerCase() === currentUser.email.toLowerCase()) {
        showToast("Parent/guardian email address cannot be the same as the minor's email address.", 'error');
        return;
      }

      sendGuardianEmailOtpBtn.disabled = true;

      try {
        const token = getStoredToken();
        const res = await fetch(`${API_BASE}/parental-consent/submit`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
          body: JSON.stringify({
            guardianFullName: gName,
            guardianRelationship: gRel,
            guardianEmail: gEmail,
            guardianPhone: gPhone
          })
        });

        const data = await res.json();
        if (!res.ok) { showToast(data.error || 'Failed to submit guardian consent details.', 'error'); return; }

        showToast('Verification code sent to parent/guardian email address!', 'success');
        if (guardianOtpWrap) guardianOtpWrap.style.display = 'block';
        if (guardianOtpInput) guardianOtpInput.focus();
      } catch (err) { showToast('Network error submitting guardian consent request.', 'error'); }
      finally { sendGuardianEmailOtpBtn.disabled = false; }
    });
  }

  if (parentalConsentForm) {
    parentalConsentForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const otpVal = guardianOtpInput.value.trim();
      if (!otpVal) { showToast('Please enter parent 6-digit email verification code.', 'error'); return; }

      if (verifyGuardianOtpBtn) verifyGuardianOtpBtn.disabled = true;

      try {
        const token = getStoredToken();
        const res = await fetch(`${API_BASE}/parental-consent/verify`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
          body: JSON.stringify({ otp: otpVal })
        });

        const data = await res.json();
        if (!res.ok) { showToast(data.error || 'Incorrect or expired verification code.', 'error'); return; }

        showToast('Parent email consent verified! Activating account...', 'success');
        setTimeout(() => { window.location.href = '../user-dashboard/overview.html'; }, 1000);
      } catch (err) { showToast('Network error verifying parent email consent.', 'error'); }
      finally { if (verifyGuardianOtpBtn) verifyGuardianOtpBtn.disabled = false; }
    });
  }

  checkUserOnboardingState();
})();
