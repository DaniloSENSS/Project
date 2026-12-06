'use strict';
// ===== Renderização do mundo e HUD =====
function worldToScreen(x, y, left, top) { return [(x - left) * ZOOM, (y - top) * ZOOM]; }

function render() {
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.fillStyle = '#050507'; ctx.fillRect(0, 0, VW, VH);
  const lv = G.level, p = G.player; if (!lv || !p) return;
  const t = G.time;
  const sh = G.cam.shake; const camX = G.cam.x + (sh ? rnd(-sh, sh) : 0), camY = G.cam.y + (sh ? rnd(-sh, sh) : 0);
  const vw = VW / ZOOM, vh = VH / ZOOM; const left = camX - vw / 2, top = camY - vh / 2;
  ctx.save(); ctx.scale(ZOOM, ZOOM); ctx.translate(-left, -top);
  // mapa (recorte visível)
  const sx = clamp(Math.floor(left), 0, lv.canvas.width), sy = clamp(Math.floor(top), 0, lv.canvas.height);
  const sw = Math.min(lv.canvas.width - sx, Math.ceil(vw) + 2), shh = Math.min(lv.canvas.height - sy, Math.ceil(vh) + 2);
  if (sw > 0 && shh > 0) ctx.drawImage(lv.canvas, sx, sy, sw, shh, sx, sy, sw, shh);
  // saída
  if (lv.exit) {
    const ex = lv.exit.x, ey = lv.exit.y; const pulse = 0.5 + Math.sin(t * 3) * 0.3;
    drawGlow(ctx, ex, ey, 50, G.hasKey ? '120,255,140' : '255,90,90', 0.5 * pulse + 0.2);
    ctx.fillStyle = '#2a1c12'; rr(ctx, ex - 14, ey - 22, 28, 34, 3); ctx.fill(); ctx.fillStyle = G.hasKey ? '#5a8a4a' : '#6a3a2a'; ctx.fillRect(ex - 11, ey - 19, 22, 28);
    ctx.fillStyle = '#d4a017'; ctx.beginPath(); ctx.arc(ex + 6, ey - 4, 2, 0, TAU); ctx.fill();
    ctx.font = 'bold 10px Rubik,sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.fillText(G.hasKey ? 'SAÍDA' : '🔒 SAÍDA', ex, ey - 28);
  }
  // perigos
  for (const h of G.hazards) {
    const k = h.life / h.maxLife;
    if (h.type === 'acid') { ctx.fillStyle = `rgba(130,210,60,${0.35 * Math.min(1, k * 3)})`; ctx.beginPath(); ctx.arc(h.x, h.y, h.r, 0, TAU); ctx.fill(); ctx.fillStyle = `rgba(200,255,120,${0.5 * k})`; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(h.x + Math.sin(t * 2 + i * 2) * h.r * 0.5, h.y + Math.cos(t * 3 + i) * h.r * 0.4, 2 + (i % 2), 0, TAU); ctx.fill(); } }
    else if (h.type === 'fire') drawGlow(ctx, h.x, h.y, h.r * 1.15, '255,150,50', 0.75 * Math.min(1, k * 2));
    else if (h.type === 'warn') { ctx.strokeStyle = `rgba(255,60,60,${0.5 + Math.sin(t * 20) * 0.3})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(h.x, h.y, h.r, 0, TAU); ctx.stroke(); ctx.fillStyle = 'rgba(255,60,60,.25)'; ctx.beginPath(); ctx.arc(h.x, h.y, h.r * (1 - k), 0, TAU); ctx.fill(); }
    else if (h.type === 'ring') { ctx.strokeStyle = `rgba(255,220,160,${k})`; ctx.lineWidth = 6 * k + 1; ctx.beginPath(); ctx.arc(h.x, h.y, h.r, 0, TAU); ctx.stroke(); }
    else if (h.type === 'shock') { ctx.strokeStyle = `rgba(190,80,200,${k})`; ctx.lineWidth = 14 * k + 2; ctx.beginPath(); ctx.arc(h.x, h.y, h.r, 0, TAU); ctx.stroke(); }
  }
  for (const c of lv.containers) if (Math.abs(c.x - camX) < vw / 2 + 40 && Math.abs(c.y - camY) < vh / 2 + 40) drawContainer(ctx, c, t);
  for (const gi of G.items) drawGroundItem(ctx, gi, t);
  // entidades ordenadas por y
  const ents = [];
  for (const e of G.enemies) if (Math.abs(e.x - camX) < vw / 2 + 120 && Math.abs(e.y - camY) < vh / 2 + 160) ents.push(e);
  ents.push(p);
  if (lv.cage) ents.push({ cage: true, x: lv.cage.x, y: lv.cage.y + 20 });
  ents.sort((a, b) => a.y - b.y);
  for (const e of ents) {
    if (e === p) drawPlayer(p, t);
    else if (e.cage) drawCage(e.x, e.y, t);
    else drawEnemy(e, t);
  }
  // projéteis
  ctx.lineCap = 'round';
  for (const b of G.bullets) {
    if (b.arrow) { const a = Math.atan2(b.vy, b.vx); ctx.strokeStyle = '#8a6a3a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(b.x - Math.cos(a) * 14, b.y - Math.sin(a) * 14); ctx.lineTo(b.x, b.y); ctx.stroke(); ctx.fillStyle = '#ccc'; ctx.beginPath(); ctx.arc(b.x, b.y, 2, 0, TAU); ctx.fill(); }
    else { ctx.strokeStyle = 'rgba(255,230,150,.9)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(b.x - b.vx * 0.018, b.y - b.vy * 0.018); ctx.lineTo(b.x, b.y); ctx.stroke(); }
  }
  for (const b of G.ebullets) { circle(ctx, b.x, b.y, b.big ? 8 : 5, '#8fdc4a'); circle(ctx, b.x - 1, b.y - 1, b.big ? 3 : 2, '#d8ff9a'); }
  for (const th of G.throws) {
    ctx.save(); ctx.translate(th.x, th.y); ctx.rotate(th.spin);
    if (th.type === 'granada') { circle(ctx, 0, 0, 5, '#3d4a2c'); ctx.fillStyle = '#888'; ctx.fillRect(-1.5, -8, 3, 3); if (th.landed && Math.sin(t * 30) > 0) circle(ctx, 0, 0, 2, '#f33'); }
    else { ctx.fillStyle = '#4a7a3a'; ctx.fillRect(-2.5, -6, 5, 12); circle(ctx, 0, -8, 3, '#ffa53a'); }
    ctx.restore();
  }
  for (const f of G.fx) { ctx.globalAlpha = clamp(f.life / f.max, 0, 1); ctx.fillStyle = f.color; ctx.fillRect(f.x - f.size / 2, f.y - f.size / 2, f.size, f.size); }
  ctx.globalAlpha = 1;
  ctx.restore();

  // ===== Iluminação =====
  const dark = CHAPTERS[G.chapter].dark;
  const L = lctx; const s2 = 1 / Q.lightDiv;
  L.setTransform(1, 0, 0, 1, 0, 0); L.globalCompositeOperation = 'source-over'; L.clearRect(0, 0, lightCv.width, lightCv.height);
  L.fillStyle = `rgba(4,5,14,${dark})`; L.fillRect(0, 0, lightCv.width, lightCv.height);
  L.globalCompositeOperation = 'destination-out';
  const toL = (x, y) => [(x - left) * ZOOM * s2, (y - top) * ZOOM * s2];
  const LW = lightCv.width, LH = lightCv.height;
  const hole = (x, y, r, a = 1) => { const [lx, ly] = toL(x, y); const rr2 = r * ZOOM * s2; if (lx + rr2 < 0 || ly + rr2 < 0 || lx - rr2 > LW || ly - rr2 > LH) return; drawGlow(L, lx, ly, rr2, '0,0,0', a); };
  hole(p.x, p.y - 10, 210, 0.95);
  { // lanterna
    const [lx, ly] = toL(p.x, p.y - 16); const R = 420 * ZOOM * s2;
    L.save(); L.beginPath(); L.moveTo(lx, ly); L.arc(lx, ly, R, p.aim - 0.42, p.aim + 0.42); L.closePath(); L.clip();
    drawGlow(L, lx, ly, R * 1.15, '0,0,0', 1); L.restore();
  }
  for (const l of G.lights) hole(l.x, l.y, l.r * (l.life / l.max * 0.5 + 0.5), 1);
  for (const h of G.hazards) if (h.type === 'fire') hole(h.x, h.y, h.r * 2.2, 0.8); else if (h.type === 'acid') hole(h.x, h.y, h.r * 1.5, 0.4);
  if (lv.exit) hole(lv.exit.x, lv.exit.y, 90, 0.7);
  if (lv.cage) hole(lv.cage.x, lv.cage.y, 140, 0.6);
  for (const gi of G.items) if (gi.item.rar >= 2 || gi.key) hole(gi.x, gi.y, 40, 0.5);
  if (G.boss && !G.boss.dormant) hole(G.boss.x, G.boss.y - 50, 160, 0.5);
  L.globalCompositeOperation = 'source-over';
  ctx.drawImage(lightCv, 0, 0, VW, VH);
  // brilhos coloridos
  ctx.globalCompositeOperation = 'lighter';
  for (const l of G.lights) { const [x, y] = worldToScreen(l.x, l.y, left, top); drawGlow(ctx, x, y, l.r * ZOOM * 0.6, l.rgb, 0.35 * l.life / l.max); }
  ctx.globalCompositeOperation = 'source-over';

  // ===== Sobreposições no mundo (acima da escuridão) =====
  ctx.save(); ctx.scale(ZOOM, ZOOM); ctx.translate(-left, -top);
  ctx.textAlign = 'center';
  for (const e of G.enemies) {
    if (e.d.boss || e.dormant) continue;
    if (e.hp < e.maxHp || e.d.leader) {
      const w = 26 * e.d.scale, y = e.y - 50 * e.d.scale;
      ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(e.x - w / 2 - 1, y - 1, w + 2, 5); ctx.fillStyle = e.d.leader ? '#ffcc00' : '#d33'; ctx.fillRect(e.x - w / 2, y, w * Math.max(0, e.hp / e.maxHp), 3);
      if (e.d.leader) { ctx.font = 'bold 10px Rubik,sans-serif'; ctx.fillStyle = '#ffcc00'; ctx.fillText('LÍDER 🗝️', e.x, y - 4); }
    }
    if (e.stun > 0 || e.stunned > 0) { ctx.font = '12px sans-serif'; ctx.fillText('💫', e.x, e.y - 52 * e.d.scale); }
  }
  if (G.target && G.state === 'play') {
    const tg = G.target, rr2 = tg.r + 10, cy = tg.y - 14 * tg.d.scale, a = G.time * 2;
    ctx.strokeStyle = 'rgba(255,80,80,.85)'; ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) { const b = a + i * Math.PI / 2; ctx.beginPath(); ctx.arc(tg.x, cy, rr2, b, b + 0.7); ctx.stroke(); }
    ctx.lineWidth = 1;
  }
  for (const tx of G.texts) {
    ctx.globalAlpha = clamp(tx.life / tx.max * 1.5, 0, 1); ctx.font = `bold ${tx.size}px Rubik,sans-serif`;
    ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.8)'; ctx.strokeText(tx.text, tx.x, tx.y); ctx.fillStyle = tx.color; ctx.fillText(tx.text, tx.x, tx.y);
  }
  ctx.globalAlpha = 1;
  if (G.state === 'play') {
    const n = nearestInteract();
    if (n) {
      let x, y, label;
      if (n.kind === 'cont') { x = n.o.x; y = n.o.y - 30; label = '[E] Revistar ' + CONTAINERS[n.o.type].name; }
      else if (n.kind === 'item') { x = n.o.x; y = n.o.y - 22; label = n.o.key ? '[E] Pegar ' + KEY_NAMES[G.chapter] : '[E] Pegar ' + itemName(n.o.item) + (n.o.item.qty > 1 ? ' x' + n.o.item.qty : ''); }
      else { x = lv.cage.x; y = lv.cage.y - 60; label = '[E] Libertar Marina'; }
      if (Input.touchMode) label = label.replace('[E]', '✋');
      ctx.font = 'bold 12px Rubik,sans-serif'; const w = ctx.measureText(label).width + 14;
      ctx.fillStyle = 'rgba(0,0,0,.75)'; rr(ctx, x - w / 2, y - 14, w, 20, 5); ctx.fill();
      ctx.fillStyle = n.kind === 'item' ? RARITY[n.o.item.rar || 0].c : '#ffd27a'; ctx.fillText(label, x, y);
    }
  }
  ctx.restore();
  drawHUD(left, top);
}

function drawPlayer(p, t) {
  const L = buildLook(BASE_LOOK.joaquim, p.eq); const w = activeWeapon(); const d = ITEMS[w.id];
  let aim = p.aim;
  const dir = Math.cos(p.aim) >= 0 ? 1 : -1;
  if (p.swing > 0 && d.kind === 'melee') {
    const prog = 1 - p.swing / p.swingDur; aim = p.aim - d.arc / 2 + d.arc * prog;
    ctx.strokeStyle = `rgba(255,255,255,${0.35 * (1 - prog)})`; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(p.x, p.y - 20, d.range * 0.85, p.aim - d.arc / 2, aim); ctx.stroke(); ctx.lineWidth = 1;
  }
  if (p.reloading > 0) aim = p.aim + 0.6 * dir;
  const blink = p.iframes > 0 && p.roll <= 0 && Math.sin(t * 50) > 0;
  drawHumanFaded(ctx, p.x, p.y, L, { dir, walk: p.walk, moving: p.moving, aim, weapon: p.roll > 0 ? 'none' : d.look, t, flash: p.hurt > 0 ? p.hurt * 3 : 0, flashColor: '#f33', roll: p.roll > 0 ? (1 - p.roll / 0.32) * TAU : 0, alpha: blink ? 0.5 : 1 });
  if (p.poison > 0) { ctx.fillStyle = 'rgba(140,220,60,.6)'; ctx.beginPath(); ctx.arc(p.x + Math.sin(t * 5) * 8, p.y - 44 - (t * 30 % 12), 2, 0, TAU); ctx.fill(); }
}
function drawEnemy(e, t) {
  if (e.d.boss) {
    drawGlow(ctx, e.x, e.y - 40, 115, '160,40,120', 0.4);
  }
  if ((e.state === 'windup' && e.charging) || e.state === 'chargeWind') {
    ctx.strokeStyle = 'rgba(255,40,40,.35)'; ctx.lineWidth = e.r * 2; ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(e.x + Math.cos(e.chargeA) * 400, e.y + Math.sin(e.chargeA) * 400); ctx.stroke(); ctx.lineWidth = 1;
  }
  if (e.state === 'slam') { ctx.strokeStyle = 'rgba(255,60,200,.5)'; ctx.setLineDash([8, 6]); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(e.x, e.y, 170, 0, TAU); ctx.stroke(); ctx.setLineDash([]); }
  drawHumanFaded(ctx, e.x, e.y, e.look, { dir: e.dir, walk: e.walk, moving: e.moving, scale: e.d.scale, t: t + e.x * 0.01, flash: e.state === 'windup' || e.state === 'slam' || e.state === 'chargeWind' ? (Math.sin(t * 30) > 0 ? 0.55 : 0) : (e.flash > 0 ? 1 : 0), flashColor: e.state === 'windup' || e.state === 'slam' || e.state === 'chargeWind' ? '#ff3030' : '#fff', zombieArms: true, alpha: e.dormant ? 0.9 : 1 });
  if (e.d.exploder && e.state === 'windup') { ctx.fillStyle = `rgba(255,120,0,${0.3 + Math.sin(t * 40) * 0.3})`; ctx.beginPath(); ctx.arc(e.x, e.y - 18, 26, 0, TAU); ctx.fill(); }
}
function drawCage(x, y, t) {
  const M = buildLook(BASE_LOOK.marina, G.marina);
  drawHuman(ctx, x, y, M, { dir: G.player.x >= x ? 1 : -1, t, moving: false });
  if (!G.cageOpen) {
    ctx.fillStyle = 'rgba(30,20,25,.6)'; ctx.fillRect(x - 26, y - 64, 52, 6);
    ctx.strokeStyle = '#6a6a72'; ctx.lineWidth = 3;
    for (let i = 0; i <= 6; i++) { ctx.beginPath(); ctx.moveTo(x - 24 + i * 8, y - 60); ctx.lineTo(x - 24 + i * 8, y + 4); ctx.stroke(); }
    ctx.fillStyle = '#4a4a52'; ctx.fillRect(x - 28, y + 2, 56, 6); ctx.fillRect(x - 28, y - 66, 56, 6); ctx.lineWidth = 1;
  }
  ctx.font = 'bold 11px Rubik,sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#ff9ab0'; ctx.fillText('Marina', x, y - 72);
}

function bar(x, y, w, h, k, c, bg = 'rgba(0,0,0,.6)') { ctx.fillStyle = bg; rr(ctx, x - 1, y - 1, w + 2, h + 2, 3); ctx.fill(); ctx.fillStyle = c; if (k > 0) { rr(ctx, x, y, Math.max(2, w * clamp(k, 0, 1)), h, 2); ctx.fill(); } }
function txt(s, x, y, c = '#e8e6df', size = 13, align = 'left', bold = false) { ctx.font = `${bold ? 'bold ' : ''}${size}px Rubik,sans-serif`; ctx.textAlign = align; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.7)'; ctx.strokeText(s, x, y); ctx.fillStyle = c; ctx.fillText(s, x, y); }

function drawHUD(left, top) {
  const p = G.player, s = stats(); const mh = maxHp(p), ms = maxStam(p);
  // vinheta de dano
  if (p.hp / mh < 0.35 || p.hurt > 0) {
    const a = p.hurt > 0 ? 0.45 : (0.35 - p.hp / mh) * 1.4 * (0.7 + Math.sin(G.time * 5) * 0.3);
    if (Q.vignette) { ctx.globalAlpha = clamp(a, 0, 1); ctx.drawImage(Q.vignette, 0, 0, VW, VH); ctx.globalAlpha = 1; }
  }
  const SA = UI.safe || { t: 0, l: 0, r: 0, b: 0 }; const touch = Input.touchMode;
  const x0 = 16 + SA.l, y0 = 16 + SA.t; const narrow = VW < 760 || touch;
  const mmW = touch ? Math.min(170, VW * 0.26, VH * 0.3) : Math.min(170, VW * 0.22); const HW = Math.min(236, VW - mmW - 60);
  ctx.fillStyle = 'rgba(8,9,13,.6)'; rr(ctx, x0 - 8, y0 - 8, HW + 16, 76, 8); ctx.fill();
  txt('JOAQUIM', x0, y0 + 8, '#f1b93a', 12, 'left', true); txt('Nv ' + p.lvl, x0 + HW, y0 + 8, '#9fd0ff', 12, 'right', true);
  bar(x0, y0 + 14, HW, 14, p.hp / mh, p.poison > 0 ? '#6fbf3a' : '#d0303b'); txt(`❤ ${Math.ceil(p.hp)} / ${mh}`, x0 + 6, y0 + 25, '#fff', 11, 'left', true);
  if (s.armor) txt('🛡 ' + s.armor, x0 + HW - 6, y0 + 25, '#cde', 11, 'right', true);
  bar(x0, y0 + 33, HW, 7, p.stam / ms, p.buffs.energia ? '#7fdcff' : '#e8c23a');
  bar(x0, y0 + 45, HW, 4, p.xp / xpNeed(p.lvl), '#4aa8ff');
  let ix = x0; const icons = [];
  if (p.poison > 0) icons.push('☠ ' + Math.ceil(p.poison)); if (p.burn > 0) icons.push('🔥');
  for (const k in p.buffs) icons.push({ energia: '⚡', resist: '💊', imune: '🧪' }[k] + ' ' + Math.ceil(p.buffs[k]));
  if (G.hasKey) icons.push('🗝️');
  if (p.pts > 0) icons.push('⭐ +' + p.pts + ' (I)');
  ctx.font = '12px Rubik,sans-serif'; for (const ic of icons) { txt(ic, ix, y0 + 62, '#fff', 12); ix += ctx.measureText(ic).width + 12; }
  // objetivo
  const ch = CHAPTERS[G.chapter];
  if (narrow) { // objetivo cabe na largura disponível (sem cobrir os botões do canto)
    const maxW = VW - x0 - (touch ? 120 : 20); let fs = 12, s2 = '◆ ' + G.objective;
    ctx.font = `bold ${fs}px Rubik,sans-serif`; while (fs > 10 && ctx.measureText(s2).width > maxW) { fs--; ctx.font = `bold ${fs}px Rubik,sans-serif`; }
    while (s2.length > 4 && ctx.measureText(s2).width > maxW) s2 = s2.slice(0, -2) + '…';
    txt(s2, x0, y0 + 84, '#f1e3b0', fs, 'left', true);
  }
  else { txt(ch.name, VW / 2, 24, '#9a9789', 12, 'center'); txt('◆ ' + G.objective, VW / 2, 42, '#f1e3b0', 14, 'center', true); }
  // minimapa
  if (G.mm) {
    const lv = G.level; const mw = mmW, mhh = mw * lv.H / lv.W; const mx = VW - mw - 14 - SA.r, my = 14 + SA.t;
    ctx.fillStyle = 'rgba(0,0,0,.65)'; ctx.fillRect(mx - 3, my - 3, mw + 6, mhh + 6); ctx.strokeStyle = '#3a3f50'; ctx.strokeRect(mx - 3, my - 3, mw + 6, mhh + 6);
    ctx.imageSmoothingEnabled = false; ctx.drawImage(G.mm, mx, my, mw, mhh); ctx.imageSmoothingEnabled = true;
    const sc = mw / (lv.W * TILE);
    if (lv.exit) { const ei = Math.floor(lv.exit.y / TILE) * lv.W + Math.floor(lv.exit.x / TILE); if (G.explored[ei] || G.hasKey) { circle(ctx, mx + lv.exit.x * sc, my + lv.exit.y * sc, 3.5, G.hasKey ? '#6f6' : '#f66'); } }
    if (lv.cage) circle(ctx, mx + lv.cage.x * sc, my + lv.cage.y * sc, 3, '#ff9ab0');
    for (const c of lv.containers) { if (c.opened) continue; const ci = Math.floor(c.y / TILE) * lv.W + Math.floor(c.x / TILE); if (G.explored[ci]) { ctx.fillStyle = '#f1b93a'; ctx.fillRect(mx + c.x * sc - 1, my + c.y * sc - 1, 2, 2); } }
    for (const e of G.enemies) if (e.d.leader || e.d.boss) { const ei = Math.floor(e.y / TILE) * lv.W + Math.floor(e.x / TILE); if (G.explored[ei]) circle(ctx, mx + e.x * sc, my + e.y * sc, 3, '#ffcc00'); }
    circle(ctx, mx + p.x * sc, my + p.y * sc, 3, '#fff');
    ctx.strokeStyle = '#fff'; ctx.beginPath(); ctx.moveTo(mx + p.x * sc, my + p.y * sc); ctx.lineTo(mx + p.x * sc + Math.cos(p.aim) * 8, my + p.y * sc + Math.sin(p.aim) * 8); ctx.stroke();
  }
  // seta para a saída quando tem a chave
  if (G.hasKey && G.level.exit) {
    const ex = (G.level.exit.x - left) * ZOOM, ey = (G.level.exit.y - top) * ZOOM;
    if (ex < 0 || ey < 0 || ex > VW || ey > VH) {
      const a = Math.atan2(ey - VH / 2, ex - VW / 2); const R = Math.min(VW, VH) * 0.42;
      ctx.save(); ctx.translate(VW / 2 + Math.cos(a) * R, VH / 2 + Math.sin(a) * R); ctx.rotate(a); ctx.fillStyle = 'rgba(120,255,140,.85)';
      ctx.beginPath(); ctx.moveTo(14, 0); ctx.lineTo(-8, -9); ctx.lineTo(-4, 0); ctx.lineTo(-8, 9); ctx.fill(); ctx.restore();
    }
  }
  // arma
  const w = activeWeapon(), d = ITEMS[w.id]; const other = p.active === 0 ? p.eq.w2 : p.eq.w1;
  const by = narrow ? y0 + 104 : touch ? y0 + 86 : VH - 70, bx = x0;
  const thc = countItem('granada') + countItem('molotov'), heal = countItem('bandagem') + countItem('kit') + countItem('enlatado');
  ctx.fillStyle = 'rgba(8,9,13,.55)'; rr(ctx, bx - 8, by - 8, touch ? 170 : 210, touch ? 50 : 60, 10); ctx.fill();
  drawEmoji(ctx, d.icon, bx + 15, by + 18, touch ? 22 : 26);
  txt(d.name, bx + 40, by + 10, RARITY[w.rar || 0].c, 12, 'left', true);
  if (d.kind === 'ranged') {
    txt(`${w.mag}`, bx + 40, by + 32, w.mag === 0 ? '#ff7272' : '#fff', 20, 'left', true);
    ctx.font = 'bold 20px Rubik,sans-serif'; const mw2 = ctx.measureText(String(w.mag)).width;
    txt(`/ ${countItem(d.ammo)}`, bx + 44 + mw2, by + 32, '#9a9789', 12);
    if (p.reloading > 0) bar(bx + 40, by + 40, 150, 3, 1 - p.reloading / p.reloadMax, '#f1b93a');
  } else txt('∞', bx + 40, by + 32, '#cfc9b8', 18, 'left', true);
  if (!touch) txt(`${other ? ITEMS[other.id].icon : '✊'} ⇄   💣${thc}   🩹${heal}`, bx + 110, by + 32, '#cfc9b8', 12);
  // notificações
  let ny = (narrow || touch) ? by + 66 : y0 + 92;
  for (const n of notifyList) { ctx.globalAlpha = clamp(n.t, 0, 1); txt(n.text, x0, ny, n.color, 13, 'left', true); ny += 18; }
  ctx.globalAlpha = 1;
  // chefe
  if (G.boss && !G.boss.dormant) {
    const b = G.boss; const land = touch && VW > VH; const bw = land ? Math.min(420, VW - 440) : Math.min(560, VW * 0.7); const bx2 = (VW - bw) / 2, by2 = land ? VH - 34 - SA.b : narrow ? VH - 270 - SA.b : VH - 46;
    txt('ZUMBI SUPREMO' + (b.phase > 1 ? (b.phase === 3 ? ' — FÚRIA' : ' — FURIOSO') : ''), VW / 2, by2 - 8, '#ff6a9a', 15, 'center', true);
    bar(bx2, by2, bw, 14, b.hp / b.maxHp, b.stunned > 0 ? '#ffd23a' : '#b0206a');
    ctx.strokeStyle = 'rgba(255,255,255,.3)'; for (const k of [0.3, 0.62]) { ctx.beginPath(); ctx.moveTo(bx2 + bw * k, by2); ctx.lineTo(bx2 + bw * k, by2 + 14); ctx.stroke(); }
  }
  if (!Input.touchMode) txt('Clique atacar · Espaço rolar · E interagir · Q trocar · I mochila', VW - 14, VH - 14, 'rgba(200,200,200,.4)', 11, 'right');
  if (Input.touchMode) {
    const show = G.state === 'play' && !!nearestInteract(); if (show !== UI._eShow) { UI._eShow = show; $('btnE').classList.toggle('show', show); }
    const ic = d.kind === 'ranged' ? '🎯' : '⚔';
    const badge = d.kind === 'ranged' ? (p.reloading > 0 ? '⟳' : String(w.mag)) : '';
    const key = ic + badge + '|' + thc + '|' + heal + '|' + (other ? other.id : '');
    if (key !== UI._hudKey) {
      UI._hudKey = key; $('atkIc').textContent = ic; $('atkAmmo').textContent = badge; $('atkAmmo').style.display = badge ? '' : 'none';
      $('thrN').textContent = thc; $('bThrow').classList.toggle('off', !thc);
      $('healN').textContent = heal; $('bHeal').classList.toggle('off', !heal);
      $('swapIc').textContent = other ? ITEMS[other.id].icon : '✊';
    }
  }
  // mira
  if (!Input.touchMode && G.state === 'play') {
    const mx = Input.mouse.x, my = Input.mouse.y; ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 1.5;
    const gap = d.kind === 'ranged' ? 4 + d.spread * 40 * (p.moving ? 1.3 : 1) : 4;
    ctx.beginPath(); ctx.moveTo(mx - gap - 6, my); ctx.lineTo(mx - gap, my); ctx.moveTo(mx + gap, my); ctx.lineTo(mx + gap + 6, my); ctx.moveTo(mx, my - gap - 6); ctx.lineTo(mx, my - gap); ctx.moveTo(mx, my + gap); ctx.lineTo(mx, my + gap + 6); ctx.stroke();
  }
}

// ===== Fundo animado do menu =====
const menuBg = { z: [], t: 0, rain: [] };
function renderMenuBg(dt) {
  menuBg.t += dt; const t = menuBg.t;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  const g = ctx.createLinearGradient(0, 0, 0, VH); g.addColorStop(0, '#0b0d18'); g.addColorStop(0.7, '#1a0a10'); g.addColorStop(1, '#050507'); ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH);
  // lua
  const mg = ctx.createRadialGradient(VW * 0.78, VH * 0.2, 10, VW * 0.78, VH * 0.2, 140); mg.addColorStop(0, 'rgba(255,220,200,.35)'); mg.addColorStop(1, 'rgba(255,220,200,0)'); ctx.fillStyle = mg; ctx.fillRect(0, 0, VW, VH);
  circle(ctx, VW * 0.78, VH * 0.2, 46, '#e8d8c8'); circle(ctx, VW * 0.78 + 12, VH * 0.2 - 8, 8, '#d0c0b0'); circle(ctx, VW * 0.78 - 14, VH * 0.2 + 12, 6, '#d0c0b0');
  // prédios
  const r = mulberry32(42); ctx.fillStyle = '#07080d';
  for (let x = 0; x < VW; x += 60 + r() * 40) { const h = 80 + r() * 220; ctx.fillRect(x, VH * 0.78 - h, 50 + r() * 40, h); }
  for (let i = 0; i < 40; i++) { if (r() < 0.5) continue; ctx.fillStyle = `rgba(255,190,90,${0.2 + 0.2 * Math.sin(t + i)})`; ctx.fillRect(r() * VW, VH * 0.78 - r() * 260, 4, 6); }
  ctx.fillStyle = '#0a0a0e'; ctx.fillRect(0, VH * 0.78, VW, VH);
  // zumbis
  if (menuBg.z.length < 9 && Math.random() < dt * 0.8) { const type = pick(['comum', 'comum', 'corredor', 'brutamontes', 'cuspidor']); menuBg.z.push({ x: -40, y: VH * 0.8 + rnd(0, VH * 0.15), s: ENEMIES[type].scale * rnd(1.6, 2.2), sp: rnd(18, 40) * (type === 'corredor' ? 2.2 : 1), L: zombieLook(type, 'bairro'), w: rnd(0, 6) }); }
  menuBg.z.sort((a, b) => a.y - b.y);
  for (let i = menuBg.z.length - 1; i >= 0; i--) { const z = menuBg.z[i]; z.x += z.sp * dt; z.w += dt * z.sp / 6; if (z.x > VW + 60) { menuBg.z.splice(i, 1); continue; } drawHumanFaded(ctx, z.x, z.y, z.L, { scale: z.s, dir: 1, walk: z.w, moving: true, t, zombieArms: true, alpha: 0.85 }); }
  // chuva
  ctx.strokeStyle = 'rgba(160,170,200,.25)'; ctx.lineWidth = 1;
  if (menuBg.rain.length < 160) for (let i = 0; i < 6; i++) menuBg.rain.push({ x: rnd(0, VW + 200), y: rnd(-VH, 0), v: rnd(500, 800) });
  ctx.beginPath(); for (const d of menuBg.rain) { d.y += d.v * dt; d.x -= d.v * dt * 0.2; if (d.y > VH) { d.y = rnd(-100, 0); d.x = rnd(0, VW + 200); } ctx.moveTo(d.x, d.y); ctx.lineTo(d.x + 3, d.y - 14); } ctx.stroke();
  const vg = ctx.createRadialGradient(VW / 2, VH / 2, VH * 0.2, VW / 2, VH / 2, VH); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.7)'); ctx.fillStyle = vg; ctx.fillRect(0, 0, VW, VH);
}
