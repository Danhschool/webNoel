/* ==========================================================================
   APP ORCHESTRATOR · 5-STAGE FLOW & MULTI-PASSCODE ROUTER
   Stage 1: PIN Passcode Lock -> Stage 2: Particle Tree -> Stage 3: Letter ->
   Stage 4: Heart Photo Collage -> Stage 5: Lightbox
   ========================================================================== */

(function () {
  const MAX_DIGITS = 4;

  // DOM Elements
  const stageLock = document.getElementById('stage-lock');
  const stageScene = document.getElementById('stage-scene');
  const stageLetter = document.getElementById('stage-letter');
  const stageGallery = document.getElementById('stage-gallery');

  const pinCard = document.getElementById('pin-card');
  const pinDots = Array.from(document.querySelectorAll('#pin-dots .pin-dot'));
  const pinError = document.getElementById('pin-error');
  const keypadBtns = Array.from(document.querySelectorAll('.key-btn'));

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
  let pinInput = '';
  let pinLocked = false;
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

  function updatePinDots(state = 'normal') {
    pinDots.forEach((dot, idx) => {
      dot.classList.toggle('filled', idx < pinInput.length && state !== 'error');
      dot.classList.toggle('error', state === 'error');
    });
  }

  function showPinError(msg) {
    pinError.textContent = msg;
    pinError.classList.add('visible');
  }

  function hidePinError() {
    pinError.classList.remove('visible');
  }

  function applyProfileTheme(profile) {
    const classes = Array.from(document.body.classList).filter((c) => c.startsWith('theme-'));
    classes.forEach((c) => document.body.classList.remove(c));
    document.body.classList.add((profile && profile.themeClass) || 'theme-midnight');
  }

  function handleDigit(digit) {
    if (currentStage !== 'lock' || pinLocked) return;
    if (pinInput.length >= MAX_DIGITS) return;

    hidePinError();
    pinInput += digit;
    updatePinDots();
    window.noelAudio.playTap();

    if (pinInput.length === MAX_DIGITS) {
      validatePin();
    }
  }

  function handleDelete() {
    if (currentStage !== 'lock' || pinLocked || pinInput.length === 0) return;
    hidePinError();
    pinInput = pinInput.slice(0, -1);
    updatePinDots();
    window.noelAudio.playDelete();
  }

  function validatePin() {
    const profiles = window.NOEL_PROFILES || {};
    const matched = profiles[pinInput];

    if (!matched) {
      pinLocked = true;
      updatePinDots('error');
      pinCard.classList.remove('shake');
      void pinCard.offsetWidth;
      pinCard.classList.add('shake');
      showPinError('Sai mật khẩu rồi, thử lại nha!');
      window.noelAudio.playError();

      schedule(() => {
        pinInput = '';
        pinLocked = false;
        pinCard.classList.remove('shake');
        updatePinDots();
      }, 620);
      return;
    }

    // Correct Passcode!
    pinLocked = true;
    activeProfile = matched;
    window.noelAudio.playUnlock();
    pinCard.classList.add('unlocking');

    // Start profile Christmas melody immediately on user gesture
    window.noelAudio.startMusic(activeProfile.music || 'jingleBells');

    schedule(() => {
      pinCard.classList.remove('unlocking');
      startSceneStage();
    }, 440);
  }

  // =========================================================================
  // STAGE 2: PARTICLE CHRISTMAS TREE + BUTTERFLIES
  // =========================================================================
  function startSceneStage() {
    clearAllTimers();
    if (!activeProfile) return;

    applyProfileTheme(activeProfile);
    window.noelGallery.clear();
    setHint('');
    treeReady = false;
    setStage('scene');

    // Configure & smoothly reveal 3D orbiting butterflies & falling Noel items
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
        onFormed: () => {
          treeReady = true;
          setHint(activeProfile.treeHint || 'Chạm vào cây thông nhé 🎄');
        }
      });
    } else {
      treeReady = true;
      setHint(activeProfile.treeHint || 'Chạm vào cây thông nhé 🎄');
    }

    // Allow tapping even slightly before full convergence settles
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

    // Smoothly bring in the typewriter letter while stardust drifts away
    schedule(() => {
      startLetterStage();
    }, 620);
  }

  // =========================================================================
  // STAGE 3: TYPEWRITER LETTER MODAL
  // =========================================================================
  function startLetterStage() {
    if (!activeProfile || !activeProfile.letter) {
      startGalleryStage();
      return;
    }

    const { title, body, typingSpeedMs = 42, closeText = 'Đóng' } = activeProfile.letter;
    letterTitle.textContent = title || '';
    letterText.textContent = '';
    letterCursor.classList.remove('done');
    btnCloseLetter.textContent = closeText;
    btnCloseLetter.classList.remove('visible');
    typingDone = false;

    setStage('letter');

    let index = 0;
    const step = () => {
      if (currentStage !== 'letter') return;
      if (index >= body.length) {
        finishTyping();
        return;
      }

      const ch = body[index++];
      letterText.textContent += ch;

      let delay = typingSpeedMs;
      if (ch === ',' || ch === ';') delay = typingSpeedMs * 3.2;
      else if (ch === '.' || ch === '!' || ch === '?') delay = typingSpeedMs * 5.2;

      typingTimer = setTimeout(step, delay);
    };

    typingTimer = setTimeout(step, 380);
  }

  function finishTyping() {
    if (typingTimer) {
      clearTimeout(typingTimer);
      typingTimer = null;
    }
    if (activeProfile && activeProfile.letter) {
      letterText.textContent = activeProfile.letter.body || '';
    }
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
  // RESET TO LOCK SCREEN ("Đổi mã")
  // =========================================================================
  function resetToLock() {
    clearAllTimers();
    if (activeScene && typeof activeScene.stop === 'function') {
      activeScene.stop();
    }
    activeScene = null;
    activeProfile = null;
    treeReady = false;
    pinInput = '';
    pinLocked = false;
    updatePinDots();
    hidePinError();
    setHint('');
    window.noelBackground.setButterfliesAlpha(0);
    window.noelGallery.clear();
    applyProfileTheme(null);
    setStage('lock');
  }

  // =========================================================================
  // EVENT BINDINGS
  // =========================================================================
  keypadBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.key;
      if (key === 'del') handleDelete();
      else if (key) handleDigit(key);
    });
  });

  // Physical Keyboard Support for PIN Lock
  window.addEventListener('keydown', (e) => {
    if (currentStage !== 'lock') return;
    if (e.key >= '0' && e.key <= '9') {
      const btn = document.querySelector(`.key-btn[data-key="${e.key}"]`);
      if (btn) {
        btn.classList.add('pressed');
        setTimeout(() => btn.classList.remove('pressed'), 120);
      }
      handleDigit(e.key);
    } else if (e.key === 'Backspace') {
      handleDelete();
    }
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

  btnSound.addEventListener('click', () => {
    const isMuted = window.noelAudio.toggleMute();
    soundIcon.textContent = isMuted ? '🔇' : '🔊';
    btnSound.setAttribute('aria-pressed', String(!isMuted));
  });

  btnChangePass.addEventListener('click', () => {
    window.noelAudio.playTap();
    resetToLock();
  });

  btnReplay.addEventListener('click', () => {
    window.noelAudio.playTap();
    startSceneStage();
  });

  // Initialize cleanly at Stage 1
  setStage('lock');
})();

