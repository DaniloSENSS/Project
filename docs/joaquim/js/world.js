'use strict';
// ===== Geração procedural de mapas =====
const TILE = 32;
const T_FLOOR = 0, T_WALL = 1, T_OBST = 3;

const THEMES = {
  bairro: { floor: '#34373b', floor2: '#2e3134', wall: '#6b4a3a', wallTop: '#8a6450', wallFace: '#4a3226', obst: 'car', accent: '#c9b458' },
  hospital: { floor: '#8f9ca2', floor2: '#7f8b91', wall: '#cfd6d9', wallTop: '#e6ecee', wallFace: '#9aa6aa', obst: 'bed', accent: '#5aa0a0' },
  cidade: { floor: '#3a3a3e', floor2: '#333337', wall: '#4a4f5a', wallTop: '#5e6470', wallFace: '#30343c', obst: 'barrier', accent: '#d07a2a' },
  lab: { floor: '#1f2b2c', floor2: '#1a2526', wall: '#36434d', wallTop: '#4a5a66', wallFace: '#232d34', obst: 'tank', accent: '#7fdc4a' },
  arena: { floor: '#2a1520', floor2: '#24111b', wall: '#3e1a2c', wallTop: '#5a2640', wallFace: '#2a0f1c', obst: 'pillar', accent: '#b03070' },
};

function genLevel(ci, seed) {
  const ch = CHAPTERS[ci];
  if (ch.boss) return genArena(seed);
  const r = mulberry32(seed);
  const W = 72, H = 54;
  const tiles = new Uint8Array(W * H).fill(T_WALL);
  const rooms = [];
  let tries = 0;
  while (rooms.length < 15 && tries < 600) {
    tries++;
    const w = rndi(6, 13, r), h = rndi(5, 10, r);
    const x = rndi(2, W - w - 3, r), y = rndi(2, H - h - 3, r);
    let ok = true;
    for (const o of rooms) if (x < o.x + o.w + 2 && x + w + 2 > o.x && y < o.y + o.h + 2 && y + h + 2 > o.y) { ok = false; break; }
    if (ok) rooms.push({ x, y, w, h, cx: Math.floor(x + w / 2), cy: Math.floor(y + h / 2) });
  }
  const carve = (x, y) => { if (x > 0 && y > 0 && x < W - 1 && y < H - 1) tiles[y * W + x] = T_FLOOR; };
  for (const rm of rooms) for (let y = rm.y; y < rm.y + rm.h; y++) for (let x = rm.x; x < rm.x + rm.w; x++) carve(x, y);
  const cw = (ch.theme === 'bairro' || ch.theme === 'cidade') ? 3 : 2;
  const corridor = (a, b) => {
    const hFirst = r() < 0.5;
    const hline = (x0, x1, y) => { for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) for (let k = 0; k < cw; k++) carve(x, y + k - (cw >> 1)); };
    const vline = (y0, y1, x) => { for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++) for (let k = 0; k < cw; k++) carve(x + k - (cw >> 1), y); };
    if (hFirst) { hline(a.cx, b.cx, a.cy); vline(a.cy, b.cy, b.cx); } else { vline(a.cy, b.cy, a.cx); hline(a.cx, b.cx, b.cy); }
  };
  // conecta como árvore (vizinho mais próximo) + alguns laços
  const connected = [rooms[0]];
  const rest = rooms.slice(1);
  while (rest.length) {
    let best = null, bd = 1e9, bi = 0;
    for (let i = 0; i < rest.length; i++) for (const c of connected) { const d = Math.abs(rest[i].cx - c.cx) + Math.abs(rest[i].cy - c.cy); if (d < bd) { bd = d; best = [rest[i], c]; bi = i; } }
    corridor(best[0], best[1]); connected.push(best[0]); rest.splice(bi, 1);
  }
  for (let i = 0; i < 3; i++) corridor(pick(rooms, r), pick(rooms, r));

  // começo: sala mais à esquerda
  rooms.sort((a, b) => a.cx - b.cx);
  const start = rooms[0];
  // obstáculos decorativos dentro das salas maiores
  const obst = [];
  for (const rm of rooms) {
    if (rm === start || rm.w < 8 || rm.h < 6) continue;
    const n = rndi(1, 3, r);
    for (let i = 0; i < n; i++) {
      const x = rndi(rm.x + 2, rm.x + rm.w - 3, r), y = rndi(rm.y + 2, rm.y + rm.h - 3, r);
      if (Math.abs(x - rm.cx) <= 1 && Math.abs(y - rm.cy) <= 1) continue;
      if (tiles[y * W + x] === T_FLOOR) { tiles[y * W + x] = T_OBST; obst.push(y * W + x); }
    }
  }
  const bfs = (sx, sy) => {
    const d = new Int16Array(W * H).fill(-1); const q = [sy * W + sx]; d[q[0]] = 0; let h = 0;
    while (h < q.length) { const c = q[h++]; const x = c % W, y = (c / W) | 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = (y + dy) * W + x + dx; if (tiles[n] === T_FLOOR && d[n] < 0) { d[n] = d[c] + 1; q.push(n); } } }
    return d;
  };
  let dd = bfs(start.cx, start.cy);
  if (rooms.some(rm => dd[rm.cy * W + rm.cx] < 0)) { for (const i of obst) tiles[i] = T_FLOOR; dd = bfs(start.cx, start.cy); }
  const byDist = rooms.slice(1).sort((a, b) => dd[b.cy * W + b.cx] - dd[a.cy * W + a.cx]);
  const exitRoom = byDist[0];
  const leaderRoom = byDist[Math.min(byDist.length - 1, rndi(1, 3, r))];

  // recipientes
  const containers = []; let cid = 0;
  const freeSpot = (rm) => { for (let k = 0; k < 30; k++) { const x = rndi(rm.x, rm.x + rm.w - 1, r), y = rndi(rm.y, rm.y + rm.h - 1, r); if (tiles[y * W + x] === T_FLOOR) return { x: x * TILE + TILE / 2, y: y * TILE + TILE / 2 }; } return { x: rm.cx * TILE + 16, y: rm.cy * TILE + 16 }; };
  for (const rm of rooms) {
    const n = rm === start ? 1 : rndi(1, rm.w * rm.h > 70 ? 3 : 2, r);
    for (let i = 0; i < n; i++) {
      const p = freeSpot(rm);
      const type = pick(ch.containers, r);
      containers.push({ id: cid++, type, x: p.x, y: p.y, color: pick(['#7a2a2a', '#2a4a7a', '#4a4a4a', '#c0c0c0', '#2a6a3a', '#b8902a'], r) });
    }
  }
  // inimigos
  const spawns = [];
  const pool = rooms.filter(rm => rm !== start);
  for (let i = 0; i < ch.count; i++) {
    const rm = pick(pool, r); const p = freeSpot(rm);
    spawns.push({ type: weighted(ch.enemies, r), x: p.x + rnd(-6, 6, r), y: p.y + rnd(-6, 6, r) });
  }
  return {
    W, H, tiles, theme: ch.theme, rooms, seed,
    start: { x: start.cx * TILE + 16, y: start.cy * TILE + 16 },
    exit: { x: exitRoom.cx * TILE + 16, y: exitRoom.cy * TILE + 16 },
    leader: { x: leaderRoom.cx * TILE + 16, y: leaderRoom.cy * TILE + 16 },
    containers, spawns,
  };
}

function genArena(seed) {
  const W = 34, H = 28;
  const tiles = new Uint8Array(W * H).fill(T_WALL);
  for (let y = 2; y < H - 2; y++) for (let x = 2; x < W - 2; x++) {
    // cantos arredondados
    const dx = Math.max(0, Math.abs(x - W / 2 + 0.5) - 12), dy = Math.max(0, Math.abs(y - H / 2 + 0.5) - 9);
    if (dx * dx + dy * dy < 9) tiles[y * W + x] = T_FLOOR;
  }
  const pil = [[8, 8], [24, 8], [8, 18], [24, 18]];
  for (const [px, py] of pil) for (let y = py; y < py + 2; y++) for (let x = px; x < px + 2; x++) tiles[y * W + x] = T_WALL;
  return {
    W, H, tiles, theme: 'arena', rooms: [], seed, arena: true,
    start: { x: (W / 2) * TILE, y: (H - 5) * TILE },
    exit: null, leader: null,
    cage: { x: (W / 2) * TILE, y: 5 * TILE },
    bossSpawn: { x: (W / 2) * TILE, y: 10 * TILE },
    containers: [], spawns: [],
  };
}

// Pré-renderiza o mapa em um canvas
function renderMap(lv) {
  const th = THEMES[lv.theme];
  const cv = document.createElement('canvas'); cv.width = lv.W * TILE; cv.height = lv.H * TILE;
  const ctx = cv.getContext('2d');
  const r = mulberry32(lv.seed + 99);
  const solid = (x, y) => x < 0 || y < 0 || x >= lv.W || y >= lv.H || lv.tiles[y * lv.W + x] === T_WALL;
  ctx.fillStyle = '#050507'; ctx.fillRect(0, 0, cv.width, cv.height);
  for (let y = 0; y < lv.H; y++) for (let x = 0; x < lv.W; x++) {
    const t = lv.tiles[y * lv.W + x]; const px = x * TILE, py = y * TILE;
    if (t !== T_WALL) {
      ctx.fillStyle = (x + y) % 2 ? th.floor : th.floor2; ctx.fillRect(px, py, TILE, TILE);
      if (lv.theme === 'hospital') { ctx.strokeStyle = 'rgba(0,0,0,.12)'; ctx.strokeRect(px + .5, py + .5, TILE - 1, TILE - 1); }
      if (lv.theme === 'lab') { ctx.strokeStyle = 'rgba(120,200,200,.07)'; ctx.strokeRect(px + .5, py + .5, TILE - 1, TILE - 1); ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(px + 3, py + 3, 2, 2); ctx.fillRect(px + 27, py + 27, 2, 2); }
      if (lv.theme === 'cidade' && r() < 0.15) { ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.moveTo(px + r() * 32, py + r() * 32); ctx.lineTo(px + r() * 32, py + r() * 32); ctx.lineTo(px + r() * 32, py + r() * 32); ctx.stroke(); }
      if (lv.theme === 'bairro') {
        if (r() < 0.06) { ctx.fillStyle = 'rgba(70,110,50,.5)'; ctx.beginPath(); ctx.arc(px + r() * 32, py + r() * 32, 4 + r() * 6, 0, TAU); ctx.fill(); }
        if (y % 6 === 0 && x % 3 === 0 && !solid(x, y - 1) && !solid(x, y + 1)) { ctx.fillStyle = 'rgba(220,200,90,.35)'; ctx.fillRect(px + 4, py + 14, 18, 3); }
      }
      if (lv.theme === 'arena') { if (r() < 0.12) { ctx.strokeStyle = 'rgba(160,30,80,.35)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(px, py + r() * 32); ctx.quadraticCurveTo(px + 16, py + r() * 32, px + 32, py + r() * 32); ctx.stroke(); ctx.lineWidth = 1; } }
      if (r() < 0.04) { ctx.fillStyle = 'rgba(90,0,0,.35)'; ctx.beginPath(); ctx.arc(px + r() * 32, py + r() * 32, 3 + r() * 7, 0, TAU); ctx.fill(); }
      if (r() < 0.05) { ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fillRect(px + r() * 26, py + r() * 26, 3 + r() * 5, 2 + r() * 3); }
      if (t === T_OBST) drawObstacle(ctx, th.obst, px, py, r);
    } else {
      if (solid(x, y + 1)) { // parede interna (topo)
        ctx.fillStyle = th.wall; ctx.fillRect(px, py, TILE, TILE);
        if (!solid(x, y - 1) || !solid(x - 1, y) || !solid(x + 1, y) || !solid(x, y + 1)) { ctx.fillStyle = th.wallTop; ctx.fillRect(px, py, TILE, TILE); }
        let border = false; for (let k = 0; k < 8; k++) { const dx = [1, -1, 0, 0, 1, 1, -1, -1][k], dy = [0, 0, 1, -1, 1, -1, 1, -1][k]; if (!solid(x + dx, y + dy)) border = true; }
        if (!border) { ctx.fillStyle = '#0a0a0e'; ctx.fillRect(px, py, TILE, TILE); }
        else { ctx.fillStyle = th.wallTop; ctx.fillRect(px, py, TILE, TILE); ctx.fillStyle = 'rgba(0,0,0,.15)'; ctx.fillRect(px, py + TILE - 2, TILE, 2); }
      } else { // face da parede visível
        ctx.fillStyle = th.wallTop; ctx.fillRect(px, py, TILE, 10);
        ctx.fillStyle = th.wallFace; ctx.fillRect(px, py + 10, TILE, TILE - 10);
        if (lv.theme === 'bairro') { ctx.fillStyle = 'rgba(0,0,0,.2)'; for (let i = 0; i < 3; i++) ctx.fillRect(px, py + 14 + i * 6, TILE, 1); if (x % 4 === 0) { ctx.fillStyle = '#1c2a36'; ctx.fillRect(px + 8, py + 14, 16, 12); ctx.fillStyle = 'rgba(255,220,120,.15)'; ctx.fillRect(px + 9, py + 15, 6, 10); } }
        if (lv.theme === 'hospital' && x % 3 === 0) { ctx.fillStyle = '#5aa0a0'; ctx.fillRect(px, py + 20, TILE, 3); }
        if (lv.theme === 'cidade' && x % 2 === 0) { ctx.fillStyle = r() < 0.3 ? 'rgba(255,200,100,.25)' : '#1a1e26'; ctx.fillRect(px + 6, py + 14, 8, 10); ctx.fillRect(px + 18, py + 14, 8, 10); }
        if (lv.theme === 'lab') { ctx.fillStyle = (x % 2) ? '#d4a017' : '#222'; ctx.fillRect(px, py + TILE - 5, TILE, 3); }
        if (lv.theme === 'arena') { ctx.fillStyle = 'rgba(200,40,90,.25)'; ctx.fillRect(px + (x * 7) % 26, py + 12, 3, 18); }
        ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(px, py + TILE - 1, TILE, 1);
      }
    }
  }
  return cv;
}
function drawObstacle(ctx, kind, px, py, r) {
  ctx.save(); ctx.translate(px + 16, py + 16);
  ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(-14, -10, 30, 26);
  switch (kind) {
    case 'car': ctx.fillStyle = pick(['#5a2a2a', '#2a3a5a', '#4a4a4a', '#6a6a3a'], r); rr(ctx, -15, -12, 30, 24, 5); ctx.fill(); ctx.fillStyle = 'rgba(140,180,210,.5)'; ctx.fillRect(-7, -10, 13, 20); ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.fillRect(-3, -4, 6, 6); break;
    case 'bed': ctx.fillStyle = '#ddd'; ctx.fillRect(-10, -15, 20, 30); ctx.fillStyle = '#7fa8c0'; ctx.fillRect(-10, -5, 20, 20); ctx.fillStyle = '#fff'; ctx.fillRect(-8, -13, 16, 6); ctx.fillStyle = 'rgba(120,0,0,.5)'; ctx.fillRect(-3, 2, 8, 6); break;
    case 'barrier': ctx.fillStyle = '#9a9a96'; ctx.beginPath(); ctx.moveTo(-15, 12); ctx.lineTo(-10, -10); ctx.lineTo(10, -10); ctx.lineTo(15, 12); ctx.fill(); ctx.fillStyle = '#d07a2a'; ctx.fillRect(-12, -2, 24, 4); break;
    case 'tank': ctx.fillStyle = '#2a3a3a'; ctx.beginPath(); ctx.arc(0, 0, 14, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgba(127,220,74,.55)'; ctx.beginPath(); ctx.arc(0, 0, 10, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(-5, -7, 3, 8); break;
    case 'pillar': ctx.fillStyle = '#4a1f33'; ctx.fillRect(-14, -14, 28, 28); break;
  }
  ctx.restore();
}
