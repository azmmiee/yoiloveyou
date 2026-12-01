/*
  BOUQUET — versi JavaScript dari bouquet.py (animasi ASCII 3D yang berputar).
  Dirender langsung di <canvas id="bouquetCanvas"> di halaman 2, jadi tetap
  bisa di-hosting sebagai web statis (tanpa Python, tanpa video).

  Kredit ide/kode asli: "@alishsharma on tiktok" (tertulis di kode Python aslinya).
  Mau menampilkan kreditnya di dalam animasi? Ubah SHOW_CREDIT jadi true.
*/
(function () {
  "use strict";
  window.__bouquet = "loaded";

  const stage = document.getElementById("bouquetStage");
  const canvas = document.getElementById("bouquetCanvas");
  if (!stage || !canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  /* ====== Pengaturan (sama seperti di kode Python) ====== */
  const FPS = 24;
  const SPIN_SPEED = 0.6;
  const TILT = 0.30;
  const CAM_DIST = 4.0;
  const MESSAGE = "for you ♥";   // tulisan di bawah bouquet
  const NUM_HEARTS = 18;
  const SHOW_CREDIT = false;
  const CREDIT = "@alishsharma on tiktok!";
  const CELL_TARGET_W = 4.6;     // makin kecil = makin detail (tapi karakter makin kecil)

  /* ====== Palet warna (kode warna terminal 256) ====== */
  const WHITE = [244, 248, 251, 254, 255, 231];
  const PINK = [125, 162, 168, 205, 211, 218, 225];
  const RED = [52, 88, 124, 160, 196, 203];
  const PURPLE = [54, 91, 97, 134, 140, 183];
  const YELLOW = [136, 178, 214, 220, 226, 229];
  const ORANGE = [130, 166, 202, 208, 214, 216];
  const GOLD_CENTER = [94, 136, 178, 214, 220];
  const DARK_CENTER = [52, 58, 94, 130, 136];
  const GREENS = [22, 28, 28, 34, 35, 71, 77, 114];
  const PAPER = [101, 144, 187, 223, 230, 231];
  const RIBBON = [88, 125, 161, 197, 204, 211];
  const HEART_COLORS = [161, 197, 204, 205, 211, 218];
  const MSG_COLORS = [161, 168, 205, 211, 218, 225, 218, 211, 205, 168];
  const SHADE = ".:-=+*%@";
  const PETAL_SHADE = "+*#%";
  const PIVOT_Y = 0.2;

  const _n = Math.hypot(-0.45, 0.6, 0.66);
  const LX = -0.45 / _n, LY = 0.6 / _n, LZ = 0.66 / _n;

  const DISC_TYPES = [
    [WHITE, GOLD_CENTER, 13],
    [PINK, GOLD_CENTER, 8],
    [RED, DARK_CENTER, 6],
    [PURPLE, GOLD_CENTER, 7],
    [YELLOW, DARK_CENTER, 12],
    [ORANGE, DARK_CENTER, 9],
  ];
  const TULIP_COLORS = [RED, PINK, YELLOW];

  /* xterm-256 -> css color */
  const colorCache = [];
  function xterm(i) {
    if (colorCache[i]) return colorCache[i];
    let r, g, b;
    if (i >= 232) {
      r = g = b = 8 + 10 * (i - 232);
    } else if (i >= 16) {
      const n = i - 16;
      const lv = (v) => (v === 0 ? 0 : 55 + 40 * v);
      r = lv(Math.floor(n / 36)); g = lv(Math.floor(n / 6) % 6); b = lv(n % 6);
    } else {
      r = g = b = 200;
    }
    return (colorCache[i] = `rgb(${r},${g},${b})`);
  }

  /* ====== Vektor kecil ====== */
  function norm(v) {
    const m = Math.hypot(v[0], v[1], v[2]) || 1;
    return [v[0] / m, v[1] / m, v[2] / m];
  }
  function cross(a, b) {
    return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  }
  function add(p, d, k) {
    return [p[0] + d[0] * k, p[1] + d[1] * k, p[2] + d[2] * k];
  }

  /* PRNG dengan seed (supaya bouquet selalu sama setiap dibuka) */
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* ====== Bangun adegan ====== */
  function buildScene() {
    const rand = mulberry32(21);
    const uniform = (a, b) => a + (b - a) * rand();
    const pts = [];
    const neck = [0.0, -0.12, 0.0];

    const C = [0.0, 0.12, 0.0], D = 0.64;
    const N = 10;
    const golden = Math.PI * (3 - Math.sqrt(5));
    const heads = [];
    for (let i = 0; i < N; i++) {
      const el = ((88 - 60 * Math.sqrt(i / (N - 1))) * Math.PI) / 180;
      const az = i * golden;
      const d = [Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az)];
      const pos = add(C, d, D * uniform(0.92, 1.05));
      heads.push([pos, norm(d)]);
    }

    const tulipSlots = [3, 8];
    const flowers = [];
    let discI = 0;
    heads.forEach(([pos, axis], idx) => {
      const base = add(pos, axis, -0.03);
      for (let j = 0; j < 70; j++) {
        const t = j / 69;
        pts.push([
          base[0] + (neck[0] - base[0]) * t,
          base[1] + (neck[1] - base[1]) * t,
          base[2] + (neck[2] - base[2]) * t,
          axis[0], 0.0, axis[2], GREENS, -0.15, true, null,
        ]);
      }
      if (tulipSlots.includes(idx)) {
        const nT = tulipSlots.filter((k) => k < idx).length;
        flowers.push([pos, "tulip", TULIP_COLORS[nT % TULIP_COLORS.length], null, 0,
          0.11, uniform(0, 6.28)]);
      } else {
        const [petals, center, nPet] = DISC_TYPES[discI % DISC_TYPES.length];
        discI++;
        flowers.push([pos, "disc", petals, center, nPet, uniform(0.12, 0.14), uniform(0, 6.28)]);
      }
    });

    // daun
    for (let i = 0; i < 8; i++) {
      const a = ((i + 0.4) / 8) * 2 * Math.PI;
      const c = Math.cos(a), s = Math.sin(a);
      const base = [0.26 * c, 0.30, 0.26 * s];
      const d = norm([c, 0.15, s]);
      const side = [-s, 0.0, c];
      const n = norm(cross(side, d));
      const L = 0.30, W = 0.07;
      for (let ti = 0; ti < 32; ti++) {
        const t = ti / 31;
        for (let wi = -5; wi <= 5; wi++) {
          const w = wi / 5;
          const curl = 0.025 * w * w;
          pts.push([
            base[0] + d[0] * L * t + side[0] * W * Math.sin(Math.PI * t) * w + n[0] * curl,
            base[1] + d[1] * L * t - 0.10 * t * t + n[1] * curl,
            base[2] + d[2] * L * t + side[2] * W * Math.sin(Math.PI * t) * w + n[2] * curl,
            n[0], n[1], n[2], GREENS, wi === 0 ? -0.25 : 0.0, true, null,
          ]);
        }
      }
    }

    // kertas pembungkus (kerucut)
    const y0 = -0.20, y1 = 0.30, r0 = 0.06, r1 = 0.36;
    const k = (r1 - r0) / (y1 - y0);
    const rings = 50;
    for (let i = 0; i < rings; i++) {
      const t = i / (rings - 1);
      const r = r0 + (r1 - r0) * t;
      const count = Math.max(8, Math.floor(170 * r));
      for (let j = 0; j < count; j++) {
        const ph = ((j + rand()) / count) * 2 * Math.PI;
        const c = Math.cos(ph), s = Math.sin(ph);
        let y = y0 + (y1 - y0) * t;
        if (t > 0.9) y += 0.03 * Math.sin(9 * ph);
        const fold = 0.3 * (Math.abs(Math.sin(5 * ph)) - 0.6);
        const nn = norm([c, -k, s]);
        pts.push([r * c, y, r * s, nn[0], nn[1], nn[2], PAPER, fold, false, null]);
      }
    }

    // batang di bawah
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * 2 * Math.PI;
      const sx = 0.025 * Math.cos(a), sz = 0.025 * Math.sin(a);
      for (let j = 0; j < 40; j++) {
        const t = j / 39;
        pts.push([sx * (1 + 1.2 * t), -0.20 - 0.30 * t, sz * (1 + 1.2 * t),
          Math.cos(a), 0.0, Math.sin(a), GREENS, -0.1, true, null]);
      }
    }

    // pita
    const by = -0.12;
    const br = r0 + k * (by - y0) + 0.01;
    for (let j = 0; j < 90; j++) {
      const ph = (j / 90) * 2 * Math.PI;
      for (const dy of [-0.012, 0.0, 0.012]) {
        pts.push([br * Math.cos(ph), by + dy, br * Math.sin(ph),
          Math.cos(ph), 0.0, Math.sin(ph), RIBBON, 0.0, false, null]);
      }
    }
    const knot = [0.0, by, br + 0.01];
    for (const side of [-1, 1]) {
      for (let j = 0; j < 70; j++) {
        const a = (j / 70) * 2 * Math.PI;
        const lx = side * (0.07 + 0.07 * Math.cos(a));
        const ly = 0.04 * Math.sin(a) + (0.02 * (0.07 + 0.07 * Math.cos(a))) / 0.14;
        for (const fill of [1.0, 0.7]) {
          pts.push([knot[0] + lx * fill, knot[1] + ly * fill, knot[2] + 0.01,
            side * 0.3, 0.2, 0.93, RIBBON, 0.1, true, null]);
        }
      }
      for (let j = 0; j < 30; j++) {
        const t = j / 29;
        pts.push([knot[0] + side * 0.06 * t, knot[1] - 0.15 * t, knot[2] + 0.015,
          side * 0.2, 0.0, 0.98, RIBBON, -0.05 + 0.05 * Math.sin(t * 9), true, null]);
      }
    }
    for (const dx of [-0.01, 0.0, 0.01]) {
      pts.push([dx, by, knot[2] + 0.02, 0, 0, 1, RIBBON, 0.2, true, "@"]);
    }

    // bunga kecil (baby's breath) & kilau
    const babies = [];
    for (let i = 0; i < 90; i++) {
      const a = rand() * 2 * Math.PI;
      const el = uniform(0.3, 1.4);
      const rr = uniform(0.40, 0.58);
      babies.push([rr * Math.cos(a) * Math.cos(el), C[1] + rr * Math.sin(el),
        rr * Math.sin(a) * Math.cos(el), uniform(0, 6.28)]);
    }
    const sparkles = [];
    for (let i = 0; i < 30; i++) {
      const a = rand() * 2 * Math.PI;
      const rr = uniform(0.75, 0.95);
      sparkles.push([rr * Math.cos(a), uniform(-0.3, 1.0), rr * Math.sin(a),
        uniform(0, 6.28), uniform(1.5, 4.0)]);
    }
    return { pts, flowers, babies, sparkles };
  }

  const scene = buildScene();
  const hearts = [];

  function updateHearts(dt) {
    while (hearts.length < NUM_HEARTS) {
      hearts.push([Math.random(), 1.0 + Math.random(), 0.03 + Math.random() * 0.05,
        Math.random() * 6.28, HEART_COLORS[Math.floor(Math.random() * HEART_COLORS.length)]]);
    }
    for (const h of hearts) {
      h[1] -= h[2] * dt;
      if (h[1] < 0) {
        h[0] = Math.random();
        h[1] = 1.0;
        h[4] = HEART_COLORS[Math.floor(Math.random() * HEART_COLORS.length)];
      }
    }
  }

  /* ====== Render satu frame ke grid karakter ====== */
  function renderGrid(t, cols, rows) {
    const reserved = SHOW_CREDIT ? 2 : 1;
    const viewRows = rows - reserved;
    const chars = new Array(rows * cols).fill("");
    const colors = new Int16Array(rows * cols);
    const zbuf = new Float32Array(rows * cols).fill(-1e9);

    const scale = Math.max(1.0, Math.min((viewRows - 2) / 1.45, (cols - 2) / 2.7));
    const sxScale = scale * 2.0;
    const cx = cols / 2;
    const cy = 1 + 0.78 * scale;

    const ang = t * SPIN_SPEED;
    const ca = Math.cos(ang), sa = Math.sin(ang);
    const ct = Math.cos(TILT), st = Math.sin(TILT);

    function projectF(x, y, z) {
      const xr = x * ca - z * sa;
      const zr = x * sa + z * ca;
      const yp = y - PIVOT_Y;
      const yt = yp * ct - zr * st;
      const zt = yp * st + zr * ct;
      const f = CAM_DIST / (CAM_DIST - zt);
      return [cx + xr * f * sxScale, cy - yt * f * scale, zt, f];
    }
    function project(x, y, z) {
      const p = projectF(x, y, z);
      return [Math.trunc(p[0]), Math.trunc(p[1]), p[2]];
    }
    function plot(col, row, z, ch, color) {
      if (row >= 0 && row < viewRows && col >= 0 && col < cols) {
        const i = row * cols + col;
        if (z > zbuf[i]) { zbuf[i] = z; chars[i] = ch; colors[i] = color; }
      }
    }
    const clamp01 = (b) => Math.min(0.999, Math.max(0.0, b));

    // hati yang melayang
    for (const [x, y, , phase, color] of hearts) {
      const raw = Math.trunc((x + 0.015 * Math.sin(t * 1.2 + phase)) * cols);
      plot(((raw % cols) + cols) % cols, Math.trunc(y * viewRows), -50, "♥", color);
    }

    // titik-titik 3D (batang, daun, kertas, pita)
    for (const [x, y, z, nx, ny, nz, pal, tone, twoSided, override] of scene.pts) {
      const [col, row, zt] = project(x, y, z);
      const nxr = nx * ca - nz * sa;
      const nzr = nx * sa + nz * ca;
      const nyt = ny * ct - nzr * st;
      const nzt = ny * st + nzr * ct;
      let dot = nxr * LX + nyt * LY + nzt * LZ;
      if (twoSided && dot < 0) dot = -dot * 0.55;
      const b = clamp01(0.25 + 0.75 * Math.max(0.0, dot) + tone);
      const ch = override || SHADE[Math.floor(b * SHADE.length)];
      plot(col, row, zt, ch, pal[Math.floor(b * pal.length)]);
    }

    // kepala bunga
    for (const [[x, y, z], kind, pal, cpal, nPet, R, seed] of scene.flowers) {
      const [fx, fy, zt, f] = projectF(x, y, z);
      const rx = R * f * sxScale, ry = R * f * scale;
      const dim = -0.4 * (1 - Math.min(1.0, Math.max(0.0, (zt + 0.6) / 1.2)));
      const rot = seed + ang * 0.7;
      for (let row = Math.trunc(fy - ry) - 1; row < Math.trunc(fy + ry) + 2; row++) {
        const dy = (row + 0.5 - fy) / ry;
        for (let col = Math.trunc(fx - rx) - 1; col < Math.trunc(fx + rx) + 2; col++) {
          const dx = (col + 0.5 - fx) / rx;
          if (kind === "disc") {
            const s = Math.sqrt(dx * dx + dy * dy);
            if (s > 1.0) continue;
            if (s < 0.3) {
              const b = clamp01(0.55 - 0.35 * dx - 0.35 * dy + dim);
              plot(col, row, zt + 0.06, s < 0.17 ? "@" : "o", cpal[Math.floor(b * cpal.length)]);
              continue;
            }
            const ph = Math.atan2(dy, dx);
            const reach = 0.32 + 0.68 * Math.pow(Math.abs(Math.cos((nPet * (ph + rot)) / 2)), 0.7);
            if (s > reach) continue;
            const edge = s > reach - 0.14 ? -0.22 : 0.0;
            const b = clamp01(0.62 - 0.22 * dx - 0.28 * dy + 0.12 * s + edge + dim);
            plot(col, row, zt + 0.04 * (1 - s),
              PETAL_SHADE[Math.floor(b * PETAL_SHADE.length)], pal[Math.floor(b * pal.length)]);
          } else {
            const v = (1 - dy) / 2;
            if (v < 0 || v > 1) continue;
            const hw = 0.62 * Math.sin(Math.PI * 0.5 * Math.min(1.0, v * 1.5 + 0.05));
            if (hw <= 0 || Math.abs(dx) > hw) continue;
            const xn = dx / hw;
            if (v > 0.72 + 0.28 * Math.pow(Math.cos(1.5 * Math.PI * xn), 2)) continue;
            const seam = Math.abs(Math.abs(xn) - 0.33) < 0.12 && v > 0.3 ? -0.25 : 0.0;
            const b = clamp01(0.55 - 0.3 * xn + 0.1 * v + seam + dim);
            plot(col, row, zt + 0.03,
              PETAL_SHADE[Math.floor(b * PETAL_SHADE.length)], pal[Math.floor(b * pal.length)]);
          }
        }
      }
    }

    // bunga-bunga kecil
    for (const [x, y, z, phase] of scene.babies) {
      const [col, row, zt] = project(x, y, z);
      const star = Math.sin(t * 2 + phase) > 0.6;
      plot(col, row, zt + 0.02, star ? "*" : "·", star ? 231 : 255);
    }

    // kilau
    for (const [x, y, z, phase, speed] of scene.sparkles) {
      const [col, row, zt] = project(x, y, z);
      const tw = Math.sin(t * speed + phase);
      if (tw > 0.85) plot(col, row, zt, "*", 231);
      else if (tw > 0.4) plot(col, row, zt, "+", 225);
      else if (tw > 0.0) plot(col, row, zt, "·", 218);
    }

    // tulisan
    const mrow = viewRows;
    const start = Math.max(0, Math.floor((cols - MESSAGE.length) / 2));
    const shift = Math.floor(t * 6);
    [...MESSAGE].forEach((ch, i) => {
      if (start + i < cols) {
        chars[mrow * cols + start + i] = ch;
        colors[mrow * cols + start + i] = MSG_COLORS[(i + shift) % MSG_COLORS.length];
      }
    });
    if (SHOW_CREDIT) {
      const hs = Math.max(0, Math.floor((cols - CREDIT.length) / 2));
      [...CREDIT].forEach((ch, i) => {
        if (hs + i < cols) {
          chars[(rows - 1) * cols + hs + i] = ch;
          colors[(rows - 1) * cols + hs + i] = 238;
        }
      });
    }
    return { chars, colors };
  }

  /* ====== Canvas, ukuran, dan loop animasi ====== */
  const FONT = '"DejaVu Sans Mono", ui-monospace, Menlo, Consolas, monospace';

  /* "view" = satu canvas + ukuran grid karakternya (ada 2: kartu kecil & layar penuh) */
  function makeView(canvas, cellTarget) {
    return { canvas, ctx: canvas.getContext("2d"), cellTarget, W: 0, H: 0, cols: 0, rows: 0, cellW: 0, cellH: 0 };
  }
  function sizeView(v, w, h) {
    if (!w || !h) return false;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    v.W = w; v.H = h;
    v.canvas.width = Math.round(w * dpr);
    v.canvas.height = Math.round(h * dpr);
    v.canvas.style.width = w + "px";
    v.canvas.style.height = h + "px";
    v.cols = Math.max(36, Math.round(w / v.cellTarget));
    v.cellW = w / v.cols;
    v.cellH = v.cellW * 2;
    v.rows = Math.max(12, Math.floor(h / v.cellH));
    v.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    v.ctx.font = "bold " + (v.cellW / 0.6).toFixed(2) + "px " + FONT;
    v.ctx.textAlign = "center";
    v.ctx.textBaseline = "middle";
    return true;
  }
  function drawView(v, t) {
    if (!v.cols) return;
    const { chars, colors } = renderGrid(t, v.cols, v.rows);
    const ctx = v.ctx;
    ctx.clearRect(0, 0, v.W, v.H);
    const offY = (v.H - v.rows * v.cellH) / 2;
    let last = -1;
    for (let r = 0; r < v.rows; r++) {
      for (let c = 0; c < v.cols; c++) {
        const ch = chars[r * v.cols + c];
        if (!ch) continue;
        const col = colors[r * v.cols + c];
        if (col !== last) { ctx.fillStyle = xterm(col); last = col; }
        ctx.fillText(ch, (c + 0.5) * v.cellW, offY + (r + 0.5) * v.cellH);
      }
    }
  }

  const main = makeView(canvas, CELL_TARGET_W);
  let big = null;           // view layar penuh (ada saat dibuka)
  let overlay = null;
  let lastFocus = null;

  const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let running = false, visible = true;
  const t0 = performance.now();
  let lastFrame = t0, lastDraw = 0;

  const now_t = () => (performance.now() - t0) / 1000;
  function drawActive(t) { drawView(big || main, t); }

  function frame(now) {
    if (!running) return;
    requestAnimationFrame(frame);
    if (now - lastDraw < 1000 / FPS - 2) return;
    const dt = Math.min(0.1, (now - lastFrame) / 1000);
    lastFrame = now;
    lastDraw = now;
    updateHearts(dt);
    drawActive((now - t0) / 1000);
  }
  function play() {
    if (running || reduceMotion || !(visible || big) || document.hidden) return;
    running = true;
    lastFrame = performance.now();
    requestAnimationFrame(frame);
  }
  function pause() { running = false; }

  /* ====== Layar penuh ====== */
  function bigSize() {
    return [Math.min(window.innerWidth - 32, 1100), Math.min(window.innerHeight - 120, 820)];
  }
  function openBig() {
    if (overlay) return;
    lastFocus = document.activeElement;
    overlay = document.createElement("div");
    overlay.className = "bouquet-lightbox";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-label", "Bouquet");
    overlay.innerHTML =
      '<button class="bouquet-close" type="button" aria-label="Tutup">✕</button>' +
      '<canvas class="bouquet-big" role="img" aria-label="A bouquet of flowers slowly spinning"></canvas>' +
      '<p class="bouquet-lightbox-hint">ketuk di mana saja untuk menutup</p>';
    document.body.appendChild(overlay);
    document.body.style.overflow = "hidden";

    big = makeView(overlay.querySelector("canvas"), 6.2);
    const [w, h] = bigSize();
    sizeView(big, w, h);
    drawView(big, now_t());

    overlay.addEventListener("click", closeBig);
    overlay.querySelector(".bouquet-close").focus({ preventScroll: true });
    requestAnimationFrame(() => overlay && overlay.classList.add("is-open"));
    play();
  }
  function closeBig() {
    if (!overlay) return;
    const el = overlay;
    overlay = null;
    big = null;
    el.classList.remove("is-open");
    setTimeout(() => el.remove(), 300);
    document.body.style.overflow = "";
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
    drawView(main, now_t());
  }
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeBig(); });
  window.addEventListener("resize", () => {
    if (big) {
      const [w, h] = bigSize();
      sizeView(big, w, h);
      if (!running) drawView(big, now_t());
    }
  });

  /* ====== Kartu kecil: bisa diketuk untuk memperbesar ====== */
  function makeExpandable() {
    stage.setAttribute("role", "button");
    stage.setAttribute("tabindex", "0");
    stage.setAttribute("aria-label", "Perbesar bouquet");
    const badge = document.createElement("span");
    badge.className = "bouquet-expand";
    badge.setAttribute("aria-hidden", "true");
    badge.textContent = "⤢ perbesar";
    stage.appendChild(badge);
    stage.addEventListener("click", openBig);
    stage.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openBig(); }
    });
  }

  function init() {
    sizeView(main, stage.clientWidth, stage.clientHeight);
    if (!main.cols) { requestAnimationFrame(init); return; }
    updateHearts(0.016);
    drawView(main, 2.0);
    stage.classList.add("has-video"); // menyembunyikan placeholder, menampilkan canvas
    makeExpandable();
    play();
  }

  new ResizeObserver(() => {
    if (sizeView(main, stage.clientWidth, stage.clientHeight) && !running && !big) drawView(main, now_t());
  }).observe(stage);
  if ("IntersectionObserver" in window) {
    new IntersectionObserver((e) => {
      visible = e[0].isIntersecting;
      visible ? play() : pause();
    }, { threshold: 0.05 }).observe(stage);
  }
  document.addEventListener("visibilitychange", () => (document.hidden ? pause() : play()));

  try { init(); } catch (err) { window.__bouquet = "error: " + err.message; console.error(err); }
})();
