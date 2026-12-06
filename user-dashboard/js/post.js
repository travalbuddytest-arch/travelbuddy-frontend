(function () {
  'use strict';

  const { API_ORIGIN, authHeaders, escapeHTML, formatPaise, setButtonLoading, formatDate } = window.TravelBuddy;
  const API_BASE = `${API_ORIGIN}/api/postparcel`;
  const editParcelId = new URLSearchParams(window.location.search).get('edit');

  let currentStep = 1;
  const totalSteps = 6;

  // Form Step Panes
  const panes = {
    1: document.getElementById('stepPane1'),
    2: document.getElementById('stepPane2'),
    3: document.getElementById('stepPane3'),
    4: document.getElementById('stepPane4'),
    5: document.getElementById('stepPane5'),
    6: document.getElementById('stepPane6'),
  };

  // Step Inputs
  const stepDesc = document.getElementById('stepDesc');
  const stepCategory = document.getElementById('stepCategory');
  const stepWeight = document.getElementById('stepWeight');
  const stepFromCity = document.getElementById('stepFromCity');
  const stepPickupAddress = document.getElementById('stepPickupAddress');
  const stepPickupNotes = document.getElementById('stepPickupNotes');
  const stepToCity = document.getElementById('stepToCity');
  const stepDeliveryAddress = document.getElementById('stepDeliveryAddress');
  const stepRecipientName = document.getElementById('stepRecipientName');
  const stepRecipientPhone = document.getElementById('stepRecipientPhone');
  const stepRecipientEmail = document.getElementById('stepRecipientEmail');
  const stepDate = document.getElementById('stepDate');
  const stepTimePreference = document.getElementById('stepTimePreference');
  const stepPrice = document.getElementById('stepPrice');
  const termsAgreeCheck = document.getElementById('termsAgreeCheck');

  // Camera & Photo Evidence Elements (Max 3 Photos)
  const startPostingCameraBtn = document.getElementById('startPostingCameraBtn');
  const capturePostingPhotoBtn = document.getElementById('capturePostingPhotoBtn');
  const cancelPostingCameraBtn = document.getElementById('cancelPostingCameraBtn');
  const postingCameraVideo = document.getElementById('postingCameraVideo');
  const postingCameraCanvas = document.getElementById('postingCameraCanvas');
  const postingPhotoGalleryGrid = document.getElementById('postingPhotoGalleryGrid');
  const postingPhotoCounterBadge = document.getElementById('postingPhotoCounterBadge');
  const cameraBtnText = document.getElementById('cameraBtnText');
  const stepPackagingCondition = document.getElementById('stepPackagingCondition');
  const stepPackagingNote = document.getElementById('stepPackagingNote');

  let postingCameraStream = null;
  let capturedPostingBlobs = []; // Array of Blobs up to 3 max

  function updatePostingPhotoUI() {
    const count = capturedPostingBlobs.length;
    if (postingPhotoCounterBadge) {
      postingPhotoCounterBadge.textContent = `${count}/3 photos`;
      postingPhotoCounterBadge.style.background = count > 0 ? '#dcfce7' : '#e0f2fe';
      postingPhotoCounterBadge.style.color = count > 0 ? '#15803d' : '#0369a1';
    }

    if (cameraBtnText) {
      cameraBtnText.textContent = count === 0 ? 'Capture Live Photo (Slot 1)' : `Add Photo (${count + 1}/3)`;
    }

    if (startPostingCameraBtn) {
      if (count >= 3) {
        startPostingCameraBtn.style.display = 'none';
      } else {
        startPostingCameraBtn.style.display = 'inline-flex';
      }
    }

    renderPostingGallery();
  }

  function renderPostingGallery() {
    if (!postingPhotoGalleryGrid) return;
    postingPhotoGalleryGrid.innerHTML = '';

    capturedPostingBlobs.forEach((blob, idx) => {
      const url = URL.createObjectURL(blob);
      const card = document.createElement('div');
      card.style.cssText = 'position:relative; width:100px; height:80px; border-radius:8px; border:2px solid #3b82f6; overflow:visible; background:#fff;';

      const img = document.createElement('img');
      img.src = url;
      img.alt = `Photo ${idx + 1}`;
      img.style.cssText = 'width:100%; height:100%; object-fit:cover; border-radius:6px;';

      const removeBtn = document.createElement('button');
      removeBtn.type = 'button';
      removeBtn.innerHTML = '&times;';
      removeBtn.title = 'Remove photo';
      removeBtn.style.cssText = 'position:absolute; top:-8px; right:-8px; background:#ef4444; color:#fff; border:none; border-radius:50%; width:22px; height:22px; font-size:14px; font-weight:bold; cursor:pointer; display:flex; align-items:center; justify-content:center; box-shadow:0 2px 4px rgba(0,0,0,0.2); z-index:10;';

      removeBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        capturedPostingBlobs.splice(idx, 1);
        updatePostingPhotoUI();
      });

      card.appendChild(img);
      card.appendChild(removeBtn);
      postingPhotoGalleryGrid.appendChild(card);
    });
  }

  async function startPostingCamera() {
    if (capturedPostingBlobs.length >= 3) {
      window.showToast('Maximum 3 photos reached.', 'warning');
      return;
    }
    try {
      postingCameraStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      postingCameraVideo.srcObject = postingCameraStream;
      postingCameraVideo.style.display = 'block';
      startPostingCameraBtn.style.display = 'none';
      capturePostingPhotoBtn.style.display = 'inline-flex';
      if (cancelPostingCameraBtn) cancelPostingCameraBtn.style.display = 'inline-flex';
    } catch (err) {
      console.error('Camera access error:', err);
      window.showToast('Could not access camera. Please allow camera permissions.', 'error');
    }
  }

  function stopPostingCamera() {
    if (postingCameraStream) {
      postingCameraStream.getTracks().forEach(track => track.stop());
      postingCameraStream = null;
    }
    postingCameraVideo.style.display = 'none';
    capturePostingPhotoBtn.style.display = 'none';
    if (cancelPostingCameraBtn) cancelPostingCameraBtn.style.display = 'none';
    updatePostingPhotoUI();
  }

  function capturePostingPhoto() {
    if (!postingCameraStream) return;
    const width = postingCameraVideo.videoWidth || 640;
    const height = postingCameraVideo.videoHeight || 480;
    postingCameraCanvas.width = width;
    postingCameraCanvas.height = height;

    const ctx = postingCameraCanvas.getContext('2d');
    ctx.drawImage(postingCameraVideo, 0, 0, width, height);

    postingCameraCanvas.toBlob((blob) => {
      if (blob) {
        capturedPostingBlobs.push(blob);
      }
      stopPostingCamera();
    }, 'image/jpeg', 0.85);
  }

  if (startPostingCameraBtn) startPostingCameraBtn.addEventListener('click', startPostingCamera);
  if (capturePostingPhotoBtn) capturePostingPhotoBtn.addEventListener('click', capturePostingPhoto);
  if (cancelPostingCameraBtn) cancelPostingCameraBtn.addEventListener('click', stopPostingCamera);
  const freePostNotice = document.getElementById('freePostNotice');
  const walletPaymentStatus = document.getElementById('walletPaymentStatus');
  const postWalletBalance = document.getElementById('postWalletBalance');
  const postRequiredPayment = document.getElementById('postRequiredPayment');
  const walletShortageWarning = document.getElementById('walletShortageWarning');
  const postShortageText = document.getElementById('postShortageText');

  // Review Elements
  const revRoute = document.getElementById('revRoute');
  const revItem = document.getElementById('revItem');
  const revWeight = document.getElementById('revWeight');
  const revDate = document.getElementById('revDate');
  const revPrice = document.getElementById('revPrice');
  const revPayment = document.getElementById('revPayment');

  // Topup Modal Elements
  const walletTopupOverlay = document.getElementById('walletTopupOverlay');
  const walletTopupClose = document.getElementById('walletTopupClose');
  const walletTopupCancel = document.getElementById('walletTopupCancel');
  const walletShortageAmount = document.getElementById('walletShortageAmount');
  const walletCurrentBalance = document.getElementById('walletCurrentBalance');

  // Stepper UI
  const stepperContainer = document.getElementById('wizardStepper');
  const postSubmitFinalBtn = document.getElementById('postSubmitFinalBtn');

  // Route recommendations
  const routeRecPanel = document.getElementById('routeRecommendationsPanel');
  const routeRecList = document.getElementById('routeRecommendationsList');

  // Match Stats Elements
  const routeMatchStats = document.getElementById('routeMatchStats');
  const matchFoundCount = document.getElementById('matchFoundCount');
  const matchTodayCount = document.getElementById('matchTodayCount');
  const matchMinPrice = document.getElementById('matchMinPrice');

  // State
  let userWalletData = null;
  let isFreePostEligible = false;
  let matchStatsDebounce = null;

  async function loadParcelForEdit() {
    try {
      const res = await fetch(`${API_BASE}/tracking/${encodeURIComponent(editParcelId)}`, { headers: authHeaders() });
      const data = await res.json();
      const parcel = data.parcel;

      if (!res.ok || !parcel || parcel.role !== 'sender' || parcel.status !== 'pending' || parcel.traveler || parcel.acceptedAt) {
        window.showToast(data.error || 'This parcel can no longer be edited.', 'error');
        window.setTimeout(() => {
          window.location.href = `parcel-details.html?id=${encodeURIComponent(editParcelId)}`;
        }, 1200);
        return;
      }

      const description = String(parcel.description || '');
      const categoryMatch = description.match(/\s+\[([^\]]+)\]$/);
      stepDesc.value = categoryMatch ? description.slice(0, categoryMatch.index).trim() : description;
      if (categoryMatch) {
        if (![...stepCategory.options].some(option => option.value === categoryMatch[1])) {
          const option = document.createElement('option');
          option.value = categoryMatch[1];
          option.textContent = categoryMatch[1];
          stepCategory.appendChild(option);
        }
        stepCategory.value = categoryMatch[1];
      }
      stepWeight.value = parcel.weight ?? '';
      stepFromCity.value = parcel.fromCity || '';
      stepToCity.value = parcel.toCity || '';
      stepPrice.value = parcel.price == null ? '' : (Number(parcel.price) / 100).toFixed(2);
      stepDate.value = parcel.pickupDate
        ? new Date(new Date(parcel.pickupDate).getTime() + 330 * 60 * 1000).toISOString().slice(0, 10)
        : '';
      if (termsAgreeCheck) termsAgreeCheck.checked = true;

      document.title = 'CarryParcel — Edit Parcel Details';
      const heading = document.querySelector('.tb-page-title h2');
      if (heading) heading.textContent = 'Edit Parcel Details';
      const submitLabel = postSubmitFinalBtn?.querySelector('.btn-label');
      if (submitLabel) submitLabel.innerHTML = '<i class="fa-solid fa-floppy-disk"></i> Save Parcel Changes';
    } catch (err) {
      console.error('Could not load parcel for editing:', err);
      window.showToast('Could not load parcel details. Please try again.', 'error');
      window.setTimeout(() => {
        window.location.href = `parcel-details.html?id=${encodeURIComponent(editParcelId)}`;
      }, 1200);
    }
  }

  // Set minimum date to today
  if (stepDate) {
    const todayStr = new Date().toISOString().split('T')[0];
    stepDate.setAttribute('min', todayStr);
    stepDate.value = todayStr;
  }

  function fetchMatchStats() {
    const from = stepFromCity.value.trim();
    const to = stepToCity.value.trim();
    if (!from || !to || from.toLowerCase() === to.toLowerCase()) {
      routeMatchStats.classList.add('hidden');
      return;
    }

    clearTimeout(matchStatsDebounce);
    matchStatsDebounce = setTimeout(async () => {
      try {
        const res = await fetch(`${API_BASE}/travelers/match?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`, { headers: authHeaders() });
        const data = await res.json();
        if (res.ok && data.travelersFound > 0) {
          routeMatchStats.classList.remove('hidden');
          matchFoundCount.textContent = data.travelersFound;
          matchTodayCount.textContent = data.availableToday;
          matchMinPrice.textContent = `₹${data.startingPrice || 150}`;
        } else {
          routeMatchStats.classList.add('hidden');
        }
      } catch (e) { console.error('Match stats fetch failed', e); }
    }, 600);
  }

  [stepFromCity, stepToCity].forEach(el => {
    el?.addEventListener('input', fetchMatchStats);
  });

  function goToStep(step) {
    if (step < 1 || step > totalSteps) return;

    Object.keys(panes).forEach(k => {
      panes[k]?.classList.toggle('active', Number(k) === step);
    });

    if (stepperContainer) {
      stepperContainer.querySelectorAll('.wizard-step').forEach(el => {
        const s = Number(el.dataset.step);
        el.classList.toggle('active', s === step);
        el.classList.toggle('completed', s < step);
      });
    }

    currentStep = step;
    document.getElementById('wizardStepper')?.scrollIntoView({ behavior: 'smooth' });

    // Track activity ping when user advances steps
    if (step > 1) {
      fetch(`${API_ORIGIN}/api/reminders/activity`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ reminderType: 'POST_PARCEL', activityType: `wizard_step_${step}`, sourcePlatform: 'WEBSITE' })
      }).catch(() => {});
    }

    if (step === 5) {
      checkWalletStatus();
    } else if (step === 6) {
      populateReviewSummary();
    }
  }

  function validateStep(step) {
    if (step === 1) {
      const desc = stepDesc.value.trim();
      const weight = Number(stepWeight.value);
      if (!desc) {
        window.showToast('Please describe the parcel.', 'warning');
        stepDesc.focus();
        return false;
      }
      if (!Number.isFinite(weight) || weight < 0.1) {
        window.showToast('Please enter a valid weight of at least 0.1 kg.', 'warning');
        stepWeight.focus();
        return false;
      }
      return true;
    }

    if (step === 2) {
      const from = stepFromCity.value.trim();
      if (!from) {
        window.showToast('Please enter the pickup city.', 'warning');
        stepFromCity.focus();
        return false;
      }
      return true;
    }

    if (step === 3) {
      const from = stepFromCity.value.trim().toLowerCase();
      const to = stepToCity.value.trim().toLowerCase();
      if (!to) {
        window.showToast('Please enter the destination city.', 'warning');
        stepToCity.focus();
        return false;
      }
      if (from === to) {
        window.showToast('Pickup and destination cities cannot be the same.', 'warning');
        stepToCity.focus();
        return false;
      }
      return true;
    }

    if (step === 4) {
      const d = stepDate.value;
      if (!d) {
        window.showToast('Please select a pickup date.', 'warning');
        stepDate.focus();
        return false;
      }
      const selected = new Date(`${d}T00:00:00`);
      const today = new Date(); today.setHours(0, 0, 0, 0);
      if (Number.isNaN(selected.getTime()) || selected < today) {
        window.showToast('Pickup date cannot be in the past.', 'warning');
        stepDate.focus();
        return false;
      }
      return true;
    }

    if (step === 5) {
      const price = Number(stepPrice.value);
      if (!Number.isFinite(price) || price < 50) {
        window.showToast('Please enter an offered amount of at least ₹50.', 'warning');
        stepPrice.focus();
        return false;
      }
      return true;
    }

    return true;
  }

  let userEligibilityData = null;

  async function checkWalletStatus() {
    try {
      const [walletRes, eligRes] = await Promise.allSettled([
        fetch(`${API_ORIGIN}/api/payments/wallet-summary`, { headers: authHeaders() }).then(r => r.json()),
        fetch(`${API_BASE}/eligibility`, { headers: authHeaders() }).then(r => r.json())
      ]);

      userWalletData = walletRes.status === 'fulfilled' ? walletRes.value : { walletBalance: 0 };
      userEligibilityData = eligRes.status === 'fulfilled' ? eligRes.value : null;

      isFreePostEligible = userEligibilityData ? Boolean(userEligibilityData.isFreePostingEligible) : false;

      if (isFreePostEligible) {
        if (freePostNotice) {
          const used = userEligibilityData ? userEligibilityData.freePostsUsed : 0;
          freePostNotice.innerHTML = `<i class="fa-solid fa-gift"></i> <strong>Free Parcel Posting (${used + 1} of 2)</strong> — No posting fee required for your first 2 parcels.`;
          freePostNotice.classList.remove('hidden');
        }
        if (walletPaymentStatus) walletPaymentStatus.classList.add('hidden');
      } else {
        if (freePostNotice) freePostNotice.classList.add('hidden');
        if (walletPaymentStatus) walletPaymentStatus.classList.remove('hidden');
        updateWalletPaymentDisplay();
      }
    } catch (err) {
      console.error('Wallet and eligibility check failed:', err);
    }
  }

  function updateWalletPaymentDisplay() {
    if (isFreePostEligible || !userWalletData) return;

    const priceRupees = Number(stepPrice.value || 0);
    const requiredPaise = Math.round(priceRupees * 100);
    const availablePaise = Number(userWalletData.walletBalance || 0);

    postWalletBalance.textContent = formatPaise(availablePaise);
    postRequiredPayment.textContent = formatPaise(requiredPaise);

    if (requiredPaise > availablePaise) {
      const shortagePaise = requiredPaise - availablePaise;
      walletPaymentStatus.className = 'wallet-status-box is-insufficient';
      walletShortageWarning.classList.remove('hidden');
      postShortageText.textContent = formatPaise(shortagePaise);
    } else {
      walletPaymentStatus.className = 'wallet-status-box is-sufficient';
      walletShortageWarning.classList.add('hidden');
    }
  }

  if (stepPrice) {
    stepPrice.addEventListener('input', updateWalletPaymentDisplay);
  }


  function populateReviewSummary() {
    const from = stepFromCity.value.trim();
    const to = stepToCity.value.trim();
    const desc = stepDesc.value.trim();
    const category = stepCategory.value;
    const weight = stepWeight.value;
    const date = stepDate.value;
    const timePref = stepTimePreference.value;
    const price = Number(stepPrice.value || 0);

    revRoute.textContent = `${from} → ${to}`;
    revItem.textContent = `${desc} (${category})`;
    revWeight.textContent = `${weight} kg`;
    revDate.textContent = `${formatDate(date)} · ${timePref}`;
    revPrice.textContent = `₹${price.toLocaleString('en-IN')}`;
    revPayment.textContent = isFreePostEligible ? 'Free Post (Cash on Delivery)' : 'Wallet Payment (Direct)';
  }

  // Navigation Button Handlers
  document.getElementById('step1NextBtn')?.addEventListener('click', () => { if (validateStep(1)) goToStep(2); });
  document.getElementById('step2PrevBtn')?.addEventListener('click', () => goToStep(1));
  document.getElementById('step2NextBtn')?.addEventListener('click', () => { if (validateStep(2)) goToStep(3); });
  document.getElementById('step3PrevBtn')?.addEventListener('click', () => goToStep(2));
  document.getElementById('step3NextBtn')?.addEventListener('click', () => { if (validateStep(3)) goToStep(4); });
  document.getElementById('step4PrevBtn')?.addEventListener('click', () => goToStep(3));
  document.getElementById('step4NextBtn')?.addEventListener('click', () => { if (validateStep(4)) goToStep(5); });
  document.getElementById('step5PrevBtn')?.addEventListener('click', () => goToStep(4));
  document.getElementById('step5NextBtn')?.addEventListener('click', () => { if (validateStep(5)) goToStep(6); });
  document.getElementById('step6PrevBtn')?.addEventListener('click', () => goToStep(5));

  // Stepper Header Direct Click
  if (stepperContainer) {
    stepperContainer.querySelectorAll('.wizard-step').forEach(st => {
      st.addEventListener('click', () => {
        const targetStep = Number(st.dataset.step);
        if (targetStep < currentStep) {
          goToStep(targetStep);
        } else if (targetStep === currentStep + 1 && validateStep(currentStep)) {
          goToStep(targetStep);
        }
      });
    });
  }

  // Final Form Submission
  const form = document.getElementById('multiStepPostForm');
  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();

      if (!editParcelId && !termsAgreeCheck.checked) {
        window.showToast('Please certify that the parcel contains no prohibited items.', 'warning');
        termsAgreeCheck.focus();
        return;
      }

      if (!editParcelId && (!capturedPostingBlobs || capturedPostingBlobs.length === 0)) {
        window.showToast('Please capture at least 1 live photo of the parcel before publishing.', 'warning');
        if (startPostingCameraBtn) startPostingCameraBtn.focus();
        return;
      }

      window.TravelBuddy.FormLock(form, true, { loadingText: editParcelId ? 'Saving...' : 'Publishing...' });

      const from = stepFromCity.value.trim();
      const to = stepToCity.value.trim();
      const desc = `${stepDesc.value.trim()} [${stepCategory.value}]`;
      const weight = Number(stepWeight.value);
      const priceRupees = Number(stepPrice.value);
      const pricePaise = Math.round(priceRupees * 100); // Send in PAISE to match backend & Android parity!
      const date = stepDate.value;

      try {
        const res = await fetch(editParcelId ? `${API_BASE}/${encodeURIComponent(editParcelId)}` : `${API_BASE}/post`, {
          method: editParcelId ? 'PUT' : 'POST',
          headers: authHeaders(),
          body: JSON.stringify(editParcelId ? {
            from,
            to,
            desc,
            weight,
            price: pricePaise,
            date,
          } : {
            from,
            to,
            desc,
            weight,
            price: pricePaise, // EXACT PAISE
            date,
            pickupAddress: stepPickupAddress?.value.trim() || '',
            pickupNotes: stepPickupNotes?.value.trim() || '',
            deliveryAddress: stepDeliveryAddress?.value.trim() || '',
            recipientName: stepRecipientName?.value.trim() || '',
            recipientPhone: stepRecipientPhone?.value.trim() || '',
            recipientEmail: stepRecipientEmail?.value.trim() || '',
          })
        });

        const data = await res.json();

        if (!res.ok) {
          if (data.code === 'KYC_REQUIRED') {
            window.showToast(data.error || 'Identity verification is required before posting your 3rd parcel.', 'error');
            setTimeout(() => {
              window.location.href = 'verification.html';
            }, 1500);
            return;
          }
          if (res.status === 402 || data.code === 'INSUFFICIENT_WALLET') {
            showWalletTopupModal(data);
            return;
          }
          window.showToast(data.error || 'Could not post parcel.', 'error');
          return;
        }

        const newId = data.parcel?._id || data.parcel?.id;

        // Upload live camera photo evidence if available (up to 3 photos)
        if (!editParcelId && newId && capturedPostingBlobs.length > 0) {
          try {
            const formData = new FormData();
            capturedPostingBlobs.forEach((blob, idx) => {
              formData.append('photos', blob, `parcel_posting_${idx + 1}.jpg`);
            });
            formData.append('evidenceType', 'PARCEL_POSTING_PHOTO');
            formData.append('condition', stepPackagingCondition?.value || 'good');
            formData.append('note', stepPackagingNote?.value || '');

            const evRes = await fetch(`${API_ORIGIN}/api/parcels/${encodeURIComponent(newId)}/evidence/upload`, {
              method: 'POST',
              headers: {
                'Authorization': authHeaders()['Authorization']
              },
              body: formData
            });
            if (!evRes.ok) {
              console.warn('Evidence photo upload warning:', await evRes.text());
            }
          } catch (evErr) {
            console.error('Evidence upload error:', evErr);
          }
        }

        window.showToast(data.message || (editParcelId ? 'Parcel updated successfully.' : 'Parcel posted successfully! Redirecting to tracking...'), 'success');

        if (!editParcelId && data.recommendations && data.recommendations.length > 0) {
          renderRecommendations(data.recommendations);
        }

        setTimeout(() => {
          if (editParcelId || newId) {
            window.location.href = `parcel-details.html?id=${encodeURIComponent(editParcelId || newId)}`;
          } else {
            window.location.href = 'parcels.html';
          }
        }, 1200);

      } catch (err) {
        console.error(err);
        window.showToast('Network error while posting parcel.', 'error');
      } finally {
        window.TravelBuddy.FormLock(form, false);
      }
    });
  }

  function showWalletTopupModal(errData) {
    const shortagePaise = Number(errData.shortage || 0);
    const balancePaise = Number(errData.walletBalance || 0);

    walletShortageAmount.textContent = formatPaise(shortagePaise);
    walletCurrentBalance.textContent = formatPaise(balancePaise);
    walletTopupOverlay.classList.remove('hidden');
  }

  [walletTopupClose, walletTopupCancel].forEach(btn => {
    btn?.addEventListener('click', () => walletTopupOverlay.classList.add('hidden'));
  });

  function renderRecommendations(recs) {
    if (!routeRecPanel || !routeRecList) return;
    if (!recs || recs.length === 0) {
      routeRecPanel.classList.add('hidden');
      return;
    }

    routeRecList.innerHTML = recs.map(r => `
      <li class="parcel-card" style="margin-bottom:12px;">
        <div class="parcel-body">
          <p class="parcel-title">${escapeHTML(r.travelerName)}</p>
          <div class="parcel-meta">
            <span><i class="fa-solid fa-route"></i> ${escapeHTML(r.from)} → ${escapeHTML(r.to)}</span>
            <span><i class="fa-regular fa-calendar"></i> ${formatDate(r.date)}</span>
          </div>
        </div>
        <button class="btn-primary btn-primary--inline" onclick="window.location.href='messages.html'">
          <i class="fa-solid fa-message"></i> Message
        </button>
      </li>
    `).join('');

    routeRecPanel.classList.remove('hidden');
  }

  async function checkFeatureFlags() {
    try {
      const res = await fetch(`${API_ORIGIN}/api/config/feature-flags`);
      const data = await res.json();
      if (data && data.parcelPostingEnabled === false) {
        const pauseMsg = data.parcelPostingPausedMessage || "Parcel posting is temporarily paused. We'll notify you when this feature resumes.";
        const bannerHtml = `<div class="alert alert-warning mb-4" id="pausedBanner" style="background: rgba(234,179,8,0.15); border: 1px solid rgba(234,179,8,0.3); color: #facc15; padding: 1rem; border-radius: 12px; font-weight: 500; font-size: 0.95rem; display: flex; align-items: center; gap: 0.75rem;"><i class="fa-solid fa-triangle-exclamation" style="font-size: 1.25rem;"></i><span>${escapeHTML(pauseMsg)}</span></div>`;

        const cardHeader = document.querySelector('.wizard-container') || document.querySelector('.card-header') || document.querySelector('main');
        if (cardHeader && !document.getElementById('pausedBanner')) {
          cardHeader.insertAdjacentHTML('afterbegin', bannerHtml);
        }

        if (postSubmitFinalBtn) {
          postSubmitFinalBtn.disabled = true;
          postSubmitFinalBtn.innerHTML = `<i class="fa-solid fa-ban"></i> Parcel Posting Paused`;
        }
      }
    } catch (e) {
      console.error('Feature flags check failed:', e);
    }
  }

  checkFeatureFlags();
  if (editParcelId) loadParcelForEdit();
  else checkWalletStatus();
})();
