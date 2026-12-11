/* ==========================================================================
   BACKGROUND & FOREGROUND FX ENGINE:
   - Twinkling stars & gentle snowfall
   - Crisp hand-crafted falling Christmas visuals (Santa hat, candy cane,
     gifts, jingle bell, baubles, holly berries, crystal snowflakes, stars)
   - Lifelike 3D luminous fairy butterflies orbiting behind & in front of
     the Christmas tree with asymmetric wingbeats, gliding pauses & stardust
   ========================================================================== */

(function () {
  const bgCanvas = document.getElementById('bg-canvas');
  const bgCtx = bgCanvas.getContext('2d');
  const fxCanvas = document.getElementById('fx-canvas');
  const fxCtx = fxCanvas ? fxCanvas.getContext('2d') : bgCtx;

  let width = window.innerWidth;
  let height = window.innerHeight;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  let stars = [];
  let flakes = [];
  let fallingNoelItems = [];
  let butterflies = [];

  let stageMode = 'lock'; // 'lock' | 'scene' | 'letter' | 'gallery'
  let butterfliesTargetAlpha = 0;
  let butterfliesAlpha = 0;
  let fallingNoelEnabled = true;
  let fallingNoelCount = 26;
  let lastFrameMs = performance.now();

  const DEFAULT_PALETTES = [
    { primary: '#e0aaff', secondary: '#72efdd', accent: '#ffffff' },
    { primary: '#7ce7ff', secondary: '#a78bfa', accent: '#e0faff' },
    { primary: '#ffd28e', secondary: '#ff7eb6', accent: '#fff6d6' },
    { primary: '#ff9ec8', secondary: '#ffd6a5', accent: '#fff0f6' },
    { primary: '#8cffc1', secondary: '#56cfe1', accent: '#e8fff3' },
    { primary: '#c7b8ff', secondary: '#ff99c8', accent: '#f5f0ff' },
    { primary: '#ffbf69', secondary: '#ff5d8f', accent: '#fff3d1' },
    { primary: '#9bf6ff', secondary: '#caffbf', accent: '#ffffff' }
  ];

  let butterflyPalettes = DEFAULT_PALETTES.slice();

  // =========================================================================
  // 1. PRE-RENDERED CRISP CHRISTMAS VECTOR SPRITES (96x96 offscreen canvases)
  // =========================================================================
  function roundRectPath(g, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    g.beginPath();
    g.moveTo(x + rr, y);
    g.lineTo(x + w - rr, y);
    g.quadraticCurveTo(x + w, y, x + w, y + rr);
    g.lineTo(x + w, y + h - rr);
    g.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
    g.lineTo(x + rr, y + h);
    g.quadraticCurveTo(x, y + h, x, y + h - rr);
    g.lineTo(x, y + rr);
    g.quadraticCurveTo(x, y, x + rr, y);
    g.closePath();
  }

  function makeSpriteCanvas(drawFn) {
    const size = 96;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const g = c.getContext('2d');
    g.translate(size / 2, size / 2);
    drawFn(g);
    return c;
  }

  function buildNoelSprites() {
    const sprites = {};

    // A. Detailed 6-point Ice Crystal Snowflake
    sprites.snowflake = makeSpriteCanvas((g) => {
      g.strokeStyle = '#eaf7ff';
      g.shadowColor = 'rgba(140, 220, 255, 0.85)';
      g.shadowBlur = 10;
      g.lineCap = 'round';

      for (let i = 0; i < 6; i++) {
        g.save();
        g.rotate((i * Math.PI) / 3);
        g.lineWidth = 2.6;
        g.beginPath();
        g.moveTo(0, 0);
        g.lineTo(0, -32);
        g.stroke();

        // Twin crystal branches
        g.lineWidth = 1.9;
        for (const [dist, len] of [[-13, 8], [-22, 10], [-28, 5]]) {
          g.beginPath();
          g.moveTo(0, dist);
          g.lineTo(-len * 0.72, dist - len * 0.68);
          g.moveTo(0, dist);
          g.lineTo(len * 0.72, dist - len * 0.68);
          g.stroke();
        }
        g.restore();
      }

      // Inner crystal hexagon
      g.beginPath();
      g.fillStyle = '#ffffff';
      g.arc(0, 0, 4.2, 0, Math.PI * 2);
      g.fill();
    });

    // B. Plush Santa Hat (Mũ Ông Già Noel)
    sprites.santaHat = makeSpriteCanvas((g) => {
      g.shadowColor = 'rgba(255, 80, 100, 0.45)';
      g.shadowBlur = 8;

      // Red curved hat cone
      const redGrad = g.createLinearGradient(-20, -28, 22, 16);
      redGrad.addColorStop(0, '#ff5964');
      redGrad.addColorStop(0.55, '#d92638');
      redGrad.addColorStop(1, '#9b1526');
      g.fillStyle = redGrad;
      g.beginPath();
      g.moveTo(-24, 14);
      g.quadraticCurveTo(-12, -26, 12, -26);
      g.quadraticCurveTo(25, -24, 28, -8);
      g.quadraticCurveTo(18, -14, 12, -4);
      g.quadraticCurveTo(18, 5, 22, 14);
      g.closePath();
      g.fill();

      // Subtle cloth highlight
      g.strokeStyle = 'rgba(255, 210, 215, 0.4)';
      g.lineWidth = 2.2;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(-13, 6);
      g.quadraticCurveTo(-4, -14, 11, -18);
      g.stroke();

      // Fluffy white cuff trim
      g.shadowColor = 'rgba(210, 235, 255, 0.5)';
      g.fillStyle = '#f8fbff';
      roundRectPath(g, -27, 10, 52, 13, 7);
      g.fill();

      // Fluffy pom-pom ball at tip
      g.beginPath();
      g.fillStyle = '#ffffff';
      g.arc(28, -6, 7.5, 0, Math.PI * 2);
      g.fill();
    });

    // C. Classic Striped Candy Cane (Kẹo Gậy Noel)
    sprites.candyCane = makeSpriteCanvas((g) => {
      g.shadowColor = 'rgba(255, 110, 130, 0.45)';
      g.shadowBlur = 8;
      g.lineCap = 'round';
      g.lineJoin = 'round';

      const drawPath = () => {
        g.beginPath();
        g.moveTo(-6, 30);
        g.lineTo(-6, -12);
        g.arc(7, -12, 13, Math.PI, 0, false);
        g.lineTo(20, -6);
      };

      // White sugar base
      g.strokeStyle = '#fff9fb';
      g.lineWidth = 11.5;
      drawPath();
      g.stroke();

      // Red diagonal peppermint stripes
      g.strokeStyle = '#e63946';
      g.lineWidth = 11;
      g.setLineDash([7, 9]);
      drawPath();
      g.stroke();
      g.setLineDash([]);

      // Glossy sugar shine
      g.strokeStyle = 'rgba(255, 255, 255, 0.55)';
      g.lineWidth = 2.2;
      g.beginPath();
      g.moveTo(-8.5, 26);
      g.lineTo(-8.5, -12);
      g.stroke();
    });

    // D. Ruby Red Gift Box (Hộp Quà Đỏ)
    sprites.giftRed = makeSpriteCanvas((g) => {
      g.shadowColor = 'rgba(255, 200, 100, 0.4)';
      g.shadowBlur = 9;

      // Box body
      const boxGrad = g.createLinearGradient(-20, -10, 20, 24);
      boxGrad.addColorStop(0, '#ff4d6d');
      boxGrad.addColorStop(1, '#b5173c');
      g.fillStyle = boxGrad;
      roundRectPath(g, -20, -6, 40, 32, 5);
      g.fill();

      // Lid
      g.fillStyle = '#ff6b86';
      roundRectPath(g, -23, -14, 46, 10, 4);
      g.fill();

      // Golden ribbon cross
      g.fillStyle = '#ffd166';
      g.fillRect(-4, -14, 8, 40);
      g.fillRect(-20, 6, 40, 7);

      // Cute double bow on top
      g.strokeStyle = '#ffe082';
      g.lineWidth = 3.6;
      g.beginPath();
      g.ellipse(-8, -19, 8, 5, -0.35, 0, Math.PI * 2);
      g.ellipse(8, -19, 8, 5, 0.35, 0, Math.PI * 2);
      g.stroke();
      g.fillStyle = '#fff0b3';
      g.beginPath();
      g.arc(0, -16, 4, 0, Math.PI * 2);
      g.fill();
    });

    // E. Emerald Gift Box (Hộp Quà Xanh)
    sprites.giftGreen = makeSpriteCanvas((g) => {
      g.shadowColor = 'rgba(90, 240, 170, 0.4)';
      g.shadowBlur = 9;

      const boxGrad = g.createLinearGradient(-20, -10, 20, 24);
      boxGrad.addColorStop(0, '#2ec47b');
      boxGrad.addColorStop(1, '#157a4b');
      g.fillStyle = boxGrad;
      roundRectPath(g, -19, -6, 38, 31, 5);
      g.fill();

      g.fillStyle = '#43d991';
      roundRectPath(g, -22, -14, 44, 10, 4);
      g.fill();

      // Crimson-gold ribbon
      g.fillStyle = '#ff5d73';
      g.fillRect(-4, -14, 8, 39);
      g.fillRect(-19, 6, 38, 7);

      g.strokeStyle = '#ff7b8e';
      g.lineWidth = 3.5;
      g.beginPath();
      g.ellipse(-8, -19, 8, 5, -0.35, 0, Math.PI * 2);
      g.ellipse(8, -19, 8, 5, 0.35, 0, Math.PI * 2);
      g.stroke();
      g.fillStyle = '#ffd166';
      g.beginPath();
      g.arc(0, -16, 4, 0, Math.PI * 2);
      g.fill();
    });

    // F. Golden Jingle Bell (Chuông Vàng Noel)
    sprites.bell = makeSpriteCanvas((g) => {
      g.shadowColor = 'rgba(255, 215, 100, 0.6)';
      g.shadowBlur = 10;

      // Clapper
      g.fillStyle = '#d98a1c';
      g.beginPath();
      g.arc(0, 22, 6, 0, Math.PI * 2);
      g.fill();

      // Bell dome
      const bellGrad = g.createLinearGradient(-22, -22, 22, 20);
      bellGrad.addColorStop(0, '#fff3b0');
      bellGrad.addColorStop(0.45, '#ffd166');
      bellGrad.addColorStop(1, '#c97b18');
      g.fillStyle = bellGrad;
      g.beginPath();
      g.moveTo(0, -24);
      g.bezierCurveTo(18, -24, 18, 2, 26, 15);
      g.quadraticCurveTo(0, 23, -26, 15);
      g.bezierCurveTo(-18, 2, -18, -24, 0, -24);
      g.closePath();
      g.fill();

      // Specular gleam
      g.strokeStyle = 'rgba(255, 255, 255, 0.72)';
      g.lineWidth = 3;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(-10, -13);
      g.quadraticCurveTo(-13, 0, -17, 10);
      g.stroke();

      // Red festive bow on crown
      g.fillStyle = '#e63946';
      g.beginPath();
      g.ellipse(-9, -23, 8, 4.5, -0.3, 0, Math.PI * 2);
      g.ellipse(9, -23, 8, 4.5, 0.3, 0, Math.PI * 2);
      g.fill();
      g.beginPath();
      g.arc(0, -22, 4.2, 0, Math.PI * 2);
      g.fill();
    });

    // G. Glossy Christmas Bauble Ornament (Quả Châu Noel)
    sprites.ornament = makeSpriteCanvas((g) => {
      g.shadowColor = 'rgba(255, 90, 140, 0.55)';
      g.shadowBlur = 10;

      // Metal hanging ring & cap
      g.strokeStyle = '#ffd166';
      g.lineWidth = 2.4;
      g.beginPath();
      g.arc(0, -27, 4.5, 0, Math.PI * 2);
      g.stroke();
      g.fillStyle = '#f4b942';
      roundRectPath(g, -7, -23, 14, 7, 2);
      g.fill();

      // Glossy ruby sphere
      const rad = g.createRadialGradient(-8, -6, 3, 0, 4, 24);
      rad.addColorStop(0, '#ff9eb5');
      rad.addColorStop(0.35, '#ef233c');
      rad.addColorStop(1, '#78001c');
      g.fillStyle = rad;
      g.beginPath();
      g.arc(0, 4, 21, 0, Math.PI * 2);
      g.fill();

      // Golden zig-zag / wave stripe across middle
      g.strokeStyle = 'rgba(255, 224, 130, 0.85)';
      g.lineWidth = 2.4;
      g.beginPath();
      g.moveTo(-19, 5);
      g.quadraticCurveTo(-9, -2, 0, 5);
      g.quadraticCurveTo(9, 12, 19, 5);
      g.stroke();

      // Crisp specular highlight
      g.fillStyle = 'rgba(255, 255, 255, 0.65)';
      g.beginPath();
      g.ellipse(-8, -5, 4.5, 7, -0.5, 0, Math.PI * 2);
      g.fill();
    });

    // H. Holly Leaves & Red Berries (Lá Nhựa Ruồi & Quả Đỏ)
    sprites.holly = makeSpriteCanvas((g) => {
      g.shadowColor = 'rgba(60, 220, 130, 0.4)';
      g.shadowBlur = 8;

      const drawLeaf = (angle) => {
        g.save();
        g.rotate(angle);
        const lg = g.createLinearGradient(0, 0, 30, 0);
        lg.addColorStop(0, '#198754');
        lg.addColorStop(1, '#2ecc71');
        g.fillStyle = lg;
        g.beginPath();
        g.moveTo(0, 0);
        g.quadraticCurveTo(10, -16, 22, -10);
        g.quadraticCurveTo(18, -3, 30, 0);
        g.quadraticCurveTo(18, 3, 22, 10);
        g.quadraticCurveTo(10, 16, 0, 0);
        g.closePath();
        g.fill();

        g.strokeStyle = 'rgba(180, 255, 210, 0.55)';
        g.lineWidth = 1.4;
        g.beginPath();
        g.moveTo(2, 0);
        g.lineTo(24, 0);
        g.stroke();
        g.restore();
      };

      drawLeaf(-2.55);
      drawLeaf(-0.55);

      // 3 glossy crimson berries
      const berries = [
        { x: 0, y: 2 },
        { x: -7, y: 9 },
        { x: 7, y: 9 }
      ];
      berries.forEach((b) => {
        g.fillStyle = '#e63946';
        g.beginPath();
        g.arc(b.x, b.y, 6, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = 'rgba(255, 255, 255, 0.72)';
        g.beginPath();
        g.arc(b.x - 2, b.y - 2, 1.8, 0, Math.PI * 2);
        g.fill();
      });
    });

    // I. Glowing Golden Christmas Star (Ngôi Sao Giáng Sinh)
    sprites.star = makeSpriteCanvas((g) => {
      g.shadowColor = 'rgba(255, 220, 110, 0.85)';
      g.shadowBlur = 12;

      const sg = g.createRadialGradient(0, 0, 3, 0, 0, 26);
      sg.addColorStop(0, '#ffffff');
      sg.addColorStop(0.42, '#ffe58f');
      sg.addColorStop(1, '#f59f00');
      g.fillStyle = sg;

      g.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const r = i % 2 === 0 ? 25 : 10.5;
        const x = Math.cos(a) * r;
        const y = Math.sin(a) * r;
        if (i === 0) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
      g.closePath();
      g.fill();
    });

    return sprites;
  }

  const NOEL_SPRITES = buildNoelSprites();
  const SPRITE_POOL = [
    'snowflake', 'snowflake', 'snowflake',
    'santaHat', 'candyCane', 'giftRed', 'giftGreen',
    'bell', 'ornament', 'holly', 'star', 'star'
  ];

  // =========================================================================
  // 2. CANVAS RESIZE & INIT
  // =========================================================================
  function getTreeCenterMetrics() {
    const groundOffset = Math.max(68, Math.min(height * 0.11, 108));
    const usableH = height - groundOffset;
    const treeHeight = Math.min(usableH * 0.72, 470);
    const treeWidth = Math.min(width * 0.62, treeHeight * 0.72);
    const centerX = width * 0.5;
    const baseY = height - groundOffset + 8;
    const topY = baseY - treeHeight;
    return { centerX, topY, baseY, treeHeight, treeWidth };
  }

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);

    [bgCanvas, fxCanvas].forEach((c) => {
      if (!c) return;
      c.width = Math.floor(width * dpr);
      c.height = Math.floor(height * dpr);
      c.style.width = width + 'px';
      c.style.height = height + 'px';
    });
    bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (fxCtx !== bgCtx) fxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    initStars();
    initSnow();
    initFallingNoel(fallingNoelCount);
    if (butterflies.length === 0) {
      initButterflies(8);
    }
  }

  function initStars() {
    const count = Math.min(140, Math.max(60, Math.floor((width * height) / 11000)));
    stars = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height * 0.86,
      r: 0.5 + Math.random() * 1.4,
      baseAlpha: 0.22 + Math.random() * 0.58,
      speed: 0.6 + Math.random() * 1.8,
      phase: Math.random() * Math.PI * 2
    }));
  }

  function initSnow() {
    const count = Math.min(165, Math.max(70, Math.floor((width * height) / 8800)));
    flakes = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 0.8 + Math.random() * 2.4,
      vy: 0.35 + Math.random() * 1.0,
      vx: -0.22 + Math.random() * 0.44,
      swayAmp: 0.25 + Math.random() * 0.7,
      swayFreq: 0.4 + Math.random() * 1.1,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.35 + Math.random() * 0.58
    }));
  }

  function createFallingNoelItem(spawnAtTop = false) {
    const type = SPRITE_POOL[Math.floor(Math.random() * SPRITE_POOL.length)];
    const isFront = Math.random() < 0.38;
    const baseSize = type === 'snowflake'
      ? (isFront ? 22 + Math.random() * 12 : 14 + Math.random() * 10)
      : (isFront ? 26 + Math.random() * 12 : 18 + Math.random() * 10);

    return {
      type,
      layer: isFront ? 'front' : 'back',
      x: Math.random() * width,
      y: spawnAtTop ? -baseSize - Math.random() * 90 : Math.random() * height,
      size: baseSize,
      vy: isFront ? 0.65 + Math.random() * 0.72 : 0.42 + Math.random() * 0.52,
      driftX: (Math.random() - 0.5) * 0.32,
      swayAmp: 0.45 + Math.random() * 0.95,
      swayFreq: 0.5 + Math.random() * 0.9,
      phase: Math.random() * Math.PI * 2,
      rot: (Math.random() - 0.5) * 0.6,
      rotSpeed: type === 'snowflake' || type === 'star'
        ? (Math.random() < 0.5 ? -1 : 1) * (0.28 + Math.random() * 0.45)
        : 0,
      swingAmp: 0.22 + Math.random() * 0.28,
      baseAlpha: isFront ? 0.78 + Math.random() * 0.18 : 0.46 + Math.random() * 0.26
    };
  }

  function initFallingNoel(count) {
    const responsiveCount = width < 600 ? Math.max(14, Math.round(count * 0.65)) : count;
    fallingNoelItems = Array.from({ length: responsiveCount }, () => createFallingNoelItem(false));
  }

  // =========================================================================
  // 3. LIFELIKE 3D LUMINOUS BUTTERFLIES ORBITING THE CHRISTMAS TREE
  // =========================================================================
  function createButterfly(index, total) {
    const palette = butterflyPalettes[index % butterflyPalettes.length];
    const angle = (index / Math.max(1, total)) * Math.PI * 2 + Math.random() * 0.6;
    const tierNorm = 0.12 + (index / Math.max(1, total)) * 0.72; // height along tree
    const dir = index % 2 === 0 ? 1 : -1;

    const metrics = getTreeCenterMetrics();
    const startX = metrics.centerX + Math.cos(angle) * (metrics.treeWidth * 0.65);
    const startY = metrics.topY + metrics.treeHeight * tierNorm;

    return {
      palette,
      index,
      total,
      x: startX,
      y: startY,
      z: Math.sin(angle), // -1 (behind tree) to +1 (in front of tree)
      vx: 0,
      vy: 0,
      heading: dir > 0 ? 0 : Math.PI,
      orbitAngle: angle,
      orbitSpeed: dir * (0.26 + Math.random() * 0.22),
      orbitRadiusScale: 0.58 + Math.random() * 0.36,
      tierNorm,
      verticalWaveAmp: 16 + Math.random() * 26,
      verticalWaveFreq: 0.75 + Math.random() * 0.7,
      phase: Math.random() * Math.PI * 2,
      size: 19 + Math.random() * 9,

      // Realistic asymmetric wingbeat & natural glide state
      flapCycle: Math.random(),
      flapFreq: 2.6 + Math.random() * 1.15, // realistic ~2.6 - 3.7 beats/sec
      glideTimer: 2 + Math.random() * 3.5,
      isGliding: false,
      glideRemaining: 0,
      wingAngle: 0.4,
      liftOffset: 0,
      trail: []
    };
  }

  function initButterflies(count) {
    butterflies = Array.from({ length: count }, (_, i) => createButterfly(i, count));
  }

  // Compute target 3D position depending on active stage
  function getButterflyTarget(b, time) {
    const m = getTreeCenterMetrics();

    if (stageMode === 'scene') {
      // Spiral 3D orbit tightly & gracefully around the conical Christmas tree!
      const tier = Math.max(0.08, Math.min(0.88, b.tierNorm + Math.sin(time * 0.35 + b.phase) * 0.1));
      const treeRadiusAtTier = (m.treeWidth * 0.5) * (0.32 + tier * 0.85);
      const rx = treeRadiusAtTier + 28 + b.orbitRadiusScale * 68;
      const depthTiltY = 18 + tier * 14;

      const x = m.centerX + Math.cos(b.orbitAngle) * rx;
      const z = Math.sin(b.orbitAngle);
      const y =
        m.topY +
        tier * m.treeHeight +
        z * depthTiltY +
        Math.sin(time * b.verticalWaveFreq + b.phase) * b.verticalWaveAmp;

      return { x, y, z };
    }

    if (stageMode === 'gallery') {
      // Frame the Heart Photo Collage gracefully
      const heartRadiusX = Math.min(width * 0.42, 340);
      const heartRadiusY = Math.min(height * 0.34, 250);
      const x = width * 0.5 + Math.cos(b.orbitAngle) * (heartRadiusX * (0.88 + b.orbitRadiusScale * 0.25));
      const z = Math.sin(b.orbitAngle);
      const y = height * 0.46 + Math.sin(b.orbitAngle * 1.2 + b.phase) * heartRadiusY * 0.78;
      return { x, y, z };
    }

    // Letter or fallback: gentle wide outer float
    const outerRx = Math.min(width * 0.44, 380);
    const x = width * 0.5 + Math.cos(b.orbitAngle) * outerRx;
    const z = Math.sin(b.orbitAngle);
    const y = height * (0.2 + b.tierNorm * 0.56) + Math.sin(time * 0.9 + b.phase) * 24;
    return { x, y, z };
  }

  function updateButterfly(b, dt, time, alpha) {
    // Advance 3D orbit
    b.orbitAngle += b.orbitSpeed * dt;
    const target = getButterflyTarget(b, time);

    // Smooth steering physics (organic inertia, never snappy)
    const steer = Math.min(1, dt * 2.6);
    const desiredVx = (target.x - b.x) * 1.65;
    const desiredVy = (target.y - b.y) * 1.65;
    b.vx += (desiredVx - b.vx) * steer;
    b.vy += (desiredVy - b.vy) * steer;
    b.z += (target.z - b.z) * Math.min(1, dt * 3.0);

    // Realistic asymmetric wingbeat + periodic natural gliding pauses
    if (b.isGliding) {
      b.glideRemaining -= dt;
      // Hold wings wide open with tiny subtle air tremble
      const glideTarget = 0.28 + Math.sin(time * 9 + b.phase) * 0.05;
      b.wingAngle += (glideTarget - b.wingAngle) * Math.min(1, dt * 8);
      b.liftOffset *= 0.92;
      if (b.glideRemaining <= 0) {
        b.isGliding = false;
        b.glideTimer = 2.4 + Math.random() * 4.2;
      }
    } else {
      b.glideTimer -= dt;
      b.flapCycle = (b.flapCycle + b.flapFreq * dt) % 1;

      // Real butterflies beat faster on downstroke (0..0.38), smoother on upstroke (0.38..1)
      let beat;
      if (b.flapCycle < 0.38) {
        const p = b.flapCycle / 0.38;
        beat = 1 - Math.pow(1 - p, 2); // brisk downstroke open -> closed
      } else {
        const p = (b.flapCycle - 0.38) / 0.62;
        beat = 0.5 * (1 + Math.cos(p * Math.PI)); // graceful recovery upstroke
      }

      // wingAngle: 0.12 (wide open) -> 1.38 rad (nearly closed overhead)
      b.wingAngle = 0.12 + beat * 1.24;
      // Authentic vertical lift bob on each downstroke!
      b.liftOffset = -Math.sin(b.flapCycle * Math.PI * 2) * 3.4;

      if (b.glideTimer <= 0 && b.flapCycle > 0.72 && b.flapCycle < 0.88) {
        b.isGliding = true;
        b.glideRemaining = 0.55 + Math.random() * 0.75;
      }
    }

    b.x += b.vx * dt;
    b.y += b.vy * dt;

    // Smoothly align butterfly heading with flight direction (head forward!)
    const speed = Math.hypot(b.vx, b.vy);
    if (speed > 2) {
      // Visual body axis points along +Y = down, -Y = up (head at -Y), so +PI/2 aligns head with velocity
      const desiredHeading = Math.atan2(b.vy, b.vx) + Math.PI / 2;
      let diff = desiredHeading - b.heading;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      b.heading += diff * Math.min(1, dt * 4.2);
    }

    // Emit twinkling fairy-dust sparkles from wingtips
    if (alpha > 0.08 && Math.random() < (b.isGliding ? 0.22 : 0.45)) {
      const spread = b.size * 0.65;
      b.trail.push({
        x: b.x + (Math.random() - 0.5) * spread,
        y: b.y + b.liftOffset + (Math.random() - 0.5) * spread,
        vx: (Math.random() - 0.5) * 8,
        vy: 8 + Math.random() * 14,
        life: 1,
        decay: 0.75 + Math.random() * 0.55,
        r: 1.0 + Math.random() * 1.5,
        isStar: Math.random() < 0.35,
        color: Math.random() < 0.5 ? b.palette.primary : b.palette.secondary
      });
    }

    for (let i = b.trail.length - 1; i >= 0; i--) {
      const p = b.trail[i];
      p.life -= p.decay * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.life <= 0) b.trail.splice(i, 1);
    }
  }

  // Draw one symmetrical side of an ornate iridescent butterfly wing (dir = -1 or +1)
  function drawWingHalf(ctx, dir, size, scaleX, pal, alpha, shimmer) {
    ctx.save();
    ctx.scale(dir * Math.max(0.08, scaleX), 1);

    // 1. Upper Forewing Path (graceful Morpho / Swallowtail curve)
    const forewing = new Path2D();
    forewing.moveTo(0, -size * 0.14);
    forewing.bezierCurveTo(
      size * 0.42, -size * 0.92,
      size * 1.32, -size * 0.98,
      size * 1.24, -size * 0.24
    );
    forewing.bezierCurveTo(
      size * 1.18, size * 0.12,
      size * 0.62, size * 0.2,
      0, size * 0.1
    );
    forewing.closePath();

    // 2. Lower Hindwing Path (delicate scalloped teardrop)
    const hindwing = new Path2D();
    hindwing.moveTo(0, size * 0.06);
    hindwing.bezierCurveTo(
      size * 0.65, size * 0.04,
      size * 0.96, size * 0.58,
      size * 0.54, size * 0.88
    );
    hindwing.bezierCurveTo(
      size * 0.24, size * 1.02,
      size * 0.06, size * 0.68,
      0, size * 0.32
    );
    hindwing.closePath();

    // Iridescent translucent membrane fill
    const grad = ctx.createRadialGradient(
      size * 0.15, -size * 0.05, size * 0.05,
      size * 0.55, 0, size * 1.25
    );
    grad.addColorStop(0, pal.accent);
    grad.addColorStop(0.32, pal.primary);
    grad.addColorStop(0.82, pal.secondary);
    grad.addColorStop(1, pal.primary);

    ctx.globalAlpha = alpha * (0.44 + shimmer * 0.16);
    ctx.fillStyle = grad;
    ctx.fill(hindwing);
    ctx.fill(forewing);

    // Luminous neon-fairy outline
    ctx.globalAlpha = alpha * 0.92;
    ctx.strokeStyle = pal.accent;
    ctx.lineWidth = 1.25;
    ctx.stroke(hindwing);
    ctx.stroke(forewing);

    // Delicate glowing wing veins
    ctx.globalAlpha = alpha * 0.55;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 0.75;
    ctx.beginPath();
    ctx.moveTo(size * 0.04, -size * 0.08);
    ctx.quadraticCurveTo(size * 0.52, -size * 0.5, size * 1.02, -size * 0.56);
    ctx.moveTo(size * 0.04, -size * 0.02);
    ctx.quadraticCurveTo(size * 0.56, -size * 0.22, size * 1.12, -size * 0.22);
    ctx.moveTo(size * 0.04, size * 0.04);
    ctx.quadraticCurveTo(size * 0.45, size * 0.04, size * 0.88, size * 0.06);
    ctx.moveTo(size * 0.04, size * 0.12);
    ctx.quadraticCurveTo(size * 0.38, size * 0.36, size * 0.56, size * 0.72);
    ctx.stroke();

    // Iridescent jewel eyespots & stardust edge beads (magical fairy look!)
    ctx.fillStyle = '#ffffff';
    ctx.globalAlpha = alpha * (0.72 + shimmer * 0.25);
    const beads = [
      [0.98, -0.58, 1.5],
      [1.12, -0.36, 1.35],
      [1.06, -0.1, 1.2],
      [0.74, 0.42, 1.25],
      [0.54, 0.74, 1.35],
      [0.64, -0.34, 1.9], // forewing pearl spot
      [0.4, 0.44, 1.4]    // hindwing pearl spot
    ];
    for (let i = 0; i < beads.length; i++) {
      const [bx, by, br] = beads[i];
      ctx.beginPath();
      ctx.arc(size * bx, size * by, br, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  function drawButterfly(ctx, b, time, globalAlpha) {
    // Depth factor from z (-1 behind tree -> +1 in front of tree)
    const depthNorm = (b.z + 1) * 0.5; // 0..1
    const depthScale = 0.72 + depthNorm * 0.44;
    const alpha = globalAlpha * (0.58 + depthNorm * 0.42);
    if (alpha <= 0.01) return;

    // 1. Render sparkling fairy-dust trail
    for (let i = 0; i < b.trail.length; i++) {
      const p = b.trail[i];
      const pa = p.life * alpha * 0.78;
      if (pa <= 0.01) continue;
      ctx.save();
      ctx.globalAlpha = pa;
      ctx.fillStyle = p.isStar ? '#ffffff' : p.color;
      if (p.isStar) {
        // Tiny 4-point twinkle sparkle
        const s = p.r * 1.9 * depthScale;
        ctx.translate(p.x, p.y);
        ctx.beginPath();
        ctx.moveTo(0, -s);
        ctx.lineTo(s * 0.26, -s * 0.26);
        ctx.lineTo(s, 0);
        ctx.lineTo(s * 0.26, s * 0.26);
        ctx.lineTo(0, s);
        ctx.lineTo(-s * 0.26, s * 0.26);
        ctx.lineTo(-s, 0);
        ctx.lineTo(-s * 0.26, -s * 0.26);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * depthScale, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 2. Render butterfly body + 3D perspective wings
    const size = b.size * depthScale;
    const bank = Math.max(-0.32, Math.min(0.32, b.vx * 0.0025));
    const leftScaleX = Math.cos(Math.max(0.05, Math.min(1.45, b.wingAngle - bank)));
    const rightScaleX = Math.cos(Math.max(0.05, Math.min(1.45, b.wingAngle + bank)));
    const shimmer = 0.5 + 0.5 * Math.sin(time * 5.2 + b.phase + b.wingAngle * 2);

    ctx.save();
    ctx.translate(b.x, b.y + b.liftOffset);
    ctx.rotate(b.heading);
    ctx.shadowColor = b.palette.primary;
    ctx.shadowBlur = 14 * depthScale;

    // Soft ambient fairy halo behind butterfly
    const halo = ctx.createRadialGradient(0, 0, 1, 0, 0, size * 1.35);
    halo.addColorStop(0, `rgba(255, 255, 255, ${0.22 * alpha})`);
    halo.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, size * 1.35, 0, Math.PI * 2);
    ctx.fill();

    // Left & Right 3D foreshortened iridescent wings
    drawWingHalf(ctx, -1, size, leftScaleX, b.palette, alpha, shimmer);
    drawWingHalf(ctx, 1, size, rightScaleX, b.palette, alpha, shimmer);

    // Tapered luminous body (head + thorax + abdomen)
    ctx.globalAlpha = alpha * 0.96;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(0, -size * 0.24, size * 0.075, size * 0.085, 0, 0, Math.PI * 2); // head
    ctx.ellipse(0, 0.02 * size, size * 0.072, size * 0.22, 0, 0, Math.PI * 2);   // thorax
    ctx.ellipse(0, size * 0.34, size * 0.048, size * 0.24, 0, 0, Math.PI * 2);   // abdomen
    ctx.fill();

    // Graceful curved antennae with tiny glowing tips
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 0.95;
    ctx.lineCap = 'round';
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(dir * size * 0.03, -size * 0.3);
      ctx.quadraticCurveTo(dir * size * 0.14, -size * 0.56, dir * size * 0.26, -size * 0.62);
      ctx.stroke();

      ctx.beginPath();
      ctx.fillStyle = b.palette.accent;
      ctx.arc(dir * size * 0.26, -size * 0.62, 1.35 * depthScale, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  // =========================================================================
  // 4. FALLING NOEL ITEMS RENDERER (Back & Front Depth Layers)
  // =========================================================================
  function updateAndDrawFallingNoel(layer, ctx, time, dt) {
    if (!fallingNoelEnabled) return;

    // Keep the letter & photo center extra clean while keeping festive edges alive
    const readingSoftener = stageMode === 'letter' ? 0.45 : stageMode === 'gallery' ? 0.65 : 1;

    for (let i = 0; i < fallingNoelItems.length; i++) {
      const item = fallingNoelItems[i];
      if (item.layer !== layer) continue;

      item.y += item.vy * (dt * 60);
      const sway = Math.sin(time * item.swayFreq + item.phase);
      item.x += (item.driftX + sway * item.swayAmp) * (dt * 60);

      if (item.rotSpeed !== 0) {
        item.rot += item.rotSpeed * dt;
      }

      if (item.y > height + item.size * 1.4) {
        Object.assign(item, createFallingNoelItem(true));
        item.layer = layer;
      }
      if (item.x > width + item.size * 1.5) item.x = -item.size;
      if (item.x < -item.size * 1.5) item.x = width + item.size;

      const sprite = NOEL_SPRITES[item.type];
      if (!sprite) continue;

      let alpha = item.baseAlpha * (layer === 'front' ? readingSoftener : 0.92);
      // Softly dim items passing directly over the center reading card during letter stage
      if (stageMode === 'letter' && layer === 'front') {
        const distCenterX = Math.abs(item.x - width * 0.5);
        const distCenterY = Math.abs(item.y - height * 0.48);
        if (distCenterX < 260 && distCenterY < 160) {
          alpha *= 0.35;
        }
      }

      const angle = item.rotSpeed !== 0 ? item.rot : sway * item.swingAmp;

      ctx.save();
      ctx.translate(item.x, item.y);
      ctx.rotate(angle);
      ctx.globalAlpha = alpha;
      ctx.drawImage(sprite, -item.size * 0.5, -item.size * 0.5, item.size, item.size);
      ctx.restore();
    }
  }

  // =========================================================================
  // 5. MAIN ANIMATION LOOP (60fps)
  // =========================================================================
  function render(nowMs) {
    const dt = Math.min(0.05, Math.max(0.001, (nowMs - lastFrameMs) * 0.001));
    lastFrameMs = nowMs;
    const time = nowMs * 0.001;

    bgCtx.clearRect(0, 0, width, height);
    if (fxCtx !== bgCtx) {
      fxCtx.clearRect(0, 0, width, height);
    }

    // A. Twinkling night stars (background)
    for (let i = 0; i < stars.length; i++) {
      const s = stars[i];
      const twinkle = 0.45 + 0.55 * Math.sin(time * s.speed + s.phase);
      bgCtx.beginPath();
      bgCtx.fillStyle = '#e8f3ff';
      bgCtx.globalAlpha = s.baseAlpha * twinkle;
      bgCtx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      bgCtx.fill();
    }

    // B. Fine falling snow dots (background)
    bgCtx.fillStyle = '#ffffff';
    for (let i = 0; i < flakes.length; i++) {
      const f = flakes[i];
      f.y += f.vy * (dt * 60);
      f.x += (f.vx + Math.sin(time * f.swayFreq + f.phase) * f.swayAmp) * (dt * 60);

      if (f.y > height + 8) {
        f.y = -8;
        f.x = Math.random() * width;
      }
      if (f.x > width + 8) f.x = -8;
      if (f.x < -8) f.x = width + 8;

      bgCtx.beginPath();
      bgCtx.globalAlpha = f.alpha;
      bgCtx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      bgCtx.fill();
    }

    // C. Background-depth falling Noel items (behind Christmas tree)
    updateAndDrawFallingNoel('back', bgCtx, time, dt);

    // D. Update & depth-sort 3D butterflies across back (behind tree) and front (in front of tree)
    butterfliesAlpha += (butterfliesTargetAlpha - butterfliesAlpha) * Math.min(1, dt * 3.2);
    if (butterfliesAlpha > 0.01) {
      for (let i = 0; i < butterflies.length; i++) {
        updateButterfly(butterflies[i], dt, time, butterfliesAlpha);
      }
      // Sort back-to-front by z so overlapping butterflies render naturally
      const sorted = butterflies.slice().sort((a, b) => a.z - b.z);
      for (let i = 0; i < sorted.length; i++) {
        const b = sorted[i];
        const targetCtx = b.z >= 0 ? fxCtx : bgCtx;
        drawButterfly(targetCtx, b, time, butterfliesAlpha);
      }
    }

    // E. Foreground-depth crisp falling Noel items (subtle parallax in front)
    updateAndDrawFallingNoel('front', fxCtx, time, dt);

    bgCtx.globalAlpha = 1;
    if (fxCtx !== bgCtx) fxCtx.globalAlpha = 1;
    requestAnimationFrame(render);
  }

  window.addEventListener('resize', resize);
  resize();
  requestAnimationFrame(render);

  window.noelBackground = {
    configureButterflies(cfg) {
      if (!cfg || !cfg.enabled) {
        this.setButterfliesAlpha(0);
        return;
      }
      if (Array.isArray(cfg.palettes) && cfg.palettes.length) {
        butterflyPalettes = cfg.palettes;
      } else if (Array.isArray(cfg.colors) && cfg.colors.length) {
        butterflyPalettes = cfg.colors.map((c) => ({ primary: c, secondary: '#ffffff', accent: '#ffffff' }));
      } else {
        butterflyPalettes = DEFAULT_PALETTES.slice();
      }
      initButterflies(cfg.count || 8);
    },
    configureFallingNoel(cfg) {
      if (!cfg) {
        fallingNoelEnabled = true;
        return;
      }
      fallingNoelEnabled = cfg.enabled !== false;
      if (typeof cfg.count === 'number' && cfg.count !== fallingNoelCount) {
        fallingNoelCount = cfg.count;
        initFallingNoel(fallingNoelCount);
      }
    },
    setStageMode(mode) {
      stageMode = mode || 'lock';
    },
    setButterfliesAlpha(alpha) {
      butterfliesTargetAlpha = Math.max(0, Math.min(1, alpha));
    }
  };
})();
