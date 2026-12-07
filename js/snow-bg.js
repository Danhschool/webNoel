/* ==========================================================================
   BACKGROUND CANVAS: TWINKLING STARS, FALLING SNOW & GLOWING BUTTERFLIES
   ========================================================================== */

(function () {
  const canvas = document.getElementById('bg-canvas');
  const ctx = canvas.getContext('2d');

  let width = window.innerWidth;
  let height = window.innerHeight;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  let stars = [];
  let flakes = [];
  let butterflies = [];
  let butterfliesTargetAlpha = 0;
  let butterfliesAlpha = 0;
  let butterflyColors = ['#d7a6ff', '#7ce7ff', '#ffd28e', '#ff9ec8', '#8cffc1', '#c7b8ff'];

  // Precomputed dotted particle silhouette of one butterfly wing half (x >= 0)
  function buildWingPoints() {
    const pts = [];
    // Upper wing contour & delicate inner dots
    for (let t = 0; t <= Math.PI; t += 0.17) {
      const rx = Math.sin(t) * (1.05 + 0.25 * Math.sin(t * 2));
      const ry = -Math.sin(t) * Math.cos(t * 0.62) * 1.15 - 0.18 * Math.sin(t);
      pts.push({ x: rx * 1.02, y: ry * 1.05, r: 1.35, edge: true });
      if (Math.sin(t) > 0.35) {
        pts.push({ x: rx * 0.62, y: ry * 0.65, r: 0.95, edge: false });
      }
    }
    // Lower wing contour & inner dots
    for (let t = 0; t <= Math.PI; t += 0.22) {
      const rx = Math.sin(t) * 0.72;
      const ry = 0.24 + Math.sin(t) * 0.68;
      pts.push({ x: rx, y: ry, r: 1.15, edge: true });
      if (Math.sin(t) > 0.45) {
        pts.push({ x: rx * 0.55, y: 0.22 + Math.sin(t) * 0.38, r: 0.85, edge: false });
      }
    }
    return pts;
  }

  const WING_PTS = buildWingPoints();

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    initStars();
    initSnow();
    if (butterflies.length === 0) {
      initButterflies(6);
    }
  }

  function initStars() {
    const count = Math.min(130, Math.max(55, Math.floor((width * height) / 11500)));
    stars = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height * 0.86,
      r: 0.5 + Math.random() * 1.4,
      baseAlpha: 0.22 + Math.random() * 0.55,
      speed: 0.6 + Math.random() * 1.8,
      phase: Math.random() * Math.PI * 2
    }));
  }

  function initSnow() {
    const count = Math.min(170, Math.max(70, Math.floor((width * height) / 8500)));
    flakes = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 0.8 + Math.random() * 2.5,
      vy: 0.35 + Math.random() * 1.05,
      vx: -0.25 + Math.random() * 0.5,
      swayAmp: 0.25 + Math.random() * 0.7,
      swayFreq: 0.4 + Math.random() * 1.1,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.35 + Math.random() * 0.58
    }));
  }

  function createButterfly(index, total) {
    const side = index % 2 === 0 ? -1 : 1;
    const spreadX = Math.min(width * 0.34, 320);
    const homeX = width * 0.5 + side * (spreadX * (0.45 + Math.random() * 0.55));
    const homeY = height * (0.24 + (index / Math.max(1, total)) * 0.44);

    return {
      homeX,
      homeY,
      x: homeX,
      y: homeY,
      vx: 0,
      vy: 0,
      orbitRx: 36 + Math.random() * 68,
      orbitRy: 24 + Math.random() * 48,
      speedX: 0.35 + Math.random() * 0.45,
      speedY: 0.45 + Math.random() * 0.55,
      phase: Math.random() * Math.PI * 2,
      flapSpeed: 7.2 + Math.random() * 3.4,
      flapPhase: Math.random() * Math.PI * 2,
      size: 16 + Math.random() * 11,
      tilt: (Math.random() - 0.5) * 0.45,
      color: butterflyColors[index % butterflyColors.length],
      trail: []
    };
  }

  function initButterflies(count) {
    butterflies = Array.from({ length: count }, (_, i) => createButterfly(i, count));
  }

  function drawButterfly(b, time, alpha) {
    if (alpha <= 0.01) return;

    const targetX = b.homeX + Math.sin(time * b.speedX + b.phase) * b.orbitRx;
    const targetY = b.homeY + Math.cos(time * b.speedY + b.phase * 1.3) * b.orbitRy;

    const dx = targetX - b.x;
    const dy = targetY - b.y;
    b.x += dx * 0.04;
    b.y += dy * 0.04;

    // Subtle glowing dust trail
    if (Math.random() < 0.28) {
      b.trail.push({
        x: b.x + (Math.random() - 0.5) * 10,
        y: b.y + (Math.random() - 0.5) * 10,
        life: 1,
        r: 0.9 + Math.random() * 1.1
      });
    }
    for (let i = b.trail.length - 1; i >= 0; i--) {
      const p = b.trail[i];
      p.life -= 0.024;
      p.y += 0.18;
      if (p.life <= 0) {
        b.trail.splice(i, 1);
        continue;
      }
      ctx.beginPath();
      ctx.fillStyle = b.color;
      ctx.globalAlpha = p.life * 0.5 * alpha;
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }

    const flap = 0.28 + 0.72 * Math.abs(Math.sin(time * b.flapSpeed + b.flapPhase));
    const heading = Math.atan2(dy, dx) * 0.12 + b.tilt;

    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(heading);
    ctx.globalAlpha = alpha;
    ctx.shadowColor = b.color;
    ctx.shadowBlur = 12;

    // Draw mirrored glowing dotted wings
    for (const dir of [-1, 1]) {
      for (let i = 0; i < WING_PTS.length; i++) {
        const pt = WING_PTS[i];
        const px = dir * pt.x * b.size * flap;
        const py = pt.y * b.size;
        ctx.beginPath();
        ctx.fillStyle = pt.edge ? b.color : '#ffffff';
        ctx.globalAlpha = alpha * (pt.edge ? 0.92 : 0.62);
        ctx.arc(px, py, pt.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Center luminous body
    ctx.beginPath();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.4;
    ctx.globalAlpha = alpha * 0.9;
    ctx.moveTo(0, -b.size * 0.35);
    ctx.lineTo(0, b.size * 0.45);
    ctx.stroke();

    ctx.restore();
  }

  function render(nowMs) {
    const time = nowMs * 0.001;
    ctx.clearRect(0, 0, width, height);

    // 1. Twinkling night stars
    for (let i = 0; i < stars.length; i++) {
      const s = stars[i];
      const twinkle = 0.45 + 0.55 * Math.sin(time * s.speed + s.phase);
      ctx.beginPath();
      ctx.fillStyle = '#e8f3ff';
      ctx.globalAlpha = s.baseAlpha * twinkle;
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 2. Falling snowflakes
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < flakes.length; i++) {
      const f = flakes[i];
      f.y += f.vy;
      f.x += f.vx + Math.sin(time * f.swayFreq + f.phase) * f.swayAmp;

      if (f.y > height + 8) {
        f.y = -8;
        f.x = Math.random() * width;
      }
      if (f.x > width + 8) f.x = -8;
      if (f.x < -8) f.x = width + 8;

      ctx.beginPath();
      ctx.globalAlpha = f.alpha;
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Glowing neon particle butterflies
    butterfliesAlpha += (butterfliesTargetAlpha - butterfliesAlpha) * 0.045;
    if (butterfliesAlpha > 0.01) {
      for (let i = 0; i < butterflies.length; i++) {
        drawButterfly(butterflies[i], time, butterfliesAlpha);
      }
    }

    ctx.globalAlpha = 1;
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
      if (Array.isArray(cfg.colors) && cfg.colors.length) {
        butterflyColors = cfg.colors;
      }
      initButterflies(cfg.count || 6);
    },
    setButterfliesAlpha(alpha) {
      butterfliesTargetAlpha = Math.max(0, Math.min(1, alpha));
    }
  };
})();
