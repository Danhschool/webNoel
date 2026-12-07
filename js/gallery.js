/* ==========================================================================
   HEART PHOTO COLLAGE & FULLSCREEN LIGHTBOX
   Xếp bộ ảnh (vd: 6 ảnh trong Image/2512) thành lưới hình trái tim sắc nét:
   1 ảnh trung tâm lớn (3x3) + 37 ô vuông nhỏ phân bổ khéo không trùng kề nhau.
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

  const heartGrid = document.getElementById('heart-grid');
  const lightbox = document.getElementById('lightbox');
  const lbImg = document.getElementById('lb-img');
  const lbDots = document.getElementById('lb-dots');
  const lbCounter = document.getElementById('lb-counter');
  const lbClose = document.getElementById('lb-close');
  const lbPrev = document.getElementById('lb-prev');
  const lbNext = document.getElementById('lb-next');

  let currentPhotos = [];
  let currentIndex = 0;
  let isLightboxOpen = false;
  let touchStartX = 0;
  let breatheTimer = null;

  // Assign photo indices to surrounding heart tiles so orthogonally adjacent
  // tiles never show the exact same photo and counts stay balanced.
  function assignHeartPhotos(photoCount) {
    const rows = HEART_MAP.length;
    const cols = HEART_MAP[0].length;
    const grid = Array.from({ length: rows }, () => Array(cols).fill(-1));
    const usage = Array(photoCount).fill(0);

    // Reserve center photo index 0 slightly so surrounding tiles feel varied
    usage[0] = 1;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (HEART_MAP[r][c] !== '#') continue;

        const forbidden = new Set();
        if (r > 0 && grid[r - 1][c] >= 0) forbidden.add(grid[r - 1][c]);
        if (c > 0 && grid[r][c - 1] >= 0) forbidden.add(grid[r][c - 1]);
        // Also avoid matching diagonal upper-left when photoCount >= 4 for extra variety
        if (photoCount >= 4 && r > 0 && c > 0 && grid[r - 1][c - 1] >= 0) {
          forbidden.add(grid[r - 1][c - 1]);
        }

        // Pick least-used photo index that isn't forbidden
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

  function renderHeart(galleryConfig) {
    clearTimeout(breatheTimer);
    heartGrid.innerHTML = '';
    heartGrid.classList.remove('breathing');

    const photos = (galleryConfig && galleryConfig.photos) || [];
    if (photos.length === 0) return;

    currentPhotos = photos.slice();
    const centerPhotoSrc = galleryConfig.centerPhoto || photos[0];
    const centerPhotoIndex = Math.max(0, currentPhotos.indexOf(centerPhotoSrc));

    const assignment = assignHeartPhotos(currentPhotos.length);
    const fragment = document.createDocumentFragment();

    // 1. Center 3x3 Featured Photo Tile (cols 4..6, rows 3..5 in 1-based CSS Grid)
    const centerBtn = document.createElement('button');
    centerBtn.type = 'button';
    centerBtn.className = 'heart-tile heart-center pop-in';
    centerBtn.setAttribute('role', 'listitem');
    centerBtn.setAttribute('aria-label', `Xem ảnh nổi bật 1/${currentPhotos.length}`);
    centerBtn.style.gridColumn = '4 / span 3';
    centerBtn.style.gridRow = '3 / span 3';
    centerBtn.style.setProperty('--delay', '80ms');

    const centerImg = document.createElement('img');
    centerImg.src = currentPhotos[centerPhotoIndex];
    centerImg.alt = 'Ảnh kỷ niệm chính';
    centerImg.decoding = 'async';
    centerBtn.appendChild(centerImg);
    centerBtn.addEventListener('click', () => openLightbox(centerPhotoIndex));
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
        const delayMs = Math.round(140 + distFromCenter * 95 + (r + c) * 14);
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

    // Build Lightbox dots
    lbDots.innerHTML = '';
    currentPhotos.forEach((_, idx) => {
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'lb-dot';
      dot.setAttribute('aria-label', `Chuyển tới ảnh ${idx + 1}`);
      dot.addEventListener('click', () => showSlide(idx));
      lbDots.appendChild(dot);
    });

    // Enable subtle heartbeat glow after all tiles pop in
    breatheTimer = setTimeout(() => {
      heartGrid.classList.add('breathing');
    }, maxDelay + 650);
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
    }, 150);
  }

  function openLightbox(index) {
    if (!currentPhotos.length) return;
    if (window.noelAudio) window.noelAudio.playTap();
    isLightboxOpen = true;
    updateLightboxView(index, false);
    lightbox.classList.add('open');
    lightbox.setAttribute('aria-hidden', 'false');
  }

  function closeLightbox() {
    if (!isLightboxOpen) return;
    isLightboxOpen = false;
    lightbox.classList.remove('open');
    lightbox.setAttribute('aria-hidden', 'true');
  }

  function showSlide(index) {
    if (window.noelAudio) window.noelAudio.playTap();
    updateLightboxView(index, true);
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

  window.noelGallery = {
    renderHeart,
    openLightbox,
    closeLightbox,
    clear() {
      clearTimeout(breatheTimer);
      closeLightbox();
      heartGrid.innerHTML = '';
      heartGrid.classList.remove('breathing');
    }
  };
})();
