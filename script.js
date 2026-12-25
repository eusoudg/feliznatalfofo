(() => {
  const wrapper = document.getElementById('ascii-wrapper');
  const canvas = document.getElementById('ascii-canvas');
  const fpsEl = document.getElementById('fps-counter');
  const statusEl = document.getElementById('status-label');

  const btnPause = document.getElementById('btn-pause');
  const btnSlower = document.getElementById('btn-slower');
  const btnFaster = document.getElementById('btn-faster');
  const btnReverse = document.getElementById('btn-reverse');
  const btnBloom = document.getElementById('btn-bloom');

  if (!wrapper || !canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Tabela xterm-256color (0..255) para portar as paletas do bouqet.py
  const XTERM_256 = (() => {
    const basic = [
      [0,0,0],[128,0,0],[0,128,0],[128,128,0],[0,0,128],[128,0,128],[0,128,128],[192,192,192],
      [128,128,128],[255,0,0],[0,255,0],[255,255,0],[0,0,255],[255,0,255],[0,255,255],[255,255,255]
    ];
    const steps = [0, 95, 135, 175, 215, 255];
    const table = basic.slice();
    for (let i = 0; i < 216; i++) {
      table.push([
        steps[Math.floor(i / 36) % 6],
        steps[Math.floor(i / 6) % 6],
        steps[i % 6]
      ]);
    }
    for (let i = 0; i < 24; i++) {
      const v = 8 + i * 10;
      table.push([v, v, v]);
    }
    return table;
  })();

  const xtermCss = (idx) => {
    const c = XTERM_256[Math.max(0, Math.min(255, idx | 0))];
    return `rgb(${c[0]},${c[1]},${c[2]})`;
  };

  // Paletas exactas do bouqet.py
  const DAISY_WHITE = [244, 248, 251, 254, 255, 231];
  const ASTER = [54, 97, 103, 140, 183, 189];
  const ROSE_RED = [52, 88, 125, 161, 197, 204, 211];
  const ROSE_BLUSH = [95, 132, 175, 181, 217, 224, 231];
  const ROSE_PEACH = [130, 166, 172, 209, 215, 216, 223];
  const ROSE_LAV = [54, 97, 103, 140, 147, 183, 189];
  const ROSE_CORAL = [88, 124, 160, 166, 203, 209, 216];
  const SUN_PETAL = [130, 172, 178, 214, 220, 227];
  const SUN_CENTER = [52, 58, 94, 94, 130, 136];
  const GOLD_CENTER = [94, 136, 178, 214, 220];
  const SAKURA_PAL = [132, 168, 175, 211, 218, 224, 231];
  const SAKURA_CENTER = [89, 125, 162, 198, 223];
  const LILY_PINK = [89, 125, 161, 205, 211, 218, 225];
  const LILY_WHITE = [138, 181, 187, 224, 230, 231];
  const LILY_CENTER = [100, 136, 172, 214, 220];
  const TULIP_RED = [52, 88, 124, 160, 196, 203];
  const TULIP_PINK = [132, 168, 205, 211, 218, 225];
  const TULIP_YELLOW = [136, 178, 214, 220, 226, 229];
  const TULIP_PURPLE = [54, 91, 97, 134, 140, 183];
  const BLUE = [61, 68, 69, 75, 111, 117, 153];
  const LAVENDER = [54, 55, 97, 98, 134, 140, 183];
  const GREENS = [22, 28, 28, 34, 35, 71, 77, 114];
  const EUCALYPTUS = [22, 28, 29, 35, 65, 72, 107, 108, 114];
  const CORE_GREEN = [22, 22, 23, 28, 29, 34];
  const PAPER_PINK = [95, 132, 168, 174, 211, 217, 224];
  const PAPER_LAV = [97, 103, 140, 146, 183, 189, 225];
  const PAPER_CREAM = [101, 137, 144, 180, 187, 223, 230, 231];
  const TISSUE = [138, 175, 181, 218, 224, 225, 231];
  const TISSUE_LAV = [97, 103, 140, 147, 183, 189, 225];
  const RIBBON = [52, 88, 124, 160, 197, 204, 217, 231];
  const HEART_PRINT = [89, 125, 161, 197];
  const TWINE = [94, 137, 180, 223];
  const TAG_PAL = [137, 180, 187, 223, 230, 231];
  const CUT_END = [151, 187, 230];
  const HEART_COLORS = [161, 197, 204, 205, 211, 218];
  const PETAL_COLORS = [175, 211, 217, 218, 224, 225];

  const SHADE = '.:-=+*#%@';
  const PETAL_SHADE = '.:+*#%';
  const CORE_SHADE = '.:-=+*';
  const PETAL_CHARS = ",'`.";
  const HEART = '\u2665';

  const PIVOT_Y = 0.22;
  const TOP_Y = 1.06;
  const INV_2PI = 1.0 / (2.0 * Math.PI);
  const AMBIENT = 0.34;
  const CAM_DIST = 4.0;
  const TILT_BASE = 0.30;

  const _L = [-0.45, 0.6, 0.66];
  const _ln = Math.hypot(_L[0], _L[1], _L[2]) || 1;
  const LX = _L[0] / _ln, LY = _L[1] / _ln, LZ = _L[2] / _ln;

  const CEN = [0.0, 0.14, 0.0];
  const DOME = 0.68;
  const CORE_R = 0.50;
  const NECK = [0.0, -0.10, 0.0];
  const STEM_CUT = 0.24;

  const Y0 = -0.30, Y1 = 0.30, R0 = 0.05, R1 = 0.44;
  const KC = (R1 - R0) / (Y1 - Y0);
  const BY = -0.06;

  const ROSE = 0, SUN = 1, DAISY = 2, SAKURA = 3, LILY = 4, TULIP = 5, HYDRA = 6;
  const RADIAL = {
    [ROSE]: 1.0, [SUN]: 0.99, [DAISY]: 0.98, [SAKURA]: 1.0,
    [LILY]: 1.04, [TULIP]: 1.10, [HYDRA]: 0.96
  };
  const SPEC = {
    [ROSE]:   [0.0,  0.50, 0.0,  0.45, 0,  null],
    [SUN]:    [0.46, 0.50, 0.20, 0.10, 18, SUN_CENTER],
    [DAISY]:  [0.30, 0.62, 0.15, 0.10, 13, GOLD_CENTER],
    [SAKURA]: [0.13, 0.56, 0.35, 0.05, 5,  SAKURA_CENTER],
    [LILY]:   [0.15, 0.50, 0.50, 0.10, 6,  LILY_CENTER]
  };
  const NTAB = 96;
  const LEAF_OFFS = [
    [-0.7, 0.0], [-0.3, -0.45], [-0.3, 0.0], [-0.3, 0.45],
    [0.1, -0.5], [0.1, 0.0], [0.1, 0.5], [0.5, 0.0]
  ];

  const norm = (v) => {
    const m = Math.hypot(v[0], v[1], v[2]) || 1;
    return [v[0] / m, v[1] / m, v[2] / m];
  };
  const cross = (a, b) => [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0]
  ];
  const basis = (axis) => {
    const helper = Math.abs(axis[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    const u = norm(cross(helper, axis));
    return [u, cross(axis, u)];
  };
  const add = (p, d, k) => [p[0] + d[0] * k, p[1] + d[1] * k, p[2] + d[2] * k];
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  const coneR = (y) => Math.max(R0, R0 + KC * (y - Y0));
  const onCone = (xo, y, lift) => {
    const rad = coneR(y);
    const phi = Math.max(-1.5, Math.min(1.5, xo / rad));
    const sp = Math.sin(phi), cp = Math.cos(phi);
    return [rad * sp, rad * cp + lift, norm([sp, -KC, cp])];
  };
  const easeOutBack = (x) => {
    x = Math.min(1, Math.max(0, x));
    const c1 = 1.70158, c3 = c1 + 1;
    return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
  };
  const rotVec = (v, ca, sa, ct, st) => {
    const xr = v[0] * ca - v[2] * sa;
    const zr = v[0] * sa + v[2] * ca;
    return [xr, v[1] * ct - zr * st, v[1] * st + zr * ct];
  };

  function makeRng(seed) {
    let s = seed >>> 0;
    const random = () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
    const uniform = (a, b) => a + (b - a) * random();
    const gauss = () => {
      const u = Math.max(1e-7, random());
      const v = random();
      return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
    };
    const choice = (arr) => arr[Math.floor(random() * arr.length)];
    return { random, uniform, gauss, choice };
  }

  function flowerTables(kind, petals) {
    const reach = [], tone = [];
    for (let i = 0; i < NTAB; i++) {
      const ph = ((i + 0.5) / NTAB) * 2 * Math.PI;
      let r = 1.0, tn = 0.0;
      if (kind === ROSE) {
        r = 0.90 + 0.10 * Math.cos(5 * ph);
      } else if (kind === DAISY || kind === SUN) {
        const c = Math.abs(Math.cos((petals * ph) / 2));
        r = kind === DAISY ? 0.34 + 0.66 * Math.pow(c, 1.2) : 0.52 + 0.48 * Math.pow(c, 0.7);
        tn = 0.14 * (c - 0.5);
      } else if (kind === SAKURA) {
        const pa = (((ph * 5) / (2 * Math.PI)) % 1 + 1) % 1;
        r = 0.64 + 0.36 * Math.pow(Math.max(0, Math.sin(Math.PI * pa)), 0.6);
        const dn = Math.abs(pa - 0.5);
        if (dn < 0.07) r -= 0.18 * (1 - dn / 0.07);
        tn = -0.20 * Math.exp(-Math.pow((pa - 0.5) / 0.09, 2));
      } else if (kind === LILY) {
        r = 0.28 + 0.72 * Math.pow(Math.abs(Math.cos(3 * ph)), 1.6);
        tn = -0.22 * Math.exp(-Math.pow(Math.sin(3 * ph) / 0.22, 2));
      }
      reach.push(r);
      tone.push(tn);
    }
    return { reach, tone };
  }

  function buildScene(density) {
    const rnd = makeRng(21);
    const K = Math.max(0.6, Math.min(1.6, density));
    const n1 = (n) => Math.max(3, Math.floor(n * K));
    const pts = [];
    const P = (x, y, z, n, pal, tone = 0, two = true, ov = null, zb = 0) => {
      pts.push([x, y, z, n[0], n[1], n[2], pal, tone, two, ov, zb]);
    };

    const wish = [];
    for (const pal of [ROSE_RED, ROSE_BLUSH, ROSE_PEACH, ROSE_LAV, ROSE_CORAL, ROSE_BLUSH, ROSE_RED, ROSE_PEACH]) {
      wish.push([ROSE, pal, 0.175]);
    }
    wish.push([SUN, SUN_PETAL, 0.21], [SUN, SUN_PETAL, 0.20]);
    for (const pal of [LILY_PINK, LILY_WHITE, LILY_PINK]) wish.push([LILY, pal, 0.185]);
    for (let i = 0; i < 5; i++) wish.push([SAKURA, SAKURA_PAL, 0.135]);
    for (let i = 0; i < 4; i++) wish.push([DAISY, DAISY_WHITE, 0.125]);
    wish.push([DAISY, ASTER, 0.125]);
    for (const pal of [TULIP_RED, TULIP_PINK, TULIP_YELLOW, TULIP_PURPLE]) wish.push([TULIP, pal, 0.13]);
    for (let i = 0; i < 3; i++) wish.push([HYDRA, BLUE, 0.11]);

    const placed = [], slots = [];
    const shi = Math.sin((86 * Math.PI) / 180);
    const order = wish.map((_, i) => i).sort((a, b) => wish[b][2] - wish[a][2]);
    for (const idx of order) {
      const [kind, pal, R] = wish[idx];
      const slo = Math.sin(((kind === TULIP ? 40 : 12) * Math.PI) / 180);
      let factor = 0.82, pos = CEN, d = [0, 1, 0];
      for (let attempt = 0; attempt < 480; attempt++) {
        if (attempt && attempt % 80 === 0) factor *= 0.92;
        const s = rnd.uniform(slo, shi);
        const c = Math.sqrt(Math.max(0, 1 - s * s));
        const az = rnd.uniform(0, 2 * Math.PI);
        d = [c * Math.cos(az), s, c * Math.sin(az)];
        pos = add(CEN, d, DOME * RADIAL[kind] * rnd.uniform(0.97, 1.04));
        if (placed.every(([q, Rq]) => dist(pos, q) >= factor * (R + Rq))) break;
      }
      placed.push([pos, R]);
      slots.push([kind, pal, R, pos, d]);
    }
    slots.sort((a, b) => a[4][1] - b[4][1]);

    const flowers = [];
    slots.forEach(([kind, pal, R, pos, d], rank) => {
      const axis = norm([
        d[0] + rnd.uniform(-0.18, 0.18),
        d[1] + rnd.uniform(-0.08, 0.20),
        d[2] + rnd.uniform(-0.18, 0.18)
      ]);
      const base = add(pos, axis, -0.03);
      if (base[1] > STEM_CUT) {
        const tcut = (base[1] - STEM_CUT) / (base[1] - NECK[1]);
        const ns = n1(22);
        for (let j = 0; j < ns; j++) {
          const tt = (tcut * j) / Math.max(1, ns - 1);
          P(
            base[0] + (NECK[0] - base[0]) * tt,
            base[1] + (NECK[1] - base[1]) * tt,
            base[2] + (NECK[2] - base[2]) * tt,
            [axis[0], 0, axis[2]],
            GREENS,
            -0.25
          );
        }
      }
      if (kind === HYDRA) {
        for (let i = 0; i < n1(70); i++) {
          const v = norm([rnd.gauss(), rnd.gauss(), rnd.gauss()]);
          const q = add(pos, v, R * rnd.uniform(0.78, 1.0));
          P(q[0], q[1], q[2], v, BLUE, rnd.uniform(-0.1, 0.12), false, rnd.choice(['*', 'o', '+', '*']));
        }
        return;
      }
      const [u, v] = basis(axis);
      const spec = SPEC[kind] || [0, 0.5, 0, 0, 0, null];
      const tables = flowerTables(kind, spec[4]);
      flowers.push({
        kind, pos, axis, u, v, pal, R,
        seed: rnd.uniform(0, 6.28),
        delay: 0.45 + rank * 0.085 + rnd.uniform(0, 0.12),
        cr: spec[0], base: spec[1], slope: spec[2], cup: spec[3], cpal: spec[5],
        reach: tables.reach, tone: tables.tone
      });
    });

    const leaf = (q, e, f, ln, wd, tone) => {
      const n = norm(cross(e, f));
      for (const [a, b] of LEAF_OFFS) {
        P(
          q[0] + e[0] * a * ln + f[0] * b * wd,
          q[1] + e[1] * a * ln + f[1] * b * wd,
          q[2] + e[2] * a * ln + f[2] * b * wd,
          n, EUCALYPTUS, tone - 0.10 + 0.10 * a - 0.05 * Math.abs(b)
        );
      }
    };

    for (let i = 0; i < 10; i++) {
      const az = ((i + rnd.uniform(0, 0.8)) / 10) * 2 * Math.PI;
      const c = Math.cos(az), s = Math.sin(az);
      const d = norm([c, rnd.uniform(0.15, 0.7), s]);
      const side = [-s, 0, c];
      const base = [0.30 * c, 0.27, 0.30 * s];
      const Ls = rnd.uniform(0.42, 0.58), droop = rnd.uniform(0.10, 0.22);
      const sp = (u) => [base[0] + d[0] * Ls * u, base[1] + d[1] * Ls * u - droop * u * u, base[2] + d[2] * Ls * u];
      const nst = n1(12);
      for (let j = 0; j < nst; j++) {
        const p = sp(j / Math.max(1, nst - 1));
        P(p[0], p[1], p[2], [c, 0.3, s], EUCALYPTUS, -0.2);
      }
      for (let k = 0; k < 6; k++) {
        const u = 0.28 + 0.12 * k;
        const p = sp(u), p2 = sp(Math.min(1, u + 0.05));
        const tang = norm([p2[0] - p[0], p2[1] - p[1], p2[2] - p[2]]);
        for (const sgn of [-1, 1]) {
          const e = norm([tang[0] + side[0] * sgn * 0.9, tang[1], tang[2] + side[2] * sgn * 0.9]);
          let f = norm(cross(e, [0, 1, 0]));
          if (!f[0] && !f[1] && !f[2]) f = basis(e)[0];
          leaf(add(p, e, 0.03), e, f, 0.062 - (0.012 * k) / 5, 0.034, rnd.uniform(-0.08, 0.08));
        }
      }
    }

    for (let i = 0; i < 8; i++) {
      const a = ((i + 0.5) / 8) * 2 * Math.PI + rnd.uniform(-0.1, 0.1);
      const c = Math.cos(a), s = Math.sin(a);
      const base = [0.30 * c, 0.27, 0.30 * s];
      const d = norm([c, 0.30 + rnd.uniform(-0.1, 0.15), s]);
      const side = [-s, 0, c];
      const n = norm(cross(side, d));
      const Ll = rnd.uniform(0.30, 0.40), W = 0.075;
      const nu = n1(24), nv = n1(9) | 1;
      for (let ti = 0; ti < nu; ti++) {
        const t = ti / Math.max(1, nu - 1);
        const wid = W * Math.sin(Math.PI * Math.pow(t, 0.85)) * (1 + 0.10 * Math.sin(26 * t));
        for (let wi = 0; wi < nv; wi++) {
          const w = (wi / Math.max(1, nv - 1)) * 2 - 1;
          const rib = wi === (nv >> 1) ? 0.22 : 0;
          P(
            base[0] + d[0] * Ll * t + side[0] * wid * w + n[0] * 0.03 * w * w,
            base[1] + d[1] * Ll * t - 0.16 * t * t + n[1] * 0.03 * w * w,
            base[2] + d[2] * Ll * t + side[2] * wid * w + n[2] * 0.03 * w * w,
            n, GREENS, rib - 0.28 - 0.15 * Math.abs(w)
          );
        }
      }
    }

    for (let i = 0; i < 7; i++) {
      const az = (i / 7) * 2 * Math.PI + rnd.uniform(-0.3, 0.3);
      const el = (rnd.uniform(48, 80) * Math.PI) / 180;
      const d = [Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az)];
      const [bu, bv] = basis(d);
      const rEnd = rnd.uniform(0.95, 1.07);
      const nStem = n1(14);
      for (let j = 0; j < nStem; j++) {
        const q = add(CEN, d, 0.45 + ((rEnd * 0.78 - 0.45) * j) / Math.max(1, nStem - 1));
        P(q[0], q[1], q[2], [d[0], 0, d[2]], GREENS, -0.1);
      }
      const nb = n1(16);
      for (let j = 0; j < nb; j++) {
        const rr = rEnd * 0.76 + ((rEnd - rEnd * 0.76) * j) / Math.max(1, nb - 1);
        for (let k = 0; k < 3; k++) {
          const angK = (k / 3) * 2 * Math.PI + j * 1.7;
          const off = 0.013 * (1 - (0.5 * j) / nb);
          const q = add(add(add(CEN, d, rr), bu, off * Math.cos(angK)), bv, off * Math.sin(angK));
          P(q[0], q[1], q[2], d, LAVENDER, rnd.uniform(-0.1, 0.12), false, k ? ';' : ':', 0.01);
        }
      }
    }

    const twoPi = 2 * Math.PI;
    const rings = n1(52);
    for (let i = 0; i < rings; i++) {
      const t = i / Math.max(1, rings - 1);
      const r = R0 + (R1 - R0) * t;
      const cnt = Math.max(10, Math.floor(170 * r * K));
      for (let j = 0; j < cnt; j++) {
        const ph = ((j + rnd.random() * 0.9) / cnt) * twoPi;
        const c = Math.cos(ph), s = Math.sin(ph);
        const cuff = t > 0.9;
        let rr = r * (1 + 0.05 * (0.3 + 0.7 * t) * Math.sin(7 * ph + 1.3 * t));
        if (cuff) rr *= 1 + (0.08 * (t - 0.9)) / 0.1;
        const y = Y0 + (Y1 - Y0) * t + 0.045 * (Math.abs(Math.sin(5 * ph + 0.3)) - 0.55) * Math.pow(t, 4);
        const d = ((((ph - (0.7 + 2.1 * t) + Math.PI) % twoPi) + twoPi) % twoPi) - Math.PI;
        let tone = 0.30 + 0.17 * Math.cos(7 * ph + 1.3 * t) - 0.14 * (1 - t);
        let pal = PAPER_PINK;
        if (cuff) { pal = PAPER_CREAM; tone += 0.10; }
        else if (Math.abs(d) < 0.55) { pal = PAPER_LAV; if (Math.abs(Math.abs(d) - 0.55) < 0.05) tone += 0.30; }
        P(rr * c, y, rr * s, norm([c, -KC, s]), pal, tone);
      }
    }

    for (let k = 0; k < 7; k++) {
      const t = 0.14 + 0.11 * k;
      const r = R0 + (R1 - R0) * t;
      const cnt = Math.max(5, Math.floor(r * 17 * K));
      for (let j = 0; j < cnt; j++) {
        const ph = ((j + 0.5 * (k % 2)) / cnt) * twoPi;
        const d = ((((ph - (0.7 + 2.1 * t) + Math.PI) % twoPi) + twoPi) % twoPi) - Math.PI;
        if (Math.abs(d) < 0.68) continue;
        const c = Math.cos(ph), s = Math.sin(ph);
        const rr = r * (1 + 0.05 * (0.3 + 0.7 * t) * Math.sin(7 * ph + 1.3 * t)) * 1.012;
        P(rr * c, Y0 + (Y1 - Y0) * t, rr * s, norm([c, -KC, s]), HEART_PRINT, 0.30, false, HEART, 0.03);
      }
    }

    const collar = (ya, yb, ra, rb, nrings, kCnt, pal, crink, rimAmp, phase) => {
      const nr = n1(nrings);
      const slope = (rb - ra) / (yb - ya);
      for (let i = 0; i < nr; i++) {
        const t = i / Math.max(1, nr - 1);
        const r = ra + (rb - ra) * Math.pow(t, 0.8);
        const cnt = Math.max(10, Math.floor(kCnt * r * K));
        for (let j = 0; j < cnt; j++) {
          const ph = ((j + rnd.random()) / cnt) * twoPi;
          const c = Math.cos(ph), s = Math.sin(ph);
          const rr = r * (1 + crink * t * (Math.sin(9 * ph + 3 * t + phase) + 0.5 * Math.sin(23 * ph + phase)));
          const y = ya + (yb - ya) * t + rimAmp * Math.pow(t, 3) * (Math.abs(Math.sin(6.5 * ph + phase)) - 0.5);
          const tone = 0.18 + 0.22 * Math.cos(9 * ph + 3 * t + phase) + 0.10 * Math.sin(23 * ph) - 0.10 * (1 - t);
          P(rr * c, y, rr * s, norm([c, -slope * 0.8, s]), pal, tone);
        }
      }
    };
    collar(0.24, 0.45, 0.34, 0.66, 18, 120, TISSUE, 0.07, 0.07, 0.4);
    collar(0.24, 0.56, 0.32, 0.50, 14, 100, TISSUE_LAV, 0.06, 0.06, 2.0);

    const br = coneR(BY) + 0.012;
    const nb = n1(110);
    for (let j = 0; j < nb; j++) {
      const ph = (j / nb) * twoPi;
      const c = Math.cos(ph), s = Math.sin(ph);
      for (const dy of [-0.016, -0.005, 0.005, 0.016]) {
        const rr = br + KC * dy;
        P(rr * c, BY + dy, rr * s, [c, -0.1, s], RIBBON, 0.28 + 0.12 * Math.sin(3 * ph) + (dy === 0.005 ? 0.12 : 0));
      }
    }

    const k0y = BY, k0z = coneR(BY) + 0.03;
    const e1 = [1, 0, 0], e2 = norm([0, 1, KC]), nB = norm([0, -KC, 1]);
    const bow = (xx, yy, h) => [
      xx * e1[0] + yy * e2[0] + nB[0] * h,
      k0y + xx * e1[1] + yy * e2[1] + nB[1] * h,
      k0z + xx * e1[2] + yy * e2[2] + nB[2] * h
    ];
    const L = 0.20, W = 0.075, nu = n1(24), nv = n1(9);
    for (const side of [-1, 1]) {
      const alpha = 0.42, dx2 = side * Math.cos(alpha), dy2 = Math.sin(alpha);
      const px = -dy2, py = dx2;
      for (let iu = 0; iu < nu; iu++) {
        const u = 0.06 + (0.94 * iu) / Math.max(1, nu - 1);
        const wv = W * Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(u, 0.8))), 0.8) * Math.min(1, 0.35 + u * 1.2);
        for (let iv = 0; iv < nv; iv++) {
          const v = (iv / Math.max(1, nv - 1)) * 2 - 1;
          const p = bow(dx2 * L * u + px * wv * v, dy2 * L * u + py * wv * v, 0.010);
          const tone = 0.26 - 0.34 * (1 - Math.abs(v)) * Math.sin(Math.PI * u) + (Math.abs(v) > 0.8 ? 0.10 : 0);
          P(p[0], p[1], p[2], nB, RIBBON, tone, true, null, 0.01);
        }
      }
    }
    for (let i = 0; i < 6; i++) {
      for (let j = 0; j < 6; j++) {
        const p = bow((i / 5 * 2 - 1) * 0.030, (j / 5 * 2 - 1) * 0.026, 0.020);
        P(p[0], p[1], p[2], nB, RIBBON, 0.40 - (0.08 * j) / 5, true, null, 0.02);
      }
    }

    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * twoPi + rnd.uniform(-0.2, 0.2);
      const ca_ = Math.cos(a), sa_ = Math.sin(a);
      const spread = rnd.uniform(0.02, 0.07), ey = -0.56 - rnd.uniform(0, 0.03);
      const ns = n1(26);
      for (let j = 0; j < ns; j++) {
        const t = j / Math.max(1, ns - 1);
        const rad = 0.02 + (spread - 0.02) * t;
        P(rad * ca_, (Y0 + 0.04) + (ey - Y0 - 0.04) * t, rad * sa_, [ca_, 0, sa_], GREENS, 0);
      }
      P(spread * ca_, ey, spread * sa_, [ca_, -1, sa_], CUT_END, 0.2, true, 'o', 0.01);
    }
    for (const yy of [-0.43, -0.445]) {
      for (let j = 0; j < 24; j++) {
        const ph = (j / 24) * twoPi;
        P(0.055 * Math.cos(ph), yy, 0.055 * Math.sin(ph), [Math.cos(ph), 0, Math.sin(ph)], TWINE, 0.25, true, null, 0.02);
      }
    }

    const babies = [];
    for (let i = 0; i < n1(130); i++) {
      const a = rnd.random() * twoPi, el = rnd.uniform(0.15, 1.45), rr = rnd.uniform(0.62, 0.88);
      babies.push([rr * Math.cos(a) * Math.cos(el), CEN[1] + rr * Math.sin(el), rr * Math.sin(a) * Math.cos(el), rnd.uniform(0, 6.28)]);
    }
    const sparkles = [];
    for (let i = 0; i < 40; i++) {
      const a = rnd.random() * twoPi, rr = rnd.uniform(0.80, 1.05);
      sparkles.push([rr * Math.cos(a), rnd.uniform(-0.3, 1.0), rr * Math.sin(a), rnd.uniform(0, 6.28), rnd.uniform(1.5, 4.0)]);
    }
    const flies = [];
    for (let i = 0; i < 12; i++) {
      flies.push([rnd.uniform(0.85, 1.15), rnd.uniform(-0.2, 0.9), rnd.uniform(0.4, 0.9) * (rnd.random() < 0.5 ? -1 : 1), rnd.uniform(0, 6.28)]);
    }
    const stars = [];
    for (let i = 0; i < 70; i++) stars.push([rnd.random(), rnd.random(), rnd.uniform(0, 6.28), rnd.uniform(0.6, 2.2)]);

    return { pts, flowers, babies, sparkles, flies, stars, K };
  }

  function dynamicPoints(t, K) {
    const out = [];
    const nu = Math.max(8, Math.floor(24 * K)), nv = Math.max(3, Math.floor(5 * K));
    for (const side of [-1, 1]) {
      for (let i = 0; i < nu; i++) {
        const u = i / Math.max(1, nu - 1);
        const sway = 0.035 * Math.sin(t * 1.7 + side * 0.9 + u * 2) * u;
        const xo = side * (0.040 + 0.065 * u) + sway;
        const y = BY - 0.045 - 0.30 * u;
        for (let j = 0; j < nv; j++) {
          const v = (j / Math.max(1, nv - 1)) * 2 - 1;
          if (u > 1 - 0.14 * (1 - Math.abs(v))) continue;
          const [x, z, nn] = onCone(xo + 0.020 * v, y, 0.016);
          out.push([x, y, z, nn[0], nn[1], nn[2], RIBBON, 0.28 + 0.2 * Math.sin(5 * u + side) + 0.08 * (1 - Math.abs(v)), true, null, 0.015]);
        }
      }
    }
    const nc = Math.max(14, Math.floor(28 * K));
    for (let k = 0; k < 4; k++) {
      const side = k % 2 === 0 ? -1 : 1, ph0 = k * 1.3;
      for (let i = 0; i < nc; i++) {
        const u = i / Math.max(1, nc - 1);
        const sway = 0.03 * Math.sin(t * 1.9 + k) * u;
        const xo = side * (0.050 + 0.05 * u + 0.012 * k) + 0.016 * Math.sin(u * Math.PI * 7 + ph0) * (0.3 + u) + sway;
        const y = BY - 0.05 - (0.20 + 0.03 * k) * u;
        const [x, z, nn] = onCone(xo, y, 0.018 + 0.018 * Math.cos(u * Math.PI * 7 + ph0) * u);
        out.push([x, y, z, nn[0], nn[1], nn[2], RIBBON, 0.32 + 0.2 * Math.cos(u * 20 + k), true, null, 0.02]);
      }
    }
    const th = 0.16 * Math.sin(t * 1.25);
    const ax = Math.sin(th), ay = -Math.cos(th), px = Math.cos(th), py = Math.sin(th);
    const p0x = 0, p0y = BY - 0.02, ls = 0.07;
    const tx = p0x + ax * ls, ty = p0y + ay * ls;
    for (let k = 0; k < 6; k++) {
      const u = k / 5;
      const [x, z, nn] = onCone(p0x + ax * ls * u, p0y + ay * ls * u, 0.040);
      out.push([x, p0y + ay * ls * u, z, nn[0], nn[1], nn[2], TWINE, 0, true, null, 0.01]);
    }
    const hw = 0.050, hh = 0.068, gx = Math.max(5, Math.floor(6 * K)), gy = Math.max(7, Math.floor(8 * K));
    for (let i = 0; i < gx; i++) {
      for (let j = 0; j < gy; j++) {
        const qx = ((i / Math.max(1, gx - 1)) * 2 - 1) * hw;
        const qy = (j / Math.max(1, gy - 1)) * 2 * hh;
        const edge = i === 0 || i === gx - 1 || j === 0 || j === gy - 1;
        const [x, z, nn] = onCone(tx + px * qx + ax * qy, ty + py * qx + ay * qy, 0.046);
        out.push([x, ty + py * qx + ay * qy, z, nn[0], nn[1], nn[2], TAG_PAL, edge ? 0 : 0.26, true, null, 0.02]);
      }
    }
    const [hx, hz, hn] = onCone(tx + ax * hh, ty + ay * hh, 0.046);
    out.push([hx, ty + ay * hh, hz, hn[0], hn[1], hn[2], HEART_PRINT, 0.5, false, HEART, 0.06]);
    return out;
  }

  let cssW = 360, cssH = 420, dpr = 1;
  function resize() {
    const r = wrapper.getBoundingClientRect();
    cssW = Math.max(260, Math.floor(r.width || 360));
    cssH = Math.max(320, Math.floor(r.height || 420));
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
  }
  window.addEventListener('resize', resize);
  resize();

  const hearts = Array.from({ length: 14 }, () => [Math.random(), Math.random(), 0.05 + Math.random() * 0.05, Math.random() * 6.28, HEART_COLORS[Math.floor(Math.random() * HEART_COLORS.length)]]);
  const petals = Array.from({ length: 22 }, () => [Math.random(), Math.random(), 0.07 + Math.random() * 0.06, Math.random() * 6.28, PETAL_COLORS[Math.floor(Math.random() * PETAL_COLORS.length)]]);

  let ang = 0, spinMul = 1, paused = false, bloomStart = performance.now();
  let scene = null, sceneDensity = null;

  const syncUi = () => {
    btnPause.classList.toggle('active', paused);
    btnPause.textContent = paused ? 'Space: Retomar' : 'Space: Pausar';
    statusEl.textContent = `${paused ? '❚❚ PAUSED' : '● SPINNING'} • speed ${spinMul.toFixed(2)} • ${spinMul >= 0 ? 'CW' : 'CCW'}`;
  };
  btnPause.addEventListener('click', () => { paused = !paused; syncUi(); });
  btnSlower.addEventListener('click', () => { spinMul = Math.max(-6, +(spinMul / 1.25).toFixed(2)); syncUi(); });
  btnFaster.addEventListener('click', () => { spinMul = Math.min(6, +(spinMul * 1.25).toFixed(2)); syncUi(); });
  btnReverse.addEventListener('click', () => { spinMul = -spinMul; syncUi(); });
  btnBloom.addEventListener('click', () => { bloomStart = performance.now(); });
  wrapper.addEventListener('click', () => { paused = !paused; syncUi(); });
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space') { e.preventDefault(); paused = !paused; syncUi(); }
    else if (e.key === '+' || e.key === '=') { spinMul = Math.min(6, spinMul * 1.25); syncUi(); }
    else if (e.key === '-') { spinMul = Math.max(-6, spinMul / 1.25); syncUi(); }
    else if (e.key.toLowerCase() === 'r') { spinMul = -spinMul; syncUi(); }
    else if (e.key.toLowerCase() === 'n') { bloomStart = performance.now(); }
  });
  syncUi();

  let last = performance.now(), fpsFrames = 0, fpsTimer = last;

  function draw(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    const t = (now - bloomStart) / 1000;

    if (!paused) ang += 0.55 * spinMul * dt;

    for (const h of hearts) { h[1] -= h[2] * dt; if (h[1] < 0) { h[0] = Math.random(); h[1] = 1; } }
    for (const p of petals) { p[1] -= p[2] * dt; if (p[1] < 0) { p[0] = Math.random(); p[1] = 1; } }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#060409';
    ctx.fillRect(0, 0, cssW, cssH);

    const fontSize = cssW < 380 ? 6.5 : cssW < 560 ? 7.5 : 8.5;
    const colStep = fontSize * 0.58;
    const rowStep = fontSize * 1.02;
    const cols = Math.max(36, Math.floor(cssW / colStep));
    const rows = Math.max(24, Math.floor(cssH / rowStep));
    const viewRows = Math.max(12, rows - 1);
    const scale = Math.max(8, Math.min((viewRows - 2) / 1.80, (cols - 2) / 3.5));

    const density = Math.round(Math.max(0.6, Math.min(1.6, scale / 24)) * 4) / 4;
    if (!scene || density !== sceneDensity) {
      scene = buildScene(density);
      sceneDensity = density;
    }

    const total = rows * cols;
    const zbuf = new Float32Array(total).fill(-1e9);
    const chars = new Array(total).fill(' ');
    const colors = new Int16Array(total);

    const tilt = TILT_BASE + 0.035 * Math.sin(t * 0.5);
    const ca = Math.cos(ang), sa = Math.sin(ang);
    const ct = Math.cos(tilt), st = Math.sin(tilt);
    const sxs = scale * 2.0;
    const cx = cols / 2;
    const cy = 1 + (TOP_Y - PIVOT_Y) * scale;

    const plot = (col, row, z, ch, color) => {
      if (row >= 0 && row < viewRows && col >= 0 && col < cols) {
        const idx = row * cols + col;
        if (z > zbuf[idx]) { zbuf[idx] = z; chars[idx] = ch; colors[idx] = color; }
      }
    };
    const project = (x, y, z) => {
      const xr = x * ca - z * sa, zr = x * sa + z * ca;
      const yp = y - PIVOT_Y;
      const yt = yp * ct - zr * st, zt = yp * st + zr * ct;
      const f = CAM_DIST / (CAM_DIST - zt);
      return [Math.floor(cx + xr * f * sxs), Math.floor(cy - yt * f * scale), zt];
    };

    // Estrelas, corações e pétalas
    for (const [sx_, sy_, ph, spd] of scene.stars) {
      const tw = Math.sin(t * spd + ph);
      const col = Math.floor(sx_ * cols), row = Math.floor(sy_ * viewRows);
      if (tw > 0.93) plot(col, row, -80, '+', 252);
      else if (tw > 0.5) plot(col, row, -80, '·', 247);
      else if (tw > 0) plot(col, row, -80, '·', 240);
    }
    for (const [x, y, , phase, color] of hearts) {
      plot(Math.floor(((x + 0.015 * Math.sin(t * 1.2 + phase)) * cols + cols) % cols), Math.floor(y * viewRows), -50, HEART, color);
    }
    for (const [x, y, , phase, color] of petals) {
      plot(Math.floor(((x + 0.04 * Math.sin(t * 0.9 + phase)) * cols + cols) % cols), Math.floor(y * viewRows), -50, PETAL_CHARS[Math.floor(t * 2.2 + phase * 3) % 4], color);
    }

    // Núcleo
    {
      const [x, y, z] = CEN;
      const xr = x * ca - z * sa, zr = x * sa + z * ca, yp = y - PIVOT_Y;
      const yt = yp * ct - zr * st, zt = yp * st + zr * ct;
      const f = CAM_DIST / (CAM_DIST - zt);
      const fx = cx + xr * f * sxs, fy = cy - yt * f * scale;
      const rx = CORE_R * f * sxs, ry = CORE_R * f * scale;
      for (let row = Math.max(0, Math.floor(fy - ry) - 1); row < Math.min(viewRows, Math.floor(fy + ry) + 2); row++) {
        const dy = (row + 0.5 - fy) / ry;
        for (let col = Math.max(0, Math.floor(fx - rx) - 1); col < Math.min(cols, Math.floor(fx + rx) + 2); col++) {
          const dx = (col + 0.5 - fx) / rx, q = dx * dx + dy * dy;
          if (q >= 1) continue;
          const nzv = Math.sqrt(1 - q), zz = zt + CORE_R * nzv;
          const idx = row * cols + col;
          if (zz <= zbuf[idx]) continue;
          const oy = -dy * CORE_R, oz = nzv * CORE_R, yw = CEN[1] + oy * ct + oz * st;
          if (yw < 0.27) continue;
          const dot = dx * LX - dy * LY + nzv * LZ;
          const b = Math.min(0.999, Math.max(0, 0.30 + 0.35 * Math.max(0, dot)));
          zbuf[idx] = zz;
          chars[idx] = CORE_SHADE[Math.floor(b * CORE_SHADE.length)];
          colors[idx] = CORE_GREEN[Math.floor(b * CORE_GREEN.length)];
        }
      }
    }

    // Flores
    for (const fl of scene.flowers) {
      const g = easeOutBack((t - fl.delay) / 1.1);
      if (g <= 0.02) continue;
      const [x, y, z] = fl.pos;
      const xr = x * ca - z * sa, zr = x * sa + z * ca, yp = y - PIVOT_Y;
      const yt = yp * ct - zr * st, zt = yp * st + zr * ct;
      const f = CAM_DIST / (CAM_DIST - zt);
      const fx = cx + xr * f * sxs, fy = cy - yt * f * scale;
      const R = fl.R * g * (1 + 0.03 * Math.sin(t * 1.6 + fl.seed));
      const dim = -0.4 * (1 - Math.min(1, Math.max(0, (zt + 0.6) / 1.2)));
      const Rx = R * f * sxs, Ry = R * f * scale;

      if (fl.kind === TULIP) {
        const rx = Rx * 0.8, ry = Ry * 1.35;
        for (let row = Math.max(0, Math.floor(fy - ry) - 1); row < Math.min(viewRows, Math.floor(fy + ry) + 2); row++) {
          const dy = (row + 0.5 - fy) / ry, v = (1 - dy) / 2;
          if (v < 0 || v > 1) continue;
          const hw = 0.62 * Math.sin(Math.PI * 0.5 * Math.min(1, v * 1.5 + 0.05));
          for (let col = Math.max(0, Math.floor(fx - rx) - 1); col < Math.min(cols, Math.floor(fx + rx) + 2); col++) {
            const dx = (col + 0.5 - fx) / rx;
            if (Math.abs(dx) > hw) continue;
            const xn = dx / hw;
            if (v > 0.72 + 0.28 * Math.pow(Math.cos(1.5 * Math.PI * xn), 2)) continue;
            const seam = Math.abs(Math.abs(xn) - 0.33) < 0.12 && v > 0.3 ? -0.25 : 0;
            const rim = Math.abs(xn) > 0.84 || v < 0.06 ? -0.25 : 0;
            const b = Math.min(0.999, Math.max(0, 0.52 - 0.3 * xn + 0.1 * v + seam + rim + dim));
            plot(col, row, zt + 0.03, PETAL_SHADE[Math.floor(b * PETAL_SHADE.length)], fl.pal[Math.floor(b * fl.pal.length)]);
          }
        }
        continue;
      }

      const [uxr, uyt, uzt] = rotVec(fl.u, ca, sa, ct, st);
      const [vxr, vyt, vzt] = rotVec(fl.v, ca, sa, ct, st);
      const [axr, ayt, azt] = rotVec(fl.axis, ca, sa, ct, st);
      const m11 = uxr * Rx, m12 = vxr * Rx, m21 = -uyt * Ry, m22 = -vyt * Ry;
      const big = Math.max(Math.abs(m11), Math.abs(m12), Math.abs(m21), Math.abs(m22));
      if (big < 0.55) { plot(Math.floor(fx), Math.floor(fy), zt, 'o', GREENS[GREENS.length - 1]); continue; }
      let det = m11 * m22 - m12 * m21;
      const thr = 0.55 * big;
      if (Math.abs(det) < thr) det = det >= 0 ? thr : -thr;
      const inv = 1 / det, ex = Math.hypot(m11, m12), ey = Math.hypot(m21, m22);
      const back = azt < -0.08, bl = 0.20 * (axr * LX + ayt * LY + azt * LZ), kz = R * fl.cup * azt;
      const off = (fl.seed + t * 0.3 + (1 - Math.min(g, 1)) * 2.5) * INV_2PI;

      for (let row = Math.max(0, Math.floor(fy - ey) - 1); row < Math.min(viewRows, Math.floor(fy + ey) + 2); row++) {
        const sy = row + 0.5 - fy, shy = (-0.26 * sy) / Math.max(1, ey);
        for (let col = Math.max(0, Math.floor(fx - ex) - 1); col < Math.min(cols, Math.floor(fx + ex) + 2); col++) {
          const sx = col + 0.5 - fx;
          const a = (m22 * sx - m12 * sy) * inv, b2 = (m11 * sy - m21 * sx) * inv, s2 = a * a + b2 * b2;
          if (s2 > 1) continue;
          const zc = zt + R * (a * uzt + b2 * vzt) + kz * (1 - s2);
          const idx = row * cols + col;
          if (zc <= zbuf[idx]) continue;
          const s = Math.sqrt(s2), u01 = Math.atan2(b2, a) * INV_2PI + off;
          const ti = Math.min(NTAB - 1, Math.floor((((u01 % 1) + 1) % 1) * NTAB));
          const rch = fl.reach[ti];
          if (s > rch) continue;
          const sh = shy - (0.20 * sx) / Math.max(1, ex);
          let ch = '*', color = fl.pal[0];
          if (back) {
            const b = Math.min(0.999, Math.max(0, 0.30 + sh + dim * (s < 0.5 ? 0.5 : 1)));
            ch = s < 0.5 ? '%' : PETAL_SHADE[Math.floor(b * PETAL_SHADE.length)];
            color = (s < 0.5 ? GREENS : fl.pal)[Math.floor(b * (s < 0.5 ? GREENS : fl.pal).length)];
          } else if (fl.kind === ROSE) {
            let b = fl.base + sh + bl + dim;
            const sw = (((s * 2.4 - u01) % 1) + 1) % 1;
            if (sw < 0.22) b -= 0.30; else if (sw > 0.82) b += 0.16;
            if (s < 0.14) b -= 0.22; else if (s > rch - 0.10) b -= 0.28;
            b = Math.min(0.999, Math.max(0, b));
            ch = PETAL_SHADE[Math.floor(b * PETAL_SHADE.length)];
            color = fl.pal[Math.floor(b * fl.pal.length)];
          } else if (s < fl.cr && fl.cpal) {
            const chk = (Math.floor(s * 9) + Math.floor((((u01 % 1) + 1) % 1) * 23)) & 1;
            const b = Math.min(0.999, Math.max(0, fl.kind === SUN ? 0.30 + 0.38 * chk + 0.5 * sh + 0.5 * bl + 0.5 * dim : 0.55 + 1.5 * sh + dim));
            ch = fl.kind === SUN ? (chk ? '@' : 'o') : (s < fl.cr * 0.55 ? '@' : 'o');
            color = fl.cpal[Math.floor(b * fl.cpal.length)];
          } else {
            let b = fl.base + sh + fl.tone[ti] + bl + dim + fl.slope * (s - 0.5);
            if (s > rch - 0.10) b -= 0.25;
            b = Math.min(0.999, Math.max(0, b));
            ch = PETAL_SHADE[Math.floor(b * PETAL_SHADE.length)];
            color = fl.pal[Math.floor(b * fl.pal.length)];
          }
          zbuf[idx] = zc; chars[idx] = ch; colors[idx] = color;
        }
      }
    }

    // Pontos estáticos + dinâmicos
    const drawPts = (plist) => {
      for (const [x, y, z, nx, ny, nz, pal, tone, two, ov, zb] of plist) {
        const xr = x * ca - z * sa, zr = x * sa + z * ca, yp = y - PIVOT_Y;
        const yt = yp * ct - zr * st, zt = yp * st + zr * ct;
        const f = CAM_DIST / (CAM_DIST - zt);
        const col = Math.floor(cx + xr * f * sxs), row = Math.floor(cy - yt * f * scale);
        if (row < 0 || row >= viewRows || col < 0 || col >= cols) continue;
        const zz = zt + zb, idx = row * cols + col;
        if (zz <= zbuf[idx]) continue;
        const nxr = nx * ca - nz * sa, nzr = nx * sa + nz * ca;
        const nyt = ny * ct - nzr * st, nzt = ny * st + nzr * ct;
        let dot = nxr * LX + nyt * LY + nzt * LZ;
        if (two && dot < 0) dot = -dot * 0.55;
        const b = Math.min(0.999, Math.max(0, AMBIENT + 0.70 * Math.max(0, dot) + tone));
        zbuf[idx] = zz;
        chars[idx] = ov || SHADE[Math.floor(b * SHADE.length)];
        colors[idx] = pal[Math.floor(b * pal.length)];
      }
    };
    drawPts(scene.pts);
    drawPts(dynamicPoints(t, scene.K));

    // Babies, brilhos e vaga-lumes
    const show = Math.min(1, Math.max(0, (t - 2.5) / 2.0));
    if (show > 0) {
      for (let i = 0; i < scene.babies.length; i++) {
        if (i / scene.babies.length > show) break;
        const [x, y, z, phase] = scene.babies[i];
        const [col, row, zt] = project(x, y, z);
        const star = Math.sin(t * 2 + phase) > 0.6;
        plot(col, row, zt + 0.02, star ? '*' : '·', star ? 231 : 255);
      }
      for (const [x, y, z, phase, speed] of scene.sparkles) {
        const [col, row, zt] = project(x, y, z);
        const tw = Math.sin(t * speed + phase);
        if (tw > 0.85) plot(col, row, zt, '*', 231);
        else if (tw > 0.4) plot(col, row, zt, '+', 225);
        else if (tw > 0) plot(col, row, zt, '·', 218);
      }
      for (const [rad, y0, omega, phase] of scene.flies) {
        const trail = [['*', 229], ['+', 223], ['·', 218], ['·', 175]];
        for (let k = 0; k < trail.length; k++) {
          const a = phase + t * omega - k * 0.10 * (omega > 0 ? 1 : -1);
          const yy = y0 + 0.08 * Math.sin(t * 0.9 + phase);
          const [col, row, zt] = project(rad * Math.cos(a), yy, rad * Math.sin(a));
          plot(col, row, zt + 0.1, trail[k][0], trail[k][1]);
        }
      }
    }

    // Desenho no canvas
    ctx.font = `500 ${fontSize}px "Fira Code", monospace`;
    ctx.textBaseline = 'top';
    let lastColor = -1;
    for (let r = 0; r < viewRows; r++) {
      const y = r * rowStep, base = r * cols;
      for (let c = 0; c < cols; c++) {
        const idx = base + c, ch = chars[idx];
        if (ch === ' ') continue;
        const colIdx = colors[idx];
        if (colIdx !== lastColor) { ctx.fillStyle = xtermCss(colIdx); lastColor = colIdx; }
        ctx.fillText(ch, c * colStep, y);
      }
    }

    fpsFrames++;
    if (now - fpsTimer >= 1000) {
      fpsEl.textContent = `${fpsFrames} FPS`;
      fpsFrames = 0;
      fpsTimer = now;
    }
    requestAnimationFrame(draw);
  }

  requestAnimationFrame(draw);

  // Neve leve
  const snowCanvas = document.getElementById('snow-canvas');
  const sctx = snowCanvas && snowCanvas.getContext('2d');
  let sw = 0, sh = 0;
  const flakes = Array.from({ length: 42 }, () => ({
    x: Math.random(), y: Math.random(), r: Math.random() * 1.6 + 0.6,
    vy: Math.random() * 0.0016 + 0.0006, vx: (Math.random() - 0.5) * 0.0007, a: Math.random() * 0.35 + 0.12
  }));
  const resizeSnow = () => {
    if (!snowCanvas) return;
    sw = snowCanvas.width = window.innerWidth;
    sh = snowCanvas.height = window.innerHeight;
  };
  window.addEventListener('resize', resizeSnow);
  resizeSnow();
  const tickSnow = () => {
    if (!sctx) return;
    sctx.clearRect(0, 0, sw, sh);
    for (const f of flakes) {
      f.y += f.vy; f.x += f.vx;
      if (f.y > 1) { f.y = -0.02; f.x = Math.random(); }
      if (f.x < 0) f.x = 1; if (f.x > 1) f.x = 0;
      sctx.beginPath();
      sctx.arc(f.x * sw, f.y * sh, f.r, 0, Math.PI * 2);
      sctx.fillStyle = `rgba(255, 245, 248, ${f.a})`;
      sctx.fill();
    }
    requestAnimationFrame(tickSnow);
  };
  requestAnimationFrame(tickSnow);
})();