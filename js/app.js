/* ==========================================================================
   APP ORCHESTRATOR · 5-STAGE FLOW & CUSTOMIZATION ROUTER
   Stage 1: Name + Wish Selector (Random / 1..5 / Custom) + Album Photo Upload ->
   Stage 2: Luminous Swinging Name-Pyramid Christmas Tree + 3D Butterflies ->
   Stage 3: Personalized Typewriter Letter ->
   Stage 4: Magical Photo Album (Heart / 3D Carousel / Polaroid) ->
   Stage 5: Cinematic Lightbox & Auto-Slideshow
   ========================================================================== */

(function () {
  // DOM Elements
  const stageLock = document.getElementById('stage-lock');
  const stageScene = document.getElementById('stage-scene');
  const stageLetter = document.getElementById('stage-letter');
  const stageGallery = document.getElementById('stage-gallery');

  const nameCard = document.getElementById('name-card');
  const nameInput = document.getElementById('name-input');
  const nameError = document.getElementById('name-error');

  const wishPills = Array.from(document.querySelectorAll('.wish-pill'));
  const wishModeTag = document.getElementById('wish-mode-tag');
  const wishPreview = document.getElementById('wish-preview');
  const wishInput = document.getElementById('wish-input');

  const photoInput = document.getElementById('photo-input');
  const photoUploadText = document.getElementById('photo-upload-text');
  const photoPreviewStrip = document.getElementById('photo-preview-strip');
  const btnClearPhotos = document.getElementById('btn-clear-photos');
  const toggleShowName = document.getElementById('toggle-show-name');
  const toggleHangPhotos = document.getElementById('toggle-hang-photos');

  const treeHitbox = document.getElementById('tree-hitbox');
  const sceneHint = document.getElementById('scene-hint');

  const letterCard = document.getElementById('letter-card');
  const letterTitle = document.getElementById('letter-title');
  const letterText = document.getElementById('letter-text');
  const letterCursor = document.getElementById('letter-cursor');
  const btnCloseLetter = document.getElementById('btn-close-letter');

  const btnToggleName = document.getElementById('btn-toggle-name');
  const btnTogglePhotos = document.getElementById('btn-toggle-photos');
  const btnSound = document.getElementById('btn-sound');
  const soundIcon = document.getElementById('sound-icon');
  const btnChangePass = document.getElementById('btn-change-pass');
  const btnReplay = document.getElementById('btn-replay');

  // App State
  let currentStage = 'lock'; // 'lock' | 'scene' | 'letter' | 'gallery'
  let enteredName = '';
  let showNameOnTree = true;
  let showPhotosOnTree = true;
  let selectedWishMode = 'default'; // 'default' | 'random' | '1'..'5' | 'custom'
  let activeWish = { title: '', body: '' };
  let uploadedPhotoUrls = [];
  let isTransitioning = false;
  let activeProfile = null;
  let activeScene = null;
  let treeReady = false;
  let typingTimer = null;
  let typingDone = false;
  let pendingTimers = [];

  function schedule(fn, ms) {
    const id = setTimeout(() => {
      pendingTimers = pendingTimers.filter((t) => t !== id);
      fn();
    }, ms);
    pendingTimers.push(id);
    return id;
  }

  function clearAllTimers() {
    pendingTimers.forEach((id) => clearTimeout(id));
    pendingTimers = [];
    if (typingTimer) {
      clearTimeout(typingTimer);
      typingTimer = null;
    }
  }

  function updateToggleNameBtnUI() {
    if (!btnToggleName) return;
    btnToggleName.classList.toggle('active', showNameOnTree);
    btnToggleName.setAttribute('aria-pressed', String(showNameOnTree));
    const label = btnToggleName.querySelector('.ctrl-label');
    if (label) label.textContent = showNameOnTree ? 'Tên: Bật' : 'Tên: Tắt';
  }

  function updateTogglePhotosBtnUI() {
    if (!btnTogglePhotos) return;
    btnTogglePhotos.classList.toggle('active', showPhotosOnTree);
    btnTogglePhotos.setAttribute('aria-pressed', String(showPhotosOnTree));
    const label = btnTogglePhotos.querySelector('.ctrl-label');
    if (label) label.textContent = showPhotosOnTree ? 'Ảnh: Bật' : 'Ảnh: Tắt';
  }

  function setStage(stageName) {
    currentStage = stageName;
    stageLock.classList.toggle('active', stageName === 'lock');
    stageScene.classList.toggle('active', stageName === 'scene');
    stageLetter.classList.toggle('active', stageName === 'letter');
    stageGallery.classList.toggle('active', stageName === 'gallery');

    if (window.noelBackground && typeof window.noelBackground.setStageMode === 'function') {
      window.noelBackground.setStageMode(stageName);
    }

    if (btnToggleName) btnToggleName.classList.toggle('hidden', stageName !== 'scene');
    if (btnTogglePhotos) btnTogglePhotos.classList.toggle('hidden', stageName !== 'scene');
    btnChangePass.classList.toggle('hidden', stageName === 'lock');
    btnReplay.classList.toggle('hidden', stageName !== 'gallery');
  }

  function setHint(text) {
    if (text) {
      sceneHint.textContent = text;
      sceneHint.classList.add('visible');
    } else {
      sceneHint.classList.remove('visible');
    }
  }

  function showNameError(msg) {
    nameError.textContent = msg;
    nameError.classList.add('visible');
    nameInput.classList.add('error');
  }

  function hideNameError() {
    nameError.classList.remove('visible');
    nameInput.classList.remove('error');
  }

  function applyProfileTheme(profile) {
    const classes = Array.from(document.body.classList).filter((c) => c.startsWith('theme-'));
    classes.forEach((c) => document.body.classList.remove(c));
    document.body.classList.add((profile && profile.themeClass) || 'theme-midnight');
  }

  function normalizeKey(str) {
    return str
      .trim()
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd');
  }

  function resolveProfileForName(rawName) {
    const profiles = window.NOEL_PROFILES || {};
    const exactLower = rawName.trim().toLowerCase();
    const asciiKey = normalizeKey(rawName);
    return profiles[exactLower] || profiles[asciiKey] || profiles.default || profiles['2512'];
  }

  // Extract only the given name (last word) for natural Vietnamese greetings
  // e.g. "Nguyễn Hoàng Khang" -> "Khang"
  function extractGivenName(fullName, fallback = 'bạn') {
    const clean = (fullName || '').trim().replace(/\s+/g, ' ');
    if (!clean) return fallback;
    const parts = clean.split(' ');
    return parts[parts.length - 1] || clean;
  }

  function formatTemplate(text, name) {
    if (!text) return '';
    return text.replace(/\{name\}/g, name);
  }

  // =========================================================================
  // WISH PICKER (RANDOM / 1..5 / CUSTOM)
  // =========================================================================
  function getWishList() {
    return Array.isArray(window.NOEL_WISHES) && window.NOEL_WISHES.length
      ? window.NOEL_WISHES
      : [{ id: '1', label: '1 · Lãng mạn', title: 'Chào {name} ✨', body: 'Chúc {name} Giáng Sinh an lành!' }];
  }

  function getDefaultWish() {
    return (
      window.NOEL_DEFAULT_WISH || {
        id: 'default',
        label: 'Mặc định · Chung',
        title: 'Chúc Mừng Giáng Sinh {name} 🎄',
        body: 'Chúc {name} một mùa Giáng Sinh thật an lành, ấm áp và ngập tràn niềm vui!'
      }
    );
  }

  function updateWishSelectorUI() {
    const wishes = getWishList();
    const defaultWish = getDefaultWish();
    const sampleName = extractGivenName(nameInput.value, 'bạn');

    wishPills.forEach((pill) => {
      pill.classList.toggle('active', pill.dataset.wish === selectedWishMode);
    });

    if (selectedWishMode === 'default') {
      wishModeTag.textContent = defaultWish.label;
      wishInput.classList.add('hidden');
      wishPreview.classList.remove('hidden');
      wishPreview.textContent = formatTemplate(defaultWish.body, sampleName);
    } else if (selectedWishMode === 'random') {
      wishModeTag.textContent = 'Ngẫu nhiên (1–5)';
      wishInput.classList.add('hidden');
      wishPreview.classList.remove('hidden');
      wishPreview.textContent = '✨ Hệ thống sẽ tự chọn ngẫu nhiên 1 trong 5 lời chúc Giáng Sinh ý nghĩa dành riêng cho bạn.';
    } else if (selectedWishMode === 'custom') {
      wishModeTag.textContent = 'Lời chúc tự viết';
      wishPreview.classList.add('hidden');
      wishInput.classList.remove('hidden');
    } else {
      const found = wishes.find((w) => w.id === selectedWishMode) || wishes[0];
      wishModeTag.textContent = found.label;
      wishInput.classList.add('hidden');
      wishPreview.classList.remove('hidden');
      wishPreview.textContent = formatTemplate(found.body, sampleName);
    }
  }

  function resolveWishForSession(fullName) {
    const wishes = getWishList();
    const defaultWish = getDefaultWish();
    const givenName = extractGivenName(fullName, 'bạn');

    if (selectedWishMode === 'default') {
      return {
        title: formatTemplate(defaultWish.title, givenName),
        body: formatTemplate(defaultWish.body, givenName)
      };
    }

    if (selectedWishMode === 'custom') {
      const customText = wishInput.value.trim();
      if (customText) {
        return {
          title: `Gửi ${givenName} ✨`,
          body: formatTemplate(customText, givenName)
        };
      }
      return {
        title: formatTemplate(defaultWish.title, givenName),
        body: formatTemplate(defaultWish.body, givenName)
      };
    }

    if (selectedWishMode !== 'random' && selectedWishMode !== 'custom') {
      const preset = wishes.find((w) => w.id === selectedWishMode);
      if (preset) {
        return {
          title: formatTemplate(preset.title, givenName),
          body: formatTemplate(preset.body, givenName)
        };
      }
    }

    const pick = wishes[Math.floor(Math.random() * wishes.length)];
    return {
      title: formatTemplate(pick.title, givenName),
      body: formatTemplate(pick.body, givenName)
    };
  }

  // =========================================================================
  // OPTIONAL CUSTOM PHOTO UPLOAD FOR ALBUM
  // =========================================================================
  function revokeUploadedPhotos() {
    uploadedPhotoUrls.forEach((url) => {
      try {
        URL.revokeObjectURL(url);
      } catch (_) {}
    });
    uploadedPhotoUrls = [];
  }

  function renderPhotoUploadPreview() {
    photoPreviewStrip.innerHTML = '';
    if (uploadedPhotoUrls.length === 0) {
      photoPreviewStrip.classList.add('hidden');
      btnClearPhotos.classList.add('hidden');
      photoUploadText.textContent = 'Chọn ảnh từ máy (mặc định là khung ảnh trống)';
      return;
    }

    photoUploadText.textContent = `Đã chọn ${uploadedPhotoUrls.length} ảnh (bấm để chọn lại)`;
    btnClearPhotos.classList.remove('hidden');
    photoPreviewStrip.classList.remove('hidden');

    const maxThumbs = 7;
    const frag = document.createDocumentFragment();
    uploadedPhotoUrls.slice(0, maxThumbs).forEach((url, idx) => {
      const img = document.createElement('img');
      img.className = 'photo-thumb';
      img.src = url;
      img.alt = `Ảnh đã chọn ${idx + 1}`;
      frag.appendChild(img);
    });

    if (uploadedPhotoUrls.length > maxThumbs) {
      const badge = document.createElement('span');
      badge.className = 'photo-more-badge';
      badge.textContent = `+${uploadedPhotoUrls.length - maxThumbs}`;
      frag.appendChild(badge);
    }

    photoPreviewStrip.appendChild(frag);
  }

  function handlePhotoFilesSelected(fileList) {
    const files = Array.from(fileList || []).filter((f) => f.type && f.type.startsWith('image/'));
    if (files.length === 0) return;

    revokeUploadedPhotos();
    uploadedPhotoUrls = files.map((file) => URL.createObjectURL(file));
    renderPhotoUploadPreview();
    if (window.noelAudio) window.noelAudio.playTap();
  }

  // =========================================================================
  // STAGE 1: SETUP SUBMIT
  // =========================================================================
  function handleNameSubmit(e) {
    if (e) e.preventDefault();
    if (currentStage !== 'lock' || isTransitioning) return;

    showNameOnTree = !toggleShowName || toggleShowName.checked;
    showPhotosOnTree = !toggleHangPhotos || toggleHangPhotos.checked;
    const clean = nameInput.value.trim().replace(/\s+/g, ' ');
    if (showNameOnTree && !clean) {
      showNameError('Bạn hãy nhập tên (hoặc tắt mục Hiện tên) nhé!');
      nameCard.classList.remove('shake');
      void nameCard.offsetWidth;
      nameCard.classList.add('shake');
      window.noelAudio.playError();
      nameInput.focus();
      schedule(() => nameCard.classList.remove('shake'), 500);
      return;
    }

    hideNameError();
    isTransitioning = true;
    enteredName = clean || 'Bạn';
    activeProfile = resolveProfileForName(enteredName);
    activeWish = resolveWishForSession(enteredName);
    updateToggleNameBtnUI();
    updateTogglePhotosBtnUI();
    nameInput.blur();
    wishInput.blur();

    window.noelAudio.playUnlock();
    window.noelAudio.startMusic((activeProfile && activeProfile.music) || 'jingleBells');
    nameCard.classList.add('unlocking');

    schedule(() => {
      nameCard.classList.remove('unlocking');
      isTransitioning = false;
      startSceneStage();
    }, 440);
  }

  function getActivePhotoList() {
    if (uploadedPhotoUrls.length > 0) return uploadedPhotoUrls.slice();
    return (activeProfile && activeProfile.gallery && activeProfile.gallery.photos) || [];
  }

  function shouldHangPhotosOnTree() {
    return showPhotosOnTree;
  }

  function getSceneHintText() {
    return showPhotosOnTree
      ? 'Chạm ảnh treo để xem phóng to · Chạm cây thông để mở thiệp 🎄'
      : (activeProfile && activeProfile.treeHint) || 'Chạm vào cây thông nhé 🎄';
  }

  // =========================================================================
  // STAGE 2: LUMINOUS SWINGING NAME-PYRAMID CHRISTMAS TREE + HANGING PHOTOS
  // =========================================================================
  function startSceneStage() {
    clearAllTimers();
    if (!activeProfile) return;

    applyProfileTheme(activeProfile);
    window.noelGallery.clear();
    setHint('');
    treeReady = false;
    setStage('scene');

    window.noelBackground.configureButterflies(activeProfile.butterflies);
    window.noelBackground.configureFallingNoel(activeProfile.fallingNoel);
    schedule(() => {
      window.noelBackground.setButterfliesAlpha(0.98);
    }, 650);

    const sceneKey = activeProfile.scene || 'particleTree';
    const sceneModule = window.NOEL_SCENES && window.NOEL_SCENES[sceneKey];
    activeScene = sceneModule || null;

    const hangPhotosNow = () => {
      if (!shouldHangPhotosOnTree()) return;
      const photos = getActivePhotoList();
      const geom = activeScene && typeof activeScene.getGeometry === 'function'
        ? activeScene.getGeometry()
        : null;
      if (photos.length > 0 && geom) {
        window.noelGallery.renderTreePhotos(photos, geom);
      }
    };

    const hintMsg = getSceneHintText();

    if (activeScene) {
      activeScene.start({
        name: enteredName,
        showName: showNameOnTree,
        onFormed: () => {
          treeReady = true;
          hangPhotosNow();
          setHint(hintMsg);
        }
      });
    } else {
      treeReady = true;
      setHint(hintMsg);
    }

    schedule(() => {
      treeReady = true;
    }, 1500);
  }

  function handleTreeClick() {
    if (currentStage !== 'scene' || !treeReady) return;
    treeReady = false;
    setHint('');
    window.noelAudio.playTreeBurst();
    window.noelBackground.setButterfliesAlpha(0.32);
    window.noelGallery.burstTreePhotos();

    if (activeScene && typeof activeScene.dissolve === 'function') {
      activeScene.dissolve();
    }

    schedule(() => {
      startLetterStage();
    }, 620);
  }

  // =========================================================================
  // STAGE 3: PERSONALIZED TYPEWRITER LETTER MODAL
  // =========================================================================
  function startLetterStage() {
    if (!activeProfile) {
      startGalleryStage();
      return;
    }

    const typingSpeedMs = (activeProfile.letter && activeProfile.letter.typingSpeedMs) || 38;
    const closeText = (activeProfile.letter && activeProfile.letter.closeText) || 'Mở Album Ảnh 💖';
    const personalizedTitle = activeWish.title || `Chào ${enteredName} ✨`;
    const personalizedBody = activeWish.body || '';

    letterTitle.textContent = personalizedTitle;
    letterText.textContent = '';
    letterCursor.classList.remove('done');
    btnCloseLetter.textContent = closeText;
    btnCloseLetter.classList.remove('visible');
    typingDone = false;

    setStage('letter');

    let index = 0;
    const step = () => {
      if (currentStage !== 'letter') return;
      if (index >= personalizedBody.length) {
        finishTyping(personalizedBody);
        return;
      }

      const ch = personalizedBody[index++];
      letterText.textContent += ch;

      let delay = typingSpeedMs;
      if (ch === ',' || ch === ';') delay = typingSpeedMs * 3.0;
      else if (ch === '.' || ch === '!' || ch === '?') delay = typingSpeedMs * 4.8;

      typingTimer = setTimeout(step, delay);
    };

    typingTimer = setTimeout(step, 380);
  }

  function finishTyping(fullBody) {
    if (typingTimer) {
      clearTimeout(typingTimer);
      typingTimer = null;
    }
    letterText.textContent = typeof fullBody === 'string' ? fullBody : activeWish.body || '';
    typingDone = true;
    letterCursor.classList.add('done');
    btnCloseLetter.classList.add('visible');
  }

  // =========================================================================
  // STAGE 4: MAGICAL PHOTO ALBUM SHOWCASE
  // =========================================================================
  function startGalleryStage() {
    clearAllTimers();
    if (!activeProfile) return;

    setHint('');
    window.noelAudio.playHeartReveal();
    window.noelBackground.setButterfliesAlpha(0.88);
    setStage('gallery');

    const galleryConfig =
      uploadedPhotoUrls.length > 0
        ? {
            layout: 'heart',
            centerPhoto: uploadedPhotoUrls[0],
            photos: uploadedPhotoUrls.slice()
          }
        : activeProfile.gallery;

    window.noelGallery.renderHeart(galleryConfig);
  }

  // =========================================================================
  // RESET TO SETUP SCREEN ("Đổi tên")
  // =========================================================================
  function resetToNameEntry() {
    clearAllTimers();
    if (activeScene && typeof activeScene.stop === 'function') {
      activeScene.stop();
    }
    activeScene = null;
    activeProfile = null;
    treeReady = false;
    isTransitioning = false;
    hideNameError();
    setHint('');
    window.noelBackground.setButterfliesAlpha(0);
    window.noelGallery.clear();
    applyProfileTheme(null);
    setStage('lock');

    schedule(() => {
      nameInput.focus();
      nameInput.select();
    }, 150);
  }

  // =========================================================================
  // EVENT BINDINGS
  // =========================================================================
  nameCard.addEventListener('submit', handleNameSubmit);
  nameInput.addEventListener('input', () => {
    hideNameError();
    if (selectedWishMode !== 'random' && selectedWishMode !== 'custom') {
      updateWishSelectorUI();
    }
  });

  wishPills.forEach((pill) => {
    pill.addEventListener('click', () => {
      selectedWishMode = pill.dataset.wish || 'random';
      updateWishSelectorUI();
      if (window.noelAudio) window.noelAudio.playTap();
      if (selectedWishMode === 'custom') {
        wishInput.focus();
      }
    });
  });

  photoInput.addEventListener('change', (e) => {
    handlePhotoFilesSelected(e.target.files);
  });

  btnClearPhotos.addEventListener('click', () => {
    revokeUploadedPhotos();
    photoInput.value = '';
    renderPhotoUploadPreview();
    if (window.noelAudio) window.noelAudio.playDelete();
  });

  treeHitbox.addEventListener('click', handleTreeClick);

  letterCard.addEventListener('click', (e) => {
    if (e.target === btnCloseLetter) return;
    if (!typingDone) finishTyping();
  });

  btnCloseLetter.addEventListener('click', () => {
    window.noelAudio.playTap();
    startGalleryStage();
  });

  if (btnToggleName) {
    btnToggleName.addEventListener('click', () => {
      showNameOnTree = !showNameOnTree;
      if (toggleShowName) toggleShowName.checked = showNameOnTree;
      updateToggleNameBtnUI();
      if (activeScene && typeof activeScene.setShowName === 'function') {
        activeScene.setShowName(showNameOnTree);
      }
      if (window.noelAudio) window.noelAudio.playTap();
    });
  }

  if (btnTogglePhotos) {
    btnTogglePhotos.addEventListener('click', () => {
      showPhotosOnTree = !showPhotosOnTree;
      if (toggleHangPhotos) toggleHangPhotos.checked = showPhotosOnTree;
      updateTogglePhotosBtnUI();
      if (currentStage === 'scene') {
        if (showPhotosOnTree) {
          const photos = getActivePhotoList();
          const geom = activeScene && typeof activeScene.getGeometry === 'function'
            ? activeScene.getGeometry()
            : null;
          if (photos.length > 0 && geom) {
            window.noelGallery.renderTreePhotos(photos, geom);
          }
        } else {
          window.noelGallery.clearTreePhotos();
        }
        setHint(getSceneHintText());
      }
      if (window.noelAudio) window.noelAudio.playTap();
    });
  }

  btnSound.addEventListener('click', () => {
    const isMuted = window.noelAudio.toggleMute();
    soundIcon.textContent = isMuted ? '🔇' : '🔊';
    btnSound.setAttribute('aria-pressed', String(!isMuted));
  });

  btnChangePass.addEventListener('click', () => {
    window.noelAudio.playTap();
    resetToNameEntry();
  });

  btnReplay.addEventListener('click', () => {
    window.noelAudio.playTap();
    startSceneStage();
  });

  window.addEventListener('resize', () => {
    if (currentStage === 'scene' && activeScene && typeof activeScene.getGeometry === 'function') {
      window.noelGallery.positionTreePhotos(activeScene.getGeometry());
    }
  });

  // Optional URL prefill: ?name=Khang&wish=2
  const params = new URLSearchParams(window.location.search);
  const queryName = params.get('name');
  if (queryName) {
    nameInput.value = queryName.trim();
  }
  const queryWish = params.get('wish');
  if (queryWish && ['default', 'random', '1', '2', '3', '4', '5', 'custom'].includes(queryWish)) {
    selectedWishMode = queryWish;
  }

  updateWishSelectorUI();
  renderPhotoUploadPreview();
  updateToggleNameBtnUI();
  updateTogglePhotosBtnUI();
  setStage('lock');
  if (window.innerWidth >= 768) {
    setTimeout(() => nameInput.focus(), 200);
  }
})();
