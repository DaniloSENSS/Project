'use strict';
// ===== Entrada =====
const $ = (id) => document.getElementById(id);
const Input = {
  keys: {}, pressed: {}, mouse: { x: 0, y: 0, down: false, pressed: false }, wheel: 0, touchMode: false,
  touch: { mx: 0, my: 0, aim: null, fire: false, firePressed: false },
  key(c) { return !!this.keys[c]; },
  consume(c) { if (this.pressed[c]) { this.pressed[c] = false; return true; } return false; },
  clear() { this.keys = {}; this.pressed = {}; this.mouse.down = false; this.touch.fire = false; this.touch.mx = this.touch.my = 0; },
  worldMouse() { const vw = VW / ZOOM, vh = VH / ZOOM; return { x: G.cam.x - vw / 2 + this.mouse.x / ZOOM, y: G.cam.y - vh / 2 + this.mouse.y / ZOOM }; },
};
function handleKey(code, repeat) {
  Sfx.init();
  const st = G.state;
  if (st === 'splash') return Splash.skip();
  if (st === 'play') {
    if (code === 'Escape' || code === 'KeyP') return UI.openPause();
    if (code === 'KeyI' || code === 'Tab') return UI.openInventory();
    Input.keys[code] = true; if (!repeat) Input.pressed[code] = true;
  } else if (st === 'inventory') { if (code === 'KeyI' || code === 'Tab' || code === 'Escape') UI.closeInventory(); }
  else if (st === 'loot') { if (code === 'KeyE' || code === 'Escape') UI.closeLoot(); else if (code === 'KeyF') UI.takeAll(); }
  else if (st === 'pause') { if (code === 'Escape' || code === 'KeyP') UI.resume(); }
  else if (st === 'cutscene') { if (code === 'Escape') UI.skipScene(); else if (['Enter', 'Space', 'KeyE', 'NumpadEnter'].includes(code) && !repeat) UI.advance(); }
  else if (st === 'modal') { if (code === 'Escape') UI.closeModal(); }
}
window.addEventListener('keydown', (e) => {
  if (['Tab', 'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code) && e.target.tagName !== 'INPUT') e.preventDefault();
  if (e.code === 'Space' && document.activeElement && document.activeElement.tagName === 'BUTTON') document.activeElement.blur();
  handleKey(e.code, e.repeat);
});
window.addEventListener('keyup', (e) => { Input.keys[e.code] = false; });
canvas.addEventListener('mousemove', (e) => { Input.mouse.x = e.clientX; Input.mouse.y = e.clientY; });
canvas.addEventListener('mousedown', (e) => { Sfx.init(); if (e.button === 0) { Input.mouse.down = true; Input.mouse.pressed = true; } if (e.button === 2 && G.state === 'play') Input.pressed['Space'] = true; });
window.addEventListener('mouseup', (e) => { if (e.button === 0) Input.mouse.down = false; });
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
canvas.addEventListener('wheel', (e) => { if (G.state === 'play') Input.wheel = 1; }, { passive: true });
window.addEventListener('blur', () => { Input.clear(); if (G.state === 'play') UI.openPause(); });

// ===== Toque =====
function setupTouch() {
  const tc = $('touch'), zone = $('joyZone'), st = $('stickL'), knob = st.querySelector('.knob');
  // analógico flutuante: aparece onde o polegar encostar na metade esquerda
  let id = null, ox = 0, oy = 0;
  const home = () => { const SA = UI.safe || { l: 0, b: 0 }; st.style.left = (SA.l + 90) + 'px'; st.style.top = (VH - SA.b - 96) + 'px'; };
  const move = (t) => { let dx = t.clientX - ox, dy = t.clientY - oy; const l = Math.hypot(dx, dy), m = 52;
    if (l > m) { dx = dx / l * m; dy = dy / l * m; } knob.style.transform = `translate(${dx}px,${dy}px)`;
    const nx = dx / m, ny = dy / m; const k = Math.hypot(nx, ny) < 0.18 ? 0 : 1; Input.touch.mx = nx * k; Input.touch.my = ny * k; };
  zone.addEventListener('touchstart', (e) => { e.preventDefault(); Sfx.init(); if (id !== null) return; const t = e.changedTouches[0]; id = t.identifier; ox = t.clientX; oy = t.clientY;
    st.style.left = ox + 'px'; st.style.top = oy + 'px'; st.classList.add('active'); move(t); }, { passive: false });
  zone.addEventListener('touchmove', (e) => { e.preventDefault(); for (const t of e.changedTouches) if (t.identifier === id) move(t); }, { passive: false });
  const end = (e) => { for (const t of e.changedTouches) if (t.identifier === id) { id = null; knob.style.transform = ''; st.classList.remove('active'); Input.touch.mx = Input.touch.my = 0; home(); } };
  zone.addEventListener('touchend', end); zone.addEventListener('touchcancel', end);
  window.joyHome = home;
  const atk = $('btnAtk');
  atk.addEventListener('touchstart', (e) => { e.preventDefault(); Sfx.init(); Input.touch.fire = true; Input.touch.firePressed = true; atk.classList.add('on'); }, { passive: false });
  const atkEnd = (e) => { e.preventDefault(); Input.touch.fire = false; atk.classList.remove('on'); };
  atk.addEventListener('touchend', atkEnd); atk.addEventListener('touchcancel', atkEnd);
  tc.querySelectorAll('.tbtn[data-k]').forEach(b => {
    b.addEventListener('touchstart', (e) => { e.preventDefault(); b.classList.add('on'); buzz(8); handleKey(b.dataset.k, false); setTimeout(() => { Input.keys[b.dataset.k] = false; }, 80); }, { passive: false });
    b.addEventListener('touchend', () => b.classList.remove('on')); b.addEventListener('touchcancel', () => b.classList.remove('on'));
  });
  document.addEventListener('gesturestart', (e) => e.preventDefault());
  document.addEventListener('contextmenu', (e) => { if (Input.touchMode) e.preventDefault(); });
}
Input.touchMode = IS_TOUCH;
window.addEventListener('touchstart', function first() { Input.touchMode = true; window.removeEventListener('touchstart', first); UI.updateTouch(); }, { passive: true });
setupTouch();

// ===== Salvamento =====
const SAVE_KEY = 'joaquim_zumbi_save_';
const SLOTS = ['auto', '1', '2', '3'];
function serialize() {
  const p = G.player;
  return {
    v: 1, date: Date.now(), chapter: G.chapter, seed: G.seed, opened: G.opened, hasKey: G.hasKey, kills: G.kills, playtime: G.playtime, ngPlus: G.ngPlus,
    marina: G.marina, readNotes: G.readNotes, uid: UID, pos: { x: p.x, y: p.y },
    player: { hp: p.hp, stam: p.stam, lvl: p.lvl, xp: p.xp, pts: p.pts, attr: p.attr, inv: p.inv, eq: p.eq, active: p.active, throwSel: p.throwSel },
  };
}
function saveGame(slot) {
  try { localStorage.setItem(SAVE_KEY + slot, JSON.stringify(serialize())); return true; } catch (e) { UI.toast('Erro ao salvar: ' + e.message); return false; }
}
function readSave(slot) { try { const s = localStorage.getItem(SAVE_KEY + slot); return s ? JSON.parse(s) : null; } catch (e) { return null; } }
function latestSave() { let best = null, bs = null; for (const s of SLOTS) { const d = readSave(s); if (d && (!best || d.date > best.date)) { best = d; bs = s; } } return best ? { slot: bs, data: best } : null; }
function loadGame(slot) {
  UI.fullscreen();
  const d = readSave(slot); if (!d) return UI.toast('Espaço vazio.');
  G.player = newPlayer(); Object.assign(G.player, d.player);
  G.chapter = d.chapter; G.seed = d.seed; G.opened = d.opened || {}; G.hasKey = !!d.hasKey; G.kills = d.kills || 0; G.playtime = d.playtime || 0; G.ngPlus = d.ngPlus || 0;
  G.marina = d.marina || { head: null, body: null, legs: null, back: null }; G.readNotes = d.readNotes || []; UID = Math.max(UID, d.uid || 1);
  fixInvSize();
  UI.hideAll(); UI.startChapter(d.chapter, d.pos);
}

// ===== Interface =====
const UI = {
  sel: null, invTab: 'joaquim', scene: null, prevState: null,
  show(id) { $(id).classList.add('on'); }, hide(id) { $(id).classList.remove('on'); },
  hideAll() { document.querySelectorAll('.screen').forEach(s => s.classList.remove('on')); },
  updateTouch() { $('touch').classList.toggle('on', Input.touchMode && G.state === 'play'); if (Input.touchMode) this.layoutTouch(); },
  layoutTouch() {
    const cs = getComputedStyle($('safeProbe'));
    this.safe = { t: parseFloat(cs.paddingTop) || 0, r: parseFloat(cs.paddingRight) || 0, b: parseFloat(cs.paddingBottom) || 0, l: parseFloat(cs.paddingLeft) || 0 };
    // botões de mochila/pausa logo abaixo do minimapa
    const lv = G.level; const mw = Math.min(170, VW * 0.26, VH * 0.3); const mh = lv ? mw * lv.H / lv.W : mw * 0.75;
    const short = VH < 520; // paisagem: botões ao lado do minimapa; retrato: embaixo dele
    const top = short ? 14 + this.safe.t : 14 + this.safe.t + mh + 12, r0 = short ? mw + 30 : 14;
    $('bInv').style.top = top + 'px'; $('bInv').style.right = (r0 + this.safe.r) + 'px';
    $('bPause').style.top = top + 'px'; $('bPause').style.right = (r0 + 52 + this.safe.r) + 'px';
    if (window.joyHome) window.joyHome();
  },
  fullscreen() {
    if (!Input.touchMode) return; const d = document.documentElement;
    try { if (!document.fullscreenElement && d.requestFullscreen) d.requestFullscreen({ navigationUI: 'hide' }).catch(() => { }); } catch (e) { }
  },
  setState(s) { G.state = s; Input.clear(); this.updateTouch(); canvas.style.cursor = s === 'play' && !Input.touchMode ? 'none' : 'default'; },
  toast(msg) { const t = $('toast'); t.textContent = msg; t.style.opacity = 1; clearTimeout(this._tt); this._tt = setTimeout(() => t.style.opacity = 0, 2600); },

  // --- Tela inicial ---
  startScreen() {
    this.hideAll(); this.setState('menu'); G.level = null; this.show('start');
    const ls = latestSave();
    $('bContinue').disabled = !ls;
    $('contInfo').textContent = ls ? `${CHAPTERS[ls.data.chapter].name} · Nível ${ls.data.player.lvl} · ${new Date(ls.data.date).toLocaleString('pt-BR')}` : 'Nenhum jogo salvo';
    $('bLoad').disabled = !ls;
  },
  newGame() {
    Sfx.init(); Sfx.startMusic(); this.fullscreen();
    G.player = newPlayer(); G.chapter = 0; G.seed = (Math.random() * 1e9) | 0; G.opened = {}; G.hasKey = false; G.kills = 0; G.playtime = 0; G.ngPlus = 0; G.readNotes = [];
    G.marina = { head: null, body: makeItem('regata', { color: '#c0392b' }), legs: makeItem('jeans', { color: '#2b2b33' }), back: null };
    this.hideAll(); this.playScene('intro', () => this.startChapter(0));
  },
  // --- Carregamento ---
  startChapter(ci, savedPos) {
    Sfx.startMusic();
    const ch = CHAPTERS[ci]; this.hideAll(); this.setState('loading'); this.show('loading');
    $('ldTitle').textContent = ch.name; $('ldSub').textContent = ch.sub;
    const bar = $('ldBar'), pct = $('ldPct'), tip = $('ldTip');
    let k = 0, built = false; const dur = 1.6 + Math.random() * 0.8; const t0 = performance.now();
    tip.textContent = '💡 ' + pick(TIPS); let tipT = t0;
    const step = () => {
      const now = performance.now(); k = Math.min(1, (now - t0) / 1000 / dur);
      const eased = 1 - Math.pow(1 - k, 2); bar.style.width = (eased * 100).toFixed(1) + '%'; pct.textContent = Math.floor(eased * 100) + '%' + (eased < 0.4 ? ' · Gerando mapa...' : eased < 0.75 ? ' · Acordando os mortos...' : ' · Espalhando suprimentos...');
      if (now - tipT > 2200) { tipT = now; tip.textContent = '💡 ' + pick(TIPS); }
      if (!built && k > 0.35) { built = true; G.chapter = ci; buildLevel(ci, savedPos); }
      if (k < 1) requestAnimationFrame(step);
      else setTimeout(() => {
        this.hide('loading'); this.setState('play');
        if (!savedPos) saveGame('auto');
        if (G.level.arena) {
          if (!savedPos) this.playScene('arena', () => this.wakeBoss());
          else setTimeout(() => this.wakeBoss(), 800);
        } else if (savedPos) this.toast('Jogo carregado');
        else this.toast(ch.name);
      }, 250);
    };
    requestAnimationFrame(step);
  },
  wakeBoss() { if (G.boss) { G.boss.dormant = false; G.boss.alert = true; Sfx.play('roar'); shake(14); } },

  // --- Diálogos ---
  playScene(key, done) {
    if (typeof CUTSCENES !== 'undefined' && CUTSCENES[key]) {
      this.scene = { cs: true, lines: [], i: 0, done, typed: 0, full: true, prev: G.state };
      this.hideAll(); this.setState('cutscene'); this.show('dialogue'); this.csHide();
      CS.start(key, () => this.endScene());
      return;
    }
    this.scene = { lines: STORY[key], i: 0, done, typed: 0, full: false, prev: G.state };
    this.hideAll(); this.setState('cutscene'); this.show('dialogue'); $('dbox').style.visibility = ''; this.showLine();
  },
  csSay(line) { const sc = this.scene; if (!sc) return; sc.lines = [line]; sc.i = 0; $('dbox').style.visibility = ''; this.showLine(); },
  csHide() { clearInterval(this._ti); $('dbox').style.visibility = 'hidden'; },
  showLine() {
    const sc = this.scene; const ln = sc.lines[sc.i];
    const names = { joaquim: 'Joaquim', marina: 'Marina', radio: 'Rádio', supremo: 'Zumbi Supremo', narrador: '', valter: 'Dr. Válter' };
    $('dName').textContent = ln.name || names[ln.who];
    $('dName').style.color = ln.who === 'supremo' ? '#ff4a6a' : ln.who === 'marina' ? '#ff9ab0' : '#f1b93a';
    $('portrait').style.display = ln.who === 'narrador' ? 'none' : 'block';
    drawPortrait($('portrait'), ln.who);
    const el = $('dText'); el.className = 'txt' + (ln.who === 'narrador' ? ' narr' : ''); el.textContent = '';
    sc.typed = 0; sc.full = false; clearInterval(this._ti);
    this._ti = setInterval(() => { sc.typed += 2; el.textContent = ln.t.slice(0, sc.typed); if (sc.typed % 6 === 0) Sfx.play('click'); if (sc.typed >= ln.t.length) { sc.full = true; clearInterval(this._ti); } }, 22);
  },
  advance() {
    const sc = this.scene; if (!sc) return;
    if (sc.cs) { if (!sc.full && sc.lines[0]) { clearInterval(this._ti); $('dText').textContent = sc.lines[0].t; sc.full = true; return; } CS.tap(); return; }
    if (!sc.full) { clearInterval(this._ti); $('dText').textContent = sc.lines[sc.i].t; sc.full = true; return; }
    sc.i++; if (sc.i >= sc.lines.length) this.endScene(); else this.showLine();
  },
  skipScene() { if (this.scene) { clearInterval(this._ti); if (this.scene.cs) CS.stop(); this.endScene(); } },
  endScene() {
    const sc = this.scene; if (!sc) return; this.scene = null; this.hide('dialogue'); $('dbox').style.visibility = ''; CS.active = false;
    if (sc.done) sc.done(); else this.setState('play');
  },

  // --- Pausa ---
  openPause() {
    this.setState('pause'); this.show('pause');
    $('pauseInfo').textContent = `${CHAPTERS[G.chapter].name} · Tempo ${fmtTime(G.playtime)} · ${G.kills} zumbis abatidos` + (G.ngPlus ? ` · NG+${G.ngPlus}` : '');
  },
  resume() { this.hideAll(); this.setState('play'); },

  // --- Modal genérico ---
  modal(html, back) { this.modalBack = back; this.hide('pause'); this.hide('start'); this.hide('death'); $('modalPanel').innerHTML = html; this.show('modal'); if (G.state !== 'menu' && G.state !== 'dead') this.setState('modal'); else this._mstate = G.state; },
  closeModal() {
    this.hide('modal'); const b = this.modalBack; this.modalBack = null;
    if (b) b(); else if (G.level) { this.setState('play'); } else this.startScreen();
  },
  showControls(back) {
    this.modal(`<h2>Controles</h2><table class="ctrl">
      <tr><td><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd></td><td>Mover</td></tr>
      <tr><td><b>Clique</b> (segure)</td><td>Atacar: a mira trava sozinha no inimigo mais próximo do cursor</td></tr>
      <tr><td><kbd>Espaço</kbd> / botão direito</td><td>Rolar e desviar</td></tr>
      <tr><td><kbd>E</kbd></td><td>Interagir (revistar, pegar, libertar)</td></tr>
      <tr><td><kbd>Q</kbd> / roda do mouse</td><td>Trocar de arma</td></tr>
      <tr><td><kbd>G</kbd></td><td>Arremessar granada/molotov no inimigo</td></tr>
      <tr><td><kbd>H</kbd></td><td>Cura rápida</td></tr>
      <tr><td><kbd>I</kbd> · <kbd>Esc</kbd></td><td>Inventário · Pausa</td></tr>
      <tr><td colspan="2" style="padding-top:12px"><b>No celular</b></td></tr>
      <tr><td>Polegar esquerdo</td><td>Encoste em qualquer lugar da metade esquerda: o analógico aparece ali</td></tr>
      <tr><td>⚔ / 🎯</td><td>Segure para atacar — a mira trava sozinha no inimigo mais próximo</td></tr>
      <tr><td>⤳ · 💣 · ⇄ · 🩹</td><td>Rolar · Arremessar · Trocar arma · Curar</td></tr>
      <tr><td>✋</td><td>Aparece quando há algo para revirar. Itens no chão são pegos ao passar por cima</td></tr>
      <tr><td>Mochila</td><td>Toque num item para ver, toque de novo para usar/vestir</td></tr>
      <tr><td colspan="2" class="muted" style="font-size:13px">A recarga é automática.</td></tr>
      </table><div class="row" style="margin-top:14px"><button class="btn sm" data-ui="closeModal">Voltar</button></div>`, back);
  },
  showOptions(back) {
    this.modal(`<h2>Opções</h2>
      <div class="row" style="margin:10px 0"><span style="width:160px">Volume</span><input type="range" id="optVol" min="0" max="1" step="0.05" value="${SETTINGS.vol}"></div>
      <div class="row" style="margin:10px 0"><label><input type="checkbox" id="optShake" ${SETTINGS.shake ? 'checked' : ''}> Tremor de tela</label></div>
      <div class="row" style="margin:10px 0"><label><input type="checkbox" id="optDmg" ${SETTINGS.dmgNums ? 'checked' : ''}> Números de dano</label></div>
      <div class="row" style="margin:10px 0"><label><input type="checkbox" id="optVibe" ${SETTINGS.vibe ? 'checked' : ''}> Vibração (Android)</label></div>
      <div class="row" style="margin:10px 0"><label><input type="checkbox" id="optEco" ${SETTINGS.eco ? 'checked' : ''}> Economia de bateria (30 FPS)</label></div>
      <p class="muted" style="font-size:12px;margin:4px 0 0">A qualidade gráfica se ajusta sozinha ao seu celular. Resolução atual: ${Math.round(Q.scale * 100)}%</p>
      <div class="row" style="margin-top:14px"><button class="btn sm" data-ui="closeModal">Voltar</button></div>`, back);
    const saveS = () => { try { localStorage.setItem('joaquim_settings', JSON.stringify(SETTINGS)); } catch (e) { } };
    $('optVol').oninput = (e) => { SETTINGS.vol = +e.target.value; Sfx.setVol(SETTINGS.vol); saveS(); };
    $('optShake').onchange = (e) => { SETTINGS.shake = e.target.checked; saveS(); };
    $('optDmg').onchange = (e) => { SETTINGS.dmgNums = e.target.checked; saveS(); };
    $('optVibe').onchange = (e) => { SETTINGS.vibe = e.target.checked; saveS(); buzz(30); };
    $('optEco').onchange = (e) => { SETTINGS.eco = e.target.checked; saveS(); };
  },
  showCredits() {
    this.modal(`<h2>Créditos</h2><p><b>Joaquim: O Último Amanhecer</b></p>
      <p class="muted">Um jogo de sobrevivência em 2D. Toda a arte, sons e música são gerados por código (HTML5 Canvas + Web Audio), sem arquivos externos.</p>
      <p>Protagonistas: <b>Joaquim</b> e <b>Marina</b>.<br>Vilão: <b>o Zumbi Supremo</b>, Paciente Zero do Laboratório Ômega.</p>
      <div class="row" style="margin-top:14px"><button class="btn sm" data-ui="closeModal">Voltar</button></div>`);
  },
  showSlots(mode, back) {
    const rows = SLOTS.map(s => {
      const d = readSave(s); const label = s === 'auto' ? 'Salvamento automático' : 'Espaço ' + s;
      const info = d ? `<b>${label}</b><br>${CHAPTERS[d.chapter].name} · Nível ${d.player.lvl}${d.ngPlus ? ' · NG+' + d.ngPlus : ''}<br>${new Date(d.date).toLocaleString('pt-BR')} · ${fmtTime(d.playtime)}` : `<b>${label}</b><br>— vazio —`;
      let btns = '';
      if (mode === 'save' && s !== 'auto') btns += `<button class="btn sm" data-save="${s}">Salvar</button>`;
      if (mode === 'load' && d) btns += `<button class="btn sm" data-load="${s}">Carregar</button>`;
      if (d && s !== 'auto') btns += `<button class="btn sm" data-del="${s}">Apagar</button>`;
      return `<div class="saveslot"><div class="info">${info}</div><div class="row">${btns}</div></div>`;
    }).join('');
    this.modal(`<h2>${mode === 'save' ? 'Salvar Jogo' : 'Carregar Jogo'}</h2><div class="slots">${rows}</div>
      <div class="row" style="margin-top:14px"><button class="btn sm" data-ui="closeModal">Voltar</button></div>`, back);
    const P = $('modalPanel');
    P.querySelectorAll('[data-save]').forEach(b => b.onclick = () => { if (saveGame(b.dataset.save)) { Sfx.play('pickup'); this.toast('💾 Jogo salvo no espaço ' + b.dataset.save); this.showSlots(mode, back); } });
    P.querySelectorAll('[data-load]').forEach(b => b.onclick = () => { this.modalBack = null; this.hide('modal'); loadGame(b.dataset.load); });
    P.querySelectorAll('[data-del]').forEach(b => b.onclick = () => { if (confirm('Apagar este salvamento?')) { localStorage.removeItem(SAVE_KEY + b.dataset.del); this.showSlots(mode, back); } });
  },
  showNote(it) {
    const back = G.state === 'inventory' ? () => { this.openInventory(); } : null;
    this.hide('inventory');
    this.modal(`<h2 style="font-size:28px">📜 Página de Diário</h2><p style="font-size:18px;line-height:1.5;font-style:italic;max-width:520px">"${NOTES[it.note]}"</p>
      <div class="row" style="margin-top:14px"><button class="btn sm" data-ui="closeModal">Fechar</button></div>`, back);
  },

  // --- Inventário ---
  openInventory(tab) { if (tab) this.invTab = tab; this.setState('inventory'); this.hide('pause'); this.show('inventory'); this.renderInventory(); },
  closeInventory() { this.hide('inventory'); this.sel = null; this.setState('play'); },
  selItem() {
    const s = this.sel; if (!s) return null; const p = G.player;
    if (s.where === 'inv') return p.inv[s.idx] || null;
    return (s.target === 'marina' ? G.marina : p.eq)[s.slot] || null;
  },
  renderInventory() {
    const p = G.player; fixInvSize();
    const marina = this.invTab === 'marina'; const st = stats(); const cap = capacity();
    const holder = marina ? G.marina : p.eq;
    const eqSlots = marina ? ['head', 'body', 'legs', 'back'] : ['w1', 'w2', 'head', 'body', 'legs', 'back'];
    const eqHtml = eqSlots.map(k => {
      const it = holder[k]; const sel = this.sel && this.sel.where === 'eq' && this.sel.slot === k;
      return `<div class="eqslot ${it ? 'r' + (it.rar || 0) : ''} ${sel ? 'sel' : ''}" data-eq="${k}"><div class="lbl">${SLOT_NAMES[k]}${!marina && k === (p.active === 0 ? 'w1' : 'w2') ? ' ●' : ''}</div>${it ? `${ITEMS[it.id].icon} <span class="t${it.rar || 0}">${ITEMS[it.id].name}</span>` : '<span class="muted">vazio</span>'}</div>`;
    }).join('');
    const slots = p.inv.map((it, i) => {
      if (!it) return `<div class="slot empty" data-i="${i}"></div>`;
      const d = ITEMS[it.id]; const sel = this.sel && this.sel.where === 'inv' && this.sel.idx === i;
      return `<div class="slot r${it.rar || 0} ${sel ? 'sel' : ''}" data-i="${i}" title="${d.name}">${d.icon}${it.qty > 1 ? `<span class="q">${it.qty}</span>` : ''}${it.color ? `<span class="sw" style="background:${it.color}"></span>` : ''}${d.kind === 'ranged' ? `<span class="q">${it.mag}</span>` : ''}</div>`;
    }).join('');
    const used = p.inv.filter(Boolean).length;
    const attrs = [['forca', 'Força', '+8% dano corpo a corpo'], ['pontaria', 'Pontaria', '+8% dano à distância, menos dispersão'], ['vigor', 'Vigor', '+15 vida máxima'], ['agilidade', 'Agilidade', '+3% velocidade, +5 energia']];
    const attrHtml = marina ? `<p class="muted" style="font-size:13px">Vista a Marina com as roupas que encontrar. Ela vai usá-las nas cenas e no final da história! As roupas dela não dão bônus ao Joaquim.</p>` :
      `<div style="margin-top:10px;font-size:13px"><b>Atributos</b> <span class="muted">· Pontos: ${p.pts}</span>${attrs.map(a => `<div class="attr" title="${a[2]}"><span>${a[1]} <span class="muted">${p.attr[a[0]]}</span></span>${p.pts > 0 ? `<button class="btn sm" data-attr="${a[0]}">+</button>` : ''}</div>`).join('')}</div>
       <div style="margin-top:8px;font-size:12px" class="muted">❤ ${Math.ceil(p.hp)}/${maxHp(p)} · 🛡 ${st.armor} · 👟 ${st.speed >= 0 ? '+' : ''}${st.speed}% · 🎯 ${st.crit}% crít.${st.poisonImmune ? ' · ☠ imune' : ''}${st.fireImmune ? ' · 🔥 imune' : ''}${st.heal ? ' · cura +' + st.heal + '%' : ''}</div>
       <div style="font-size:12px" class="muted">Nível ${p.lvl} · XP ${p.xp}/${xpNeed(p.lvl)}</div>`;
    $('invPanel').innerHTML = `
      <button class="btn sm close-x" data-ui="closeInventory">${Input.touchMode ? "✕" : "Fechar (I)"}</button>
      <h2>Inventário</h2>
      <div class="inv-wrap">
        <div>
          <div class="tabs"><div class="tab ${!marina ? 'on' : ''}" data-tab="joaquim">Joaquim</div><div class="tab ${marina ? 'on' : ''}" data-tab="marina">Marina 👗</div></div>
          <canvas class="preview" id="prevCv" width="500" height="460"></canvas>
          <div class="eqgrid">${eqHtml}</div>
          ${attrHtml}
        </div>
        <div><div class="muted" style="margin-bottom:6px;font-size:13px">Mochila ${used}/${cap} · ${Input.touchMode ? 'toque para ver, toque de novo para usar' : 'clique para ver, duplo clique para usar/equipar'}</div><div class="grid">${slots}</div></div>
        <div class="details" id="invDetails"></div>
      </div>`;
    const P = $('invPanel');
    P.querySelectorAll('[data-tab]').forEach(t => t.onclick = () => { this.invTab = t.dataset.tab; this.sel = null; this.renderInventory(); });
    P.querySelectorAll('[data-i]').forEach(s => {
      s.onclick = () => { const i = +s.dataset.i; if (!p.inv[i]) return; if (Input.touchMode && this.sel && this.sel.where === 'inv' && this.sel.idx === i) return this.defaultAction(p.inv[i]); this.sel = { where: 'inv', idx: i }; Sfx.play('click'); this.renderInventory(); };
      s.ondblclick = () => { const it = p.inv[+s.dataset.i]; if (!it) return; this.defaultAction(it); };
    });
    P.querySelectorAll('[data-eq]').forEach(s => s.onclick = () => { this.sel = { where: 'eq', slot: s.dataset.eq, target: this.invTab }; this.renderInventory(); });
    P.querySelectorAll('[data-attr]').forEach(b => b.onclick = () => { if (p.pts <= 0) return; p.pts--; p.attr[b.dataset.attr]++; if (b.dataset.attr === 'vigor') p.hp += 15; Sfx.play('level'); this.renderInventory(); });
    this.renderDetails();
    this.drawPreview();
  },
  defaultAction(it) {
    const d = ITEMS[it.id];
    if (d.type === 'clothing' && this.invTab === 'marina') equipItem(it, 'marina');
    else if (d.type === 'note') { useItem(it); return; }
    else useItem(it);
    this.sel = null; this.renderInventory();
  },
  renderDetails() {
    const el = $('invDetails'); const it = this.selItem();
    el.classList.toggle('empty', !it);
    if (!it) { el.innerHTML = '<p class="muted">Selecione um item para ver detalhes.</p><p class="muted" style="font-size:12px">Raridades: <span class="t0">Comum</span> · <span class="t1">Incomum</span> · <span class="t2">Raro</span> · <span class="t3">Épico</span> · <span class="t4">Lendário</span></p>'; return; }
    const d = ITEMS[it.id]; const p = G.player; const s = this.sel;
    let html = `<h3 class="t${it.rar || 0}">${d.icon} ${d.name}</h3><div class="muted" style="font-size:12px;margin-bottom:8px">${['weapon', 'clothing'].includes(d.type) ? RARITY[it.rar || 0].n + ' · ' : ''}${{ weapon: 'Arma', ammo: 'Munição', consumable: 'Consumível', throwable: 'Arremessável', clothing: 'Roupa · ' + SLOT_NAMES[d.slot], note: 'Documento' }[d.type]}</div>`;
    html += itemStatsHtml(it, s.where === 'inv' ? compareTarget(it, this.invTab) : null);
    html += `<p class="muted" style="font-size:13px">${d.desc || ''}</p><div class="acts">`;
    if (s.where === 'inv') {
      if (d.type === 'consumable') html += `<button class="btn sm" data-act="use">Usar</button>`;
      if (d.type === 'note') html += `<button class="btn sm" data-act="use">Ler</button>`;
      if (d.type === 'weapon') html += `<button class="btn sm" data-act="w1">Equipar na Arma 1</button><button class="btn sm" data-act="w2">Equipar na Arma 2</button>`;
      if (d.type === 'clothing') html += `<button class="btn sm" data-act="wearJ">Vestir no Joaquim</button><button class="btn sm" data-act="wearM">Vestir na Marina 👗</button>`;
      if (d.type === 'throwable') html += `<button class="btn sm" data-act="use">Selecionar para arremesso</button>`;
      html += `<button class="btn sm" data-act="drop">Descartar</button>`;
    } else html += `<button class="btn sm" data-act="unequip">Remover</button>`;
    if (Input.touchMode) html += `<button class="btn sm" data-act="close">✕ Fechar</button>`;
    html += '</div>';
    el.innerHTML = html;
    el.querySelectorAll('[data-act]').forEach(b => b.onclick = () => {
      const a = b.dataset.act;
      if (a === 'use') { useItem(it); if (d.type === 'note') return; }
      if (a === 'w1' || a === 'w2') equipItem(it, 'joaquim', a);
      if (a === 'wearJ') { equipItem(it, 'joaquim'); }
      if (a === 'wearM') { equipItem(it, 'marina'); }
      if (a === 'drop') { p.inv[s.idx] = null; dropItem(it, p.x, p.y); Sfx.play('click'); }
      if (a === 'unequip') { unequip(s.slot, s.target); }
      if (a === 'close') { /* só fecha o painel */ }
      this.sel = null; this.renderInventory();
    });
  },
  drawPreview() {
    const cv = $('prevCv'); if (!cv) return; const c = cv.getContext('2d'); c.clearRect(0, 0, cv.width, cv.height);
    const t = performance.now() / 1000;
    c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(250, 400, 120, 22, 0, 0, TAU); c.fill();
    if (this.invTab === 'marina') drawHuman(c, 250, 400, buildLook(BASE_LOOK.marina, G.marina), { scale: 8, dir: Math.sin(t * 0.6) > 0 ? 1 : -1, t });
    else { const w = activeWeapon(); drawHuman(c, 250, 400, buildLook(BASE_LOOK.joaquim, G.player.eq), { scale: 8, dir: 1, t, weapon: ITEMS[w.id].look, aim: -0.3 + Math.sin(t) * 0.15 }); }
  },

  // --- Loot ---
  openLoot(c) { this.lootC = c; this.setState('loot'); this.show('loot'); this.renderLoot(); },
  renderLoot() {
    const c = this.lootC; const list = c.loot;
    $('lootPanel').innerHTML = `<h2 style="font-size:30px">${CONTAINERS[c.type].name}</h2>
      <div class="loot-list">${list.length ? list.map((it, i) => { const d = ITEMS[it.id]; return `<div class="loot-item r${it.rar || 0}" data-l="${i}"><span class="ic">${d.icon}</span><div style="flex:1"><div class="t${it.rar || 0}" style="font-weight:500">${d.name}${it.qty > 1 ? ' ×' + it.qty : ''}</div><div class="muted" style="font-size:12px">${lootLine(it)}</div></div>${it.color ? `<span style="width:14px;height:14px;border-radius:50%;background:${it.color};border:1px solid #000"></span>` : ''}</div>`; }).join('') : '<p class="muted">Vazio. Nada mais aqui.</p>'}</div>
      <div class="row"><button class="btn sm" data-ui="takeAll">Pegar tudo (F)</button><button class="btn sm" data-ui="closeLoot">Fechar (E)</button><span class="muted" style="font-size:12px">Mochila ${G.player.inv.filter(Boolean).length}/${capacity()}</span></div>`;
    $('lootPanel').querySelectorAll('[data-l]').forEach(el => el.onclick = () => this.takeLoot(+el.dataset.l));
  },
  takeLoot(i) {
    const c = this.lootC; const it = c.loot[i]; const name = ITEMS[it.id].name; const q = it.qty;
    if (addItem(it)) { c.loot.splice(i, 1); Sfx.play('pickup'); notify('+ ' + (q > 1 ? q + ' ' : '') + name, RARITY[it.rar || 0].c); }
    else { this.toast('Inventário cheio! Descarte algo ou equipe uma mochila.'); }
    this.renderLoot();
  },
  takeAll() { const c = this.lootC; if (!c) return; for (let i = c.loot.length - 1; i >= 0; i--) { const it = c.loot[i]; const q = it.qty; if (addItem(it)) { c.loot.splice(i, 1); notify('+ ' + (q > 1 ? q + ' ' : '') + ITEMS[it.id].name, RARITY[it.rar || 0].c); } } Sfx.play('pickup'); if (c.loot.length) this.toast('Inventário cheio!'); this.renderLoot(); if (!c.loot.length) setTimeout(() => { if (G.state === 'loot') this.closeLoot(); }, 250); },
  closeLoot() { const c = this.lootC; if (c) { c.opened = c.loot.length === 0; if (c.opened) G.opened[c.id] = 1; } this.lootC = null; this.hide('loot'); this.setState('play'); },

  // --- Morte ---
  showDeath() {
    this.hideAll(); this.show('death');
    const p = G.player;
    $('dCause').textContent = 'Morto por: ' + (p.killer || 'Zumbi');
    $('dQuote').textContent = pick(DEATH_QUOTES);
    $('dStats').innerHTML = `<div>Capítulo<b>${G.chapter + 1}</b></div><div>Nível<b>${p.lvl}</b></div><div>Abates<b>${G.kills}</b></div><div>Tempo<b>${fmtTime(G.playtime)}</b></div>`;
    const ls = latestSave(); $('dLast').disabled = !ls; $('dRetry').disabled = !readSave('auto');
  },
  // --- Final ---
  showEnding() {
    this.hideAll(); this.setState('ending'); this.show('ending');
    $('endText').textContent = 'Joaquim atravessou Vale Cinzento, derrotou o Zumbi Supremo e salvou a Marina. Com o sangue dela, a cura está a caminho.';
    $('endStats').innerHTML = `<div>Nível<b>${G.player.lvl}</b></div><div>Abates<b>${G.kills}</b></div><div>Tempo<b>${fmtTime(G.playtime)}</b></div><div>Diários<b>${G.readNotes.length}/${NOTES.length}</b></div>`;
  },
  drawEnding() {
    const cv = $('endCanvas'); const c = cv.getContext('2d'); const t = performance.now() / 1000; const W = cv.width, H = cv.height;
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#2a3a6a'); g.addColorStop(0.45, '#e8826a'); g.addColorStop(0.7, '#ffd08a'); g.addColorStop(1, '#3a2a2a'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    const sunY = H * 0.62 - Math.min(40, t * 4);
    const sg = c.createRadialGradient(W / 2, sunY, 10, W / 2, sunY, 160); sg.addColorStop(0, 'rgba(255,240,200,1)'); sg.addColorStop(0.3, 'rgba(255,200,120,.6)'); sg.addColorStop(1, 'rgba(255,200,120,0)'); c.fillStyle = sg; c.fillRect(0, 0, W, H);
    const r = mulberry32(7); c.fillStyle = '#1a1420'; for (let x = 0; x < W; x += 40 + r() * 30) { const h = 40 + r() * 110; c.fillRect(x, H * 0.68 - h, 30 + r() * 30, h); }
    c.fillStyle = '#2a1e1e'; c.fillRect(0, H * 0.68, W, H);
    drawHuman(c, W / 2 - 40, H * 0.9, buildLook(BASE_LOOK.joaquim, G.player.eq), { scale: 3.4, dir: 1, t, weapon: 'none' });
    drawHuman(c, W / 2 + 40, H * 0.9, buildLook(BASE_LOOK.marina, G.marina), { scale: 3.3, dir: -1, t });
    c.font = '22px sans-serif'; c.textAlign = 'center'; c.fillText('❤', W / 2, H * 0.9 - 175 - Math.sin(t * 2) * 6);
  },
};
function compareTarget(it, tab) {
  const d = ITEMS[it.id]; const p = G.player;
  if (d.type === 'clothing') return (tab === 'marina' ? null : p.eq[d.slot]);
  if (d.type === 'weapon') return activeWeapon() !== PUNHOS ? activeWeapon() : null;
  return null;
}
function itemStatsHtml(it, cmp) {
  const d = ITEMS[it.id]; const lines = [];
  const line = (label, v, cv, fmt = (x) => x, higherBetter = true) => {
    let cls = '', diff = '';
    if (cv != null && cv !== v) { const up = (v > cv) === higherBetter; cls = up ? 'up' : 'down'; diff = ` (${v > cv ? '+' : ''}${fmt(Math.round((v - cv) * 10) / 10)})`; }
    lines.push(`<div class="st ${cls}">${label}: ${fmt(v)}${diff}</div>`);
  };
  const cd = cmp ? ITEMS[cmp.id] : null;
  if (d.type === 'weapon') {
    const same = cd && cd.type === 'weapon';
    line('Dano', Math.round(weaponDmg(it)) * (d.pellets || 1), same ? Math.round(weaponDmg(cmp)) * (cd.pellets || 1) : null);
    line('Ataques/s', d.rate, same ? cd.rate : null);
    if (d.kind === 'ranged') { lines.push(`<div class="st">Pente: ${it.mag}/${magSize(it)} · ${ITEMS[d.ammo].name}</div>`); if (d.pierce) lines.push(`<div class="st">Perfura ${d.pierce} inimigo(s)</div>`); lines.push(`<div class="st">Ruído: ${d.noise > 300 ? 'Alto' : 'Baixo'}</div>`); }
    else lines.push(`<div class="st">Alcance: ${d.range} · Energia: ${d.stam}</div>`);
    if (d.crit) lines.push(`<div class="st">Crítico +${d.crit}%</div>`);
  } else if (d.type === 'clothing') {
    const same = cd && cd.type === 'clothing';
    line('Armadura', clothArmor(it), same ? clothArmor(cmp) : (cmp === null && G.player.eq[d.slot] == null ? 0 : null));
    const b = clothBonus(it); const names = { speed: 'Velocidade %', crit: 'Crítico %', slots: 'Espaços', stam: 'Energia', heal: 'Cura %', poisonImmune: 'Imune a veneno', fireImmune: 'Imune a fogo' };
    for (const k in b) lines.push(`<div class="st ${b[k] < 0 ? 'down' : 'up'}">${names[k]}${typeof b[k] === 'number' && !['poisonImmune', 'fireImmune'].includes(k) ? ': ' + (b[k] > 0 ? '+' : '') + b[k] : ''}</div>`);
    lines.push(`<div class="st">Cor: <span style="display:inline-block;width:12px;height:12px;border-radius:50%;background:${it.color};vertical-align:middle;border:1px solid #000"></span></div>`);
  } else if (d.type === 'consumable') {
    if (d.heal) lines.push(`<div class="st up">Cura: ${d.heal}</div>`);
  } else if (d.type === 'throwable') lines.push(`<div class="st">Dano: ${d.dmg} · Raio: ${d.radius}</div>`);
  if (it.qty > 1) lines.push(`<div class="st">Quantidade: ${it.qty}</div>`);
  return lines.join('');
}
function lootLine(it) {
  const d = ITEMS[it.id];
  if (d.type === 'weapon') return RARITY[it.rar].n + ' · Dano ' + Math.round(weaponDmg(it)) * (d.pellets || 1);
  if (d.type === 'clothing') return RARITY[it.rar].n + ' · ' + SLOT_NAMES[d.slot] + ' · 🛡 ' + clothArmor(it);
  return d.desc || '';
}

// ===== Botões =====
$('bNew').onclick = () => {
  if (latestSave() && !confirm('Começar um novo jogo? Seus salvamentos manuais continuam guardados.')) return;
  UI.newGame();
};
$('bContinue').onclick = () => { const ls = latestSave(); if (ls) { Sfx.init(); loadGame(ls.slot); } };
$('bLoad').onclick = () => { Sfx.init(); UI.showSlots('load', () => UI.startScreen()); };
$('bControls').onclick = () => UI.showControls(() => UI.startScreen());
$('bOptions').onclick = () => UI.showOptions(() => UI.startScreen());
$('bCredits').onclick = () => UI.showCredits();
document.querySelectorAll('#pause [data-a]').forEach(b => b.onclick = () => {
  const a = b.dataset.a; const back = () => UI.openPause();
  if (a === 'resume') UI.resume();
  if (a === 'inv') UI.openInventory();
  if (a === 'save') UI.showSlots('save', back);
  if (a === 'load') UI.showSlots('load', back);
  if (a === 'controls') UI.showControls(back);
  if (a === 'options') UI.showOptions(back);
  if (a === 'menu') { if (confirm('Sair para o menu? Progresso não salvo será perdido.')) UI.startScreen(); }
});
$('dLast').onclick = () => { const ls = latestSave(); if (ls) loadGame(ls.slot); };
$('dRetry').onclick = () => { if (readSave('auto')) loadGame('auto'); };
$('dMenu').onclick = () => UI.startScreen();
$('eMenu').onclick = () => UI.startScreen();
$('eNG').onclick = () => {
  G.ngPlus++; G.chapter = 0; G.seed = (Math.random() * 1e9) | 0; G.opened = {}; G.hasKey = false; G.player.hp = maxHp(G.player);
  UI.toast('Novo Jogo+ ' + G.ngPlus + ': os zumbis estão mais fortes... e o loot, melhor!'); UI.startChapter(0);
};
$('dialogue').addEventListener('click', (e) => { if (!e.target.closest('#csSkip')) UI.advance(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { Input.clear(); if (G.state === 'play') UI.openPause(); } });
window.addEventListener('orientationchange', () => setTimeout(resize, 250));
document.addEventListener('click', (e) => {
  if (e.target.tagName === 'BUTTON') Sfx.play('click');
  const el = e.target.closest('[data-ui]'); if (el && typeof UI[el.dataset.ui] === 'function') UI[el.dataset.ui]();
});
// Impede que o jogo seja embutido em outros sites (clickjacking)
if (window.top !== window.self) { try { window.top.location = window.self.location.href; } catch (e) { document.body.innerHTML = ''; } }
// App instalável / offline
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => { });

// ===== Laço principal =====
let lastT = performance.now();
function loop(now) {
  if ((SETTINGS.eco || G.state !== 'play') && now - lastT < 31) { requestAnimationFrame(loop); return; }
  const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
  try {
    if (G.state === 'play') { update(dt); perfTick(dt); }
    if (G.state === 'dead') { for (const f of G.fx) { f.x += f.vx * dt; f.y += f.vy * dt; f.life -= dt; } G.cam.shake = Math.max(0, G.cam.shake - dt * 30); }
    if (G.state === 'splash') { Splash.update(dt); if (Splash.active) Splash.render(); }
    else if (G.state === 'cutscene' && CS.active) { CS.update(dt); CS.render(); }
    else if (G.state === 'menu' || !G.level) renderMenuBg(dt); else render();
    if (G.state === 'inventory') UI.drawPreview();
    if (G.state === 'ending') UI.drawEnding();
    if (G.state === 'cutscene' && UI.scene && UI.scene.lines.length) { const ln = UI.scene.lines[UI.scene.i]; if (ln && ln.who !== 'narrador' && ln.who !== 'radio') drawPortrait($('portrait'), ln.who); }
  } catch (err) { console.error(err); }
  requestAnimationFrame(loop);
}
if (IS_TOUCH) document.querySelector('#dbox .next').textContent = 'Toque para continuar';
window.addEventListener('pointerdown', () => { if (G.state === 'splash') { Sfx.init(); Splash.skip(); } });
Splash.start(() => { UI.startScreen(); const st = $('start'); st.classList.add('enter'); setTimeout(() => st.classList.remove('enter'), 2200); });
requestAnimationFrame(loop);
