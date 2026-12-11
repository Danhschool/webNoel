/* ==========================================================================
   SCENE MODULE: PARTICLE CHRISTMAS TREE + NAME PYRAMID + GOLDEN STAR
   Kết hợp cây thông hạt ánh sáng rực rỡ với:
   - Ngôi sao vàng 5 cánh phát sáng trên đỉnh cây thông
   - Tháp chữ tên người nhập (VD: K / KH / KHA / KHAN / KHANG) màu xanh nổi bật
   - Thân gỗ bo tròn bóng mượt + hộp quà dưới gốc
   Chạm vào cây thông để tất cả bung tan thành bụi sao!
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
  let currentName = 'NOEL';
  let nameRows = ['N', 'NO', 'NOE', 'NOEL'];
  let onFormedCallback = null;
  let onDissolvedCallback = null;

  const FOLIAGE_COLORS = ['#147542', '#1b9654', '#23b564', '#4cd985', '#0f5c34', '#7eedaa'];
  const ORNAMENT_COLORS = ['#ffd166', '#ff5d73', '#66d9ff', '#ff9ecd', '#ffffff', '#ffae42'];
  const GIFT_PALETTES = [
    { box: '#e63946', ribbon: '#ffd166' },
    { box: '#2a9d8f', ribbon: '#fff3b0' },
    { box: '#f4a261', ribbon: '#ffffff' },
    { box: '#a855f7', ribbon: '#fde047' }
  ];

  // Build progressive pyramid rows from entered name:
  // "Khang" -> ["K", "KH", "KHA", "KHAN", "KHANG"]
  function buildNameRows(rawName) {
    const clean = (rawName || 'NOEL')
      .trim()
      .replace(/\s+/g, ' ')
      .toUpperCase();
    const chars = Array.from(clean || 'NOEL');
    const rows = [];

    for (let i = 1; i <= chars.length; i++) {
      if (chars[i - 1] === ' ') continue; // skip trailing space rows
      rows.push(chars.slice(0, i).join(''));
    }

    if (rows.length === 0) return ['N', 'NO', 'NOE', 'NOEL'];

    // If a very long name (> 10 non-space chars), sample cleanly while keeping first & full name
    if (rows.length > 10) {
      const compact = [];
      const step = (rows.length - 1) / 9;
      for (let k = 0; k < 9; k++) {
        compact.push(rows[Math.round(k * step)]);
      }
      compact.push(rows[rows.length - 1]);
      return compact;
    }

    return rows;
  }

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
    const sizeScale = Math.max(0.88, Math.min(1.42, treeHeight / 480));
    const trunkH = Math.max(42, treeHeight * 0.105);
    const trunkW = Math.max(24, treeWidth * 0.088);
    return { centerX, topY, baseY, treeHeight, treeWidth, sizeScale, trunkH, trunkW };
  }

  function buildTreeParticles(instant = false) {
    treeGeom = computeTreeGeometry();
    const { centerX, topY, baseY, treeHeight, treeWidth, sizeScale, trunkH } = treeGeom;
    const foliageBottomY = baseY - trunkH * 0.65;
    const foliageSpan = foliageBottomY - (topY + 30 * sizeScale);
    const list = [];

    // 1. Lush Pine Foliage Particles (tiered conical silhouette)
    const foliageCount = width < 600 ? 1250 : 2050;
    for (let i = 0; i < foliageCount; i++) {
      const u = Math.pow(Math.random(), 0.7);
      const y = topY + 30 * sizeScale + u * foliageSpan;

      const tierWave = 1 + 0.14 * Math.sin(u * Math.PI * 10);
      const maxRadius = (treeWidth * 0.5) * u * tierWave;

      const angle = Math.random() * Math.PI * 2;
      const radial = Math.pow(Math.random(), 0.54);
      const tx = centerX + Math.cos(angle) * maxRadius * radial;
      const ty = y + Math.sin(angle) * maxRadius * 0.085;

      const isSnowTip = Math.random() < 0.14 && radial > 0.72;
      const color = isSnowTip
        ? '#e8f7ff'
        : FOLIAGE_COLORS[Math.floor(Math.random() * FOLIAGE_COLORS.length)];
      const baseR = isSnowTip ? 1.55 + Math.random() * 1.5 : 1.2 + Math.random() * 2.05;

      list.push(makeParticle(tx, ty, color, baseR * sizeScale, 'foliage', instant));
    }

    // 2. Spiraling Golden Garland & Twinkling Fairy Lights
    const garlandCount = width < 600 ? 200 : 320;
    for (let i = 0; i < garlandCount; i++) {
      const u = i / garlandCount;
      const y = topY + 34 * sizeScale + u * (foliageSpan - 12 * sizeScale);
      const turns = 6.2;
      const theta = u * Math.PI * 2 * turns;
      const radius = (treeWidth * 0.51) * u;
      const tx = centerX + Math.cos(theta) * radius;
      const ty = y + Math.sin(theta) * 11 * sizeScale;
      const isFront = Math.sin(theta) > -0.35;
      if (!isFront && Math.random() < 0.55) continue;

      const isGold = i % 3 !== 0;
      const color = isGold ? '#ffe082' : ORNAMENT_COLORS[i % ORNAMENT_COLORS.length];
      const baseR = isGold ? 1.8 + Math.random() * 1.25 : 2.4 + Math.random() * 1.45;
      list.push(makeParticle(tx, ty, color, baseR * sizeScale, 'light', instant));
    }

    // 3. Random Glowing Ornaments across the tree
    const ornamentCount = width < 600 ? 70 : 120;
    for (let i = 0; i < ornamentCount; i++) {
      const u = 0.12 + Math.random() * 0.84;
      const y = topY + 30 * sizeScale + u * foliageSpan;
      const maxR = (treeWidth * 0.46) * u;
      const tx = centerX + (Math.random() * 2 - 1) * maxR;
      const color = ORNAMENT_COLORS[Math.floor(Math.random() * ORNAMENT_COLORS.length)];
      list.push(makeParticle(tx, y, color, (2.5 + Math.random() * 1.9) * sizeScale, 'ornament', instant));
    }

    // 4. Festive Gift Boxes flanking the glossy wooden trunk at the base
    const giftOffsets = [-0.33, -0.22, -0.13, 0.13, 0.22, 0.32];
    giftOffsets.forEach((off, idx) => {
      const pal = GIFT_PALETTES[idx % GIFT_PALETTES.length];
      const gx = centerX + treeWidth * off;
      const gw = (20 + (idx % 3) * 6) * sizeScale;
      const gh = (16 + ((idx + 1) % 2) * 6) * sizeScale;
      const gy = baseY - gh * 0.5 - 2;
      for (let j = 0; j < 32; j++) {
        const px = gx + (Math.random() - 0.5) * gw;
        const py = gy + (Math.random() - 0.5) * gh;
        const isRibbon = Math.abs(px - gx) < 2.6 * sizeScale || Math.abs(py - gy) < 2.6 * sizeScale;
        list.push(makeParticle(px, py, isRibbon ? pal.ribbon : pal.box, 1.9 * sizeScale, 'gift', instant));
      }
    });

    // 5. Apex 5-Point Golden Star Particles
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

  function easeOutBack(t) {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  }

  // =========================================================================
  // DECORATIVE OVERLAYS: GOLDEN STAR AURA, NAME PYRAMID, GLOSSY WOODEN TRUNK
  // =========================================================================

  function drawStarGlow(time, intensity) {
    if (!treeGeom || intensity <= 0.01) return;
    const { centerX, topY } = treeGeom;
    const starY = topY + 8;
    const pulse = 0.88 + 0.12 * Math.sin(time * 3.8);
    const radius = Math.max(46, treeGeom.treeHeight * 0.13) * pulse;

    const grad = ctx.createRadialGradient(centerX, starY, 3, centerX, starY, radius);
    grad.addColorStop(0, `rgba(255, 250, 210, ${0.95 * intensity})`);
    grad.addColorStop(0.38, `rgba(255, 224, 130, ${0.44 * intensity})`);
    grad.addColorStop(1, 'rgba(255, 210, 100, 0)');

    ctx.save();
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(centerX, starY, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Cute glossy rounded brown tree trunk beneath the bottom name row (like reference)
  function drawGlossyTrunk(progress, fadeAlpha) {
    if (!treeGeom || progress <= 0.01 || fadeAlpha <= 0.01) return;
    const { centerX, baseY, trunkW, trunkH, sizeScale } = treeGeom;
    const p = Math.min(1, progress);
    const scaleY = easeOutCubic(p);
    const h = trunkH * scaleY;
    const w = trunkW;
    const x = centerX - w * 0.5;
    const y = baseY - h - 2;
    const r = w * 0.46;

    ctx.save();
    ctx.globalAlpha = fadeAlpha * p;
    ctx.shadowColor = 'rgba(0, 0, 0, 0.42)';
    ctx.shadowBlur = 12;

    const grad = ctx.createLinearGradient(x, y, x + w, y);
    grad.addColorStop(0, '#c85a1c');
    grad.addColorStop(0.35, '#e07a30');
    grad.addColorStop(0.72, '#a64212');
    grad.addColorStop(1, '#6f2608');

    // Capsule / rounded pillar shape
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();

    ctx.fillStyle = grad;
    ctx.fill();
    ctx.strokeStyle = '#531b04';
    ctx.lineWidth = Math.max(1.8, 2.2 * sizeScale);
    ctx.stroke();

    // Glossy left highlight strip (matches the cute illustrated trunk look!)
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(255, 222, 185, 0.45)';
    ctx.lineWidth = Math.max(2.2, w * 0.13);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x + w * 0.28, y + h * 0.22);
    ctx.lineTo(x + w * 0.28, y + h * 0.78);
    ctx.stroke();

    ctx.restore();
  }

  // Viral festive green Name Pyramid embedded across the Christmas tree
  function drawNamePyramid(time, elapsed, isForming, fadeAlpha, explodeScale) {
    if (!treeGeom || !nameRows.length || fadeAlpha <= 0.01) return;
    const { centerX, topY, baseY, treeHeight, treeWidth, trunkH, sizeScale } = treeGeom;

    const rows = nameRows;
    const count = rows.length;
    const pyramidTop = topY + Math.max(58 * sizeScale, treeHeight * 0.145);
    const pyramidBottom = baseY - trunkH - treeHeight * 0.045;
    const availH = Math.max(80, pyramidBottom - pyramidTop);
    const rowStep = availH / count;

    // Fit font size cleanly to both vertical slot and widest bottom row
    let fontSize = Math.min(rowStep * 0.88, 78 * sizeScale);
    const maxRowText = rows[count - 1];
    ctx.save();
    ctx.font = `700 ${fontSize}px 'Fredoka', 'Be Vietnam Pro', sans-serif`;
    const measuredW = ctx.measureText(maxRowText).width || 1;
    const maxAllowedW = Math.min(width * 0.82, treeWidth * 0.92);
    if (measuredW > maxAllowedW) {
      fontSize *= maxAllowedW / measuredW;
    }
    fontSize = Math.max(18, fontSize);

    ctx.font = `700 ${fontSize}px 'Fredoka', 'Be Vietnam Pro', sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    const strokeW = Math.max(4.5, fontSize * 0.155);

    for (let i = 0; i < count; i++) {
      const text = rows[i];

      // Stagger row reveal from top -> bottom during forming stage
      let rowProgress = 1;
      if (isForming) {
        const startT = 0.85 + (i / Math.max(1, count)) * 0.85;
        rowProgress = Math.max(0, Math.min(1, (elapsed - startT) / 0.42));
      }
      if (rowProgress <= 0.01) continue;

      const popScale = (isForming ? easeOutBack(rowProgress) : 1) * explodeScale;
      const rowAlpha = fadeAlpha * Math.min(1, rowProgress * 1.4);
      const y = pyramidTop + (i + 0.5) * rowStep + Math.sin(time * 2.0 + i * 0.55) * 1.6;

      ctx.save();
      ctx.translate(centerX, y);
      ctx.scale(popScale, popScale);
      ctx.globalAlpha = rowAlpha;

      // 1. Vibrant emerald glow + crisp dark forest outline for maximum legibility
      ctx.shadowColor = 'rgba(42, 245, 118, 0.78)';
      ctx.shadowBlur = 18 * sizeScale;
      ctx.strokeStyle = '#063d1b';
      ctx.lineWidth = strokeW;
      ctx.strokeText(text, 0, 0);

      // 2. Plush festive lime-emerald gradient fill (matching the viral photo!)
      const halfH = fontSize * 0.52;
      const textGrad = ctx.createLinearGradient(0, -halfH, 0, halfH);
      const shimmerShift = 0.06 * Math.sin(time * 3.0 - i * 0.7);
      textGrad.addColorStop(0, '#72ff98');
      textGrad.addColorStop(Math.max(0.15, Math.min(0.85, 0.45 + shimmerShift)), '#24e060');
      textGrad.addColorStop(1, '#0db445');

      ctx.shadowBlur = 0;
      ctx.fillStyle = textGrad;
      ctx.fillText(text, 0, 0);

      // 3. Delicate bright candy-rim highlight
      ctx.strokeStyle = 'rgba(225, 255, 235, 0.42)';
      ctx.lineWidth = Math.max(1, fontSize * 0.025);
      ctx.strokeText(text, 0, -fontSize * 0.03);

      ctx.restore();
    }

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
      const duration = 2.25;
      let allArrived = true;

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const localT = Math.max(0, Math.min(1, (elapsed - p.delay) / (duration - p.delay)));
        if (localT < 1) allArrived = false;
        const e = easeOutCubic(localT);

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

      const starProg = Math.max(0, Math.min(1, (elapsed - 0.9) / 0.8));
      const trunkProg = Math.max(0, Math.min(1, (elapsed - 1.1) / 0.55));

      drawStarGlow(time, starProg);
      drawGlossyTrunk(trunkProg, 1);
      drawNamePyramid(time, elapsed, true, 1, 1);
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

      drawGlossyTrunk(1, 1);
      drawNamePyramid(time, elapsed, false, 1, 1);
      drawShockwaves();
    } else if (state === 'dissolving') {
      let alive = 0;
      const fadeOut = Math.max(0, 1 - elapsed * 2.1);
      const explodeScale = 1 + elapsed * 0.24;

      drawStarGlow(time, fadeOut);
      if (fadeOut > 0.01) {
        drawGlossyTrunk(1, fadeOut);
        drawNamePyramid(time, elapsed, false, fadeOut, explodeScale);
      }

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.985;
        p.vy = p.vy * 0.985 - 0.025;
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

      if (alive === 0 && shockwaves.length === 0 && fadeOut <= 0.01) {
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
    start({ name, onFormed } = {}) {
      this.stop();
      currentName = (name || 'NOEL').trim() || 'NOEL';
      nameRows = buildNameRows(currentName);
      onFormedCallback = onFormed || null;
      onDissolvedCallback = null;
      shockwaves = [];
      buildTreeParticles(false);

      shockwaves.push({
        x: width * 0.5,
        y: height * 0.48,
        radius: 10,
        speed: 8.5,
        alpha: 0.45,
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

      // Extra bright golden star & emerald name burst sparkles!
      if (treeGeom) {
        const starY = treeGeom.topY + 8;
        for (let i = 0; i < 45; i++) {
          const p = makeParticle(cx, starY, i % 2 === 0 ? '#ffe58f' : '#ffffff', 2.4 * treeGeom.sizeScale, 'star', true);
          particles.push(p);
        }
        for (let i = 0; i < 65; i++) {
          const u = Math.random();
          const px = cx + (Math.random() - 0.5) * treeGeom.treeWidth * 0.65 * u;
          const py = treeGeom.topY + treeGeom.treeHeight * (0.18 + u * 0.68);
          particles.push(makeParticle(px, py, '#4eff8a', 2.4 * treeGeom.sizeScale, 'foliage', true));
        }
      }

      shockwaves.push(
        { x: cx, y: cy, radius: 14, speed: 9.8, alpha: 0.62, lineWidth: 2.5, color: '#ffe58f' },
        { x: cx, y: cy, radius: 6, speed: 6.4, alpha: 0.5, lineWidth: 1.8, color: '#5eff96' }
      );

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const dx = p.x - cx;
        const dy = p.y - cy;
        const dist = Math.hypot(dx, dy) || 1;
        const speed = 1.6 + Math.random() * 5.4;
        p.vx = (dx / dist) * speed + (Math.random() - 0.5) * 2.2;
        p.vy = (dy / dist) * speed + (Math.random() - 0.5) * 2.2 - 0.8;
        p.alpha = 0.96;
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
