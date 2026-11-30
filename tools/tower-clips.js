// Records each tower in action and writes media/towers/<kind>.webp.
// node tools/tower-clips.js [kinds,comma,separated] [seed]
const { spawn, spawnSync } = require('child_process'); const fs = require('fs'); const os = require('os'); const path = require('path'); const { pathToFileURL } = require('url');
const ROOT = path.dirname(__dirname), OUT = path.join(ROOT, 'media', 'towers');
const KINDS = ['archer', 'bombard', 'spire', 'guard', 'flame', 'ice', 'ballista'];
const only = process.argv[2] ? process.argv[2].split(',') : KINDS, seed = process.argv[3] || '5';
const SIZE = 500, ZOOM = 2.3, FRAMES = 40, FPS = 20;
const win = process.platform === 'win32';
const CHROME = process.env.CHROME || (win ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome');
const PYTHON = process.env.PYTHON || (win ? 'python' : 'python3');
const port = 9500 + Math.floor(Math.random() * 400), prof = path.join(os.tmpdir(), 'cinderwatch-clips-' + port), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'cinderwatch-frames-'));
const chrome = spawn(CHROME, ['--headless=new', '--use-angle=' + (win ? 'd3d11' : 'metal'), '--enable-gpu', '--ignore-gpu-blocklist', '--window-size=1440,900', '--remote-debugging-port=' + port, '--user-data-dir=' + prof, '--mute-audio', 'about:blank'], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const WEBP = `
import sys, glob
from PIL import Image
src, out, ms = sys.argv[1], sys.argv[2], int(sys.argv[3])
fr = [Image.open(f).convert('RGB') for f in sorted(glob.glob(src + '/*.png'))]
fr[0].save(out, save_all=True, append_images=fr[1:], duration=ms, loop=0, quality=80, method=6)
`;

(async () => {
  let ws = null;
  for (let i = 0; i < 60 && !ws; i++) { await sleep(150); try { const r = await fetch('http://127.0.0.1:' + port + '/json'); const pg = (await r.json()).find(t => t.type === 'page'); if (pg) ws = new WebSocket(pg.webSocketDebuggerUrl); } catch (e) { } }
  await new Promise(r => ws.addEventListener('open', r));
  let id = 0; const pend = new Map();
  ws.addEventListener('message', ev => { const m = JSON.parse(ev.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } else if (m.method === 'Runtime.exceptionThrown') console.log('[EXCEPTION]', m.params.exceptionDetails.exception?.description); });
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description); return r.result.result.value; };
  await send('Runtime.enable'); await send('Page.enable');
  await send('Page.navigate', { url: pathToFileURL(path.join(ROOT, 'index.html')).href + '#seed=' + seed + '&manual=1' });
  for (let i = 0; i < 100 && !(await ev('!!window.__cw').catch(() => false)); i++) await sleep(200);
  await ev(`(() => { const c = __cw, G = c.G, U = c.UI, PX = c.PX;
    c.clipBars = () => {
      const x2 = U.ctx, s = U.s, pix = Math.max(1, Math.round(c.R.dh / c.R.ih)); x2.clearRect(0, 0, c.R.dw, c.R.dh);
      for (const b of G.hbars) {
        const p = U.proj(b.x, b.y, b.z), w = (b.boss ? 34 : b.man ? 8 : 9) * pix, h = (b.boss ? 2 : 1) * pix, x = Math.round(p.x - w / 2), y = Math.round(p.y);
        x2.globalAlpha = b.f >= .999 ? .4 : .95; x2.fillStyle = '#0b0d14'; x2.fillRect(x - pix, y - pix, w + 2 * pix, h + 2 * pix);
        x2.fillStyle = b.man ? '#7fb6ea' : (b.f > .5 ? '#d9a13c' : b.f > .25 ? '#e0762c' : '#e04a32'); x2.fillRect(x, y, Math.max(pix, Math.round(w * b.f)), h); x2.globalAlpha = 1;
        if (b.boss) PX.text(x2, b.name, p.x, y - PX.LINE * s - 2 * pix, s, '#efe4cd', { align: 'c', outline: '#0b0d14' });
      }
    }; for (const k of ${JSON.stringify(KINDS)}) G.unlocked.add(k); G.lives = 999; for (let k = 0; k < 400; k++) __cw.tick(1 / 60, false); })()`);
  fs.mkdirSync(OUT, { recursive: true });
  for (const kind of KINDS.filter(k => only.includes(k))) {
    const p = await ev(`(() => { const c = __cw, G = c.G, B = G.B;
      for (const t of G.towers) t.sell(); G.towers.length = 0;
      const pi = B.pads.map((p, i) => [Math.abs(p.s - B.L * .45), i]).sort((a, b) => a[0] - b[0])[0][1], pad = B.pads[pi];
      G.lives = 999; c.build(pi, '${kind}', 2); const t = G.towers[G.towers.length - 1];
      c.lock = [t.x, t.z, ${ZOOM}];
      const boss = '${kind}' === 'ballista', types = '${kind}' === 'spire' ? ['bat', 'skel', 'gargoyle'] : ['skel', 'ghoul', 'skel'];
      if (boss) { G.queue.length = 0; G.spawning = false; G.nextIn = 1e9; for (const m of G.mons.slice()) if (!m.dead) c.hitMonster(m, 1e6, 'arrow', 0, 0, null); }
      const big = boss ? c.spawnMonster('giant', { s: pad.s - 9 }) : null; if (big) big.hp = big.maxHp * .7;
      c.clipSpawn = () => { G.lives = 999; c.FX.shake = 0; if (!boss && Math.random() < .25) c.spawnMonster(types[Math.random() * 3 | 0], { s: pad.s - 5 + Math.random() * 2, hpMul: 6 }); };
      for (let k = 0; k < (boss ? 360 : 150) || (k < 600 && !(t.cool > 0 && t.cool < .4)); k++) { if (k % 12 === 0) c.clipSpawn(); c.tick(1 / 60, false); }
      const fx = big ? (t.x + big.x) / 2 : t.x, fz = big ? (t.z + big.z) / 2 : t.z; c.lock = [fx, fz, big ? ${ZOOM} * .7 : ${ZOOM}]; c.tick(1 / 60, false);
      const q = c.UI.proj(fx, t.y + 1.2, fz), d = c.R.dpr || 1; return { x: q.x / d, y: q.y / d }; })()`);
    const dir = path.join(tmp, kind); fs.mkdirSync(dir);
    for (let f = 0; f < FRAMES; f++) {
      await ev(`(() => { const c = __cw; c.clipSpawn(); c.tick(${.5 / FPS}, false); c.tick(${.5 / FPS}, true); c.clipBars(); })()`);
      const r = await send('Page.captureScreenshot', { format: 'png', clip: { x: p.x - SIZE / 2, y: p.y - SIZE / 2, width: SIZE, height: SIZE, scale: 1 } });
      fs.writeFileSync(path.join(dir, String(f).padStart(3, '0') + '.png'), Buffer.from(r.result.data, 'base64'));
    }
    const out = path.join(OUT, kind + '.webp'), py = spawnSync(PYTHON, ['-c', WEBP, dir, out, String(1000 / FPS)], { stdio: 'inherit' });
    if (py.status !== 0) { console.log('Python with Pillow is needed to write ' + out); break; }
    console.log(kind, Math.round(fs.statSync(out).size / 1024) + ' KB');
  }
  ws.close(); chrome.kill(); await sleep(300);
  for (const d of [prof, tmp]) try { fs.rmSync(d, { recursive: true, force: true }); } catch (e) { }
  process.exit(0);
})();
