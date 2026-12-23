/* ==========================================================================
   SCENE MODULE: PARTICLE CHRISTMAS TREE + LUMINOUS SWINGING NAME PYRAMID
   - Không giới hạn số lượng ký tự: tự động căn kích cỡ chữ vừa khít dáng nón cây thông
   - Mỗi chữ cái được tạo thành từ các hạt ánh sáng (fairy lights) + quầng đèn LED
   - Từng chữ được treo bằng dây chỉ vàng mảnh và đung đưa nhịp con lắc theo gió đông
   - Chạm vào cây thông: cả cây lẫn toàn bộ hạt ánh sáng của chữ cái bung tỏa thành bụi sao!
   ========================================================================== */

(function () {
  window.NOEL_SCENES = window.NOEL_SCENES || {};

  const canvas = document.getElementById('scene-canvas');
  const ctx = canvas.getContext('2d');

  // Reusable offscreen canvas for sampling crisp light dots from any Unicode glyph
  const glyphCanvas = document.createElement('canvas');
  const glyphCtx = glyphCanvas.getContext('2d', { willReadFrequently: true });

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
  let showNameOnTree = true;
  let nameRows = ['N', 'NO', 'NOE', 'NOEL'];
  let hangingLayout = null; // Precomputed layout & sampled light dots for every hanging letter
  let onFormedCallback = null;
  let onDissolvedCallback = null;

  const FOLIAGE_COLORS = ['#0f5e35', '#157c46', '#1c9a57', '#35bd73', '#0b4728', '#5fd994'];
  const ORNAMENT_COLORS = ['#ffd166', '#ff5d73', '#66d9ff', '#ff9ecd', '#ffffff', '#ffae42'];
  const LIGHT_LETTER_COLORS = ['#ffffff', '#fff7cc', '#ffe082', '#c8ffdc', '#fff1a8', '#e6fff2'];
  const GIFT_PALETTES = [
    { box: '#e63946', ribbon: '#ffd166' },
    { box: '#2a9d8f', ribbon: '#fff3b0' },
    { box: '#f4a261', ribbon: '#ffffff' },
    { box: '#a855f7', ribbon: '#fde047' }
  ];

  // Build progressive pyramid rows with NO character limit:
  // "Khang" -> ["K", "KH", "KHA", "KHAN", "KHANG"]
  function buildNameRows(rawName) {
    const clean = (rawName || 'NOEL')
      .trim()
      .replace(/\s+/g, ' ')
      .toUpperCase();
    const chars = Array.from(clean || 'NOEL');
    const rows = [];

    for (let i = 1; i <= chars.length; i++) {
      if (chars[i - 1] === ' ') continue;
      rows.push(chars.slice(0, i).join(''));
    }

    return rows.length > 0 ? rows : ['N', 'NO', 'NOE', 'NOEL'];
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
      buildHangingLettersLayout();
    }
  }

  function computeTreeGeometry() {
    const isMobile = width < 600;
    const groundOffset = isMobile
      ? Math.max(58, Math.min(height * 0.1, 82))
      : Math.max(68, Math.min(height * 0.11, 108));
    const usableH = Math.max(280, height - groundOffset);
    const treeHeight = isMobile
      ? Math.min(usableH * 0.78, width * 1.38, 560)
      : Math.min(usableH * 0.86, 740);
    const treeWidth = isMobile
      ? Math.min(width * 0.86, treeHeight * 0.78)
      : Math.min(width * 0.76, treeHeight * 0.76);
    const centerX = width * 0.5;
    const baseY = height - groundOffset + 10;
    const topY = baseY - treeHeight;
    const sizeScale = Math.max(0.76, Math.min(1.4, treeHeight / 480));
    const trunkH = Math.max(40, treeHeight * 0.115);
    const trunkW = Math.max(36, treeWidth * 0.14);
    return { centerX, topY, baseY, treeHeight, treeWidth, sizeScale, trunkH, trunkW };
  }

  // =========================================================================
  // AUTO-FIT HANGING LIGHT-LETTER ENGINE (UNLIMITED LENGTH + FAIRY-LIGHT DOTS)
  // =========================================================================

  function sampleGlyphLightPoints(ch, fontSize, fontStr, maxPoints) {
    if (ch === ' ') return [];

    const pad = Math.ceil(fontSize * 0.42);
    const boxW = Math.max(16, Math.ceil(fontSize * 1.45 + pad * 2));
    const boxH = Math.max(16, Math.ceil(fontSize * 1.55 + pad * 2));

    glyphCanvas.width = boxW;
    glyphCanvas.height = boxH;
    glyphCtx.clearRect(0, 0, boxW, boxH);
    glyphCtx.font = fontStr;
    glyphCtx.textAlign = 'center';
    glyphCtx.textBaseline = 'middle';
    glyphCtx.fillStyle = '#ffffff';
    glyphCtx.fillText(ch, boxW * 0.5, boxH * 0.54);

    const img = glyphCtx.getImageData(0, 0, boxW, boxH).data;
    const candidates = [];
    const step = fontSize >= 44 ? 3 : fontSize >= 24 ? 2 : 1;

    for (let y = 0; y < boxH; y += step) {
      for (let x = 0; x < boxW; x += step) {
        const a = img[(y * boxW + x) * 4 + 3];
        if (a > 115) {
          candidates.push({
            dx: x - boxW * 0.5,
            dy: y - boxH * 0.54
          });
        }
      }
    }

    if (candidates.length === 0) return [];

    // Evenly subsample to stay within our silky-smooth 60fps light-dot budget
    const pts = [];
    const stride = candidates.length > maxPoints ? candidates.length / maxPoints : 1;
    for (let i = 0; i < candidates.length && pts.length < maxPoints; i += stride) {
      const c = candidates[Math.floor(i)];
      pts.push({
        dx: c.dx + (Math.random() - 0.5) * 0.85,
        dy: c.dy + (Math.random() - 0.5) * 0.85,
        r: Math.max(0.75, Math.min(2.3, fontSize * (0.028 + Math.random() * 0.022))),
        color: LIGHT_LETTER_COLORS[Math.floor(Math.random() * LIGHT_LETTER_COLORS.length)],
        twinkleSpeed: 2.6 + Math.random() * 4.8,
        twinklePhase: Math.random() * Math.PI * 2
      });
    }

    return pts;
  }

  function buildHangingLettersLayout() {
    if (!treeGeom || !nameRows.length) {
      hangingLayout = null;
      return;
    }

    const { centerX, topY, baseY, treeHeight, treeWidth, trunkH, sizeScale } = treeGeom;
    const rows = nameRows;
    const rowCount = rows.length;

    const pyramidTop = topY + Math.max(54 * sizeScale, treeHeight * 0.13);
    const pyramidBottom = baseY - trunkH - treeHeight * 0.04;
    const availH = Math.max(90, pyramidBottom - pyramidTop);
    const rowStep = availH / rowCount;

    // 1. Auto-calculate ideal fontSize so EVERY row fits neatly inside the tree cone
    //    regardless of whether the name has 2 letters or 40+ letters!
    const refSize = 64;
    const refFont = `700 ${refSize}px 'Fredoka', 'Be Vietnam Pro', sans-serif`;
    ctx.save();
    ctx.font = refFont;

    let bestFontSize = Math.min(rowStep * 0.78, 74 * sizeScale);
    const letterGapRatio = 0.09; // breathing room so hanging letters can swing freely

    for (let r = 0; r < rowCount; r++) {
      const chars = Array.from(rows[r]);
      let refRowWidth = 0;
      for (let c = 0; c < chars.length; c++) {
        const w = chars[c] === ' ' ? refSize * 0.34 : ctx.measureText(chars[c]).width;
        refRowWidth += w + (c < chars.length - 1 ? refSize * letterGapRatio : 0);
      }

      // Cone width available at this vertical tier of the Christmas tree
      const rowNorm = (r + 0.65) / rowCount;
      const coneWidthAtRow = treeWidth * (0.28 + 0.68 * rowNorm);
      const maxRowWidth = Math.min(width * 0.86, Math.max(coneWidthAtRow, 46));

      if (refRowWidth > 0) {
        const fitSize = (maxRowWidth / refRowWidth) * refSize;
        if (fitSize < bestFontSize) {
          bestFontSize = fitSize;
        }
      }
    }

    // Never collapse below readable minimum while adapting cleanly to huge strings
    const fontSize = Math.max(7.5, bestFontSize);
    const fontStr = `700 ${fontSize}px 'Fredoka', 'Be Vietnam Pro', sans-serif`;
    ctx.font = fontStr;

    // 2. Determine light-dot budget per character instance based on total hanging letters
    let totalLetters = 0;
    for (let r = 0; r < rowCount; r++) {
      totalLetters += Array.from(rows[r]).filter((ch) => ch !== ' ').length;
    }
    const maxTotalDots = width < 600 ? 1500 : 2500;
    const dotsPerGlyph = Math.max(
      7,
      Math.min(95, Math.floor(maxTotalDots / Math.max(1, totalLetters)))
    );

    // 3. Sample each unique character once for fast, crisp light-letter rendering
    const glyphCache = new Map();
    const gap = fontSize * letterGapRatio;
    const stringLen = Math.max(5, Math.min(20, rowStep * 0.22));
    const letterItems = [];

    for (let r = 0; r < rowCount; r++) {
      const chars = Array.from(rows[r]);
      const widths = chars.map((ch) => (ch === ' ' ? fontSize * 0.34 : ctx.measureText(ch).width));
      const totalRowW =
        widths.reduce((sum, w) => sum + w, 0) + Math.max(0, chars.length - 1) * gap;

      const rowCenterY = pyramidTop + (r + 0.54) * rowStep;
      let cursorX = centerX - totalRowW * 0.5;

      for (let c = 0; c < chars.length; c++) {
        const ch = chars[c];
        const w = widths[c];
        const letterCenterX = cursorX + w * 0.5;
        cursorX += w + gap;

        if (ch === ' ') continue;

        if (!glyphCache.has(ch)) {
          glyphCache.set(ch, sampleGlyphLightPoints(ch, fontSize, fontStr, dotsPerGlyph));
        }

        const hangOffsetY = fontSize * 0.52 + stringLen;
        const pivotX = letterCenterX;
        const pivotY = rowCenterY - hangOffsetY;

        letterItems.push({
          ch,
          rowIndex: r,
          colIndex: c,
          pivotX,
          pivotY,
          hangOffsetY,
          stringLen,
          points: glyphCache.get(ch),
          // Independent natural ornament pendulum physics (gentle & easy to read)
          swingFreq: 1.35 + ((r * 7 + c * 13) % 11) * 0.08,
          swingPhase: (r * 0.9 + c * 1.15) + Math.random() * 0.7,
          swingAmp: 0.055 + Math.random() * 0.055,
          revealStart: 0.75 + (r / Math.max(1, rowCount)) * 0.95 + c * 0.03
        });
      }
    }

    ctx.restore();

    hangingLayout = {
      fontSize,
      fontStr,
      rowCount,
      letters: letterItems
    };
  }

  // =========================================================================
  // PARTICLE CHRISTMAS TREE GEOMETRY
  // =========================================================================

  function buildTreeParticles(instant = false) {
    treeGeom = computeTreeGeometry();
    const { centerX, topY, baseY, treeHeight, treeWidth, sizeScale, trunkH } = treeGeom;
    const foliageBottomY = baseY - trunkH * 0.65;
    const foliageSpan = foliageBottomY - (topY + 30 * sizeScale);
    const list = [];

    // 1. Lush Deep Pine Foliage Particles (gives rich dark contrast behind glowing light letters!)
    const foliageCount = width < 600 ? 1200 : 1950;
    for (let i = 0; i < foliageCount; i++) {
      const u = Math.pow(Math.random(), 0.7);
      const y = topY + 30 * sizeScale + u * foliageSpan;

      const tierWave = 1 + 0.14 * Math.sin(u * Math.PI * 10);
      const maxRadius = (treeWidth * 0.5) * u * tierWave;

      const angle = Math.random() * Math.PI * 2;
      const radial = Math.pow(Math.random(), 0.54);
      const tx = centerX + Math.cos(angle) * maxRadius * radial;
      const ty = y + Math.sin(angle) * maxRadius * 0.085;

      const isSnowTip = Math.random() < 0.13 && radial > 0.74;
      const color = isSnowTip
        ? '#e8f7ff'
        : FOLIAGE_COLORS[Math.floor(Math.random() * FOLIAGE_COLORS.length)];
      const baseR = isSnowTip ? 1.5 + Math.random() * 1.45 : 1.15 + Math.random() * 1.95;

      list.push(makeParticle(tx, ty, color, baseR * sizeScale, 'foliage', instant));
    }

    // 2. Spiraling Golden Garland & Twinkling Fairy Lights
    const garlandCount = width < 600 ? 190 : 300;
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
      const baseR = isGold ? 1.75 + Math.random() * 1.2 : 2.3 + Math.random() * 1.4;
      list.push(makeParticle(tx, ty, color, baseR * sizeScale, 'light', instant));
    }

    // 3. Random Glowing Ornaments across the tree
    const ornamentCount = width < 600 ? 68 : 112;
    for (let i = 0; i < ornamentCount; i++) {
      const u = 0.12 + Math.random() * 0.84;
      const y = topY + 30 * sizeScale + u * foliageSpan;
      const maxR = (treeWidth * 0.46) * u;
      const tx = centerX + (Math.random() * 2 - 1) * maxR;
      const color = ORNAMENT_COLORS[Math.floor(Math.random() * ORNAMENT_COLORS.length)];
      list.push(makeParticle(tx, y, color, (2.4 + Math.random() * 1.8) * sizeScale, 'ornament', instant));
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

  // =========================================================================
  // RENDERERS: STAR AURA, GLOSSY TRUNK, HANGING LIGHT-BUILT LETTERS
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

  // Ornate festive Christmas tree stand: tapered wooden stem inside a
  // royal crimson-velvet & antique-gold pot with glowing filigree & warm snow reflection
  function drawGlossyTrunk(progress, fadeAlpha) {
    if (!treeGeom || progress <= 0.01 || fadeAlpha <= 0.01) return;
    const { centerX, baseY, trunkW, trunkH, sizeScale } = treeGeom;
    const p = Math.min(1, progress);
    const ease = easeOutCubic(p);

    const stemH = trunkH * 0.42 * ease;
    const stemTopW = trunkW * 0.34;
    const stemBotW = trunkW * 0.46;

    const potH = trunkH * 0.66 * ease;
    const potTopW = trunkW * 1.15;
    const potBotW = trunkW * 0.84;
    const potBottomY = baseY + 2;
    const potTopY = potBottomY - potH;

    ctx.save();
    ctx.globalAlpha = fadeAlpha * p;

    // 1. Warm golden reflection pool on the snow hill beneath the tree base
    const glowRx = potTopW * 1.45;
    const glowGrad = ctx.createRadialGradient(centerX, potBottomY, 4, centerX, potBottomY, glowRx);
    glowGrad.addColorStop(0, 'rgba(255, 214, 118, 0.36)');
    glowGrad.addColorStop(0.55, 'rgba(255, 120, 140, 0.14)');
    glowGrad.addColorStop(1, 'rgba(255, 214, 118, 0)');
    ctx.fillStyle = glowGrad;
    ctx.beginPath();
    ctx.ellipse(centerX, potBottomY + 2, glowRx, Math.max(10, 15 * sizeScale), 0, 0, Math.PI * 2);
    ctx.fill();

    // 2. Tapered natural cedar wood stem emerging into the pine boughs
    const woodGrad = ctx.createLinearGradient(centerX - stemBotW * 0.5, potTopY, centerX + stemBotW * 0.5, potTopY);
    woodGrad.addColorStop(0, '#4f2410');
    woodGrad.addColorStop(0.35, '#8c4a24');
    woodGrad.addColorStop(0.7, '#6b3316');
    woodGrad.addColorStop(1, '#3b1808');
    ctx.fillStyle = woodGrad;
    ctx.beginPath();
    ctx.moveTo(centerX - stemTopW * 0.5, potTopY - stemH);
    ctx.lineTo(centerX + stemTopW * 0.5, potTopY - stemH);
    ctx.lineTo(centerX + stemBotW * 0.5, potTopY + 3);
    ctx.lineTo(centerX - stemBotW * 0.5, potTopY + 3);
    ctx.closePath();
    ctx.fill();

    // 3. Royal Crimson-Red Christmas Planter Pot (trapezoid with curved bottom)
    ctx.shadowColor = 'rgba(0, 0, 0, 0.48)';
    ctx.shadowBlur = 14;
    const potGrad = ctx.createLinearGradient(centerX - potTopW * 0.5, potTopY, centerX + potTopW * 0.5, potTopY);
    potGrad.addColorStop(0, '#780f23');
    potGrad.addColorStop(0.28, '#d92644');
    potGrad.addColorStop(0.58, '#b51734');
    potGrad.addColorStop(1, '#5c0818');

    ctx.fillStyle = potGrad;
    ctx.beginPath();
    ctx.moveTo(centerX - potTopW * 0.5, potTopY);
    ctx.lineTo(centerX + potTopW * 0.5, potTopY);
    ctx.lineTo(centerX + potBotW * 0.5, potBottomY - 4);
    ctx.quadraticCurveTo(centerX, potBottomY + 6, centerX - potBotW * 0.5, potBottomY - 4);
    ctx.closePath();
    ctx.fill();

    // 4. Ornate Antique-Gold Rim Band on top of the pot
    ctx.shadowBlur = 8;
    ctx.shadowColor = 'rgba(255, 215, 110, 0.45)';
    const rimH = Math.max(6, potH * 0.2);
    const rimW = potTopW * 1.1;
    const rimGrad = ctx.createLinearGradient(centerX - rimW * 0.5, potTopY, centerX + rimW * 0.5, potTopY);
    rimGrad.addColorStop(0, '#b87d1a');
    rimGrad.addColorStop(0.32, '#fff0a8');
    rimGrad.addColorStop(0.65, '#f2b830');
    rimGrad.addColorStop(1, '#8c5a0d');
    ctx.fillStyle = rimGrad;
    ctx.beginPath();
    const rx = centerX - rimW * 0.5;
    const ry = potTopY - rimH * 0.35;
    const rr = rimH * 0.48;
    ctx.moveTo(rx + rr, ry);
    ctx.lineTo(rx + rimW - rr, ry);
    ctx.quadraticCurveTo(rx + rimW, ry, rx + rimW, ry + rr);
    ctx.lineTo(rx + rimW, ry + rimH - rr);
    ctx.quadraticCurveTo(rx + rimW, ry + rimH, rx + rimW - rr, ry + rimH);
    ctx.lineTo(rx + rr, ry + rimH);
    ctx.quadraticCurveTo(rx, ry + rimH, rx, ry + rimH - rr);
    ctx.lineTo(rx, ry + rr);
    ctx.quadraticCurveTo(rx, ry, rx + rr, ry);
    ctx.closePath();
    ctx.fill();

    // 5. Golden Decorative Band & Center Star Emblem on the crimson pot
    ctx.shadowBlur = 0;
    const midY = potTopY + potH * 0.56;
    const midW = (potTopW + potBotW) * 0.47;
    ctx.strokeStyle = 'rgba(255, 224, 130, 0.78)';
    ctx.lineWidth = Math.max(1.2, 1.8 * sizeScale);
    ctx.beginPath();
    ctx.moveTo(centerX - midW * 0.5, midY);
    ctx.lineTo(centerX + midW * 0.5, midY);
    ctx.stroke();

    // Small glowing 4-point star emblem in center of pot
    const sr = Math.max(4.5, 6.2 * sizeScale);
    ctx.fillStyle = '#fff3b0';
    ctx.beginPath();
    ctx.moveTo(centerX, midY - sr);
    ctx.lineTo(centerX + sr * 0.3, midY - sr * 0.3);
    ctx.lineTo(centerX + sr, midY);
    ctx.lineTo(centerX + sr * 0.3, midY + sr * 0.3);
    ctx.lineTo(centerX, midY + sr);
    ctx.lineTo(centerX - sr * 0.3, midY + sr * 0.3);
    ctx.lineTo(centerX - sr, midY);
    ctx.lineTo(centerX - sr * 0.3, midY - sr * 0.3);
    ctx.closePath();
    ctx.fill();

    // 6. Soft frosted snow mounds hugging the base of the pot
    ctx.fillStyle = 'rgba(235, 245, 255, 0.88)';
    ctx.beginPath();
    ctx.ellipse(centerX - potBotW * 0.36, potBottomY + 1, potBotW * 0.28, Math.max(4, 5.5 * sizeScale), 0, 0, Math.PI * 2);
    ctx.ellipse(centerX + potBotW * 0.34, potBottomY + 1, potBotW * 0.26, Math.max(4, 5.2 * sizeScale), 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  // Draw hanging letters made of glowing fairy-light dots + luminous light filament,
  // each pivoting from its golden thread like a real hanging Christmas tree ornament!
  function drawHangingLightLetters(time, elapsed, isForming, fadeAlpha) {
    if (!showNameOnTree || !hangingLayout || fadeAlpha <= 0.01) return;
    const { fontSize, fontStr, letters } = hangingLayout;
    const glowBlur = Math.max(6, Math.min(20, fontSize * 0.36));

    ctx.save();
    ctx.font = fontStr;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    for (let i = 0; i < letters.length; i++) {
      const item = letters[i];

      let prog = 1;
      if (isForming) {
        prog = Math.max(0, Math.min(1, (elapsed - item.revealStart) / 0.45));
      }
      if (prog <= 0.01) continue;

      const alpha = fadeAlpha * Math.min(1, prog * 1.35);

      // Gentle winter breeze wave rippling across the Christmas tree
      const breeze = Math.sin(time * 0.85 - item.pivotY * 0.007 - item.pivotX * 0.004) * 0.055;
      // Extra damped pendulum swing right when each letter lights up & hangs in place
      const entranceKick = isForming ? Math.sin((1 - prog) * Math.PI * 2.2) * (1 - prog) * 0.28 : 0;
      const angle = Math.sin(time * item.swingFreq + item.swingPhase) * item.swingAmp + breeze + entranceKick;

      ctx.save();
      // Pivot at the branch hook so the hanging letter swings authentically from its top!
      ctx.translate(item.pivotX, item.pivotY);
      ctx.rotate(angle);

      // 1. Delicate golden hanging thread & tiny luminous clasp bead on the branch
      const hookAlpha = alpha * 0.72;
      ctx.strokeStyle = 'rgba(255, 224, 140, 0.78)';
      ctx.lineWidth = Math.max(0.75, Math.min(1.5, fontSize * 0.03));
      ctx.globalAlpha = hookAlpha;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, item.stringLen + fontSize * 0.08);
      ctx.stroke();

      // Tiny golden clasp bead at branch attachment point
      ctx.fillStyle = '#fff3b0';
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(1.1, Math.min(2.4, fontSize * 0.055)), 0, Math.PI * 2);
      ctx.fill();

      // Move down to the letter's hanging center
      ctx.translate(0, item.hangOffsetY);
      const scalePop = isForming ? 0.55 + 0.45 * easeOutCubic(prog) : 1;
      ctx.scale(scalePop, scalePop);

      // 2. Crisp dark backdrop contour directly behind the glowing light letter
      //    so tree ornaments behind it NEVER wash out legibility!
      const pulse = 0.9 + 0.1 * Math.sin(time * 3.1 + item.swingPhase);
      ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(4, 16, 22, 0.82)';
      ctx.lineWidth = Math.max(3.4, fontSize * 0.145);
      ctx.globalAlpha = alpha * 0.92;
      ctx.strokeText(item.ch, 0, 0);

      // 3. Radiant Neon-Gold / Pure Starlight Luminous Letter Core (super clear & vivid!)
      const halfH = fontSize * 0.52;
      const lightGrad = ctx.createLinearGradient(0, -halfH, 0, halfH);
      lightGrad.addColorStop(0, '#ffffff');
      lightGrad.addColorStop(0.45, '#fff4b5');
      lightGrad.addColorStop(1, '#ffd452');

      ctx.shadowColor = 'rgba(255, 220, 105, 0.95)';
      ctx.shadowBlur = glowBlur;
      ctx.fillStyle = lightGrad;
      ctx.globalAlpha = alpha * pulse;
      ctx.fillText(item.ch, 0, 0);

      // Crisp pure-white inner neon filament rim
      ctx.shadowColor = 'rgba(255, 255, 255, 0.85)';
      ctx.shadowBlur = Math.max(3, glowBlur * 0.35);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
      ctx.lineWidth = Math.max(0.85, fontSize * 0.03);
      ctx.strokeText(item.ch, 0, 0);

      // 4. Sparkling fairy-light pinpoint bulbs twinkling right across the luminous letter!
      ctx.shadowBlur = 0;
      const pts = item.points;
      for (let j = 0; j < pts.length; j++) {
        const pt = pts[j];
        const tw = 0.45 + 0.55 * Math.sin(time * pt.twinkleSpeed + pt.twinklePhase);
        ctx.beginPath();
        ctx.fillStyle = tw > 0.78 ? '#ffffff' : pt.color;
        ctx.globalAlpha = alpha * (0.55 + 0.45 * tw);
        ctx.arc(pt.dx, pt.dy, pt.r * (0.85 + 0.4 * tw), 0, Math.PI * 2);
        ctx.fill();
      }

      // 4. Occasional pinpoint star-glint on top of the hanging letter
      const glint = Math.pow(Math.max(0, Math.sin(time * 2.4 + item.swingPhase * 1.7)), 10);
      if (glint > 0.08 && pts.length > 0) {
        const anchorPt = pts[0];
        const gr = Math.max(2.6, Math.min(7, fontSize * 0.14)) * glint;
        ctx.globalAlpha = alpha * glint;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(anchorPt.dx, anchorPt.dy - gr);
        ctx.lineTo(anchorPt.dx + gr * 0.25, anchorPt.dy - gr * 0.25);
        ctx.lineTo(anchorPt.dx + gr, anchorPt.dy);
        ctx.lineTo(anchorPt.dx + gr * 0.25, anchorPt.dy + gr * 0.25);
        ctx.lineTo(anchorPt.dx, anchorPt.dy + gr);
        ctx.lineTo(anchorPt.dx - gr * 0.25, anchorPt.dy + gr * 0.25);
        ctx.lineTo(anchorPt.dx - gr, anchorPt.dy);
        ctx.lineTo(anchorPt.dx - gr * 0.25, anchorPt.dy - gr * 0.25);
        ctx.closePath();
        ctx.fill();
      }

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
      drawHangingLightLetters(time, elapsed, true, 1);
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
      drawHangingLightLetters(time, elapsed, false, 1);
      drawShockwaves();
    } else if (state === 'dissolving') {
      let alive = 0;
      const fadeOut = Math.max(0, 1 - elapsed * 3.2);

      drawStarGlow(time, fadeOut);
      if (fadeOut > 0.01) {
        drawGlossyTrunk(1, fadeOut);
        drawHangingLightLetters(time, elapsed, false, fadeOut * 0.55);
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

  // Rebuild light-letter glyph cache once Google Fonts finish loading
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      if (state === 'forming' || state === 'idle') {
        buildHangingLettersLayout();
      }
    });
  }

  window.addEventListener('resize', resize);
  resize();

  window.NOEL_SCENES.particleTree = {
    getGeometry() {
      return computeTreeGeometry();
    },

    setShowName(visible) {
      showNameOnTree = Boolean(visible);
    },

    start({ name, showName = true, onFormed } = {}) {
      this.stop();
      currentName = (name || 'NOEL').trim() || 'NOEL';
      showNameOnTree = Boolean(showName);
      nameRows = buildNameRows(currentName);
      onFormedCallback = onFormed || null;
      onDissolvedCallback = null;
      shockwaves = [];
      buildTreeParticles(false);
      buildHangingLettersLayout();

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

      // Release actual light dots from every hanging letter directly into the stardust burst!
      if (hangingLayout && hangingLayout.letters.length) {
        const cap = 420;
        const letters = hangingLayout.letters;
        const step = Math.max(1, Math.floor((letters.length * 6) / cap));
        let counter = 0;
        for (let i = 0; i < letters.length; i++) {
          const item = letters[i];
          const baseY = item.pivotY + item.hangOffsetY;
          for (let j = 0; j < item.points.length; j += Math.max(1, Math.floor(item.points.length / 6))) {
            if (counter++ % step !== 0) continue;
            const pt = item.points[j];
            particles.push(
              makeParticle(item.pivotX + pt.dx, baseY + pt.dy, pt.color, Math.max(1.6, pt.r * 1.2), 'star', true)
            );
          }
        }
      }

      shockwaves.push(
        { x: cx, y: cy, radius: 14, speed: 9.8, alpha: 0.62, lineWidth: 2.5, color: '#ffe58f' },
        { x: cx, y: cy, radius: 6, speed: 6.4, alpha: 0.5, lineWidth: 1.8, color: '#8cf7be' }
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
      hangingLayout = null;
      ctx.clearRect(0, 0, width, height);
    }
  };
})();
