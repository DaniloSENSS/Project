'use strict';
// ===== Desenho procedural de personagens, armas e objetos =====
function rr(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function circle(ctx, x, y, r, c) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); }

// Monta o visual de um personagem a partir do equipamento
function buildLook(base, eq) {
  const part = (it, def) => it ? { style: ITEMS[it.id].style, color: it.color, rar: it.rar } : def;
  return {
    skin: base.skin, hair: base.hair, hairColor: base.hairColor, beard: base.beard, female: base.female,
    head: part(eq.head, base.head || null), body: part(eq.body, base.defBody), legs: part(eq.legs, base.defLegs), back: part(eq.back, null),
  };
}
const ZSKINS = ['#7d9b6a', '#8aa37a', '#6f8f63', '#9aa886', '#7a8f74', '#a3a77e'];
const ZCLOTH = ['#4b5563', '#6b4f3a', '#3f4f3f', '#5a3a3a', '#46506a', '#6e6658', '#2f3a4a', '#7a6a50'];
function zombieLook(type, theme, r = Math.random) {
  const styles = theme === 'hospital' ? ['labcoat', 'tshirt', 'tshirt', 'hoodie'] : theme === 'lab' ? ['labcoat', 'vest', 'tshirt', 'suit'] : ['tshirt', 'hoodie', 'jacket', 'tank', 'suit', 'tshirt'];
  const L = {
    skin: pick(ZSKINS, r), hair: pick(['short', 'messy', 'bald', 'long', 'messy'], r), hairColor: pick(['#2a1d12', '#4a3a2a', '#777', '#1a1a1a', '#6b4a2a'], r), zombie: true,
    head: r() < 0.15 ? { style: pick(['cap', 'beanie', 'hardhat', 'bandana'], r), color: pick(ZCLOTH, r) } : null,
    body: { style: pick(styles, r), color: pick(ZCLOTH, r) }, legs: { style: r() < 0.2 ? 'shorts' : 'pants', color: pick(ZCLOTH, r) }, back: null, torn: true,
  };
  if (L.body.style === 'labcoat') L.body.color = '#d8d8cc';
  if (type === 'brutamontes') { L.hair = 'bald'; L.body = { style: 'tank', color: '#3a3a3a' }; L.skin = '#6f8a5a'; L.bulk = true; }
  if (type === 'cuspidor') { L.belly = true; L.skin = '#9fc05a'; L.hair = 'bald'; }
  if (type === 'explosivo') { L.boils = true; L.skin = '#b38a4a'; L.body = { style: 'tank', color: '#5a3a2a' }; }
  if (type === 'corredor') { L.skin = '#8f9f7f'; }
  if (type === 'lider') { L.crown = 'small'; L.body = { style: 'jacket', color: '#2a1a1a' }; L.skin = '#6a7f5a'; L.eye = '#ffcc00'; }
  if (type === 'supremo') { L.skin = '#7d5f8f'; L.hair = 'bald'; L.body = { style: 'flesh', color: '#4a1f2a' }; L.legs = { style: 'pants', color: '#2a1a20' }; L.crown = 'big'; L.eye = '#ff2a2a'; L.head = null; L.bulk = true; }
  return L;
}

function drawHuman(ctx, x, y, L, o = {}) {
  const s = o.scale || 1, dir = o.dir || 1, ph = o.walk || 0, mv = o.moving ? 1 : 0, t = o.t || 0;
  ctx.save(); ctx.translate(x, y);
  if (o.alpha != null) ctx.globalAlpha = o.alpha;
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(0, 1, 11 * s, 4 * s, 0, 0, TAU); ctx.fill();
  ctx.scale(s, s);
  if (o.roll) { ctx.rotate(o.roll * dir); }
  const bob = mv ? Math.abs(Math.sin(ph)) * 1.6 : Math.sin(t * 2) * 0.4;
  ctx.save(); ctx.scale(dir, 1);
  if (L.bulk) ctx.scale(1.15, 1);
  const legA = mv ? Math.sin(ph) * 0.55 : 0;
  if (L.back) drawPack(ctx, L.back, bob);
  if (L.hair === 'long') { ctx.fillStyle = L.hairColor; rr(ctx, -8.5, -38 - bob, 8, 17, 3); ctx.fill(); }
  drawLeg(ctx, -3, legA, L); drawLeg(ctx, 3, -legA, L);
  ctx.translate(0, -bob);
  if (L.body.style === 'hoodie') circle(ctx, -4, -28, 6, shade(L.body.color, -25));
  drawArm(ctx, -1, L, mv ? -legA : 0, o);
  drawTorso(ctx, L);
  drawHead(ctx, L, o);
  drawArm(ctx, 1, L, mv ? legA : 0, o);
  if (L.back && L.back.style) { ctx.strokeStyle = shade(L.back.color, -40); ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(-5, -26); ctx.lineTo(1, -13); ctx.stroke(); }
  ctx.restore();
  if (o.weapon && o.weapon !== 'none') {
    ctx.save(); ctx.translate(0, -20 - bob); ctx.rotate(o.aim || 0); if (Math.cos(o.aim || 0) < 0) ctx.scale(1, -1);
    drawWeaponShape(ctx, o.weapon, L.skin); ctx.restore();
  }
  if (o.flash > 0) { ctx.globalAlpha = Math.min(1, o.flash) * 0.7; ctx.fillStyle = o.flashColor || '#fff'; rr(ctx, -9, -42 - bob, 18, 42, 7); ctx.fill(); }
  ctx.restore();
}
function drawLeg(ctx, x, a, L) {
  ctx.save(); ctx.translate(x, -12); ctx.rotate(a);
  ctx.fillStyle = L.legs.color;
  if (L.legs.style === 'shorts') { ctx.fillRect(-2.6, 0, 5.2, 6); ctx.fillStyle = L.skin; ctx.fillRect(-2, 6, 4, 5); }
  else { ctx.fillRect(-2.6, 0, 5.2, 11); if (L.torn) { ctx.fillStyle = L.skin; ctx.fillRect(-2, 7, 3, 2); } }
  ctx.fillStyle = '#161616'; ctx.fillRect(-2.6, 10, 6.2, 2.6);
  ctx.restore();
}
function sleeveColor(L) {
  const st = L.body.style;
  if (st === 'tshirt' || st === 'tank' || st === 'flesh') return null;
  if (st === 'vest') return '#3a3f48';
  return L.body.color;
}
function drawArm(ctx, side, L, sw, o) {
  const x = side * 8.6; const sc = sleeveColor(L);
  ctx.save(); ctx.translate(x, -25);
  if ((L.zombie || o.zombieArms) && !o.armsDown) { ctx.rotate(-Math.PI / 2 + 0.15 * side + Math.sin((o.t || 0) * 6 + side) * 0.08); }
  else ctx.rotate(sw * 0.6);
  const len = L.bulk ? 13 : 11;
  ctx.fillStyle = sc || L.skin; rr(ctx, -1.7, 0, 3.4, len, 1.5); ctx.fill();
  if (!sc && L.body.style === 'tshirt') { ctx.fillStyle = L.body.color; ctx.fillRect(-2, 0, 4, 4); }
  if (sc) { ctx.fillStyle = L.skin; ctx.fillRect(-1.5, len - 2, 3, 2.5); }
  if (L.body.style === 'firefighter') { ctx.fillStyle = '#f5e042'; ctx.fillRect(-1.7, 6, 3.4, 1.5); }
  ctx.restore();
}
function drawTorso(ctx, L) {
  const st = L.body.style, c = L.body.color;
  const dark = shade(c, -30), light = shade(c, 30);
  if (st === 'labcoat') {
    ctx.fillStyle = '#5a7ba8'; rr(ctx, -6.5, -27, 13, 15, 3); ctx.fill();
    ctx.fillStyle = c; rr(ctx, -7.5, -27, 15, 22, 3); ctx.fill();
    ctx.fillStyle = '#5a7ba8'; ctx.beginPath(); ctx.moveTo(-2.5, -27); ctx.lineTo(2.5, -27); ctx.lineTo(0, -21); ctx.fill();
    ctx.strokeStyle = shade(c, -45); ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(0, -21); ctx.lineTo(0, -6); ctx.stroke();
    ctx.strokeRect(2.5, -18, 3.5, 3);
  } else if (st === 'tank') {
    ctx.fillStyle = L.skin; rr(ctx, -7, -27, 14, 5, 2); ctx.fill();
    ctx.fillStyle = c; rr(ctx, -6.5, -24, 13, 13, 3); ctx.fill();
    ctx.fillRect(-5, -27, 2.5, 4); ctx.fillRect(2.5, -27, 2.5, 4);
  } else if (st === 'vest') {
    ctx.fillStyle = '#3a3f48'; rr(ctx, -7, -27, 14, 16, 3); ctx.fill();
    ctx.fillStyle = c; rr(ctx, -8.5, -26, 17, 14, 3); ctx.fill();
    ctx.fillStyle = dark; ctx.fillRect(-6.5, -19, 4, 4); ctx.fillRect(-1.8, -19, 4, 4); ctx.fillRect(3, -19, 4, 4);
    ctx.fillStyle = light; ctx.fillRect(-8.5, -26, 17, 1.5);
  } else if (st === 'armor') {
    ctx.fillStyle = c; rr(ctx, -8, -27, 16, 16, 3); ctx.fill();
    ctx.strokeStyle = shade(c, -45); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-8, -21); ctx.lineTo(8, -21); ctx.moveTo(-8, -16); ctx.lineTo(8, -16); ctx.stroke();
    ctx.fillStyle = light; [[-6, -25], [6, -25], [-6, -18], [6, -18]].forEach(p => { ctx.beginPath(); ctx.arc(p[0], p[1], 0.9, 0, TAU); ctx.fill(); });
    circle(ctx, -8.5, -25, 3.5, shade(c, 15)); circle(ctx, 8.5, -25, 3.5, shade(c, 15));
  } else if (st === 'flesh') {
    ctx.fillStyle = c; rr(ctx, -8, -28, 16, 18, 4); ctx.fill();
    ctx.strokeStyle = '#d8c8b0'; ctx.lineWidth = 1.2;
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-6, -24 + i * 3.5); ctx.quadraticCurveTo(0, -22 + i * 3.5, 6, -24 + i * 3.5); ctx.stroke(); }
    circle(ctx, 3, -14, 2, '#8a2a3a');
  } else {
    ctx.fillStyle = c; rr(ctx, -7, -27, 14, 16, 3); ctx.fill();
    if (st === 'jacket') {
      ctx.fillStyle = light; ctx.beginPath(); ctx.moveTo(-5, -27); ctx.lineTo(-1, -27); ctx.lineTo(-3, -22); ctx.fill();
      ctx.beginPath(); ctx.moveTo(5, -27); ctx.lineTo(1, -27); ctx.lineTo(3, -22); ctx.fill();
      ctx.strokeStyle = '#999'; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(0.5, -26); ctx.lineTo(0.5, -11); ctx.stroke();
    } else if (st === 'hoodie') {
      ctx.strokeStyle = dark; ctx.lineWidth = 1; ctx.strokeRect(-4, -17, 8, 4);
      ctx.strokeStyle = '#ddd'; ctx.beginPath(); ctx.moveTo(-1.5, -26); ctx.lineTo(-1.5, -21); ctx.moveTo(1.5, -26); ctx.lineTo(1.5, -21); ctx.stroke();
    } else if (st === 'suit') {
      ctx.fillStyle = '#f2f2f2'; ctx.beginPath(); ctx.moveTo(-3, -27); ctx.lineTo(3, -27); ctx.lineTo(0, -19); ctx.fill();
      ctx.fillStyle = '#b3121d'; ctx.beginPath(); ctx.moveTo(-0.8, -26); ctx.lineTo(0.8, -26); ctx.lineTo(1.2, -19); ctx.lineTo(0, -17.5); ctx.lineTo(-1.2, -19); ctx.fill();
    } else if (st === 'firefighter') {
      ctx.fillStyle = '#f5e042'; ctx.fillRect(-7, -17, 14, 2); ctx.fillRect(-7, -23, 14, 1.2);
    } else if (st === 'tshirt') {
      ctx.fillStyle = dark; ctx.fillRect(-3, -27, 6, 1.2);
    }
  }
  if (L.belly) circle(ctx, 2, -17, 6, '#a8c860');
  if (L.boils) { ['#ff8a2a', '#ffd23a', '#ff5a1a'].forEach((cc, i) => circle(ctx, -3 + i * 3, -22 + (i % 2) * 5, 1.8, cc)); }
  if (L.torn) { ctx.fillStyle = 'rgba(60,0,0,.55)'; ctx.fillRect(-4, -20, 3, 4); ctx.fillRect(2, -25, 2, 2); }
  ctx.fillStyle = shade(L.legs.color, -20); ctx.fillRect(-6.5, -12.5, 13, 2);
}
function drawHead(ctx, L, o) {
  const hx = 0, hy = -34;
  if (L.crown === 'big') { // espinhos de osso
    ctx.fillStyle = '#e8dcc0';
    for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(i * 2.2 - 1.2, hy - 5); ctx.lineTo(i * 2.2, hy - 12 - (3 - Math.abs(i)) * 1.5); ctx.lineTo(i * 2.2 + 1.2, hy - 5); ctx.fill(); }
  }
  circle(ctx, hx, hy, 7, L.skin);
  if (L.zombie) { ctx.fillStyle = 'rgba(40,60,30,.35)'; ctx.beginPath(); ctx.arc(-2, hy + 2, 3, 0, TAU); ctx.fill(); }
  // rosto
  const eye = L.eye || (L.zombie ? '#ff3b2f' : '#1a1a1a');
  if (L.zombie) { const o = ctx.globalAlpha; ctx.globalAlpha = o * 0.35; circle(ctx, 2, hy + 0.3, 2.6, eye); circle(ctx, 5.2, hy + 0.3, 2.6, eye); ctx.globalAlpha = o; }
  circle(ctx, 2, hy + 0.3, 1.25, eye); circle(ctx, 5.2, hy + 0.3, 1.25, eye);
  if (L.zombie) { ctx.fillStyle = '#2a0a0a'; ctx.fillRect(2.2, hy + 2.5, 3.6, 2); ctx.fillStyle = '#ddd'; ctx.fillRect(2.6, hy + 2.5, 0.8, 0.8); ctx.fillRect(4.4, hy + 2.5, 0.8, 0.8); }
  else { ctx.strokeStyle = 'rgba(60,20,20,.7)'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(2.5, hy + 3); ctx.lineTo(5, hy + 3); ctx.stroke(); }
  if (L.female) { ctx.fillStyle = 'rgba(200,60,60,.45)'; circle(ctx, 5, hy + 1.4, 1.1, 'rgba(220,90,90,.5)'); }
  if (L.beard) { ctx.fillStyle = L.hairColor; ctx.globalAlpha *= 0.85; ctx.beginPath(); ctx.arc(2.5, hy + 2, 4.2, 0.1, Math.PI - 0.6); ctx.fill(); ctx.globalAlpha /= 0.85; }
  // cabelo
  const hs = L.hair, hc = L.hairColor;
  const hatCovers = L.head && ['moto', 'military', 'hardhat', 'beanie'].includes(L.head.style);
  if (hs !== 'bald' && !hatCovers) {
    ctx.fillStyle = hc;
    ctx.beginPath(); ctx.arc(hx - 0.3, hy - 1.7, 7.3, Math.PI * 0.95, Math.PI * 2.02); ctx.fill();
    ctx.fillRect(-7.2, hy - 2.5, 4, 5);
    if (hs === 'long') { ctx.beginPath(); ctx.moveTo(1, hy - 7); ctx.quadraticCurveTo(7, hy - 7, 7.2, hy - 3.5); ctx.lineTo(3, hy - 5); ctx.fill(); }
    if (hs === 'messy') { for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-5 + i * 3, hy - 6); ctx.lineTo(-4 + i * 3, hy - 10); ctx.lineTo(-3 + i * 3, hy - 6); ctx.fill(); } }
  } else if (hs !== 'bald' && L.hair === 'long') { ctx.fillStyle = hc; ctx.fillRect(-7.5, hy, 4, 6); }
  if (L.crown === 'small') {
    ctx.fillStyle = '#d4a017'; ctx.fillRect(-5, hy - 9, 10, 3);
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-5 + i * 4, hy - 9); ctx.lineTo(-3 + i * 4, hy - 13); ctx.lineTo(-1 + i * 4, hy - 9); ctx.fill(); }
  }
  if (L.head && L.head.color) drawHat(ctx, L.head, hy);
}
function drawHat(ctx, h, hy) {
  const c = h.color, d = shade(c, -35), l = shade(c, 35);
  ctx.fillStyle = c;
  switch (h.style) {
    case 'cap':
      ctx.beginPath(); ctx.arc(0, hy - 1.5, 7.6, Math.PI, TAU); ctx.fill();
      ctx.fillStyle = d; ctx.fillRect(3, hy - 2.5, 8, 2); break;
    case 'beanie':
      ctx.beginPath(); ctx.arc(0, hy - 1.5, 7.8, Math.PI, TAU); ctx.fill(); ctx.fillRect(-7.8, hy - 2.5, 15.6, 3);
      ctx.fillStyle = d; ctx.fillRect(-7.8, hy - 1.5, 15.6, 2.5); circle(ctx, 0, hy - 9.5, 2, l); break;
    case 'hardhat':
      ctx.beginPath(); ctx.arc(0, hy - 1.5, 8.2, Math.PI, TAU); ctx.fill();
      ctx.fillStyle = d; ctx.fillRect(-10, hy - 2.5, 20, 2.2); ctx.fillStyle = l; ctx.fillRect(-1, hy - 9.5, 2, 7); break;
    case 'moto':
      ctx.beginPath(); ctx.arc(0, hy, 8.8, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(20,30,50,.9)'; rr(ctx, 0.5, hy - 4, 8.5, 5.5, 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(2, hy - 3.5, 4, 1); ctx.fillStyle = l; ctx.fillRect(-7, hy - 1, 3, 1.4); break;
    case 'military':
      ctx.beginPath(); ctx.arc(0, hy - 1, 8.4, Math.PI * 0.98, TAU * 1.01); ctx.fill();
      ctx.fillStyle = d; ctx.fillRect(-9, hy - 1.5, 18, 2); ctx.strokeStyle = '#222'; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(-5, hy); ctx.lineTo(1, hy + 6); ctx.stroke(); break;
    case 'cowboy':
      ctx.beginPath(); ctx.ellipse(0, hy - 4, 13, 2.8, 0, 0, TAU); ctx.fill();
      rr(ctx, -5.5, hy - 12, 11, 8.5, 3); ctx.fill(); ctx.fillStyle = d; ctx.fillRect(-5.5, hy - 6.5, 11, 1.8); break;
    case 'bandana':
      ctx.fillRect(-7.2, hy - 5, 14.4, 3.2);
      ctx.beginPath(); ctx.moveTo(-7, hy - 4); ctx.lineTo(-12, hy - 1); ctx.lineTo(-11, hy + 1); ctx.lineTo(-7, hy - 2); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.fillRect(-3, hy - 4, 1, 1); ctx.fillRect(2, hy - 4, 1, 1); break;
    case 'gasmask':
      ctx.fillStyle = c; rr(ctx, -1, hy - 4, 9, 10, 3); ctx.fill();
      circle(ctx, 2.2, hy - 1, 2, '#9fd3e0'); circle(ctx, 5.6, hy - 1, 2, '#9fd3e0');
      circle(ctx, 8.5, hy + 4, 2.6, d); ctx.fillStyle = '#222'; ctx.fillRect(-7, hy - 3, 6, 1.2); break;
  }
}
function drawPack(ctx, b, bob) {
  const big = b.style === 'packbig';
  ctx.fillStyle = b.color; rr(ctx, big ? -14 : -12.5, (big ? -31 : -27) - bob, big ? 8 : 6.5, big ? 19 : 14, 2.5); ctx.fill();
  ctx.fillStyle = shade(b.color, -35); ctx.fillRect(big ? -14 : -12.5, (big ? -25 : -22) - bob, big ? 8 : 6.5, 1.5);
  if (big) { ctx.fillStyle = '#6b8e9a'; rr(ctx, -15, -34 - bob, 10, 4, 2); ctx.fill(); }
}
function drawWeaponShape(ctx, w, skin) {
  switch (w) {
    case 'pistol': ctx.fillStyle = '#222'; ctx.fillRect(4, -2.2, 12, 4); ctx.fillRect(5, 1, 3, 5); ctx.fillStyle = '#555'; ctx.fillRect(4, -2.2, 12, 1); break;
    case 'revolver': ctx.fillStyle = '#666'; ctx.fillRect(6, -2, 14, 3); ctx.fillStyle = '#4a2c1a'; ctx.fillRect(4, -0.5, 3.5, 6); ctx.fillStyle = '#888'; ctx.fillRect(8, -3.2, 5, 5.5); break;
    case 'smg': ctx.fillStyle = '#2a2a2a'; ctx.fillRect(2, -2.5, 18, 5); ctx.fillRect(10, 2, 3, 8); ctx.fillRect(20, -1.2, 5, 2.2); ctx.fillStyle = '#444'; ctx.fillRect(-2, -1.5, 5, 3); break;
    case 'shotgun': ctx.fillStyle = '#6b4226'; ctx.fillRect(-2, -2.5, 12, 5); ctx.fillStyle = '#555'; ctx.fillRect(10, -2.2, 20, 3); ctx.fillStyle = '#3a2a1a'; ctx.fillRect(14, 0.6, 7, 2.6); break;
    case 'rifle': ctx.fillStyle = '#7a4a26'; ctx.fillRect(-3, -2.5, 17, 5); ctx.fillStyle = '#3a3a3a'; ctx.fillRect(14, -1.5, 22, 2.6); ctx.fillStyle = '#222'; ctx.fillRect(9, -6, 11, 3.2); break;
    case 'crossbow':
      ctx.fillStyle = '#5a3a20'; ctx.fillRect(0, -1.8, 22, 3.6);
      ctx.strokeStyle = '#333'; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.arc(14, 0, 10, -1.2, 1.2); ctx.stroke();
      ctx.strokeStyle = '#ccc'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(17.6, -9.3); ctx.lineTo(10, 0); ctx.lineTo(17.6, 9.3); ctx.stroke(); break;
    case 'bat': ctx.fillStyle = '#c8a06a'; ctx.beginPath(); ctx.moveTo(3, -1.5); ctx.lineTo(32, -3.5); ctx.lineTo(33, 3.5); ctx.lineTo(3, 1.5); ctx.fill(); ctx.fillStyle = '#222'; ctx.fillRect(3, -1.6, 5, 3.2); break;
    case 'pipe': ctx.fillStyle = '#8a8f98'; ctx.fillRect(3, -2, 28, 4); ctx.fillStyle = '#5a5f68'; ctx.fillRect(27, -3, 4, 6); break;
    case 'blade': ctx.fillStyle = '#222'; ctx.fillRect(3, -1.6, 7, 3.2); ctx.fillStyle = '#d0d6dc'; ctx.beginPath(); ctx.moveTo(10, -2.5); ctx.lineTo(27, -2.5); ctx.lineTo(30, 1); ctx.lineTo(10, 2); ctx.fill(); break;
    case 'axe': ctx.fillStyle = '#7a4a26'; ctx.fillRect(3, -1.6, 28, 3.2); ctx.fillStyle = '#c0392b'; ctx.beginPath(); ctx.moveTo(24, -2); ctx.lineTo(31, -9); ctx.lineTo(33, 1); ctx.lineTo(28, 2); ctx.fill(); ctx.fillStyle = '#ddd'; ctx.fillRect(31, -9, 2, 9); break;
    case 'katana': ctx.fillStyle = '#2a1a3a'; ctx.fillRect(1, -1.6, 9, 3.2); ctx.fillStyle = '#d4a017'; ctx.fillRect(10, -3.5, 1.8, 7); ctx.fillStyle = '#e8eef2'; ctx.beginPath(); ctx.moveTo(12, -1.3); ctx.lineTo(38, -2.5); ctx.lineTo(40, 0); ctx.lineTo(12, 1.3); ctx.fill(); break;
    case 'hammer': ctx.fillStyle = '#7a4a26'; ctx.fillRect(3, -1.6, 30, 3.2); ctx.fillStyle = '#5a5f68'; ctx.fillRect(29, -8, 9, 16); ctx.fillStyle = '#8a8f98'; ctx.fillRect(29, -8, 9, 3); break;
  }
  circle(ctx, 5, 0, 2.7, skin);
}

// ===== Objetos de cenário =====
function drawContainer(ctx, c, t) {
  ctx.save(); ctx.translate(c.x, c.y);
  if (c.opened) ctx.globalAlpha = 0.55;
  ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(0, 8, 14, 5, 0, 0, TAU); ctx.fill();
  switch (c.type) {
    case 'lixeira': ctx.fillStyle = '#2f6b3a'; rr(ctx, -9, -10, 18, 19, 3); ctx.fill(); ctx.fillStyle = '#245530'; ctx.fillRect(-10, -12, 20, 4); if (c.opened) { ctx.fillStyle = '#111'; ctx.fillRect(-8, -9, 16, 3); } break;
    case 'carro':
      ctx.fillStyle = c.color || '#7a2a2a'; rr(ctx, -22, -11, 44, 22, 6); ctx.fill();
      ctx.fillStyle = 'rgba(150,190,220,.6)'; rr(ctx, -10, -9, 18, 18, 3); ctx.fill();
      ctx.fillStyle = '#111'; ctx.fillRect(-18, -13, 8, 3); ctx.fillRect(10, -13, 8, 3); ctx.fillRect(-18, 10, 8, 3); ctx.fillRect(10, 10, 8, 3);
      ctx.fillStyle = '#ffe9a0'; ctx.fillRect(20, -8, 2, 4); ctx.fillRect(20, 4, 2, 4); break;
    case 'armario': ctx.fillStyle = '#6c717a'; rr(ctx, -10, -18, 20, 27, 2); ctx.fill(); ctx.strokeStyle = '#444'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, -18); ctx.lineTo(0, 9); ctx.stroke(); ctx.fillStyle = '#333'; for (let i = 0; i < 3; i++) { ctx.fillRect(-7, -15 + i * 2.5, 5, 1); ctx.fillRect(2, -15 + i * 2.5, 5, 1); } break;
    case 'geladeira': ctx.fillStyle = '#e8e8e8'; rr(ctx, -10, -20, 20, 29, 3); ctx.fill(); ctx.fillStyle = '#bbb'; ctx.fillRect(-10, -8, 20, 1.5); ctx.fillStyle = '#888'; ctx.fillRect(5, -17, 2, 6); ctx.fillRect(5, -5, 2, 8); break;
    case 'maleta': ctx.fillStyle = '#f2f2f2'; rr(ctx, -11, -7, 22, 15, 3); ctx.fill(); ctx.fillStyle = '#d0202a'; ctx.fillRect(-2, -5, 4, 11); ctx.fillRect(-6, -1.5, 12, 4); ctx.fillStyle = '#888'; ctx.fillRect(-4, -10, 8, 3); break;
    case 'gaveta': ctx.fillStyle = '#7a5434'; rr(ctx, -11, -12, 22, 21, 2); ctx.fill(); ctx.fillStyle = '#5a3c22'; ctx.fillRect(-10, -5, 20, 1.5); ctx.fillRect(-10, 2, 20, 1.5); ctx.fillStyle = '#d4a017'; ctx.fillRect(-2, -9, 4, 1.5); ctx.fillRect(-2, -2, 4, 1.5); ctx.fillRect(-2, 5, 4, 1.5); break;
    case 'caixa': ctx.fillStyle = '#9a6b3a'; ctx.fillRect(-11, -11, 22, 20); ctx.strokeStyle = '#6a4522'; ctx.lineWidth = 2; ctx.strokeRect(-11, -11, 22, 20); ctx.beginPath(); ctx.moveTo(-11, -11); ctx.lineTo(11, 9); ctx.stroke(); break;
    case 'militar': ctx.fillStyle = '#4b5a33'; rr(ctx, -14, -9, 28, 18, 2); ctx.fill(); ctx.fillStyle = '#3a4528'; ctx.fillRect(-14, -3, 28, 2); ctx.fillStyle = '#d4d4a0'; ctx.font = '9px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('★', 0, 6); break;
  }
  ctx.restore();
  if (!c.opened) { // brilho sutil
    const a = 0.25 + Math.sin(t * 3 + c.x) * 0.15;
    ctx.strokeStyle = `rgba(255,220,120,${a})`; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(c.x, c.y, 22, 0, TAU); ctx.stroke();
  }
}
function drawGroundItem(ctx, gi, t) {
  const it = gi.item; const d = ITEMS[it.id]; const rc = RARITY[it.rar || 0].c;
  const bob = Math.sin(t * 4 + gi.x) * 2;
  drawGlow(ctx, gi.x, gi.y, 20, hexRgb(rc), 0.7);
  if (it.rar >= 3) { ctx.strokeStyle = rc; ctx.globalAlpha = 0.4 + Math.sin(t * 6) * 0.3; ctx.beginPath(); ctx.moveTo(gi.x, gi.y); ctx.lineTo(gi.x, gi.y - 60); ctx.lineWidth = 3; ctx.stroke(); ctx.globalAlpha = 1; }
  drawEmoji(ctx, gi.key ? '🗝️' : d.icon, gi.x, gi.y - 4 + bob, 18);
}

// Retrato para diálogos
function drawPortrait(cv, who) {
  const ctx = cv.getContext('2d'); const W = cv.width, H = cv.height;
  ctx.clearRect(0, 0, W, H);
  const g = ctx.createLinearGradient(0, 0, 0, H);
  const bg = { joaquim: ['#203048', '#0c1018'], marina: ['#4a1f2a', '#140a0e'], radio: ['#2a2a1a', '#0e0e08'], supremo: ['#3a0a1a', '#0a0004'], valter: ['#1e3a3a', '#081010'], narrador: ['#222', '#000'] }[who] || ['#222', '#000'];
  g.addColorStop(0, bg[0]); g.addColorStop(1, bg[1]); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  let L = null, sc = 3.4;
  if (who === 'joaquim') L = buildLook(BASE_LOOK.joaquim, G.player ? G.player.eq : {});
  else if (who === 'marina') L = buildLook(BASE_LOOK.marina, G.marina || {});
  else if (who === 'valter') L = buildLook(BASE_LOOK.valter, {});
  else if (who === 'supremo') { L = zombieLook('supremo', 'arena'); sc = 3.0; }
  if (L) { drawHuman(ctx, W / 2 - 4, 34 + 34 * sc, L, { scale: sc, dir: 1, t: performance.now() / 1000 }); }
  else if (who === 'radio') {
    ctx.fillStyle = '#333'; rr(ctx, 24, 32, 48, 40, 5); ctx.fill(); ctx.fillStyle = '#111'; ctx.fillRect(30, 40, 22, 26);
    ctx.fillStyle = '#7f7'; ctx.fillRect(56, 40, 10, 6); circle(ctx, 61, 58, 5, '#555'); ctx.fillStyle = '#555'; ctx.fillRect(62, 14, 3, 20);
    for (let i = 0; i < 5; i++) { ctx.fillStyle = '#444'; ctx.fillRect(32, 42 + i * 5, 18, 2); }
  }
}

// Desenha o personagem inteiro numa camada e só depois aplica a transparência
// (evita ver um braço "atravessando" o corpo quando alpha < 1).
const _fadeCv = document.createElement('canvas'), _fadeCtx = _fadeCv.getContext('2d');
function drawHumanFaded(c, x, y, L, o) {
  const a = o.alpha == null ? 1 : o.alpha;
  if (a <= 0) return;
  if (a >= 0.99) return drawHuman(c, x, y, L, o);
  const s = o.scale || 1, w = 120 * s, h = 100 * s, fy = h * 0.68;
  const m = c.getTransform(); let k = Math.hypot(m.a, m.b) || 1;
  k = Math.min(k, 2048 / w, 2048 / h);
  const pw = Math.ceil(w * k), ph = Math.ceil(h * k);
  if (_fadeCv.width < pw) _fadeCv.width = pw;
  if (_fadeCv.height < ph) _fadeCv.height = ph;
  _fadeCtx.setTransform(1, 0, 0, 1, 0, 0); _fadeCtx.clearRect(0, 0, pw, ph);
  _fadeCtx.setTransform(k, 0, 0, k, 0, 0);
  drawHuman(_fadeCtx, w / 2, fy, L, Object.assign({}, o, { alpha: 1 }));
  c.save(); c.globalAlpha *= a; c.drawImage(_fadeCv, 0, 0, pw, ph, x - w / 2, y - fy, w, h); c.restore();
}
