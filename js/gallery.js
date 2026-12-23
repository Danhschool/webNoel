/* ==========================================================================
   MAGICAL PHOTO ALBUM SHOWCASE & FULLSCREEN CINEMATIC LIGHTBOX
   3 hiệu ứng hiển thị album:
   - 💖 Lưới Trái Tim (tự chuyển ảnh trung tâm + sóng ánh sáng lấp lánh)
   - 🎠 Vòng Quay 3D (xoay vòng tròn 3D phát sáng)
   - 📸 Tường Polaroid Bay (ảnh Polaroid lơ lửng theo gió đông)
   + Chế độ Lightbox Tự Chiếu Slideshow (Ken Burns zoom mượt)
   ========================================================================== */

(function () {
  // 9 columns x 8 rows iconic pixel heart with a 3x3 center showcase (C)
  const HEART_MAP = [
    '.##...##.',
    '####.####',
    '###CCC###',
    '###CCC###',
    '.##CCC##.',
    '..#####..',
    '...###...',
    '....#....'
  ];

  const heartWrapper = document.getElementById('heart-wrapper');
  const heartGrid = document.getElementById('heart-grid');
  const treePhotosContainer = document.getElementById('tree-photos');
  const carouselWrapper = document.getElementById('carousel-wrapper');
  const carouselRing = document.getElementById('carousel-ring');
  const polaroidWrapper = document.getElementById('polaroid-wrapper');
  const polaroidBoard = document.getElementById('polaroid-board');
  const albumSparkles = document.getElementById('album-sparkles');
  const modeButtons = Array.from(document.querySelectorAll('.album-mode-btn[data-mode]'));
  const btnSlideshow = document.getElementById('btn-slideshow');

  const lightbox = document.getElementById('lightbox');
  const lbImg = document.getElementById('lb-img');
  const lbDots = document.getElementById('lb-dots');
  const lbCounter = document.getElementById('lb-counter');
  const lbClose = document.getElementById('lb-close');
  const lbPrev = document.getElementById('lb-prev');
  const lbNext = document.getElementById('lb-next');
  const lbAutoplay = document.getElementById('lb-autoplay');
  const lbAutoplayIcon = document.getElementById('lb-autoplay-icon');
  const lbAutoplayLabel = document.getElementById('lb-autoplay-label');

  let currentPhotos = [];
  let currentIndex = 0;
  let currentMode = 'heart'; // 'heart' | 'carousel' | 'polaroid'
  let isLightboxOpen = false;
  let touchStartX = 0;

  let breatheTimer = null;
  let shimmerInterval = null;
  let centerCycleInterval = null;
  let centerShowcaseIdx = 0;
  let centerImgEl = null;
  let autoplayInterval = null;
  let isAutoplaying = false;
  let treePhotoNodes = [];
  let treeRevealTimers = [];

  // Assign photo indices to surrounding heart tiles so orthogonally adjacent
  // tiles never show the exact same photo and counts stay balanced.
  function assignHeartPhotos(photoCount) {
    const rows = HEART_MAP.length;
    const cols = HEART_MAP[0].length;
    const grid = Array.from({ length: rows }, () => Array(cols).fill(-1));
    const usage = Array(photoCount).fill(0);
    if (photoCount > 1) usage[0] = 1;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (HEART_MAP[r][c] !== '#') continue;

        const forbidden = new Set();
        if (r > 0 && grid[r - 1][c] >= 0) forbidden.add(grid[r - 1][c]);
        if (c > 0 && grid[r][c - 1] >= 0) forbidden.add(grid[r][c - 1]);
        if (photoCount >= 4 && r > 0 && c > 0 && grid[r - 1][c - 1] >= 0) {
          forbidden.add(grid[r - 1][c - 1]);
        }

        let bestIdx = 0;
        let bestScore = Infinity;
        for (let idx = 0; idx < photoCount; idx++) {
          const penalty = forbidden.has(idx) ? 1000 : 0;
          const score = usage[idx] * 10 + penalty + ((r * 3 + c * 5 + idx) % 3) * 0.1;
          if (score < bestScore) {
            bestScore = score;
            bestIdx = idx;
          }
        }

        grid[r][c] = bestIdx;
        usage[bestIdx]++;
      }
    }

    return grid;
  }

  function populateAmbientSparkles() {
    if (!albumSparkles) return;
    albumSparkles.innerHTML = '';
    const symbols = ['✨', '💖', '❄️', '⭐', '💫'];
    const frag = document.createDocumentFragment();
    for (let i = 0; i < 16; i++) {
      const span = document.createElement('span');
      span.className = 'album-float-mote';
      span.textContent = symbols[i % symbols.length];
      span.style.left = `${6 + Math.random() * 88}%`;
      span.style.setProperty('--mote-size', `${11 + Math.random() * 10}px`);
      span.style.setProperty('--mote-dur', `${5.2 + Math.random() * 4.5}s`);
      span.style.setProperty('--mote-delay', `${Math.random() * 5}s`);
      span.style.setProperty('--mote-drift', `${(Math.random() - 0.5) * 70}px`);
      frag.appendChild(span);
    }
    albumSparkles.appendChild(frag);
  }

  function stopHeartAmbientEffects() {
    clearTimeout(breatheTimer);
    clearInterval(shimmerInterval);
    clearInterval(centerCycleInterval);
    shimmerInterval = null;
    centerCycleInterval = null;
  }

  function buildHeartView(centerPhotoSrc) {
    stopHeartAmbientEffects();
    heartGrid.innerHTML = '';
    heartGrid.classList.remove('breathing');

    const centerPhotoIndex = Math.max(0, currentPhotos.indexOf(centerPhotoSrc));
    centerShowcaseIdx = centerPhotoIndex;

    const assignment = assignHeartPhotos(currentPhotos.length);
    const fragment = document.createDocumentFragment();

    // 1. Center 3x3 Featured Photo Tile (auto-crossfades gently through album!)
    const centerBtn = document.createElement('button');
    centerBtn.type = 'button';
    centerBtn.className = 'heart-tile heart-center pop-in';
    centerBtn.setAttribute('role', 'listitem');
    centerBtn.setAttribute('aria-label', `Xem ảnh nổi bật`);
    centerBtn.style.gridColumn = '4 / span 3';
    centerBtn.style.gridRow = '3 / span 3';
    centerBtn.style.setProperty('--delay', '80ms');

    centerImgEl = document.createElement('img');
    centerImgEl.src = currentPhotos[centerPhotoIndex];
    centerImgEl.alt = 'Ảnh kỷ niệm chính';
    centerImgEl.decoding = 'async';
    centerBtn.appendChild(centerImgEl);
    centerBtn.addEventListener('click', () => openLightbox(centerShowcaseIdx));
    fragment.appendChild(centerBtn);

    // 2. Surrounding Heart Tiles
    let maxDelay = 80;
    const centerRow = 3.2;
    const centerCol = 4;

    for (let r = 0; r < HEART_MAP.length; r++) {
      for (let c = 0; c < HEART_MAP[r].length; c++) {
        if (HEART_MAP[r][c] !== '#') continue;

        const photoIdx = assignment[r][c];
        const distFromCenter = Math.hypot(r - centerRow, c - centerCol);
        const delayMs = Math.round(130 + distFromCenter * 90 + (r + c) * 14);
        if (delayMs > maxDelay) maxDelay = delayMs;

        const tile = document.createElement('button');
        tile.type = 'button';
        tile.className = 'heart-tile pop-in';
        tile.setAttribute('role', 'listitem');
        tile.setAttribute('aria-label', `Xem ảnh ${photoIdx + 1}/${currentPhotos.length}`);
        tile.style.gridColumn = String(c + 1);
        tile.style.gridRow = String(r + 1);
        tile.style.setProperty('--delay', `${delayMs}ms`);

        const img = document.createElement('img');
        img.src = currentPhotos[photoIdx];
        img.alt = `Ảnh kỷ niệm ${photoIdx + 1}`;
        img.loading = 'eager';
        img.decoding = 'async';

        tile.appendChild(img);
        tile.addEventListener('click', () => openLightbox(photoIdx));
        fragment.appendChild(tile);
      }
    }

    heartGrid.appendChild(fragment);

    // Enable gentle heartbeat + periodic tile shimmer glint + center photo crossfade
    breatheTimer = setTimeout(() => {
      heartGrid.classList.add('breathing');

      const allTiles = Array.from(heartGrid.querySelectorAll('.heart-tile'));
      shimmerInterval = setInterval(() => {
        if (currentMode !== 'heart' || allTiles.length === 0) return;
        const pick = allTiles[Math.floor(Math.random() * allTiles.length)];
        pick.classList.remove('shimmer');
        void pick.offsetWidth;
        pick.classList.add('shimmer');
      }, 950);

      if (currentPhotos.length > 1 && centerImgEl) {
        centerCycleInterval = setInterval(() => {
          if (currentMode !== 'heart' || isLightboxOpen || !centerImgEl) return;
          centerShowcaseIdx = (centerShowcaseIdx + 1) % currentPhotos.length;
          centerImgEl.classList.add('center-fade');
          setTimeout(() => {
            if (!centerImgEl) return;
            centerImgEl.src = currentPhotos[centerShowcaseIdx];
            requestAnimationFrame(() => centerImgEl.classList.remove('center-fade'));
          }, 260);
        }, 4200);
      }
    }, maxDelay + 600);
  }

  function buildCarousel3DView() {
    if (!carouselRing) return;
    carouselRing.innerHTML = '';

    // Display up to 12 photos nicely around the 3D ring (repeat softly if fewer than 5)
    let items = currentPhotos.map((src, idx) => ({ src, idx }));
    while (items.length < 5 && currentPhotos.length > 0) {
      items = items.concat(currentPhotos.map((src, idx) => ({ src, idx })));
    }
    if (items.length > 12) items = items.slice(0, 12);

    const n = items.length;
    const isMobile = window.innerWidth < 600;
    const cardW = isMobile ? 136 : 196;
    const radius = Math.max(isMobile ? 145 : 230, Math.round((cardW / 2) / Math.tan(Math.PI / n)) + 26);

    const frag = document.createDocumentFragment();
    items.forEach((item, i) => {
      const deg = (360 / n) * i;
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'carousel-card';
      card.style.transform = `rotateY(${deg}deg) translateZ(${radius}px)`;
      card.setAttribute('aria-label', `Xem ảnh ${item.idx + 1}/${currentPhotos.length}`);

      const img = document.createElement('img');
      img.src = item.src;
      img.alt = `Ảnh kỷ niệm ${item.idx + 1}`;
      img.decoding = 'async';

      card.appendChild(img);
      card.addEventListener('click', () => openLightbox(item.idx));
      frag.appendChild(card);
    });

    carouselRing.appendChild(frag);
  }

  function buildPolaroidView() {
    if (!polaroidBoard) return;
    polaroidBoard.innerHTML = '';

    const frag = document.createDocumentFragment();
    currentPhotos.forEach((src, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'polaroid-item';
      const tilt = ((idx % 2 === 0 ? -1 : 1) * (3 + (idx * 3) % 6)).toFixed(1);
      btn.style.setProperty('--tilt', `${tilt}deg`);
      btn.style.setProperty('--float-delay', `${(idx * 0.45) % 2.4}s`);
      btn.setAttribute('aria-label', `Xem ảnh Polaroid ${idx + 1}/${currentPhotos.length}`);

      const img = document.createElement('img');
      img.src = src;
      img.alt = `Ảnh kỷ niệm ${idx + 1}`;
      img.decoding = 'async';

      const cap = document.createElement('span');
      cap.className = 'polaroid-caption';
      cap.textContent = `Noel #${idx + 1} ❄`;

      btn.appendChild(img);
      btn.appendChild(cap);
      btn.addEventListener('click', () => openLightbox(idx));
      frag.appendChild(btn);
    });

    polaroidBoard.appendChild(frag);
  }

  function setAlbumMode(mode) {
    currentMode = mode;
    heartWrapper.classList.toggle('hidden', mode !== 'heart');
    carouselWrapper.classList.toggle('hidden', mode !== 'carousel');
    polaroidWrapper.classList.toggle('hidden', mode !== 'polaroid');

    modeButtons.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.mode === mode);
    });

    if (mode === 'carousel') {
      buildCarousel3DView();
    } else if (mode === 'polaroid') {
      buildPolaroidView();
    }
  }

  function buildLightboxDots() {
    lbDots.innerHTML = '';
    currentPhotos.forEach((_, idx) => {
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'lb-dot';
      dot.setAttribute('aria-label', `Chuyển tới ảnh ${idx + 1}`);
      dot.addEventListener('click', () => showSlide(idx));
      lbDots.appendChild(dot);
    });
  }

  function renderHeart(galleryConfig) {
    const photos = (galleryConfig && galleryConfig.photos) || [];
    if (photos.length === 0) return;

    currentPhotos = photos.slice();
    const centerPhotoSrc = galleryConfig.centerPhoto || photos[0];

    populateAmbientSparkles();
    buildHeartView(centerPhotoSrc);
    buildCarousel3DView();
    buildPolaroidView();
    setAlbumMode('heart');
    buildLightboxDots();
  }

  // =========================================================================
  // HANGING PHOTO CHARMS ON THE CHRISTMAS TREE BOUGHS
  // =========================================================================
  function clearTreePhotos() {
    treeRevealTimers.forEach((id) => clearTimeout(id));
    treeRevealTimers = [];
    treePhotoNodes = [];
    if (treePhotosContainer) treePhotosContainer.innerHTML = '';
  }

  function positionTreePhotos(treeGeom) {
    if (!treeGeom || treePhotoNodes.length === 0) return;
    const { centerX, topY, baseY, treeWidth, sizeScale, trunkH } = treeGeom;
    const isMobile = window.innerWidth < 600;
    const foliageTop = topY + (isMobile ? 42 : 38) * sizeScale;
    const foliageBottom = baseY - trunkH * 0.78;
    const foliageSpan = Math.max(120, foliageBottom - foliageTop);
    const count = treePhotoNodes.length;
    const padX = isMobile ? 32 : Math.max(44, Math.min(62, window.innerWidth * 0.08));

    treePhotoNodes.forEach(({ el, slotIndex, side, depthBias }) => {
      const u =
        count === 1
          ? 0.54
          : 0.24 + (slotIndex / Math.max(1, count - 1)) * 0.56;
      const halfCone = (treeWidth * 0.5) * u;
      const minOffset = (isMobile ? 42 : 52) * sizeScale;
      const spreadFactor = isMobile ? 0.92 + depthBias * 0.14 : 0.88 + depthBias * 0.16;
      const rawX = centerX + side * Math.max(minOffset, halfCone * spreadFactor);
      const x = Math.max(padX, Math.min(window.innerWidth - padX, rawX));
      const y = foliageTop + u * foliageSpan - (isMobile ? 10 : 14);

      el.style.left = `${x.toFixed(1)}px`;
      el.style.top = `${y.toFixed(1)}px`;
      el.style.setProperty('--burst-x', `${side * (55 + slotIndex * 8)}px`);
    });
  }

  function renderTreePhotos(photos, treeGeom) {
    clearTreePhotos();
    if (!treePhotosContainer || !Array.isArray(photos) || photos.length === 0 || !treeGeom) {
      return;
    }

    currentPhotos = photos.slice();
    buildLightboxDots();

    const maxCharms = window.innerWidth < 600 ? 6 : 10;
    const displayCount = Math.min(photos.length, maxCharms);
    const frag = document.createDocumentFragment();
    const ornamentTones = ['tone-red', 'tone-gold', 'tone-emerald'];

    for (let i = 0; i < displayCount; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `tree-photo-charm ${ornamentTones[i % ornamentTones.length]}`;
      btn.setAttribute('aria-label', `Xem ảnh treo số ${i + 1}`);

      const amp = 4.2 + (i % 4) * 1.3;
      btn.style.setProperty('--swing-a', `${(-amp).toFixed(1)}deg`);
      btn.style.setProperty('--swing-b', `${amp.toFixed(1)}deg`);
      btn.style.setProperty('--swing-dur', `${(3.6 + (i % 5) * 0.45).toFixed(2)}s`);
      btn.style.setProperty('--swing-delay', `${(-i * 0.55).toFixed(2)}s`);
      btn.style.setProperty('--string-h', `${11 + (i % 3) * 4}px`);

      const pin = document.createElement('span');
      pin.className = 'charm-pin';

      const str = document.createElement('span');
      str.className = 'charm-string';

      // Festive miniature ribbon bow + holly accent crowning each hanging photo frame!
      const bow = document.createElement('span');
      bow.className = 'charm-bow';
      bow.innerHTML =
        '<svg viewBox="0 0 36 18" width="28" height="14" aria-hidden="true">' +
        '<path d="M18 9 C11 1, 2 3, 4 10 C6 15, 13 13, 18 9 Z" fill="#e63946" stroke="#8d1424" stroke-width="1"/>' +
        '<path d="M18 9 C25 1, 34 3, 32 10 C30 15, 23 13, 18 9 Z" fill="#e63946" stroke="#8d1424" stroke-width="1"/>' +
        '<circle cx="18" cy="9" r="3.2" fill="#ffd166" stroke="#9e6b0b" stroke-width="0.9"/>' +
        '</svg>';

      const frame = document.createElement('span');
      frame.className = 'charm-frame';

      const img = document.createElement('img');
      img.src = photos[i];
      img.alt = `Ảnh treo trên cây thông ${i + 1}`;
      img.decoding = 'async';

      const drop = document.createElement('span');
      drop.className = 'charm-drop-bead';

      frame.appendChild(img);
      btn.appendChild(pin);
      btn.appendChild(str);
      btn.appendChild(bow);
      btn.appendChild(frame);
      btn.appendChild(drop);

      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        openLightbox(i, false);
      });

      frag.appendChild(btn);
      treePhotoNodes.push({
        el: btn,
        slotIndex: i,
        side,
        depthBias: (i % 3) * 0.5
      });
    }

    treePhotosContainer.appendChild(frag);
    positionTreePhotos(treeGeom);

    treePhotoNodes.forEach(({ el }, idx) => {
      const tid = setTimeout(() => {
        el.classList.add('visible');
      }, 150 + idx * 110);
      treeRevealTimers.push(tid);
    });
  }

  function burstTreePhotos() {
    treeRevealTimers.forEach((id) => clearTimeout(id));
    treeRevealTimers = [];
    treePhotoNodes.forEach(({ el }) => {
      el.classList.add('bursting');
    });
    const tid = setTimeout(() => {
      clearTreePhotos();
    }, 680);
    treeRevealTimers.push(tid);
  }

  // =========================================================================
  // FULLSCREEN CINEMATIC LIGHTBOX + AUTO-SLIDESHOW
  // =========================================================================
  function updateAutoplayUI() {
    if (!lbAutoplay) return;
    lbAutoplay.classList.toggle('playing', isAutoplaying);
    lbAutoplayIcon.textContent = isAutoplaying ? '⏸' : '▶';
    lbAutoplayLabel.textContent = isAutoplaying ? 'Tạm dừng' : 'Tự chiếu';
    lbImg.classList.toggle('ken-burns', isAutoplaying);
  }

  function startAutoplay() {
    if (currentPhotos.length <= 1) return;
    stopAutoplay();
    isAutoplaying = true;
    updateAutoplayUI();
    autoplayInterval = setInterval(() => {
      if (!isLightboxOpen) {
        stopAutoplay();
        return;
      }
      updateLightboxView(currentIndex + 1, true);
    }, 3200);
  }

  function stopAutoplay() {
    isAutoplaying = false;
    if (autoplayInterval) {
      clearInterval(autoplayInterval);
      autoplayInterval = null;
    }
    updateAutoplayUI();
  }

  function updateLightboxView(index, animate = true) {
    if (!currentPhotos.length) return;
    currentIndex = (index + currentPhotos.length) % currentPhotos.length;

    const applySrc = () => {
      lbImg.src = currentPhotos[currentIndex];
      lbImg.alt = `Ảnh kỷ niệm Giáng Sinh ${currentIndex + 1}`;
      lbCounter.textContent = `${currentIndex + 1} / ${currentPhotos.length}`;
      const dots = lbDots.querySelectorAll('.lb-dot');
      dots.forEach((d, idx) => d.classList.toggle('active', idx === currentIndex));
    };

    if (!animate) {
      applySrc();
      return;
    }

    lbImg.classList.add('switching');
    setTimeout(() => {
      applySrc();
      requestAnimationFrame(() => lbImg.classList.remove('switching'));
    }, 160);
  }

  function openLightbox(index, autoPlayNow = false) {
    if (!currentPhotos.length) return;
    if (window.noelAudio) window.noelAudio.playTap();
    isLightboxOpen = true;
    updateLightboxView(index, false);
    lightbox.classList.add('open');
    lightbox.setAttribute('aria-hidden', 'false');
    if (autoPlayNow) startAutoplay();
    else stopAutoplay();
  }

  function closeLightbox() {
    if (!isLightboxOpen) return;
    stopAutoplay();
    isLightboxOpen = false;
    lightbox.classList.remove('open');
    lightbox.setAttribute('aria-hidden', 'true');
  }

  function showSlide(index) {
    if (window.noelAudio) window.noelAudio.playTap();
    updateLightboxView(index, true);
  }

  // Toolbar Events
  modeButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      if (window.noelAudio) window.noelAudio.playTap();
      setAlbumMode(btn.dataset.mode);
    });
  });

  if (btnSlideshow) {
    btnSlideshow.addEventListener('click', () => {
      openLightbox(0, true);
    });
  }

  if (lbAutoplay) {
    lbAutoplay.addEventListener('click', () => {
      if (window.noelAudio) window.noelAudio.playTap();
      if (isAutoplaying) stopAutoplay();
      else startAutoplay();
    });
  }

  // Lightbox Events
  lbClose.addEventListener('click', closeLightbox);
  lbPrev.addEventListener('click', () => showSlide(currentIndex - 1));
  lbNext.addEventListener('click', () => showSlide(currentIndex + 1));

  lightbox.addEventListener('click', (e) => {
    if (e.target === lightbox) closeLightbox();
  });

  // Touch Swipe inside Lightbox
  lightbox.addEventListener('touchstart', (e) => {
    touchStartX = e.changedTouches[0].clientX;
  }, { passive: true });

  lightbox.addEventListener('touchend', (e) => {
    const delta = e.changedTouches[0].clientX - touchStartX;
    if (Math.abs(delta) > 45) {
      showSlide(delta < 0 ? currentIndex + 1 : currentIndex - 1);
    }
  }, { passive: true });

  // Keyboard Navigation inside Lightbox
  window.addEventListener('keydown', (e) => {
    if (!isLightboxOpen) return;
    if (e.key === 'Escape') closeLightbox();
    else if (e.key === 'ArrowLeft') showSlide(currentIndex - 1);
    else if (e.key === 'ArrowRight') showSlide(currentIndex + 1);
  });

  window.addEventListener('resize', () => {
    if (currentMode === 'carousel' && currentPhotos.length) {
      buildCarousel3DView();
    }
  });

  window.noelGallery = {
    renderHeart,
    renderTreePhotos,
    positionTreePhotos,
    burstTreePhotos,
    clearTreePhotos,
    openLightbox,
    closeLightbox,
    clear() {
      clearTreePhotos();
      stopHeartAmbientEffects();
      stopAutoplay();
      closeLightbox();
      heartGrid.innerHTML = '';
      heartGrid.classList.remove('breathing');
      if (carouselRing) carouselRing.innerHTML = '';
      if (polaroidBoard) polaroidBoard.innerHTML = '';
      if (albumSparkles) albumSparkles.innerHTML = '';
      centerImgEl = null;
    }
  };
})();
