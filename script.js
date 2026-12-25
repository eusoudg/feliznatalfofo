(() => {
  const wrapper = document.getElementById('ascii-wrapper');
  const canvas = document.getElementById('ascii-canvas');
  const fpsEl = document.getElementById('fps-counter');
  const statusEl = document.getElementById('status-label');

  if (!wrapper || !canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const RAMP = '.:-=+*#%@';

  const PALETTE = {
    red: [255, 58, 86],
    crimson: [214, 30, 62],
    rose: [255, 118, 166],
    pink: [255, 184, 212],
    gold: [255, 210, 66],
    amber: [248, 148, 44],
    violet: [192, 112, 255],
    leaf: [72, 214, 110],
    leafDark: [36, 136, 72],
    stem: [62, 136, 78],
    wrap: [220, 214, 230],
    ribbon: [255, 62, 116]
  };

  function mulberry32(seed) {
    let a = seed >>> 0;
    return () => {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const rand = mulberry32(20261225);
  const points = [];

  function addPoint(x, y, z, rgb, weight = 1) {
    points.push({ x, y, z, rgb, weight });
  }

  // Flores em camadas densas (formato de buquê cheio como no vídeo)
  function addFlowerCluster(cx, cy, cz, radius, layers, baseRgb, tipRgb) {
    for (let l = 0; l < layers; l++) {
      const lt = l / Math.max(1, layers - 1);
      const rLayer = radius * (0.35 + lt * 0.72);
      const count = Math.floor(45 + lt * 95);

      for (let i = 0; i < count; i++) {
        const theta = (i / count) * Math.PI * 2 + l * 0.55 + (rand() - 0.5) * 0.2;
        const petalWave = Math.cos(theta * 5) * 0.25 + 0.75;
        const r = rLayer * petalWave * (0.78 + rand() * 0.28);

        const x = cx + Math.cos(theta) * r;
        const z = cz + Math.sin(theta) * r;
        const y = cy - (1 - lt) * radius * 0.55 + Math.sin(theta * 3) * 3.5 * lt + (rand() - 0.5) * 3;

        const mix = Math.min(1, Math.max(0, lt * 0.75 + (rand() - 0.5) * 0.2));
        const rgb = [
          Math.round(baseRgb[0] * (1 - mix) + tipRgb[0] * mix),
          Math.round(baseRgb[1] * (1 - mix) + tipRgb[1] * mix),
          Math.round(baseRgb[2] * (1 - mix) + tipRgb[2] * mix)
        ];

        addPoint(x, y, z, rgb, 0.5 + lt * 0.5);
      }
    }
  }

  // Arranjo de flores
  addFlowerCluster(0, -68, 0, 30, 5, PALETTE.crimson, PALETTE.red);
  addFlowerCluster(-36, -54, 18, 25, 4, PALETTE.rose, PALETTE.pink);
  addFlowerCluster(36, -52, 16, 25, 4, PALETTE.crimson, PALETTE.rose);
  addFlowerCluster(-56, -34, -12, 24, 4, PALETTE.amber, PALETTE.gold);
  addFlowerCluster(56, -32, -14, 24, 4, PALETTE.violet, PALETTE.pink);
  addFlowerCluster(0, -34, 34, 20, 4, PALETTE.rose, PALETTE.gold);

  // Folhas largas ao redor
  const leafDirs = [-2.5, -1.7, -0.9, -0.1, 0.7, 1.5, 2.3];
  for (const dir of leafDirs) {
    for (let i = 0; i < 65; i++) {
      const t = i / 64;
      const width = Math.sin(t * Math.PI) * 14;
      const dist = 22 + t * 38;
      const lx = Math.cos(dir) * dist + (rand() - 0.5) * width;
      const lz = Math.sin(dir) * dist + (rand() - 0.5) * width;
      const ly = -24 + t * 36 + (rand() - 0.5) * 5;
      const rgb = t > 0.5 ? PALETTE.leaf : PALETTE.leafDark;
      addPoint(lx, ly, lz, rgb, 0.55 + t * 0.4);
    }
  }

  // Cone / papel do buquê
  for (let y = -16; y <= 62; y += 2.2) {
    const u = (y + 16) / 78;
    const radius = 66 * (1 - u * 0.72);
    const count = Math.max(24, Math.floor(radius * 1.9));
    for (let i = 0; i < count; i++) {
      const theta = (i / count) * Math.PI * 2 + u * 0.35;
      const x = Math.cos(theta) * radius;
      const z = Math.sin(theta) * radius;
      const shade = 0.42 + 0.38 * Math.cos(theta);
      addPoint(
        x,
        y,
        z,
        [
          Math.round(PALETTE.wrap[0] * shade),
          Math.round(PALETTE.wrap[1] * shade),
          Math.round(PALETTE.wrap[2] * shade)
        ],
        0.45
      );
    }
  }

  // Caules
  for (let y = 26; y <= 130; y += 3) {
    const u = (y - 26) / 104;
    const r = 13 * (1 - u * 0.52);
    for (let i = 0; i < 14; i++) {
      const theta = (i / 14) * Math.PI * 2;
      addPoint(
        Math.cos(theta) * r * rand(),
        y,
        Math.sin(theta) * r * rand(),
        PALETTE.stem,
        0.6
      );
    }
  }

  // Laço + fitas
  for (let i = 0; i < 220; i++) {
    const t = (i / 220) * Math.PI * 2;
    const wing = Math.sin(t * 2) * 26;
    addPoint(
      Math.cos(t) * 14 + wing,
      58 + Math.sin(t) * 10,
      14 + Math.cos(t * 2) * 6,
      PALETTE.ribbon,
      0.95
    );
  }
  for (let i = 0; i < 65; i++) {
    const t = i / 64;
    addPoint(-10 - t * 16, 66 + t * 48, 15, PALETTE.ribbon, 0.85);
    addPoint(10 + t * 16, 66 + t * 48, 15, PALETTE.ribbon, 0.85);
  }

  let cssW = 360;
  let cssH = 380;
  let dpr = 1;

  function resize() {
    const rect = wrapper.getBoundingClientRect();
    cssW = Math.max(260, Math.floor(rect.width || 360));
    cssH = Math.max(280, Math.floor(rect.height || 380));
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
  }

  window.addEventListener('resize', resize);
  resize();

  let angleY = 0;
  let paused = false;
  let hovering = false;

  function updateStatus() {
    statusEl.textContent = paused
      ? '❚❚ PAUSED • Touch / Hover to resume'
      : '● ROTATING 3D ASCII • Touch / Hover to pause';
  }

  wrapper.addEventListener('pointerenter', () => { hovering = true; });
  wrapper.addEventListener('pointerleave', () => { hovering = false; });
  wrapper.addEventListener('click', () => {
    paused = !paused;
    updateStatus();
  });

  let lastFpsTime = performance.now();
  let frameCount = 0;

  function draw(now) {
    try {
      if (!paused && !hovering) {
        angleY += 0.018;
      } else if (hovering && !paused) {
        angleY += 0.002;
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = '#050408';
      ctx.fillRect(0, 0, cssW, cssH);

      const cosY = Math.cos(angleY);
      const sinY = Math.sin(angleY);
      const tiltX = 0.14;
      const cosX = Math.cos(tiltX);
      const sinX = Math.sin(tiltX);

      const fontSize = cssW < 420 ? 7.5 : cssW < 640 ? 8.5 : 9.5;
      const colStep = fontSize * 0.62;
      const rowStep = fontSize * 1.02;
      const cols = Math.max(24, Math.floor(cssW / colStep));
      const rows = Math.max(24, Math.floor(cssH / rowStep));

      const zBuffer = new Float32Array(cols * rows);
      zBuffer.fill(-1e9);
      const charBuffer = new Uint8Array(cols * rows);
      const colorBuffer = new Uint32Array(cols * rows);

      const scale = Math.min(cols / 150, rows / 220);
      const camDist = 270;

      for (let i = 0; i < points.length; i++) {
        const p = points[i];
        const x1 = p.x * cosY - p.z * sinY;
        const z1 = p.x * sinY + p.z * cosY;
        const y2 = p.y * cosX - z1 * sinX;
        const z2 = p.y * sinX + z1 * cosX;

        const persp = camDist / (camDist + z2);
        const sx = Math.floor(cols * 0.5 + x1 * scale * persp);
        const sy = Math.floor(rows * 0.52 + y2 * scale * persp);

        if (sx < 0 || sx >= cols || sy < 0 || sy >= rows) continue;
        const idx = sy * cols + sx;
        if (z2 <= zBuffer[idx]) continue;
        zBuffer[idx] = z2;

        const depthLight = Math.min(1.3, Math.max(0.45, (camDist - z2) / camDist));
        const intensity = Math.min(1, p.weight * depthLight);
        const rampIdx = Math.min(RAMP.length - 1, Math.floor(intensity * RAMP.length));
        charBuffer[idx] = RAMP.charCodeAt(rampIdx);

        const r = Math.min(255, Math.round(p.rgb[0] * depthLight));
        const g = Math.min(255, Math.round(p.rgb[1] * depthLight));
        const b = Math.min(255, Math.round(p.rgb[2] * depthLight));
        colorBuffer[idx] = (r << 16) | (g << 8) | b;
      }

      ctx.font = `500 ${fontSize}px "Fira Code", monospace`;
      ctx.textBaseline = 'top';

      let lastColor = -1;
      for (let r = 0; r < rows; r++) {
        const y = r * rowStep;
        for (let c = 0; c < cols; c++) {
          const idx = r * cols + c;
          const code = charBuffer[idx];
          if (!code) continue;

          const col = colorBuffer[idx];
          if (col !== lastColor) {
            ctx.fillStyle = `rgb(${(col >> 16) & 255},${(col >> 8) & 255},${col & 255})`;
            lastColor = col;
          }
          ctx.fillText(String.fromCharCode(code), c * colStep, y);
        }
      }

      frameCount++;
      if (now - lastFpsTime >= 1000) {
        const tag = paused ? 'PAUSED' : hovering ? 'SLOW' : 'ROTATING';
        fpsEl.textContent = `${frameCount} FPS • ${tag}`;
        frameCount = 0;
        lastFpsTime = now;
      }
    } catch (err) {
      fpsEl.textContent = 'ERR';
      ctx.fillStyle = '#f4b6c2';
      ctx.font = '14px monospace';
      ctx.fillText('Erro ao renderizar 3D: ' + err.message, 16, 24);
    }

    requestAnimationFrame(draw);
  }

  requestAnimationFrame(draw);

  // Neve leve no fundo
  const snowCanvas = document.getElementById('snow-canvas');
  const sctx = snowCanvas && snowCanvas.getContext('2d');
  let sw = 0;
  let sh = 0;
  const flakes = Array.from({ length: 45 }, () => ({
    x: Math.random(),
    y: Math.random(),
    r: Math.random() * 1.8 + 0.7,
    vy: Math.random() * 0.0018 + 0.0008,
    vx: (Math.random() - 0.5) * 0.0008,
    a: Math.random() * 0.45 + 0.15
  }));

  function resizeSnow() {
    if (!snowCanvas) return;
    sw = snowCanvas.width = window.innerWidth;
    sh = snowCanvas.height = window.innerHeight;
  }
  window.addEventListener('resize', resizeSnow);
  resizeSnow();

  function tickSnow() {
    if (!sctx) return;
    sctx.clearRect(0, 0, sw, sh);
    for (const f of flakes) {
      f.y += f.vy;
      f.x += f.vx;
      if (f.y > 1) { f.y = -0.02; f.x = Math.random(); }
      if (f.x < 0) f.x = 1;
      if (f.x > 1) f.x = 0;

      sctx.beginPath();
      sctx.arc(f.x * sw, f.y * sh, f.r, 0, Math.PI * 2);
      sctx.fillStyle = `rgba(255, 245, 248, ${f.a})`;
      sctx.fill();
    }
    requestAnimationFrame(tickSnow);
  }
  requestAnimationFrame(tickSnow);
})();
