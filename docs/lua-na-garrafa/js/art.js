'use strict';
// Desenhos em estilo xilogravura de cordel: tinta preta sobre papel colorido, com talhos na madeira.
const INK = '#1b1320', CREAM = '#fff6df', RED = '#d8202c';
const THEMES = [
  { nome: 'Mata', paper: '#86c07a', hot: '#d8202c' },
  { nome: 'Igarapé', paper: '#5cb8c6', hot: '#d8202c' },
  { nome: 'Fogo', paper: '#ffab3d', hot: '#c4161f' },
  { nome: 'Serra', paper: '#b3a4e3', hot: '#d8202c' },
  { nome: 'Toca', paper: '#ee8fb2', hot: '#a3123a' },
];
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function mix(a, b, t) {
  const p = (h, i) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
  return '#' + [0, 1, 2].map((i) => Math.round(p(a, i) * (1 - t) + p(b, i) * t).toString(16).padStart(2, '0')).join('');
}

// ---- traços básicos ----
function poly(c, pts, fill) { c.beginPath(); for (let i = 0; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.closePath(); if (fill) { c.fillStyle = fill; c.fill(); } }
function blob(c, x, y, rx, ry, fill, seed = 1, j = 0.07, n = 18) {
  const r = rng(seed * 97 + 5), p = [];
  for (let i = 0; i < n; i++) { const a = i / n * TAU, k = 1 + (r() - 0.5) * 2 * j; p.push(x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k); }
  poly(c, p, fill);
}
// talho: risco que afina nas duas pontas, a marca da goiva na madeira
function cut(c, x1, y1, x2, y2, w, col) {
  const dx = x2 - x1, dy = y2 - y1, l = Math.hypot(dx, dy) || 1, nx = -dy / l * w / 2, ny = dx / l * w / 2, mx = x1 + dx * 0.4, my = y1 + dy * 0.4;
  poly(c, [x1, y1, mx + nx, my + ny, x2, y2, mx - nx, my - ny], col);
}
function leaf(c, x, y, a, len, col, vein) {
  c.save(); c.translate(x, y); c.rotate(a);
  poly(c, [0, 0, len * 0.3, -len * 0.2, len * 0.7, -len * 0.16, len, 0, len * 0.65, len * 0.17, len * 0.25, len * 0.18], col);
  if (vein) cut(c, len * 0.1, 0, len * 0.9, 0, 1.6, vein);
  c.restore();
}
function flame(c, x, y, w, h, t, col, seed = 0) {
  const s = Math.sin(t * 9 + seed) * w * 0.18, q = Math.sin(t * 13 + seed * 2) * w * 0.14;
  poly(c, [x - w * 0.5, y, x - w * 0.55, y - h * 0.35, x - w * 0.3 + q, y - h * 0.72, x - w * 0.18, y - h * 0.45, x + s, y - h, x + w * 0.2, y - h * 0.5, x + w * 0.38 + q, y - h * 0.68, x + w * 0.55, y - h * 0.3, x + w * 0.5, y], col);
}

// ---- cache de figuras já desenhadas ----
const Sprites = {
  map: new Map(), scale: 2,
  reset(scale) { this.map.clear(); this.scale = scale; },
  draw(c, key, w, h, x, y, fn, rot = 0, sx = 1, sy = 1) {
    let s = this.map.get(key);
    if (!s) {
      s = document.createElement('canvas'); s.width = Math.ceil(w * this.scale); s.height = Math.ceil(h * this.scale);
      const k = s.getContext('2d'); k.scale(this.scale, this.scale); k.translate(w / 2, h / 2); fn(k); this.map.set(key, s);
    }
    c.save(); c.translate(x, y); if (rot) c.rotate(rot); if (sx !== 1 || sy !== 1) c.scale(sx, sy); c.drawImage(s, -w / 2, -h / 2, w, h); c.restore();
  },
};

// ---- Saci ----
// Pés em (0,0). pose: vy (subindo > 0), lean (-1..1), squash, spin (0..1), cap (cor do gorro), t
function drawSaci(c, x, y, o = {}) {
  const { vy = 0, lean = 0, squash = 0, cap = RED, t = 0, spin = 0, k = 1, blink = false } = o;
  const up = clamp(vy / 700, -1, 1);
  c.save(); c.translate(x, y); c.scale(k * (1 + squash * 0.25), k * (1 - squash * 0.28));
  if (spin > 0) {
    c.lineCap = 'round';
    for (let i = 0; i < 7; i++) {
      const yy = 16 - i * 9, r = 7 + i * 5.2, a = t * 16 + i * 0.9;
      c.beginPath(); c.ellipse(Math.sin(t * 9 + i) * 3, yy, r, r * 0.3, 0, a, a + 4.4); c.strokeStyle = INK; c.lineWidth = 7 - i * 0.3; c.stroke(); c.strokeStyle = CREAM; c.lineWidth = 3.6; c.stroke();
    }
  }
  c.rotate(lean * 0.22 + (spin > 0 ? Math.sin(t * 24) * 0.16 : 0));
  const knee = up > 0 ? 0 : -up * 5, arm = up > 0 ? 0.5 + up * 1.1 : 0.9 + Math.sin(t * 14) * 0.25;
  const hipY = -19 + knee * 0.4, hx = lean * 2, hy = -45 + knee * 0.3;
  const tip = -lean * 13 - 4, tipY = hy - 20 + clamp(up, -1, 1) * 9;
  const skin = '#7b4429', luz = '#a8653f';
  const leg = () => { c.beginPath(); c.moveTo(0, hipY); c.lineTo(knee, -10); c.lineTo(0, -2); c.lineTo(7, -2); };
  const arms = () => { for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 6, -33); c.lineTo(s * (13 + Math.cos(arm) * 2), -33 - Math.sin(arm - 0.6) * 9); c.lineTo(s * 17, -36 - Math.sin(arm) * 13); c.stroke(); } };
  const body = () => poly(c, [-7, -36, 7, -36, 9, -20, 7, -14, -7, -14, -9, -20]);
  const head = () => { c.beginPath(); c.ellipse(hx, hy, 11.5, 11, 0, 0, TAU); };
  const gorro = () => { const px = hx + tip * 1.5, py = hy - 21 - up * 7; poly(c, [hx - 13, hy - 3, hx - 11, hy - 13, hx - 5, hy - 20, px - 3, py - 4, px + 4, py + 3, hx + 6, hy - 17, hx + 11, hy - 11, hx + 13, hy - 3, hx + 5, hy - 6, hx - 5, hy - 6]); };
  c.lineCap = 'round'; c.lineJoin = 'round';
  // contorno claro: o jogador se destaca de tudo que é tinta
  c.strokeStyle = CREAM; c.lineWidth = 13; leg(); c.stroke(); c.lineWidth = 12; arms();
  c.lineWidth = 7; body(); c.stroke(); head(); c.stroke(); gorro(); c.stroke();
  c.strokeStyle = skin; c.lineWidth = 6.5; leg(); c.stroke(); c.lineWidth = 5; arms();
  body(); c.fillStyle = skin; c.fill();
  poly(c, [-9, -23, 9, -23, 8, -13, 3, -11, -7, -12], cap);
  cut(c, -5, -33, -6, -25, 2, luz);
  head(); c.fillStyle = skin; c.fill();
  const ex = hx + lean * 3, ey = hy + 1 - up * 1.5;
  for (const s of [-1, 1]) {
    const x = ex + s * 4.6; cut(c, x - 3, ey - 4.2, x + 3, ey - 4.6, 1.7, INK);
    if (blink) cut(c, x - 3, ey, x + 3, ey, 1.6, INK);
    else { cut(c, x - 3.8, ey, x + 3.8, ey, 5, CREAM); c.beginPath(); c.arc(x + lean * 0.9, ey - up * 0.4, 1.7, 0, TAU); c.fillStyle = INK; c.fill(); }
  }
  cut(c, ex, ey + 1, ex + 1, ey + 4, 1.6, luz); c.beginPath(); c.arc(ex, ey + 2.6, 4, 0.45, Math.PI - 0.45); c.strokeStyle = INK; c.lineWidth = 1.7; c.stroke();
  gorro(); c.fillStyle = cap; c.fill();
  cut(c, hx - 6, hy - 11, hx - 1, hy - 18, 2, CREAM); cut(c, hx + 3, hy - 9, hx + 4, hy - 15, 1.6, CREAM);
  c.restore();
}

// ---- figuras (centro em 0,0) ----
const Fig = {
  peneira(c, th) {
    blob(c, 0, 0, 27, 27, CREAM, 3, 0.03, 26); blob(c, 0, 0, 24.5, 24.5, INK, 4, 0.03, 26); blob(c, 0, 0, 18, 18, th.hot, 5, 0.03, 22);
    c.save(); c.beginPath(); c.arc(0, 0, 17, 0, TAU); c.clip();
    for (let i = -3; i <= 3; i++) { cut(c, i * 6, -20, i * 6 + 1, 20, 2.6, INK); cut(c, -20, i * 6, 20, i * 6 + 1, 2.6, INK); }
    c.restore();
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; cut(c, Math.cos(a) * 19, Math.sin(a) * 19, Math.cos(a + 0.2) * 24, Math.sin(a + 0.2) * 24, 2, CREAM); }
  },
  garrafa(c, saci, lua) {
    poly(c, [-7, -26, 7, -26, 8, -14, 15, -6, 16, 22, 12, 27, -12, 27, -16, 22, -15, -6, -8, -14], INK);
    poly(c, [-4, -20, 4, -20, 5, -12, 12, -4, 12, 21, 9, 24, -9, 24, -12, 21, -12, -4, -5, -12], lua ? '#2d3a8c' : CREAM);
    poly(c, [-6, -33, 6, -33, 5, -23, -5, -23], RED);
    if (saci) drawSaci(c, 0, 21, { k: 0.52 });
    if (lua) { c.save(); c.translate(0, 9); Fig.lua(c, 7.8); c.restore(); cut(c, -3, -18, -4, -8, 2, CREAM); } else cut(c, 9, -2, 9, 15, 3, INK);
  },
  pocao(c, th) {
    poly(c, [-4, -14, 4, -14, 4, -6, 11, 4, 9, 13, -9, 13, -11, 4, -4, -6], CREAM); poly(c, [-3, -12, 3, -12, 3, -5, 9, 4, 7, 11, -7, 11, -9, 4, -3, -5], INK);
    poly(c, [-7, 4, 7, 3, 6, 9, -6, 9], th.hot);
  },
  boto(c, th) {
    const b = [-52, 6, -34, -14, -8, -21, 0, -34, 10, -20, 30, -13, 44, -4, 62, 0, 62, 5, 44, 8, 24, 14, 6, 15, -4, 28, -10, 14, -34, 13, -50, 14, -64, 26, -60, 10, -68, -4];
    c.lineJoin = 'round'; poly(c, b); c.strokeStyle = CREAM; c.lineWidth = 6; c.stroke(); poly(c, b, INK);
    for (let i = 0; i < 6; i++) cut(c, -36 + i * 12, 5, -28 + i * 12, 11, 2.4, th.paper);
    cut(c, -30, -8, 22, -9, 2.6, th.paper); cut(c, 44, 2, 60, 3, 1.8, th.paper); c.beginPath(); c.arc(34, -3, 2.8, 0, TAU); c.fillStyle = CREAM; c.fill();
  },
  iara(c, th) {
    poly(c, [-18, -52, 0, -62, 20, -50, 27, -20, 31, 20, 18, 40, 14, 4, -12, 4, -20, 40, -31, 18, -26, -20], INK);
    for (let i = 0; i < 4; i++) { cut(c, -20 - i * 2, -34 + i * 14, -23 - i, -14 + i * 14, 2.6, th.paper); cut(c, 20 + i * 2, -34 + i * 14, 24 + i, -14 + i * 14, 2.6, th.paper); }
    blob(c, 0, -34, 13, 15, '#a9623d', 6, 0.02); poly(c, [-6, -22, 6, -22, 15, -10, 11, 16, 14, 34, -14, 34, -11, 16, -15, -10], '#a9623d');
    poly(c, [-12, -6, 12, -6, 9, 5, -9, 5], CREAM); poly(c, [-14, -36, -9, -49, 9, -49, 14, -36, 4, -43, -5, -43], INK);
    cut(c, -8, -33, -2, -33, 2.4, INK); cut(c, 2, -33, 8, -33, 2.4, INK); blob(c, 0, -26, 2.8, 3.4, RED, 2, 0.02);
    poly(c, [-16, 24, 16, 24, 14, 60, 26, 72, 0, 66, -26, 72, -13, 60], INK);
    for (let r = 0; r < 4; r++) for (let i = -1; i <= 1; i++) { c.beginPath(); c.arc(i * 8 + (r % 2) * 4 - 2, 32 + r * 8, 3.4, 0, Math.PI); c.strokeStyle = th.paper; c.lineWidth = 1.6; c.stroke(); }
    poly(c, [8, -50, 15, -58, 20, -50, 28, -48, 21, -42, 20, -34, 13, -40, 5, -42], CREAM);
  },
  curupira(c, th) {
    for (const s of [-1, 1]) { poly(c, [s * 3, 10, s * 10, 10, s * 9, 31, s * 4, 31], '#8b4a2b'); }
    // pés virados para trás
    poly(c, [2, 29, 9, 29, 9, 35, -5, 35, -4, 31], '#8b4a2b'); poly(c, [-10, 29, -3, 29, -4, 35, -19, 35, -18, 31], '#8b4a2b');
    poly(c, [-11, -10, 11, -10, 12, 12, -12, 12], '#8b4a2b'); poly(c, [-12, 5, 12, 4, 15, 18, 5, 15, 0, 20, -6, 15, -15, 18], INK);
    c.lineCap = 'round'; c.strokeStyle = '#8b4a2b'; c.lineWidth = 6; c.beginPath(); c.moveTo(-9, -6); c.lineTo(-20, 4); c.lineTo(-22, -8); c.moveTo(9, -6); c.lineTo(20, 2); c.stroke();
    poly(c, [-17, -18, -24, -34, -16, -32, -19, -50, -9, -41, -5, -58, 3, -43, 12, -56, 12, -40, 23, -46, 18, -30, 25, -26, 16, -16, 10, -28, -9, -28], RED);
    blob(c, 0, -21, 13, 13, '#8b4a2b', 8, 0.02); poly(c, [-14, -23, -11, -34, 0, -30, 11, -35, 14, -23, 6, -28, -5, -27], RED);
    for (const s of [-1, 1]) { blob(c, s * 5, -20, 3.2, 3.6, CREAM, 2, 0.02); blob(c, s * 5, -20, 1.5, 1.9, INK, 2, 0.02); }
    cut(c, -6, -13, 6, -12, 3, CREAM); cut(c, -7, -8, -6, 3, 2, th.paper); cut(c, -1, -8, 0, 3, 2, th.paper);
  },
  mula(c, th) {
    const b = [-60, -18, -46, -30, 0, -26, 30, -32, 44, -48, 56, -46, 54, -28, 44, -8, 40, 2, 62, 16, 74, 30, 66, 32, 52, 22, 28, 8, 8, 6, -22, 8, -34, 16, -52, 30, -70, 36, -72, 29, -58, 18, -52, 2];
    c.lineJoin = 'round'; poly(c, b); c.strokeStyle = CREAM; c.lineWidth = 6; c.stroke(); poly(c, b, INK);
    poly(c, [-58, -20, -78, -30, -92, -18, -80, -16, -90, -2, -74, -8, -60, -8], INK);
    poly(c, [-40, 0, -28, 4, -26, 18, -36, 34, -48, 40, -46, 33, -40, 26], INK); poly(c, [24, 0, 36, 4, 42, 24, 50, 38, 42, 38, 34, 26], INK);
    for (let i = 0; i < 6; i++) cut(c, -44 + i * 13, -20, -38 + i * 13, 0, 3, th.paper); cut(c, 34, -26, 44, -40, 3, th.paper);
  },
  cuca(c, th) {
    // vestido
    const d = [-20, -4, 20, -4, 34, 30, 44, 62, 24, 56, 8, 66, -8, 57, -24, 66, -44, 60, -34, 30];
    c.lineJoin = 'round'; poly(c, d); c.strokeStyle = CREAM; c.lineWidth = 6; c.stroke();
    poly(c, d, INK); for (let i = 0; i < 6; i++) cut(c, -14 + i * 5.6, 6, -30 + i * 12, 52, 3.6, i % 2 ? th.paper : th.hot);
    // braços
    c.lineCap = 'round'; c.strokeStyle = CREAM; c.lineWidth = 15; const arms = () => { c.beginPath(); c.moveTo(-18, 4); c.lineTo(-40, -4); c.lineTo(-46, -24); c.moveTo(18, 4); c.lineTo(40, -2); c.lineTo(48, -22); c.stroke(); };
    arms(); c.strokeStyle = '#3e7d3a'; c.lineWidth = 10; arms();
    for (const s of [-1, 1]) for (let i = -1; i <= 1; i++) cut(c, s * 47 + i * 4, -26, s * 47 + i * 8, -38, 4, INK);
    // cabeleira
    poly(c, [-30, -10, -40, -34, -33, -36, -38, -58, -24, -54, -22, -74, -8, -62, 2, -78, 10, -62, 26, -72, 26, -54, 40, -54, 34, -36, 42, -28, 30, -8], '#f2c230');
    for (let i = 0; i < 7; i++) cut(c, -30 + i * 10, -24 - (i % 2) * 6, -26 + i * 9, -56, 3, INK);
    // cara de jacaré
    poly(c, [-18, -44, -10, -52, 10, -52, 18, -44, 20, -24, 26, -8, 22, 10, 8, 16, -8, 16, -22, 10, -26, -8, -20, -24], INK);
    poly(c, [-15, -42, -8, -48, 8, -48, 15, -42, 17, -24, 22, -8, 18, 6, 7, 12, -7, 12, -18, 6, -22, -8, -17, -24], '#3e7d3a');
    poly(c, [-22, -3, 22, -3, 19, 5, -19, 5], INK); for (let i = 0; i < 7; i++) { poly(c, [-19 + i * 5.6, -3, -14.5 + i * 5.6, -3, -17 + i * 5.6, 3], CREAM); }
    for (const s of [-1, 1]) { blob(c, s * 9, -34, 6.5, 6, CREAM, 3, 0.03); blob(c, s * 8, -33, 2, 4.6, INK, 3, 0.02); cut(c, s * 2, -39, s * 17, -46, 4.6, INK); cut(c, s * 5, -13, s * 8, -11, 4, INK); }
    for (let i = 0; i < 4; i++) { cut(c, -13 + i * 1.5, -24 + i * 4, -7, -24 + i * 4, 1.8, INK); cut(c, 7, -24 + i * 4, 13 - i * 1.5, -24 + i * 4, 1.8, INK); }
  },
  lua(c, r) {
    for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, l = i % 2 ? 1.35 : 1.6; cut(c, Math.cos(a) * r * 1.1, Math.sin(a) * r * 1.1, Math.cos(a) * r * l, Math.sin(a) * r * l, r * 0.09, CREAM); }
    blob(c, 0, 0, r, r, CREAM, 11, 0.02, 40); c.save(); c.scale(r / 40, r / 40);
    for (const s of [-1, 1]) { cut(c, s * 6, -8, s * 20, -8, 5, INK); cut(c, s * 6, -17, s * 20, -20, 3, INK); }
    poly(c, [-1, -8, 5, 7, -2, 8], INK); c.beginPath(); c.arc(0, 11, 12, 0.3, Math.PI - 0.3); c.strokeStyle = INK; c.lineWidth = 3; c.stroke();
    for (let i = 0; i < 5; i++) cut(c, 24 + i * 2, 4 + i * 5, 32 - i * 2, 10 + i * 5, 2.4, mix(CREAM, INK, 0.35)); c.restore();
  },
};

// cabeça e corpo do Boitatá, desenhados ao vivo na base da tela
function drawBoitata(c, th, x, sy, vh, t) {
  for (let i = 0; i < 12; i++) flame(c, i * 34 - 6, sy + 30, 48, 62 + Math.sin(t * 5 + i * 2) * 14, t + i, i % 2 ? '#e8432a' : th.hot, i);
  c.fillStyle = INK; c.beginPath(); c.moveTo(-10, sy + 22);
  for (let i = 0; i <= 20; i++) c.lineTo(i * 19 - 10, sy + 18 + Math.sin(i * 0.75 + t * 4) * 10);
  c.lineTo(380, vh + 20); c.lineTo(-10, vh + 20); c.fill();
  for (let r = 0; r < 6; r++) for (let i = 0; i < 15; i++) {
    const px = i * 26 + (r % 2) * 13 - 6, py = sy + 40 + r * 18 + Math.sin(px * 0.04 + t * 4) * 8;
    if (py < vh + 10) poly(c, [px, py - 6, px + 8, py, px, py + 6, px - 8, py], r % 2 ? th.paper : '#e8432a');
  }
  c.save(); c.translate(x, sy + 6 + Math.sin(t * 4) * 6); c.rotate(Math.sin(t * 3) * 0.08); c.lineJoin = 'round';
  const h = [-20, 30, -36, 20, -47, 4, -44, -10, -30, -20, -22, -36, -10, -42, 10, -42, 22, -36, 30, -20, 44, -10, 47, 4, 36, 20, 20, 30];
  const lg = Math.sin(t * 11) * 4; for (const [w, k] of [[10, CREAM], [5, '#e8432a']]) { c.strokeStyle = k; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, 24); c.lineTo(lg, 42); c.moveTo(lg, 42); c.lineTo(lg - 7, 52); c.moveTo(lg, 42); c.lineTo(lg + 7, 52); c.stroke(); }
  poly(c, h); c.strokeStyle = CREAM; c.lineWidth = 6; c.stroke(); poly(c, h, INK);
  for (const s of [-1, 1]) { blob(c, s * 16, -10, 10, 11, '#ffe04a', 2, 0.04); blob(c, s * 15, -11, 3, 8, INK, 3, 0.02); cut(c, s * 4, -20, s * 28, -25, 4, CREAM); cut(c, s * 4, -34, s * 5, -28, 3, th.paper); }
  for (const s of [-1, 1]) { cut(c, 0, 14, s * 40, 4, 4.5, CREAM); poly(c, [s * 15, 11, s * 23, 9, s * 20, 23], CREAM); cut(c, s * 4, 2, s * 7, 5, 3, CREAM); for (let i = 0; i < 3; i++) cut(c, s * (26 + i * 6), -8 + i * 2, s * (30 + i * 5), -2 + i * 2, 3, '#e8432a'); }
  c.restore();
}

function drawFlyPt(c, x, y, t, big) {
  const r = (big ? 9 : 4.6) + Math.sin(t * 6 + x) * 0.8;
  c.fillStyle = INK; c.beginPath(); c.arc(x, y, r + 2.4, 0, TAU); c.fill(); c.fillStyle = big ? '#ffe04a' : CREAM; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
  const w = Math.sin(t * 40 + y) * 2; cut(c, x - 1, y - r, x - 7, y - r - 6 - w, 3, INK); cut(c, x + 1, y - r, x + 7, y - r - 6 + w, 3, INK);
}

// ---- plataformas ----
function platSprite(k, w, type, ti) {
  const th = THEMES[ti], r = rng(Math.round(w) * 7 + ti * 31 + 3), h = w / 2, P = th.paper;
  const top = (a, b, col) => { const p = []; const n = 8; for (let i = 0; i <= n; i++) p.push(-h + w * i / n, a + (i % n ? (r() - 0.5) * 3 : 3)); for (let i = n; i >= 0; i--) p.push(-h + w * i / n, b * (i === 0 || i === n ? 0.35 : 0.8 + r() * 0.35)); poly(k, p, col); };
  if (type === 'mola') { // orelha-de-pau: impulso extra
    poly(k, [-8, 4, 8, 4, 6, 24, -6, 24], INK); poly(k, [-h, 8, -h * 0.8, -6, -h * 0.3, -13, h * 0.3, -13, h * 0.8, -6, h, 8, 0, 12], INK);
    poly(k, [-h + 5, 5, -h * 0.75, -4, -h * 0.28, -10, h * 0.28, -10, h * 0.75, -4, h - 5, 5, 0, 8], CREAM);
    for (const q of [-0.55, -0.1, 0.4]) blob(k, q * w * 0.8, -2, 5, 3.4, RED, 3, 0.05); return;
  }
  if (type === 'podre') { // só aguenta um pulo
    k.lineJoin = 'round'; k.lineWidth = 3; k.strokeStyle = INK; top(-5, 10, mix(P, CREAM, 0.55)); k.stroke();
    k.setLineDash([]); for (let i = 0; i < 3; i++) { const x = -h * 0.6 + i * h * 0.55; k.beginPath(); k.moveTo(x, -4); k.lineTo(x + 5, 1); k.lineTo(x + 1, 4); k.lineTo(x + 7, 9); k.lineWidth = 2; k.stroke(); } return;
  }
  if (type === 'nuvem') {
    for (const [q, s] of [[-0.62, 10], [-0.25, 14], [0.2, 15], [0.6, 10]]) blob(k, q * h, 4, s * 1.5, s, INK, s, 0.05);
    for (const [q, s] of [[-0.6, 7], [-0.25, 11], [0.2, 12], [0.58, 7]]) blob(k, q * h, 4, s * 1.5, s, CREAM, s, 0.05);
    k.beginPath(); k.moveTo(-h * 0.5, 8); k.lineTo(h * 0.45, 8); k.strokeStyle = INK; k.lineWidth = 2; k.stroke(); return;
  }
  if (ti === 1) { // vitória-régia
    poly(k, [-h, -6, -h + 5, 6, -h * 0.6, 11, h * 0.6, 11, h - 5, 6, h, -6, h * 0.8, -3, -h * 0.8, -3], INK);
    for (let i = 0; i < 6; i++) cut(k, 0, 9, -h * 0.8 + i * w * 0.16, 0, 2, P);
    if (w > 60) { for (let i = -2; i <= 2; i++) leaf(k, h * 0.55, -3, -Math.PI / 2 + i * 0.45, 13, CREAM); } return;
  }
  top(-6, 13, INK);
  for (let i = 0; i < w / 11; i++) { const x = -h + 7 + r() * (w - 20); cut(k, x, -1 + r() * 6, x + 9 + r() * 8, r() * 6, 2.2, ti === 2 ? '#e8432a' : P); }
  if (ti === 0) for (let i = 0; i < 5; i++) leaf(k, -h * 0.8 + i * h * 0.4, 7, 0.9 + r() * 1.3, 13 + r() * 9, INK, P);
  if (ti === 2) for (const q of [-0.7, 0.75]) flame(k, q * h, -3, 9, 14, q, '#e8432a');
  if (ti === 3) for (let i = 0; i < 4; i++) poly(k, [-h * 0.7 + i * h * 0.4, 8, -h * 0.4 + i * h * 0.4, 8, -h * 0.55 + i * h * 0.4, 16 + r() * 8], INK);
  if (ti === 4) for (const q of [-0.7, 0.7]) { cut(k, q * h, 6, q * h * 1.02, 26, 5, INK); blob(k, q * h, 25, 4, 4, INK, 2); }
}
function drawPlat(c, p, x, y, ti, t) {
  const shake = p.broke && p.on ? Math.sin(t * 60) * 2 : 0; let a = 1;
  if (p.type === 'nuvem') a = p.on ? (p.warn ? 0.55 + Math.sin(t * 30) * 0.3 : 1) : 0.16;
  if (p.type === 'podre' && !p.on) a = clamp((p.broke - 2) * 0.4, 0, 0.4);
  c.globalAlpha = a; const w = p.w;
  Sprites.draw(c, `p${ti}${p.type}${w}`, w + 30, 64, x + shake, y + (p.dip || 0), (k) => platSprite(k, w, p.type, ti)); c.globalAlpha = 1;
}

// ---- fundo: duas faixas que se repetem na vertical ----
const BGH = 1000;
function bgFar(k, ti) {
  const th = THEMES[ti], a = mix(th.paper, INK, 0.13), b = mix(th.paper, INK, 0.22), l = mix(th.paper, CREAM, 0.4), r = rng(ti * 77 + 9);
  const wrap = (fn, y) => { for (const d of [-BGH, 0, BGH]) { k.save(); k.translate(0, y + d); fn(); k.restore(); } };
  if (ti === 0) for (let i = 0; i < 26; i++) { const x = r() * 360, s = 40 + r() * 50, sd = i + 1, y = i * BGH / 26, n = 7; wrap(() => { for (let j = 0; j < n; j++) leaf(k, x, 0, j / n * TAU + sd, s, j % 2 ? a : b, th.paper); }, y); }
  if (ti === 1) {
    k.fillStyle = l; k.fillRect(58, 0, 74, BGH); k.fillRect(262, 0, 46, BGH);
    for (let i = 0; i < 70; i++) { const x = (i % 3 ? 60 + r() * 70 : 264 + r() * 42), s = 50 + r() * 90; wrap(() => cut(k, x, 0, x + 2, s, 4, i % 2 ? a : th.paper), r() * BGH); }
    for (let i = 0; i < 18; i++) { const x = [30, 170, 335][i % 3] + r() * 30 - 15, s = 24 + r() * 34; wrap(() => { blob(k, x, 0, s, s * 0.7, b, i + 2); for (let j = 0; j < 4; j++) cut(k, x - s * 0.6 + j * s * 0.3, -s * 0.3, x - s * 0.5 + j * s * 0.3, s * 0.3, 3, th.paper); }, i * BGH / 18); }
  }
  if (ti === 2) for (let i = 0; i < 24; i++) { const x = r() * 360, s = 60 + r() * 90; wrap(() => { flame(k, x, 0, s * 0.8, s * 1.5, i, i % 2 ? a : mix(th.paper, '#e8432a', 0.45), i); flame(k, x, 0, s * 0.35, s * 0.8, i, th.paper, i + 3); }, i * BGH / 24); }
  if (ti === 3) for (let i = 0; i < 16; i++) { const x = r() * 360, s = 60 + r() * 60; if (i % 2) wrap(() => { poly(k, [x - s * 1.6, 70, x - s * 0.5, -s * 0.5, x, -s, x + s * 0.6, -s * 0.3, x + s * 1.7, 70], b); for (let j = 0; j < 7; j++) cut(k, x + j * 7, -s * 0.7 + j * 12, x + j * 13, 40, 4, th.paper); for (let j = -4; j <= 4; j++) blob(k, x + j * s * 0.42, 66, s * 0.36, 20 + (j & 1) * 9, l, j + 9); }, i * BGH / 16); else wrap(() => { for (const q of [-1, 0, 1]) blob(k, x + q * s * 0.5, 0, s * 0.45, s * 0.26 + (q ? 0 : 8), l, i + 3); }, i * BGH / 16); }
  if (ti === 4) for (let i = 0; i < 22; i++) {
    const x = 20 + r() * 320, s = 18 + r() * 18; wrap(() => {
      if (i % 3 === 0) { poly(k, [x - s * 2, 0, x + s * 2, 0, x + s * 2, 9, x - s * 2, 9], b); for (let j = 0; j < 4; j++) { const q = x - s * 1.5 + j * s; poly(k, [q - 5, 0, q - 8, -14, q - 3, -22, q - 3, -30, q + 3, -30, q + 3, -22, q + 8, -14, q + 5, 0], j % 2 ? a : b); } }
      else { for (let j = 0; j < 8; j++) { const g = j / 8 * TAU; cut(k, x, 0, x + Math.cos(g) * s * 1.7, Math.sin(g) * s * 1.7, 2.6, a); } for (const q of [0.5, 0.9, 1.3]) { k.beginPath(); for (let j = 0; j <= 8; j++) { const g = j / 8 * TAU; k.lineTo(x + Math.cos(g) * s * q, Math.sin(g) * s * q); } k.strokeStyle = a; k.lineWidth = 2; k.stroke(); } }
    }, i * BGH / 22);
  }
}
function bgTrunk(k, ti) { // o tronco da samaúma, no meio da tela
  const th = THEMES[ti], a = mix(th.paper, INK, 0.36), r = rng(ti * 13 + 4), L = [], R = [];
  for (let i = 0; i <= 20; i++) { const y = i * BGH / 20, q = i % 20; const s = Math.sin(q * 1.9) * 7; L.push(118 + s, y); R.unshift(242 - s, y); }
  const right = []; for (let i = 0; i < R.length; i += 2) right.push(R[i], R[i + 1]);
  poly(k, [...L, ...right], a);
  for (let i = 0; i < 64; i++) { const x = 128 + r() * 104, y = r() * BGH, s = 40 + r() * 90; for (const d of [-BGH, 0]) cut(k, x, y + d, x + (r() - 0.5) * 4, y + d + s, 4 + r() * 3, th.paper); }
  for (let i = 0; i < 5; i++) { const x = 150 + r() * 60, y = 90 + i * 200; blob(k, x, y, 15, 21, th.paper, i + 5); blob(k, x, y, 11, 17, a, i + 6); blob(k, x, y, 5, 9, th.paper, i + 7); }
}
function drawBg(c, ti, cam, vh) {
  const th = THEMES[ti]; c.fillStyle = th.paper; c.fillRect(0, 0, 360, vh);
  for (const [f, fn, n] of [[0.25, bgFar, 'f'], [0.55, bgTrunk, 't']]) {
    const S = Sprites.scale, H = Math.round(BGH * S) / S; let y = Math.round((((cam * f) % H + H) % H - H) * S) / S; // alinhado ao pixel para não aparecer emenda
    while (y < vh) { Sprites.draw(c, `bg${n}${ti}`, 360, H, 180, y + H / 2, (k) => { k.translate(-180, -H / 2); fn(k, ti); }); y += H; }
  }
}
