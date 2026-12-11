/* ==========================================================================
   SCENE MODULE: PARTICLE CHRISTMAS TREE
   Hàng nghìn hạt ánh sáng hội tụ thành cây thông Noel rực rỡ + ngôi sao đỉnh,
   chạm vào cây thông để cây bung tan thành bụi sao!
   Đăng ký trong window.NOEL_SCENES để dễ mở rộng thêm các scene mới về sau.
   ========================================================================== */

(function () {
  window.NOEL_SCENES = window.NOEL_SCENES || {};

  const canvas = document.getElementById('scene-canvas');
  const ctx = canvas.getContext('2d');

  let width = window.innerWidth;
  let height = window.innerHeight;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  let rafId = null;
  let state = 'stopped'; // 'stopped' | 'forming' | 'idle' | 'dissolving'
  let stateStartMs = 0;
  let particles = [];
  let shockwaves = [];
  let treeGeom = null;
  let onFormedCallback = null;
  let onDissolvedCallback = null;

  const FOLIAGE_COLORS = ['#18824b', '#1fa65c', '#29c46e', '#56de8f', '#146b3e', '#86f2b3'];
  const ORNAMENT_COLORS = ['#ffd166', '#ff5d73', '#66d9ff', '#ff9ecd', '#ffffff', '#ffae42'];
  const GIFT_PALETTES = [
    { box: '#e63946', ribbon: '#ffd166' },
    { box: '#2a9d8f', ribbon: '#fff3b0' },
    { box: '#f4a261', ribbon: '#ffffff' },
    { box: '#a855f7', ribbon: '#fde047' }
  ];

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    if (state === 'forming' || state === 'idle') {
      buildTreeParticles(state === 'idle');
    }
  }

  function computeTreeGeometry() {
    const groundOffset = Math.max(68, Math.min(height * 0.11, 108));
    const usableH = height - groundOffset;
    const treeHeight = Math.min(usableH * 0.88, 760);
    const treeWidth = Math.min(width * 0.78, treeHeight * 0.76);
    const centerX = width * 0.5;
    const baseY = height - groundOffset + 12;
    const topY = baseY - treeHeight;
    return { centerX, topY, baseY, treeHeight, treeWidth };
  }

  function buildTreeParticles(instant = false) {
    treeGeom = computeTreeGeometry();
    const { centerX, topY, baseY, treeHeight, treeWidth } = treeGeom;
    const sizeScale = Math.max(0.88, Math.min(1.42, treeHeight / 480));
    const list = [];

    // 1. Lush Pine Foliage Particles (tiered conical silhouette)
    const foliageCount = width < 600 ? 1350 : 2200;
    for (let i = 0; i < foliageCount; i++) {
      // Bias slightly toward wider lower layers for even visual density
      const u = Math.pow(Math.random(), 0.7);
      const y = topY + 24 * sizeScale + u * (treeHeight - 48 * sizeScale);

      // Subtle scalloped pine bough tiers
      const tierWave = 1 + 0.14 * Math.sin(u * Math.PI * 10);
      const maxRadius = (treeWidth * 0.5) * u * tierWave;

      // 3D cylinder-like horizontal spread (cosine distribution)
      const angle = Math.random() * Math.PI * 2;
      const radial = Math.pow(Math.random(), 0.54);
      const tx = centerX + Math.cos(angle) * maxRadius * radial;
      const ty = y + Math.sin(angle) * maxRadius * 0.085;

      const isSnowTip = Math.random() < 0.14 && radial > 0.72;
      const color = isSnowTip
        ? '#e8f7ff'
        : FOLIAGE_COLORS[Math.floor(Math.random() * FOLIAGE_COLORS.length)];
      const baseR = isSnowTip ? 1.6 + Math.random() * 1.6 : 1.25 + Math.random() * 2.15;

      list.push(makeParticle(tx, ty, color, baseR * sizeScale, 'foliage', instant));
    }

    // 2. Spiraling Golden Garland & Twinkling Ornaments
    const garlandCount = width < 600 ? 210 : 340;
    for (let i = 0; i < garlandCount; i++) {
      const u = i / garlandCount;
      const y = topY + 30 * sizeScale + u * (treeHeight - 62 * sizeScale);
      const turns = 6.2;
      const theta = u * Math.PI * 2 * turns;
      const radius = (treeWidth * 0.51) * u;
      const tx = centerX + Math.cos(theta) * radius;
      const ty = y + Math.sin(theta) * 11 * sizeScale;
      const isFront = Math.sin(theta) > -0.35;
      if (!isFront && Math.random() < 0.55) continue;

      const isGold = i % 3 !== 0;
      const color = isGold ? '#ffe082' : ORNAMENT_COLORS[i % ORNAMENT_COLORS.length];
      const baseR = isGold ? 1.85 + Math.random() * 1.3 : 2.5 + Math.random() * 1.5;
      list.push(makeParticle(tx, ty, color, baseR * sizeScale, 'light', instant));
    }

    // 3. Random Glowing Ornaments across the tree
    const ornamentCount = width < 600 ? 75 : 130;
    for (let i = 0; i < ornamentCount; i++) {
      const u = 0.1 + Math.random() * 0.84;
      const y = topY + 24 * sizeScale + u * (treeHeight - 50 * sizeScale);
      const maxR = (treeWidth * 0.46) * u;
      const tx = centerX + (Math.random() * 2 - 1) * maxR;
      const color = ORNAMENT_COLORS[Math.floor(Math.random() * ORNAMENT_COLORS.length)];
      list.push(makeParticle(tx, y, color, (2.6 + Math.random() * 2.0) * sizeScale, 'ornament', instant));
    }

    // 4. Tree Trunk Particles
    const trunkW = Math.max(24, treeWidth * 0.1);
    const trunkH = Math.max(30, treeHeight * 0.06);
    for (let i = 0; i < 72; i++) {
      const tx = centerX + (Math.random() - 0.5) * trunkW;
      const ty = baseY - trunkH + Math.random() * trunkH;
      list.push(makeParticle(tx, ty, '#7c4d2b', (1.7 + Math.random() * 1.3) * sizeScale, 'trunk', instant));
    }

    // 5. Festive Gift Boxes at the Tree Base
    const giftOffsets = [-0.32, -0.21, -0.11, 0.11, 0.21, 0.31];
    giftOffsets.forEach((off, idx) => {
      const pal = GIFT_PALETTES[idx % GIFT_PALETTES.length];
      const gx = centerX + treeWidth * off;
      const gw = (20 + (idx % 3) * 6) * sizeScale;
      const gh = (16 + ((idx + 1) % 2) * 6) * sizeScale;
      const gy = baseY - gh * 0.5 - 2;
      for (let j = 0; j < 34; j++) {
        const px = gx + (Math.random() - 0.5) * gw;
        const py = gy + (Math.random() - 0.5) * gh;
        const isRibbon = Math.abs(px - gx) < 2.6 * sizeScale || Math.abs(py - gy) < 2.6 * sizeScale;
        list.push(makeParticle(px, py, isRibbon ? pal.ribbon : pal.box, 1.9 * sizeScale, 'gift', instant));
      }
    });

    // 6. Apex 5-Point Star Particles
    const starY = topY + 8;
    const starOuter = Math.max(22, treeHeight * 0.052);
    const starInner = starOuter * 0.44;
    for (let i = 0; i < 95; i++) {
      const spoke = Math.floor(Math.random() * 10);
      const a0 = -Math.PI / 2 + (spoke * Math.PI) / 5;
      const a1 = a0 + Math.PI / 5;
      const r0 = spoke % 2 === 0 ? starOuter : starInner;
      const r1 = spoke % 2 === 0 ? starInner : starOuter;
      const t = Math.random();
      const fill = Math.pow(Math.random(), 0.42);
      const px = (Math.cos(a0) * r0 * (1 - t) + Math.cos(a1) * r1 * t) * fill;
      const py = (Math.sin(a0) * r0 * (1 - t) + Math.sin(a1) * r1 * t) * fill;
      list.push(makeParticle(centerX + px, starY + py, '#fff3b0', (1.9 + Math.random() * 1.5) * sizeScale, 'star', instant));
    }

    particles = list;
  }

  function makeParticle(tx, ty, color, size, kind, instant) {
    // Spawn scattered across the whole night sky for a dramatic convergence
    const angle = Math.random() * Math.PI * 2;
    const dist = Math.max(width, height) * (0.22 + Math.random() * 0.55);
    const sx = width * 0.5 + Math.cos(angle) * dist;
    const sy = height * 0.48 + Math.sin(angle) * dist;

    return {
      x: instant ? tx : sx,
      y: instant ? ty : sy,
      sx,
      sy,
      tx,
      ty,
      vx: 0,
      vy: 0,
      color,
      size,
      kind,
      twinkleSpeed: 2 + Math.random() * 4.5,
      twinklePhase: Math.random() * Math.PI * 2,
      delay: Math.random() * 0.35,
      alpha: 1,
      driftSeed: Math.random() * Math.PI * 2
    };
  }

  function easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
  }

  function drawStarGlow(time, intensity) {
    if (!treeGeom || intensity <= 0.01) return;
    const { centerX, topY } = treeGeom;
    const starY = topY + 8;
    const pulse = 0.88 + 0.12 * Math.sin(time * 3.8);
    const radius = Math.max(44, treeGeom.treeHeight * 0.13) * pulse;

    const grad = ctx.createRadialGradient(centerX, starY, 2, centerX, starY, radius);
    grad.addColorStop(0, `rgba(255, 250, 210, ${0.95 * intensity})`);
    grad.addColorStop(0.35, `rgba(255, 224, 130, ${0.42 * intensity})`);
    grad.addColorStop(1, 'rgba(255, 210, 100, 0)');

    ctx.save();
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(centerX, starY, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawShockwaves() {
    for (let i = shockwaves.length - 1; i >= 0; i--) {
      const w = shockwaves[i];
      w.radius += w.speed;
      w.alpha *= 0.945;
      if (w.alpha < 0.015) {
        shockwaves.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.beginPath();
      ctx.strokeStyle = w.color;
      ctx.globalAlpha = w.alpha;
      ctx.lineWidth = w.lineWidth;
      ctx.arc(w.x, w.y, w.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  function loop(nowMs) {
    if (state === 'stopped') {
      ctx.clearRect(0, 0, width, height);
      rafId = null;
      return;
    }

    const time = nowMs * 0.001;
    const elapsed = (nowMs - stateStartMs) * 0.001;
    ctx.clearRect(0, 0, width, height);

    if (state === 'forming') {
      const duration = 2.15;
      let allArrived = true;

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const localT = Math.max(0, Math.min(1, (elapsed - p.delay) / (duration - p.delay)));
        if (localT < 1) allArrived = false;
        const e = easeOutCubic(localT);

        // Gentle inward spiral swirl while converging
        const swirl = (1 - e) * 1.4;
        const dx = p.sx - p.tx;
        const dy = p.sy - p.ty;
        const cos = Math.cos(swirl);
        const sin = Math.sin(swirl);
        p.x = p.tx + (dx * cos - dy * sin) * (1 - e);
        p.y = p.ty + (dx * sin + dy * cos) * (1 - e);

        const twinkle = 0.65 + 0.35 * Math.sin(time * p.twinkleSpeed + p.twinklePhase);
        ctx.beginPath();
        ctx.fillStyle = p.color;
        ctx.globalAlpha = Math.min(1, localT * 1.5) * twinkle;
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }

      drawStarGlow(time, Math.max(0, (elapsed - 1.1) / 1.0));
      drawShockwaves();

      if (allArrived && elapsed >= duration) {
        state = 'idle';
        stateStartMs = nowMs;
        if (typeof onFormedCallback === 'function') {
          const cb = onFormedCallback;
          onFormedCallback = null;
          cb();
        }
      }
    } else if (state === 'idle') {
      drawStarGlow(time, 1);

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const breathe = Math.sin(time * 1.6 + p.driftSeed) * 0.9;
        const px = p.tx + breathe * 0.6;
        const py = p.ty + Math.cos(time * 1.3 + p.driftSeed) * 0.6;

        let alpha = 0.72 + 0.28 * Math.sin(time * p.twinkleSpeed + p.twinklePhase);
        let r = p.size;

        if (p.kind === 'light' || p.kind === 'ornament') {
          const sparkle = 0.55 + 0.45 * Math.sin(time * (p.twinkleSpeed * 1.2) + p.twinklePhase);
          alpha = sparkle;
          r = p.size * (0.85 + 0.35 * sparkle);
        }

        ctx.beginPath();
        ctx.fillStyle = p.color;
        ctx.globalAlpha = alpha;
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fill();
      }

      drawShockwaves();
    } else if (state === 'dissolving') {
      let alive = 0;
      const starIntensity = Math.max(0, 1 - elapsed * 2.2);
      drawStarGlow(time, starIntensity);

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.985;
        p.vy = p.vy * 0.985 - 0.025; // float slightly upward like stardust
        p.alpha -= 0.014 + (i % 7) * 0.0012;

        if (p.alpha <= 0.01) continue;
        alive++;

        ctx.beginPath();
        ctx.fillStyle = p.color;
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.arc(p.x, p.y, p.size * (0.65 + p.alpha * 0.4), 0, Math.PI * 2);
        ctx.fill();
      }

      drawShockwaves();

      if (alive === 0 && shockwaves.length === 0) {
        state = 'stopped';
        ctx.clearRect(0, 0, width, height);
        if (typeof onDissolvedCallback === 'function') {
          const cb = onDissolvedCallback;
          onDissolvedCallback = null;
          cb();
        }
        rafId = null;
        return;
      }
    }

    ctx.globalAlpha = 1;
    rafId = requestAnimationFrame(loop);
  }

  window.addEventListener('resize', resize);
  resize();

  window.NOEL_SCENES.particleTree = {
    start({ onFormed } = {}) {
      this.stop();
      onFormedCallback = onFormed || null;
      onDissolvedCallback = null;
      shockwaves = [];
      buildTreeParticles(false);

      // Initial soft bloom ring from center
      shockwaves.push({
        x: width * 0.5,
        y: height * 0.48,
        radius: 10,
        speed: 8,
        alpha: 0.42,
        lineWidth: 2,
        color: '#8cf7be'
      });

      state = 'forming';
      stateStartMs = performance.now();
      rafId = requestAnimationFrame(loop);
    },

    dissolve({ onDissolved } = {}) {
      if (state !== 'idle' && state !== 'forming') {
        if (typeof onDissolved === 'function') onDissolved();
        return;
      }

      onDissolvedCallback = onDissolved || null;
      const cx = treeGeom ? treeGeom.centerX : width * 0.5;
      const cy = treeGeom ? treeGeom.topY + treeGeom.treeHeight * 0.5 : height * 0.5;

      // Expanding golden-mint shockwave rings
      shockwaves.push(
        { x: cx, y: cy, radius: 14, speed: 9.5, alpha: 0.6, lineWidth: 2.4, color: '#ffe58f' },
        { x: cx, y: cy, radius: 6, speed: 6.2, alpha: 0.45, lineWidth: 1.6, color: '#6ee7b7' }
      );

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const dx = p.x - cx;
        const dy = p.y - cy;
        const dist = Math.hypot(dx, dy) || 1;
        const speed = 1.6 + Math.random() * 5.2;
        p.vx = (dx / dist) * speed + (Math.random() - 0.5) * 2.2;
        p.vy = (dy / dist) * speed + (Math.random() - 0.5) * 2.2 - 0.8;
        p.alpha = 0.95;
      }

      state = 'dissolving';
      stateStartMs = performance.now();
    },

    stop() {
      state = 'stopped';
      onFormedCallback = null;
      onDissolvedCallback = null;
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      particles = [];
      shockwaves = [];
      ctx.clearRect(0, 0, width, height);
    }
  };
})();

