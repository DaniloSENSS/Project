// Uso: node render.js <full|screen> <saida.mp4>   |   node render.js stills <pasta> t1 t2 ...
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const path = require('path');

(async () => {
  const [mode, out, ...times] = process.argv.slice(2);
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  const pageMode = mode === 'stills' ? (process.env.STILL_MODE || 'full') : mode;
  await page.goto('file://' + path.join(__dirname, 'reel.html') + '?mode=' + pageMode);
  await page.evaluate(() => document.fonts.ready);

  if (mode === 'stills') {
    for (const t of times) {
      await page.evaluate(x => window.render(x), +t);
      await page.screenshot({ path: path.join(out, `still_${pageMode}_${t}.jpg`), type: 'jpeg', quality: 85 });
    }
    await browser.close(); return;
  }

  const { DUR, FPS } = await page.evaluate(() => ({ DUR: window.DUR, FPS: window.FPS }));
  const n = Math.round(DUR * FPS);
  const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-',
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', '-preset', 'medium', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let i = 0; i < n; i++) {
    await page.evaluate(x => window.render(x), i / FPS);
    const buf = await page.screenshot({ type: 'jpeg', quality: 93 });
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    if (i % 90 === 0) console.log(`${mode}: ${i}/${n}`);
  }
  ff.stdin.end();
  await new Promise(r => ff.on('close', r));
  await browser.close();
})();
