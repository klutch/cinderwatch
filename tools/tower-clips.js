// Records the opening rise to media/intro.webp, each tower in action to media/towers/<kind>.webp, and the merchant's cards to media/merchant.webp.
// node tools/tower-clips.js [names,comma,separated] [seed]
const { spawn, spawnSync } = require('child_process'); const fs = require('fs'); const os = require('os'); const path = require('path'); const { pathToFileURL } = require('url');
const ROOT = path.dirname(__dirname), MEDIA = path.join(ROOT, 'media'), OUT = path.join(MEDIA, 'towers');
const KINDS = ['archer', 'bombard', 'spire', 'guard', 'flame', 'ice', 'ballista'];
const only = process.argv[2] ? process.argv[2].split(',') : ['intro'].concat(KINDS, 'merchant'), seed = process.argv[3] || '5';
const SIZE = 500, ZOOM = 2.3, FRAMES = 40, FPS = 20, SHOP_FRAMES = 64, SHOP_HOLD = 2000, INTRO_AFTER = 1.6;
const STAGE = {
  spire: { pre: 1.4, frames: 80, mobs: [['skel', 4.9, 25], ['rat', 5.6, 20], ['ghoul', 6.3, 45], ['skel', 7.1, 45]] },
  guard: { pre: .6, frames: 90, mobs: [['skel', 3.0, 70], ['ghoul', 3.5, 110], ['skel', 3.9, 90], ['rat', 4.4, 40], ['skel', 4.9, 120], ['ghoul', 5.4, 140]] },
};
const win = process.platform === 'win32';
const CHROME = process.env.CHROME || (win ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome');
const PYTHON = process.env.PYTHON || (win ? 'python' : 'python3');
const port = 9500 + Math.floor(Math.random() * 400), prof = path.join(os.tmpdir(), 'cinderwatch-clips-' + port), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'cinderwatch-frames-'));
const chrome = spawn(CHROME, ['--headless=new', '--use-angle=' + (win ? 'd3d11' : 'metal'), '--enable-gpu', '--ignore-gpu-blocklist', '--window-size=1440,900', '--remote-debugging-port=' + port, '--user-data-dir=' + prof, '--mute-audio', 'about:blank'], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const WEBP = `
import sys, glob
from PIL import Image
src, out, ms, hold, k = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]), float(sys.argv[5])
fr = [Image.open(f).convert('RGB') for f in sorted(glob.glob(src + '/*.png'))]
if k != 1: fr = [f.resize((round(f.width * k), round(f.height * k)), Image.LANCZOS) for f in fr]
fr[0].save(out, save_all=True, append_images=fr[1:], duration=[ms] * (len(fr) - 1) + [hold or ms], loop=0, quality=80, method=6)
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
  fs.mkdirSync(OUT, { recursive: true });
  const view = async () => ev(`(() => { const d = __cw.R.dpr || 1; return { w: __cw.R.dw / d, h: __cw.R.dh / d }; })()`);
  if (only.includes('intro')) {
    await ev(`(() => { const c = __cw, G = c.G; for (const f of G.B.flames) { f.on = 0; f.embers = f.glow = f.smoke = 0; } G.boardSeed--; G.boardIndex--; G.paused = false; c.setPhase('rise'); c.LT.beaconOn = c.LT.envK = 0; window.__after = 0; })()`);
    const step = `(() => { const c = __cw, G = c.G; c.UI.logs.length = 0; if (G.phase === 'play') { G.paused = true; __after += ${1 / FPS}; } c.tick(${.5 / FPS}, false); c.tick(${.5 / FPS}, true); return G.phase === 'play' && __after >= ${INTRO_AFTER}; })()`;
    const v = await view(), dir = path.join(tmp, 'intro'); fs.mkdirSync(dir);
    for (let f = 0; f < 400; f++) {
      const done = await ev(step);
      const r = await send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: v.w, height: v.h, scale: 1 } });
      fs.writeFileSync(path.join(dir, String(f).padStart(3, '0') + '.png'), Buffer.from(r.result.data, 'base64'));
      if (done) break;
    }
    const out = path.join(MEDIA, 'intro.webp'), py = spawnSync(PYTHON, ['-c', WEBP, dir, out, String(1000 / FPS), '1500', '.5'], { stdio: 'inherit' });
    if (py.status === 0) console.log('intro', Math.round(fs.statSync(out).size / 1024) + ' KB');
  }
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
  const record = async (name, frames, step, clip, out, hold, k) => {
    const dir = path.join(tmp, name); fs.mkdirSync(dir);
    for (let f = 0; f < frames; f++) {
      await ev(step);
      const r = await send('Page.captureScreenshot', { format: 'png', clip: Object.assign({ scale: 1 }, clip) });
      fs.writeFileSync(path.join(dir, String(f).padStart(3, '0') + '.png'), Buffer.from(r.result.data, 'base64'));
    }
    const py = spawnSync(PYTHON, ['-c', WEBP, dir, out, String(1000 / FPS), String(hold), String(k)], { stdio: 'inherit' });
    if (py.status !== 0) { console.log('Python with Pillow is needed to write ' + out); return false; }
    console.log(name, Math.round(fs.statSync(out).size / 1024) + ' KB'); return true;
  };
  for (const kind of KINDS.filter(k => only.includes(k))) {
    const p = await ev(`(() => { const c = __cw, G = c.G, B = G.B;
      for (const t of G.towers) t.sell(); G.towers.length = 0;
      const pi = B.pads.map((p, i) => [Math.abs(p.s - B.L * .45), i]).sort((a, b) => a[0] - b[0])[0][1], pad = B.pads[pi];
      G.lives = 999; c.build(pi, '${kind}', 2); const t = G.towers[G.towers.length - 1];
      c.lock = [t.x, t.z, ${ZOOM}];
      const boss = '${kind}' === 'ballista', stage = ${JSON.stringify(STAGE[kind] ? STAGE[kind].mobs : null)}, types = '${kind}' === 'spire' ? ['bat', 'skel', 'gargoyle'] : ['skel', 'ghoul', 'skel'];
      if (boss || stage) { G.queue.length = 0; G.spawning = false; G.nextIn = 1e9; for (const m of G.mons.slice()) if (!m.dead) c.hitMonster(m, 1e6, 'arrow', 0, 0, null); }
      const big = boss ? c.spawnMonster('giant', { s: pad.s - 9 }) : null; if (big) big.hp = big.maxHp * .7;
      c.clipSpawn = () => { G.lives = 999; c.FX.shake = 0; if (!boss && !stage && Math.random() < .25) c.spawnMonster(types[Math.random() * 3 | 0], { s: pad.s - 5 + Math.random() * 2, hpMul: 6 }); };
      for (let k = 0; k < (boss || stage ? 360 : 150) || (!stage && k < 600 && !(t.cool > 0 && t.cool < .4)); k++) { if (k % 12 === 0) c.clipSpawn(); c.tick(1 / 60, false); }
      const ri = Math.round(pad.s / (B.L / (B.n - 1)));
      if (stage) for (const [type, back, hp] of stage) { const m = c.spawnMonster(type, { s: pad.s - back, lat: Math.random() - .5 }); m.hp = m.maxHp = hp; }
      if (stage) for (let k = 0; k < ${STAGE[kind] ? STAGE[kind].pre : 0} * 60; k++) c.tick(1 / 60, false);
      const men = G.men.filter(f => !f.dead), mx = men.reduce((a, f) => a + f.x, 0) / (men.length || 1), mz = men.reduce((a, f) => a + f.z, 0) / (men.length || 1), onMen = '${kind}' === 'guard' && men.length;
      const fx = big ? (t.x + big.x) / 2 : onMen ? t.x + (mx - t.x) * .75 : stage ? (t.x + B.px[ri]) / 2 : t.x, fz = big ? (t.z + big.z) / 2 : onMen ? t.z + (mz - t.z) * .75 : stage ? (t.z + B.pz[ri]) / 2 : t.z;
      c.lock = [fx, fz, onMen ? ${ZOOM} : big || stage ? ${ZOOM} * .7 : ${ZOOM}]; for (let k = 0; k < (stage ? 30 : 1); k++) c.tick(1 / 60, false);
      const q = c.UI.proj(fx, t.y + 1.2, fz), d = c.R.dpr || 1; return { x: q.x / d, y: q.y / d }; })()`);
    const step = `(() => { const c = __cw; c.clipSpawn(); c.tick(${.5 / FPS}, false); c.tick(${.5 / FPS}, true); c.clipBars(); })()`;
    if (!await record(kind, STAGE[kind] ? STAGE[kind].frames : FRAMES, step, { x: p.x - SIZE / 2, y: p.y - SIZE / 2, width: SIZE, height: SIZE }, path.join(OUT, kind + '.webp'), 0, 1)) break;
  }
  if (only.includes('merchant')) {
    const v = await ev(`(() => { const c = __cw, G = c.G; c.lock = null; c.UI.setManual(true); G.unlocked.clear(); for (const k of ['archer', 'bombard', 'guard']) G.unlocked.add(k); G.lives = G.maxLives; G.slain = 60; c.setPhase('clear');
      for (let n = 0; n < 60 * 40 && !(G.phase === 'shop' && G.shop && G.shop.ready); n++) c.tick(1 / 60, false);
      G.paused = false; G.gold = c.UI.goldShown = 640; const d = c.R.dpr || 1; return { w: c.R.dw / d, h: c.R.dh / d }; })()`);
    const step = `(() => { const c = __cw; c.UI.logs.length = 0; c.tick(${.5 / FPS}, false); c.tick(${.5 / FPS}, true); })()`;
    await record('merchant', SHOP_FRAMES, step, { x: 0, y: 0, width: v.w, height: v.h }, path.join(MEDIA, 'merchant.webp'), SHOP_HOLD, .5);
  }
  ws.close(); chrome.kill(); await sleep(300);
  for (const d of [prof, tmp]) try { fs.rmSync(d, { recursive: true, force: true }); } catch (e) { }
  process.exit(0);
})();
