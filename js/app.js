/* ==========================================================================
   APP ORCHESTRATOR · 5-STAGE FLOW & PERSONALIZED NAME ROUTER
   Stage 1: Name Entry -> Stage 2: Name-Pyramid Particle Tree + Pink Bow ->
   Stage 3: Personalized Typewriter Letter -> Stage 4: Heart Photo Collage ->
   Stage 5: Fullscreen Lightbox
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

  const treeHitbox = document.getElementById('tree-hitbox');
  const sceneHint = document.getElementById('scene-hint');

  const letterCard = document.getElementById('letter-card');
  const letterTitle = document.getElementById('letter-title');
  const letterText = document.getElementById('letter-text');
  const letterCursor = document.getElementById('letter-cursor');
  const btnCloseLetter = document.getElementById('btn-close-letter');

  const btnSound = document.getElementById('btn-sound');
  const soundIcon = document.getElementById('sound-icon');
  const btnChangePass = document.getElementById('btn-change-pass');
  const btnReplay = document.getElementById('btn-replay');

  // App State
  let currentStage = 'lock'; // 'lock' | 'scene' | 'letter' | 'gallery'
  let enteredName = '';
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

  function setStage(stageName) {
    currentStage = stageName;
    stageLock.classList.toggle('active', stageName === 'lock');
    stageScene.classList.toggle('active', stageName === 'scene');
    stageLetter.classList.toggle('active', stageName === 'letter');
    stageGallery.classList.toggle('active', stageName === 'gallery');

    if (window.noelBackground && typeof window.noelBackground.setStageMode === 'function') {
      window.noelBackground.setStageMode(stageName);
    }

    // Floating control visibility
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

  // Normalize key for optional custom per-name profiles in js/profiles.js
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

  function formatTemplate(text, name) {
    if (!text) return '';
    return text.replace(/\{name\}/g, name);
  }

  // =========================================================================
  // STAGE 1: NAME ENTRY SUBMIT
  // =========================================================================
  function handleNameSubmit(e) {
    if (e) e.preventDefault();
    if (currentStage !== 'lock' || isTransitioning) return;

    const clean = nameInput.value.trim().replace(/\s+/g, ' ');
    if (!clean) {
      showNameError('Bạn hãy nhập tên trước khi tạo cây thông nha!');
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
    enteredName = clean;
    activeProfile = resolveProfileForName(clean);
    nameInput.blur();

    window.noelAudio.playUnlock();
    window.noelAudio.startMusic((activeProfile && activeProfile.music) || 'jingleBells');
    nameCard.classList.add('unlocking');

    schedule(() => {
      nameCard.classList.remove('unlocking');
      isTransitioning = false;
      startSceneStage();
    }, 440);
  }

  // =========================================================================
  // STAGE 2: NAME-PYRAMID PARTICLE CHRISTMAS TREE + 3D BUTTERFLIES
  // =========================================================================
  function startSceneStage() {
    clearAllTimers();
    if (!activeProfile) return;

    applyProfileTheme(activeProfile);
    window.noelGallery.clear();
    setHint('');
    treeReady = false;
    setStage('scene');

    // Configure & smoothly reveal 3D full-screen butterflies & falling Noel items
    window.noelBackground.configureButterflies(activeProfile.butterflies);
    window.noelBackground.configureFallingNoel(activeProfile.fallingNoel);
    schedule(() => {
      window.noelBackground.setButterfliesAlpha(0.98);
    }, 650);

    const sceneKey = activeProfile.scene || 'particleTree';
    const sceneModule = window.NOEL_SCENES && window.NOEL_SCENES[sceneKey];
    activeScene = sceneModule || null;

    if (activeScene) {
      activeScene.start({
        name: enteredName,
        onFormed: () => {
          treeReady = true;
          setHint(activeProfile.treeHint || 'Chạm vào cây thông nhé 🎄');
        }
      });
    } else {
      treeReady = true;
      setHint(activeProfile.treeHint || 'Chạm vào cây thông nhé 🎄');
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
    if (!activeProfile || !activeProfile.letter) {
      startGalleryStage();
      return;
    }

    const { title, body, typingSpeedMs = 40, closeText = 'Đóng' } = activeProfile.letter;
    const personalizedTitle = formatTemplate(title || '', enteredName);
    const personalizedBody = formatTemplate(body || '', enteredName);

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
      if (ch === ',' || ch === ';') delay = typingSpeedMs * 3.2;
      else if (ch === '.' || ch === '!' || ch === '?') delay = typingSpeedMs * 5.2;

      typingTimer = setTimeout(step, delay);
    };

    typingTimer = setTimeout(step, 380);
  }

  function finishTyping(fullBody) {
    if (typingTimer) {
      clearTimeout(typingTimer);
      typingTimer = null;
    }
    const resolved =
      typeof fullBody === 'string'
        ? fullBody
        : formatTemplate((activeProfile && activeProfile.letter && activeProfile.letter.body) || '', enteredName);
    letterText.textContent = resolved;
    typingDone = true;
    letterCursor.classList.add('done');
    btnCloseLetter.classList.add('visible');
  }

  // =========================================================================
  // STAGE 4: HEART PHOTO COLLAGE
  // =========================================================================
  function startGalleryStage() {
    clearAllTimers();
    if (!activeProfile) return;

    setHint('');
    window.noelAudio.playHeartReveal();
    window.noelBackground.setButterfliesAlpha(0.88);
    setStage('gallery');

    window.noelGallery.renderHeart(activeProfile.gallery);
  }

  // =========================================================================
  // RESET TO NAME ENTRY SCREEN ("Đổi tên")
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
  nameInput.addEventListener('input', hideNameError);

  treeHitbox.addEventListener('click', handleTreeClick);

  letterCard.addEventListener('click', (e) => {
    if (e.target === btnCloseLetter) return;
    if (!typingDone) finishTyping();
  });

  btnCloseLetter.addEventListener('click', () => {
    window.noelAudio.playTap();
    startGalleryStage();
  });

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

  // Optional URL prefill: ?name=Khang (no length limit)
  const params = new URLSearchParams(window.location.search);
  const queryName = params.get('name');
  if (queryName) {
    nameInput.value = queryName.trim();
  }

  // Initialize cleanly at Stage 1
  setStage('lock');
  setTimeout(() => nameInput.focus(), 200);
})();
