'use strict';
// Utilidades: matemática, salvamento e controles de toque (o jogo é só para celular)
const TAU = Math.PI * 2;
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
const smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const pick = (a) => a[Math.random() * a.length | 0];
const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
const dampAng = (a, b, k, dt) => a + angDiff(a, b) * (1 - Math.exp(-k * dt));
const dist2 = (ax, az, bx, bz) => Math.hypot(ax - bx, az - bz);
function rngOf(seed) { let a = seed | 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const hash2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const $ = (id) => document.getElementById(id);

// celular ou tablet; ?touch serve para testar os controles em outro aparelho
const IS_PHONE = matchMedia('(pointer: coarse)').matches || new URLSearchParams(location.search).has('touch');
const buzz = (ms) => { if (Opt.vib && navigator.vibrate) try { navigator.vibrate(ms); } catch { /* sem vibração */ } };

const Store = {
  get(k, d) { try { const v = localStorage.getItem('ultimosinal.' + k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('ultimosinal.' + k, JSON.stringify(v)); } catch { /* sem armazenamento: segue sem salvar */ } },
};
const Opt = Object.assign({ vol: 0.8, music: 0.7, sens: 1, invert: false, vib: true, quality: (navigator.deviceMemory || (/iPhone|iPad/.test(navigator.userAgent) ? 6 : 4)) >= 6 ? 'alta' : 'baixa', hdr: true, diff: 1 }, Store.get('opt', {}));

const Input = {
  keys: {}, hit: {}, mx: 0, my: 0, jx: 0, jy: 0, run: false,
  // ações lógicas pressionadas neste quadro
  press(a) { this.hit[a] = true; },
  took(a) { const v = this.hit[a]; this.hit[a] = false; return !!v; },
  end() { this.hit = {}; this.mx = this.my = 0; },
  reset() { this.keys = {}; this.hit = {}; this.run = false; this.jx = this.jy = 0; },
};
addEventListener('blur', () => Input.reset());
addEventListener('contextmenu', (e) => e.preventDefault());
// Controles de toque: alavanca à esquerda, câmera arrastando à direita, botões por cima
function bindTouch() {
  // tocar na tela durante uma fala adianta o texto
  addEventListener('pointerdown', (e) => { if (['talk', 'cine'].includes(Game.state) && !(e.target.closest && e.target.closest('button'))) Input.press('next'); });
  const zone = $('joy'), nub = $('nub'), base = $('joybase'), look = $('look');
  let jid = null, ox = 0, oy = 0, lid = null, lx = 0, ly = 0;
  zone.addEventListener('pointerdown', (e) => { jid = e.pointerId; zone.setPointerCapture(jid); ox = e.clientX; oy = e.clientY; base.style.left = ox + 'px'; base.style.top = oy + 'px'; base.classList.add('on'); });
  zone.addEventListener('pointermove', (e) => {
    if (e.pointerId !== jid) return;
    let dx = e.clientX - ox, dy = e.clientY - oy; const d = Math.hypot(dx, dy), m = 52;
    Input.run = d > m * 1.5; if (d > m) { dx *= m / d; dy *= m / d; }
    nub.style.transform = `translate(${dx}px,${dy}px)`; nub.classList.toggle('run', Input.run);
    Input.jx = Math.abs(dx) > 7 ? dx / m : 0; Input.jy = Math.abs(dy) > 7 ? dy / m : 0;
  });
  const jend = (e) => { if (e.pointerId !== jid) return; jid = null; Input.jx = Input.jy = 0; Input.run = false; nub.style.transform = ''; base.classList.remove('on'); };
  zone.addEventListener('pointerup', jend); zone.addEventListener('pointercancel', jend);
  look.addEventListener('pointerdown', (e) => { lid = e.pointerId; look.setPointerCapture(lid); lx = e.clientX; ly = e.clientY; });
  look.addEventListener('pointermove', (e) => { if (e.pointerId !== lid) return; Input.mx += (e.clientX - lx) * 2.4; Input.my += (e.clientY - ly) * 2; lx = e.clientX; ly = e.clientY; });
  const lend = (e) => { if (e.pointerId === lid) lid = null; };
  look.addEventListener('pointerup', lend); look.addEventListener('pointercancel', lend);
  for (const b of document.querySelectorAll('[data-act]')) {
    const a = b.dataset.act;
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); b.setPointerCapture(e.pointerId); b.classList.add('on'); buzz(8); Input.press(a); if (a === 'use') Input.keys.use = true; if (a === 'shoot') Input.keys.shoot = true; });
    const up = () => { b.classList.remove('on'); if (a === 'use') Input.keys.use = false; if (a === 'shoot') Input.keys.shoot = false; };
    b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up);
  }
}
