'use strict';
// Início: ícones, aviso para quem abre no computador, renderizador, menu e uso offline
for (const b of document.querySelectorAll('[data-act]')) { const a = b.dataset.act; if (IC[a]) b.innerHTML = svg(a); }
$('skip').innerHTML = svg('skip') + '<span>Pular cena</span>'; $('skip').onclick = () => { buzz(8); Game.skipping = true; };
document.body.classList.add('touch');
(() => { // chiado de TV como textura, feito uma vez
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), d = g.createImageData(128, 128); for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() * 230; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } g.putImageData(d, 0, 0);
  const n = $('noise'); n.style.background = `url(${c.toDataURL()}) 0 0/256px`; setInterval(() => { if ($('tv').classList.contains('static')) n.style.backgroundPosition = `${Math.random() * 256 | 0}px ${Math.random() * 256 | 0}px`; }, 60);
})();
if (!IS_PHONE) { $('pc').querySelector('i').innerHTML = svg('phone'); UI.scr('pc'); } else try {
  Game.init(); (document.fonts ? Promise.race([document.fonts.load('800 40px "Barlow Condensed"'), new Promise((r) => setTimeout(r, 1500))]) : Promise.resolve()).catch(() => {}).then(() => UI.menu());
} catch (e) { console.error(e); UI.panel('Não foi possível iniciar', '<p>Este jogo precisa de WebGL. Atualize o navegador ou ative a aceleração gráfica nas configurações.</p>', []); }
document.addEventListener('visibilitychange', () => { if (!IS_PHONE) return; if (document.hidden && ['play', 'talk', 'cine'].includes(Game.state)) UI.pause(); if (Au.ctx) document.hidden ? Au.ctx.suspend() : Au.ctx.resume(); });
if ('serviceWorker' in navigator && location.protocol === 'https:' && location.pathname.includes('/ultimo-sinal/')) navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).then((r) => setTimeout(() => r.active.postMessage('gente'), 20000)).catch(() => {}); // depois de abrir, guarda os personagens para jogar sem internet
