
const UI = (() => {
  const U = {
    ctx: null, s: 3, bpFn: {}, insetTop: 0, goldShown: 0, hurt: 0, coins: [], msg: null, hover: null, menu: null, armed: null, idle: 99, mx: -1, my: -1, inside: false,
    btns: [], hotBtn: null, press: null, gp: { sel: -1, t: 0, prev: [] , active: false }, goldBump: 0, deny: 0, hintT: 0, titleT: 0, rangeMesh: null, padMesh: null, soundRect: null, cmdRect: null, manual: true, moved: 99, focus: 0, slainBump: 0, lastSlain: 0,
    touch: false, ptrs: new Map(), gest: null, lastTap: { t: -9, x: 0, y: 0 }, waveRect: null, followRect: null, menuRect: null, wake: null, panning: false,
    hud: [], tips: [], tip: null, mon: null, monHover: null, monMesh: null, monCard: {}, monRect: null, keys: new Set(), sndArmed: false, vvT: 0, vvN: 0,
  };
  const COLR = { bg: 'rgba(9,11,17,0.86)', bg2: 'rgba(24,27,38,0.94)', bd: '#5d4c35', bdHi: '#e8b04a', tx: '#efe4cd', dim: '#a79e8a', amber: '#e8b04a', ember: '#ff8a3c', cold: '#8fc7ff', red: '#e5553c', dark: '#0b0d14', ok: '#9fd08a' };
  const _pv = new THREE.Vector3(), _o = new THREE.Vector3(), _d = new THREE.Vector3();
  function proj(x, y, z) { _pv.set(x, y, z).project(R.cam); return { x: (_pv.x * .5 + .5) * R.dw, y: (1 - (_pv.y * .5 + .5)) * R.dh }; }
  U.proj = proj;
  U.playerActive = () => U.manual;
  U.setManual = on => { U.manual = !!on; if (!on) { U.menu = null; U.armed = null; } };
  U.banner = (text, dur, big) => { U.msg = { text, t: 0, dur, big }; };
  U.ping = (x, y, z, byPlayer) => { fxTimed(4, x, y + .12, z, 5, 5, byPlayer ? 1.0 : 1.5, byPlayer ? 1.4 : 1.1, byPlayer ? 1.8 : .5, .7, .55, { ground: true }); };
  U.closeMenu = () => { U.menu = null; U.armed = null; };
  U.coinFrom = (x, y, z, value) => {
    if (U.coins.length > 70) { U.goldShown += value; return; }
    const p = proj(x, y, z); U.coins.push({ sx: p.x, sy: p.y, t: 0, T: rr(.55, .8), value, cx: p.x + rr(-60, 60) * U.s, cy: p.y - rr(30, 70) * U.s });
  };

  function plate(x, y, w, h, o = {}) {
    const c = U.ctx, s = U.s; x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
    c.fillStyle = o.bd || COLR.bd; c.fillRect(x + s, y, w - 2 * s, h); c.fillRect(x, y + s, w, h - 2 * s);
    c.fillStyle = o.bg || COLR.bg; c.fillRect(x + 2 * s, y + s, w - 4 * s, h - 2 * s); c.fillRect(x + s, y + 2 * s, w - 2 * s, h - 4 * s);
    if (o.hi) { c.fillStyle = o.hi; c.fillRect(x + 2 * s, y + s, w - 4 * s, s); }
  }
  function text(str, x, y, col, o) { return PX.text(U.ctx, str, x, y, U.s, col || COLR.tx, o); }
  const tw = str => PX.measure(str) * U.s;

  function initUI() {
    const cv = document.getElementById('hud'); U.ctx = cv.getContext('2d'); U.ctx.imageSmoothingEnabled = false;
    const mk = (seg, col) => {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((seg + 1) * 6), 3)); const idx = [];
      for (let i = 0; i < seg; i++) { const a = i * 2; idx.push(a, a + 1, a + 3, a, a + 3, a + 2); } g.setIndex(idx);
      const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: .5, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6, side: THREE.DoubleSide }));
      m.frustumCulled = false; m.visible = false; m.renderOrder = 6; m.seg = seg; R.scene.add(m); return m;
    };
    U.rangeMesh = mk(96, new THREE.Color(1.5, 1.15, .6)); U.padMesh = mk(40, new THREE.Color(2.2, 1.7, .9)); U.monMesh = mk(48, new THREE.Color(2.4, .55, .35));
    U.touch = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches);
    const D = () => R.dpr || 1, pos = e => [e.clientX * D(), e.clientY * D()];
    window.addEventListener('pointerdown', e => {
      const [x, y] = pos(e); U.touch = e.pointerType !== 'mouse'; U.mx = x; U.my = y; U.inside = true; U.gp.active = false; U.moved = 0;
      U.ptrs.set(e.pointerId, { x, y, x0: x, y0: y });
      audioGesture();
      CAM.za = null;
      if (U.ptrs.size === 1) { const b = btnAt(x, y); U.gest = { mode: 'tap', hud: !!b || hudAt(x, y), btn: b }; U.press = b ? b.id : null; }
      else if (U.ptrs.size === 2) { const [a, b] = [...U.ptrs.values()]; U.gest = { mode: 'pinch', d: Math.hypot(a.x - b.x, a.y - b.y) || 1, cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2 }; U.press = null; }
      e.preventDefault();
    }, { passive: false });
    window.addEventListener('pointermove', e => {
      const [x, y] = pos(e), p = U.ptrs.get(e.pointerId);
      if (e.pointerType === 'mouse' || p) { U.mx = x; U.my = y; U.inside = true; U.moved = 0; U.gp.active = false; }
      if (!p) return;
      const g = U.gest;
      if (g && g.mode === 'pinch' && U.ptrs.size >= 2) {
        p.x = x; p.y = y; const [a, b] = [...U.ptrs.values()], d = Math.hypot(a.x - b.x, a.y - b.y) || 1, cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2;
        camPan(cx - g.cx, cy - g.cy); camZoomAt(d / g.d, cx, cy); g.d = d; g.cx = cx; g.cy = cy; return;
      }
      if (g && g.mode === 'tap' && !g.hud && Math.hypot(x - p.x0, y - p.y0) > (U.touch ? 10 : 6) * D()) { g.mode = 'pan'; U.press = null; }
      if (g && g.mode === 'pan') camPan(x - p.x, y - p.y);
      p.x = x; p.y = y;
    });
    const up = e => {
      const p = U.ptrs.get(e.pointerId); if (!p) return; U.ptrs.delete(e.pointerId); audioGesture(); U.keepAwake();
      const g = U.gest;
      if (U.ptrs.size === 0) { if (g && g.mode === 'tap' && e.type === 'pointerup') onTap(p.x, p.y, g.btn); U.gest = null; U.press = null; if (U.touch) U.inside = false; }
      else if (g && g.mode === 'pinch') U.gest = { mode: 'pan' };
    };
    window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
    window.addEventListener('pointerleave', () => { if (!U.ptrs.size) U.inside = false; });
    document.addEventListener('mouseleave', () => { if (!U.ptrs.size) U.inside = false; });
    window.addEventListener('wheel', e => { const [x, y] = pos(e), d = e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY; camZoomTo(camZoomNow() * Math.exp(-clamp(d, -160, 160) * (e.ctrlKey ? .012 : .0024)), x, y, 16); e.preventDefault(); }, { passive: false });
    const stop = e => { if (e.cancelable) e.preventDefault(); };
    for (const ev of ['touchmove', 'touchcancel', 'dblclick', 'gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(ev, stop, { passive: false });
    document.addEventListener('touchstart', e => {
      stop(e); const n = e.touches.length;
      if (n < U.ptrs.size) { const keys = [...U.ptrs.keys()]; for (let i = 0; i < keys.length - n; i++) U.ptrs.delete(keys[i]); if (U.ptrs.size <= 1) { const p = [...U.ptrs.values()][0]; U.gest = p ? { mode: 'tap', hud: !!btnAt(p.x, p.y) || hudAt(p.x, p.y) } : null; } }
    }, { passive: false });
    document.addEventListener('touchend', e => { audioGesture(); stop(e); if (!e.touches.length && U.ptrs.size) setTimeout(() => { if (U.ptrs.size) U.dropTouches(); }, 80); }, { passive: false });
    if (window.visualViewport) for (const ev of ['resize', 'scroll']) window.visualViewport.addEventListener(ev, fixPageZoom);
    try { if (localStorage.getItem('cinderwatch.muted') === '1') AU.muted = true; G.best = +localStorage.getItem('cinderwatch.best') || 0; } catch (e) {}
    window.addEventListener('keyup', e => { U.keys.delete(e.code); });
    window.addEventListener('blur', () => U.keys.clear());
    window.addEventListener('contextmenu', e => e.preventDefault());
    window.addEventListener('keydown', e => {
      if (U.dlg) {
        const k = e.key, inp = U.dlgIn;
        if (k === 'Enter') closeDlg(true); else if (k === 'Escape') closeDlg(false);
        else if (document.activeElement !== inp) { if (/^[0-9]$/.test(k) && inp.value.length < 7) inp.value += k; else if (k === 'Backspace') inp.value = inp.value.slice(0, -1); inp.focus(); }
        else return;
        e.preventDefault(); return;
      }
      if (PAN[e.code] && !e.ctrlKey && !e.metaKey && !e.altKey) { U.keys.add(e.code); e.preventDefault(); }
      if (e.repeat) return; audioGesture(); U.keepAwake(); U.touch = false;
      const k = e.key;
      if (G.phase === 'shop' && k >= '1' && k <= '3') { selectCard(+k - 1); e.preventDefault(); }
      else if (k >= '1' && k <= '' + TOWER_KINDS.length) { pickKind(TOWER_KINDS[+k - 1]); e.preventDefault(); }
      else if (k === 'Enter' && G.phase === 'shop' && G.shop && G.shop.selBp) { doBuyBp(); e.preventDefault(); }
      else if (k === 'Enter' && G.phase === 'shop' && G.shop && G.shop.sel >= 0) { doBuy(); e.preventDefault(); }
      else if (k === ' ' || k === 'Enter') { if (G.phase === 'shop') doContinue(); else if (k === ' ') togglePause(); e.preventDefault(); }
      else if (k === 'q' || k === 'Q') { doScroll(); }
      else if (k === 'n' || k === 'N') { callWave(); }
      else if (k === 'Escape') { U.closeMenu(); U.mon = null; }
      else if (k === 'u' || k === 'U') { const t = (U.menu && U.menu.tower) || (U.hover && U.hover.tower); if (t) { touchInput(); doUpgrade(t); } }
      else if (k === 'x' || k === 'X' || k === 'Delete' || k === 'Backspace') { const t = U.menu && U.menu.tower; if (t) { touchInput(); if (U.menu.sellArm) doSell(t); else { U.menu.sellArm = true; sfx('uiHover', t.x, t.z, .8); } } }
      else if (k === 'p' || k === 'P') { togglePause(); }
      else if (k === 'Tab') { cycleSpeed(); e.preventDefault(); }
      else if (k === '0') { camReset(); }
      else if (k === 'm' || k === 'M') { setMute(!AU.muted); }
      else if (k === '+' || k === '=') { camZoomBy(1.4); }
      else if (k === '-' || k === '_') { camZoomBy(1 / 1.4); }
      else if (k === 'c' || k === 'C') { toggleCommand(); }
      else if (k === 'f' || k === 'F' || k === 'Home') { camReset(); }
    });
  }
  const PAN = { ArrowLeft: [1, 0], ArrowRight: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1], KeyA: [1, 0], KeyD: [-1, 0], KeyW: [0, 1], KeyS: [0, -1] };
  function doBuyBp() { const S = G.shop; if (S && buyBlueprint(S.selBp)) buzz(12); else sfx('uiDeny', CAM.x, CAM.z, .5); }
  function doBuy() { const S = G.shop; if (S && buyCard(S.sel)) buzz(12); else sfx('uiDeny', CAM.x, CAM.z, .5); }
  function doScroll() { if (useScroll()) buzz(12); else sfx('uiDeny', CAM.x, CAM.z, .5); }
  function doContinue() { if (continueShop()) { sfx('uiClick', CAM.x, CAM.z, .8); buzz(10); } }
  const DBG = [['Quick win', () => G.phase === 'play', quickWin], ['Add gold', () => true, openGold], ['Unlock all', () => G.unlocked.size < TOWER_KINDS.length, unlockAll]];
  function unlockAll() { U.dbg = false; for (const k of TOWER_KINDS) G.unlocked.add(k); sfx('uiClick', CAM.x, CAM.z, .8); }
  function quickWin() {
    U.dbg = false; if (G.phase !== 'play') return;
    for (const m of G.mons) removeMonster(m); G.mons.length = 0; G.queue.length = 0; G.spawning = false; G.bossWave = false; G.paused = false;
    setPhase('clear'); sfx('uiClick', CAM.x, CAM.z, .8);
  }
  function openGold() {
    U.dbg = false; U.dlg = 'gold';
    if (!U.dlgIn) {
      const el = document.createElement('input'); el.type = 'text'; el.inputMode = 'numeric'; el.pattern = '[0-9]*'; el.maxLength = 7; el.autocomplete = 'off'; el.setAttribute('aria-label', 'Gold to add');
      Object.assign(el.style, { position: 'fixed', left: '50%', top: '38%', width: '1px', height: '1px', opacity: '0', fontSize: '16px', border: '0', padding: '0', pointerEvents: 'none' });
      el.addEventListener('input', () => { const v = el.value.replace(/[^0-9]/g, '').slice(0, 7); if (v !== el.value) el.value = v; });
      document.body.appendChild(el); U.dlgIn = el;
    }
    U.dlgIn.value = ''; U.dlgIn.focus(); sfx('uiClick', CAM.x, CAM.z, .6);
  }
  function closeDlg(ok) {
    const n = parseInt(U.dlgIn.value, 10);
    if (ok && n > 0) { G.gold += n; U.goldShown += n; U.goldBump = 1; sfx('coin', CAM.x, CAM.z, 1); } else sfx('uiClick', CAM.x, CAM.z, .6);
    U.dlg = null; U.dlgIn.blur();
  }
  function togglePause() { G.paused = !G.paused; sfx('uiClick', CAM.x, CAM.z, .6); }
  function cycleSpeed() { G.speed = G.speed % 3 + 1; if (G.paused) G.paused = false; sfx('uiClick', CAM.x, CAM.z, .6); }
  function soundTap() { if (AU.ready && U.sndArmed) setMute(!AU.muted); }
  U.sawMonster = type => { if (G.seen[type]) return; G.seen[type] = 1; if (MON[type].tip && U.tips.length < 4) U.tips.push(type); };
  U.keepAwake = () => { try { if (navigator.wakeLock && !document.hidden && (!U.wake || U.wake.released)) navigator.wakeLock.request('screen').then(w => { U.wake = w; }, () => {}); } catch (e) {} };
  U.dropTouches = () => { U.ptrs.clear(); U.gest = null; U.press = null; if (U.touch) U.inside = false; };
  function fixPageZoom() {
    const vv = window.visualViewport, m = document.getElementById('vp'); if (!vv || !m || Math.abs(vv.scale - 1) < .02) { U.vvN = 0; return; }
    const now = performance.now(); if (now - U.vvT < 250 || U.vvN > 12) return; U.vvT = now; U.vvN++;
    const c = 'width=device-width,initial-scale=1,minimum-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover';
    m.setAttribute('content', c + ',shrink-to-fit=no'); setTimeout(() => { m.setAttribute('content', c); try { window.scrollTo(0, 0); } catch (e) {} resizeRenderer(); }, 40);
  }
  function setMute(b) { AU.setMuted(b); try { localStorage.setItem('cinderwatch.muted', b ? '1' : '0'); } catch (e) {} }
  function fullscreenOK() { const d = document; return !!(d.fullscreenEnabled || d.webkitFullscreenEnabled) && !(window.navigator.standalone); }
  function isFull() { const d = document; return !!(d.fullscreenElement || d.webkitFullscreenElement); }
  function toggleFull() {
    const d = document, el = d.documentElement;
    try { if (isFull()) (d.exitFullscreen || d.webkitExitFullscreen).call(d); else { const r = (el.requestFullscreen || el.webkitRequestFullscreen).call(el, { navigationUI: 'hide' }); if (r && r.catch) r.catch(() => {}); } } catch (e) {}
  }
  function buzz(p) { if (U.touch && navigator.vibrate) { try { navigator.vibrate(p); } catch (e) {} } }
  function inRect(r, x, y, min = 0) {
    if (!r) return false; const m = min * (R.dpr || 1), mw = Math.max(0, m - r.w) / 2, mh = Math.max(0, m - r.h) / 2;
    return x >= r.x - mw && x <= r.x + r.w + mw && y >= r.y - mh && y <= r.y + r.h + mh;
  }
  function btnAt(x, y) { const m = U.touch ? 44 : 0; for (const b of U.btns) if (inRect(b, x, y, m)) return b; for (const b of U.hud) if (inRect(b, x, y, m)) return b; return null; }
  function hudAt(x, y) { return inRect(U.menuRect, x, y, 0); }
  function callWave() { touchInput(); if (callWaveEarly()) { sfx('uiClick', CAM.x, CAM.z, .8); buzz(10); } else sfx('uiDeny', CAM.x, CAM.z, .5); }
  function audioGesture() { if (!AU.ready) AU.unlock(); }
  function touchInput() { U.idle = 0; U.manual = true; }
  function toggleCommand() { U.setManual(!U.manual); U.idle = 0; sfx('uiClick', CAM.x, CAM.z, .8); }
  function deny() { U.deny = 1; sfx('uiDeny', CAM.x, CAM.z, .6); buzz([18, 40, 18]); }
  function doBuild(pad, kind) { touchInput(); if (buildTower(pad, kind, true)) { sfx('uiClick', pad.x, pad.z, .8); buzz(12); U.menu = null; U.armed = null; return true; } deny(); return false; }
  function doUpgrade(t) { if (upgradeTower(t, true)) { sfx('uiClick', t.x, t.z, .8); buzz(12); U.menu = null; return true; } deny(); return false; }
  function doSell(t) { if (sellTower(t)) { U.menu = null; return true; } return false; }
  function pickKind(kind) {
    touchInput(); if (!G.unlocked.has(kind)) { deny(); return; }
    if (U.menu && U.menu.pad && !U.menu.pad.tower) { doBuild(U.menu.pad, kind); return; }
    if (U.hover && !U.hover.tower) { doBuild(U.hover.pad, kind); return; }
    if (U.gp.active && U.gp.sel >= 0 && !G.B.pads[U.gp.sel].tower) { doBuild(G.B.pads[U.gp.sel], kind); return; }
    U.armed = U.armed === kind ? null : kind; U.menu = null; sfx('uiHover', CAM.x, CAM.z, .7);
  }
  function pickPad(mx, my) {
    if (!G.B || G.phase !== 'play') return null;
    const cam = R.cam; _o.set(mx / R.dw * 2 - 1, 1 - my / R.dh * 2, -1).unproject(cam); cam.getWorldDirection(_d);
    let best = null, bd = 1e9; const slop = U.touch ? clamp(24 * (R.viewW || 40) / (R.cssW || 800), 1.55, 2.3) : 1.55;
    for (const pad of G.B.pads) {
      const top = pad.tower ? Math.min(3.4, pad.tower.mounts ? pad.tower.mounts.top : 2) : .1;
      for (let h = 0; h <= top; h += .6) {
        const t = (pad.y + h - _o.y) / _d.y, x = _o.x + _d.x * t, z = _o.z + _d.z * t, d = Math.hypot(x - pad.x, z - pad.z), r = h === 0 ? slop : slop - .55;
        if (d < r && d + h * .01 < bd) { bd = d; best = pad; }
      }
    }
    return best ? { pad: best, tower: best.tower } : null;
  }
  function pickMon(mx, my) {
    if (!G.B || G.phase !== 'play') return null;
    const cam = R.cam, min = (U.touch ? 22 : 9) * (R.dpr || 1); let best = null, bd = 1;
    for (const m of G.mons) {
      if (m.dead || (!m.vis && !m.fly)) continue;
      const h = m.def.top * m.scale / m.def.scale;
      _pv.set(m.x, m.y, m.z).project(cam); if (_pv.z > 1) continue;
      const ax = (_pv.x * .5 + .5) * R.dw, ay = (1 - (_pv.y * .5 + .5)) * R.dh;
      _pv.set(m.x, m.y + h, m.z).project(cam);
      const dx = (_pv.x * .5 + .5) * R.dw - ax, dy = (1 - (_pv.y * .5 + .5)) * R.dh - ay, L = dx * dx + dy * dy || 1;
      const r = Math.max(min, m.rad * Math.sqrt(L) / h * 1.2), t = clamp(((mx - ax) * dx + (my - ay) * dy) / L, 0, 1), d = Math.hypot(mx - ax - dx * t, my - ay - dy * t) / r;
      if (d < bd) { bd = d; best = m; }
    }
    return best;
  }
  function monName(n, ty) { const nm = MON[ty].name.toLowerCase(); return n === 1 ? 'a ' + nm : n + ' ' + (nm.endsWith('y') ? nm.slice(0, -1) + 'ies' : nm + 's'); }
  function monTraits(d) {
    const out = [], pc = v => Math.round(v * 100) + '%';
    if (d.fly) out.push('Flies. Bombards, ballistas and footmen can\'t hit it.');
    if (d.armor) out.push('Arrows do ' + pc(d.armor) + ' damage.');
    if (d.fireRes) out.push('Fire does ' + pc(1 - d.fireRes) + ' damage.');
    if (d.slowRes) out.push('Slowing works ' + pc(d.slowRes) + ' less.');
    if (d.ghost) out.push('Fades for ' + d.ghost[0] + 's in every ' + (d.ghost[0] + d.ghost[1]).toFixed(1) + 's. While faded, arrows and swords miss and other hits do half.');
    if (d.slip) out.push('Slips past footmen.');
    if (d.split) out.push('Splits into ' + monName(d.split[1], d.split[0]) + ' when it dies.');
    if (d.summon) out.push('Calls ' + monName(d.summon.n, d.summon.type) + ' every ' + d.summon.every + 's.');
    if (d.aura) out.push('Monsters near it move ' + pc(d.aura[1]) + ' faster.');
    if (d.regen) out.push('Heals ' + (d.regen * 100).toFixed(1) + '% of its health a second when not hit.');
    if (d.explode) out.push('Blows up when it dies, hurting monsters and footmen near it.');
    if (d.frenzy) out.push('Up to ' + pc(d.frenzy) + ' faster as it gets hurt.');
    if (d.enrage) out.push(pc(d.enrage[1] - 1) + ' faster below ' + pc(d.enrage[0]) + ' health.');
    if (d.stomp) out.push('Stomps every ' + d.stomp.every + 's, freezing towers near it for ' + d.stomp.stun + 's.');
    return out;
  }
  function onTap(x, y, held) {
    const now = performance.now();
    const b = held && inRect(held, x, y, U.touch ? 44 : 8) ? held : btnAt(x, y); if (b) { if (!b.hud) touchInput(); b.fn(); return; }
    if (U.dlg) return;
    if (U.dbg) { U.dbg = false; return; }
    if (inRect(U.menuRect, x, y, 0)) return;
    const mo = U.armed ? null : pickMon(x, y);
    if (mo) { U.lastTap.t = -9; if (U.mon === mo) U.mon = null; else { U.mon = mo; U.menu = null; } sfx('uiHover', mo.x, mo.z, .9); buzz(6); return; }
    const h = pickPad(x, y);
    if (h) {
      touchInput(); U.lastTap.t = -9;
      if (!h.tower && U.armed) { doBuild(h.pad, U.armed); return; }
      if (U.menu && U.menu.pad === h.pad) { U.menu = null; return; }
      U.menu = { pad: h.pad, tower: h.tower, t: 0, focus: 0, sel: null, sellArm: false }; U.armed = null; sfx('uiHover', h.pad.x, h.pad.z, .9); buzz(6); return;
    }
    if (U.menu || U.armed || U.mon) { U.menu = null; U.armed = null; U.mon = null; U.lastTap.t = -9; return; }
    if (now - U.lastTap.t < 330 && Math.hypot(x - U.lastTap.x, y - U.lastTap.y) < 40 * (R.dpr || 1)) { U.lastTap.t = -9; if (CAM.man && CAM.mzoom > 1.3) camReset(); else camZoomTo(Math.max(1.9, (CAM.man ? CAM.mzoom : CAM.zoom) * 1.6), x, y); }
    else { U.lastTap.t = now; U.lastTap.x = x; U.lastTap.y = y; }
  }
  function setRing(mesh, cx, cz, radius, width) {
    const P = mesh.geometry.attributes.position, a = P.array, H = G.B.heightAt, n = mesh.seg;
    for (let i = 0; i <= n; i++) { const t = i / n * TAU, c = Math.cos(t), s = Math.sin(t); for (let k = 0; k < 2; k++) { const r = radius + (k ? width : 0), x = cx + c * r, z = cz + s * r, o = (i * 2 + k) * 3; a[o] = x; a[o + 1] = H(x, z) + .1; a[o + 2] = z; } }
    P.needsUpdate = true; mesh.visible = true;
  }
  function pollGamepad(dt) {
    if (U.dlg) return;
    const pads = navigator.getGamepads ? navigator.getGamepads() : []; let gp = null; for (const p of pads) if (p && p.connected) { gp = p; break; }
    if (gp && G.phase === 'shop') { const a = !!(gp.buttons[0] && gp.buttons[0].pressed); if (a && !U.gp.prev[0]) doContinue(); U.gp.prev[0] = a; return; }
    if (!gp || !G.B || G.phase !== 'play') return;
    const st = U.gp, b = i => !!(gp.buttons[i] && gp.buttons[i].pressed), was = i => !!st.prev[i], hit = i => b(i) && !was(i);
    let ax = (Math.abs(gp.axes[0]) > .5 ? Math.sign(gp.axes[0]) : 0) + (b(15) ? 1 : 0) - (b(14) ? 1 : 0), ay = (Math.abs(gp.axes[1]) > .5 ? Math.sign(gp.axes[1]) : 0) + (b(13) ? 1 : 0) - (b(12) ? 1 : 0);
    st.t -= dt;
    if ((ax || ay) && st.t <= 0) {
      st.t = .22; st.active = true; touchInput(); audioGesture();
      if (U.menu) { const n = U.btns.length || 1; U.menu.focus = ((U.menu.focus + (ax || ay)) % n + n) % n; sfx('uiHover', CAM.x, CAM.z, .6); }
      else {
        const P = G.B.pads; if (st.sel < 0) st.sel = 0; const cur = proj(P[st.sel].x, P[st.sel].y, P[st.sel].z); let best = -1, bs = 1e9;
        P.forEach((p, i) => { if (i === st.sel) return; const q = proj(p.x, p.y, p.z), dx = q.x - cur.x, dy = q.y - cur.y, along = dx * ax + dy * ay; if (along <= 4) return; const off = Math.abs(-dx * ay + dy * ax), sc = along + off * 2.2; if (sc < bs) { bs = sc; best = i; } });
        if (best >= 0) { st.sel = best; sfx('uiHover', CAM.x, CAM.z, .6); }
      }
    }
    if (!ax && !ay) st.t = 0;
    if (hit(0)) { touchInput(); audioGesture(); st.active = true; if (st.sel < 0) st.sel = 0; if (U.menu) { const bt = U.btns[U.menu.focus]; if (bt) bt.fn(); } else { const pad = G.B.pads[st.sel]; U.menu = { pad, tower: pad.tower, t: 0, focus: 0, sel: null, sellArm: false }; sfx('uiHover', pad.x, pad.z, .9); } }
    if (hit(1)) { U.closeMenu(); touchInput(); }
    if (hit(2)) { const pad = st.sel >= 0 ? G.B.pads[st.sel] : null; if (pad && pad.tower) { touchInput(); doUpgrade(pad.tower); } }
    if (hit(3) || hit(9)) callWave();
    for (let i = 0; i < 16; i++) st.prev[i] = b(i);
  }

  function update(dt) {
    U.idle += dt; U.moved += dt; U.hurt = Math.max(0, U.hurt - dt * 1.6); U.goldBump = Math.max(0, U.goldBump - dt * 5); U.deny = Math.max(0, U.deny - dt * 3); U.titleT += dt; U.slainBump = Math.max(0, U.slainBump - dt * 4);
    if (G.slain !== U.lastSlain) { U.lastSlain = G.slain; U.slainBump = 1; }
    { const dpr = R.dpr || 1, iw = n => PX.iconSize(n)[0], m3 = PX.measure('000'); let sc = Math.max(2, Math.round(clamp(Math.min(R.cssH / 430, R.cssW / 225), 1.6, 4) * dpr));
      let st = 4; for (const [ic, v] of [['flame', G.lives], ['coin', Math.floor(U.goldShown)], ['skull', G.slain]]) st += iw(ic) + 8 + Math.max(PX.measure('' + v), m3);
      const cm = Math.max(iw('helm') + 3 + PX.measure('AI commander'), PX.measure(U.touch ? 'Tap a pad to play' : 'Click a pad to take over')) + 12, minS = Math.max(2, Math.ceil(1.3 * dpr));
      while (sc > minS && (st + cm + 13) * sc + R.safe[0] + R.safe[2] > R.dw) sc--;
      U.s = sc; }
    U.panning = !!(U.gest && U.gest.mode === 'pan');
    if (AU.ready && !U.ptrs.size) U.sndArmed = true;
    if (U.keys.size) { let kx = 0, ky = 0; for (const k of U.keys) { kx += PAN[k][0]; ky += PAN[k][1]; } if (kx || ky) { CAM.za = null; camPan(kx * R.dh * .9 * dt, ky * R.dh * .9 * dt); } }
    if (U.tip) { U.tip.t += dt; if (U.tip.t > 5.2) U.tip = null; } else if (U.tips.length && U.titleT > 7.5) U.tip = { type: U.tips.shift(), t: 0 };
    if (window.visualViewport && Math.abs(window.visualViewport.scale - 1) > .02) fixPageZoom();
    pollGamepad(dt);
    if (U.menu) { U.menu.t += dt; if ((U.menu.tower && !U.menu.tower.alive) || G.phase !== 'play') U.menu = null; else if (U.menu.pad.tower !== U.menu.tower) U.menu.tower = U.menu.pad.tower; }
    if (G.phase !== 'play') { U.armed = null; U.hover = null; }
    else U.hover = (U.inside && !U.touch && !U.hotBtn && !U.panning) ? pickPad(U.mx, U.my) : null;
    if (U.goldShown > G.gold) U.goldShown = G.gold;
    if (!U.coins.length && U.goldShown < G.gold) U.goldShown = Math.min(G.gold, U.goldShown + Math.max(1, (G.gold - U.goldShown) * 6 * dt));
    const tgt = U.menu ? U.menu : (U.gp.active && U.gp.sel >= 0 && G.phase === 'play' ? { pad: G.B.pads[U.gp.sel], tower: G.B.pads[U.gp.sel].tower } : U.hover);
    if (tgt && G.B && G.phase === 'play') {
      const pad = tgt.pad, pulse = .5 + .5 * Math.sin(G.t * 5);
      setRing(U.padMesh, pad.x, pad.z, 1.5, .1); U.padMesh.material.opacity = .45 + .25 * pulse;
      let range = 0; if (tgt.tower) range = tgt.tower.range; else { const kind = (U.menu && (U.menu.sel || (U.hotBtn && U.hotBtn.kind))) || U.armed || (U.menu && U.btns[U.menu.focus] && U.gp.active && U.btns[U.menu.focus].kind) || 'archer'; range = TOWER[kind].range[0]; }
      setRing(U.rangeMesh, pad.x, pad.z, range, .07); U.rangeMesh.material.opacity = .34;
    } else { U.padMesh.visible = false; U.rangeMesh.visible = false; }
    if (U.mon && (U.mon.dead || G.phase !== 'play')) U.mon = null;
    U.monHover = (U.inside && !U.touch && !U.hotBtn && !U.hudHot && !U.panning && !U.armed) ? pickMon(U.mx, U.my) : null;
    if (U.mon) { const m = U.mon; setRing(U.monMesh, m.x, m.z, m.rad * 1.3 + .3, .1); U.monMesh.material.opacity = .75 + .25 * Math.sin(G.t * 6); } else U.monMesh.visible = false;
    R.canvas.style.cursor = U.panning ? 'grabbing' : (U.hotBtn || U.hover || U.hudHot || U.monHover) ? 'pointer' : 'default';
  }

  function draw() {
    const c = U.ctx, s = U.s, W = R.dw, H = R.dh, pad = 5 * s, LH = PX.LINE * s;
    c.clearRect(0, 0, W, H); U.btns.length = 0; let hot = null;
    const pix = Math.max(1, Math.round(R.dh / R.ih));
    for (const b of G.hbars) {
      const p = proj(b.x, b.y, b.z), w = (b.boss ? 34 : b.man ? 8 : 9) * pix, h = (b.boss ? 2 : 1) * pix, x = Math.round(p.x - w / 2), y = Math.round(p.y);
      if (x < -w || x > W || y < 0 || y > H) continue;
      c.globalAlpha = b.f >= .999 ? .4 : .95;
      c.fillStyle = COLR.dark; c.fillRect(x - pix, y - pix, w + 2 * pix, h + 2 * pix);
      c.fillStyle = b.man ? '#7fb6ea' : (b.f > .5 ? '#d9a13c' : b.f > .25 ? '#e0762c' : '#e04a32'); c.fillRect(x, y, Math.max(pix, Math.round(w * b.f)), h);
      c.globalAlpha = 1;
      if (b.boss) text(b.name, p.x, y - LH - 2 * pix, COLR.tx, { align: 'c', outline: COLR.dark });
    }
    const [iL, iT, iR, iB] = R.safe, Wr = W - iR, Hb = H - iB, tch = U.touch, mouse = U.inside && !tch && !U.panning;
    const over = (x, y, w, h) => mouse && U.mx >= x && U.mx <= x + w && U.my >= y && U.my <= y + h;
    const stats = [['flame', '' + G.lives, U.hurt > 0 ? COLR.red : COLR.tx], ['coin', '' + Math.floor(U.goldShown), U.deny > 0 ? COLR.red : (U.goldBump > 0 ? '#ffe2a0' : COLR.tx)], ['skull', '' + G.slain, U.slainBump > .5 ? '#ffffff' : COLR.tx]];
    let wS = pad; for (const st of stats) wS += PX.iconSize(st[0])[0] * s + 2 * s + Math.max(tw(st[1]), tw('000')) + 6 * s; wS += pad - 6 * s;
    const hS = 10 * s + pad * 2 - 2 * s, x0 = 5 * s + iL, y0 = 5 * s + iT + U.insetTop;
    plate(x0, y0, wS, hS, U.hurt > 0 ? { bd: COLR.red } : {});
    let x = x0 + pad; const goldPos = { x: 0, y: 0 };
    for (const st of stats) {
      const [iw, ih] = PX.iconSize(st[0]); const iy = y0 + Math.round((hS - ih * s) / 2);
      PX.icon(c, st[0], x, iy, s, st[0] === 'flame' ? .55 + .45 * (G.lives / G.maxLives) : 1); if (st[0] === 'coin') { goldPos.x = x + iw * s / 2; goldPos.y = iy + ih * s / 2; }
      x += iw * s + 2 * s; text(st[1], x, y0 + Math.round((hS - LH) / 2) + s, st[2]); x += Math.max(tw(st[1]), tw('000')) + 6 * s;
    }
    const wn = 'Wave ' + Math.max(1, waveNumber()), callable = G.phase === 'play' && !G.spawning && !G.bossWave && G.nextIn > .4;
    let sub, frac = -1;
    if (G.phase === 'play') { if (!G.spawning && !G.bossWave && G.nextIn > 0) { sub = callable && (tch || over(U.waveRect ? U.waveRect.x : -1, U.waveRect ? U.waveRect.y : -1, U.waveRect ? U.waveRect.w : 0, U.waveRect ? U.waveRect.h : 0)) ? (tch ? 'Tap to call · +' : 'Call now · +') + Math.round(G.nextIn * 3) : 'Next wave in ' + Math.ceil(G.nextIn); frac = 1 - G.nextIn / 6.5; } else { const n = G.mons.length + G.queue.length; sub = n + ' on the road'; } }
    else sub = G.phase === 'defeat' ? 'The fire has died' : G.phase === 'clear' ? 'Boss defeated' : G.phase === 'shop' ? 'The merchant\'s camp' : 'A new pass awaits';
    const bw = PX.iconSize('banner')[0] * s, wW = Math.max(bw + 3 * s + tw(wn), tw(sub), tw('Next wave in 0'), tw('Tap to call · +00')) + pad * 2 + 4 * s, hW = LH * 2 + pad * 2 + s;
    const you = U.playerActive(), ct = you ? 'You command' : 'AI commander', cs = tch ? (you ? 'Tap for the AI' : 'Tap a pad to play') : (you ? 'Click here for the AI' : 'Click a pad to take over');
    const ic = you ? 'hand' : 'helm', icw = PX.iconSize(ic)[0] * s, cW = Math.max(icw + 3 * s + tw(ct), tw(cs)) + pad * 2 + 2 * s, xc = Wr - cW - 5 * s, g3 = 3 * s;
    const xw = Math.round(W / 2 - wW / 2);
    let yc = y0, yw = y0;
    if (xc < x0 + wS + g3) yc = y0 + hS + g3;
    if (xw < x0 + wS + g3 || (yc === y0 && xw + wW > xc - g3) || yc !== y0) yw = Math.max(y0 + hS, yc + (yc === y0 || xw + wW > xc - g3 ? hW : 0)) + g3;
    const topH = Math.max(y0 + hS, yc + hW, yw + hW) - y0; R.hudTop = y0 + topH;
    U.hud.length = 0; U.hudHot = false;
    const hotW = callable && over(xw, yw, wW, hW); U.waveRect = callable ? { id: 'wave', x: xw, y: yw, w: wW, h: hW, hot: hotW, fn: callWave, hud: true } : null; if (callable) U.hud.push(U.waveRect); if (hotW) U.hudHot = true;
    plate(xw, yw, wW, hW, hotW ? { bd: COLR.bdHi, bg: COLR.bg2 } : callable && tch ? { bd: '#8a6a3a' } : {});
    const tx0 = Math.round(W / 2 - (bw + 3 * s + tw(wn)) / 2);
    PX.icon(c, 'banner', tx0, yw + pad - s, s); text(wn, tx0 + bw + 3 * s, yw + pad, COLR.amber);
    text(sub, W / 2, yw + pad + LH + s, callable && (tch || hotW) ? COLR.tx : COLR.dim, { align: 'c' });
    if (frac >= 0) { c.fillStyle = '#2a2620'; c.fillRect(xw + 3 * s, yw + hW - 3 * s, wW - 6 * s, s); c.fillStyle = COLR.amber; c.fillRect(xw + 3 * s, yw + hW - 3 * s, Math.round((wW - 6 * s) * sat(frac)), s); }
    const hotC = over(xc, yc, cW, hW); U.cmdRect = { id: 'cmd', x: xc, y: yc, w: cW, h: hW, hot: hotC, fn: toggleCommand, hud: true }; U.hud.push(U.cmdRect); if (hotC) U.hudHot = true;
    plate(xc, yc, cW, hW, hotC ? { bd: COLR.bdHi, bg: COLR.bg2 } : you ? { bd: COLR.bdHi } : {});
    PX.icon(c, ic, xc + pad, yc + pad - s, s); text(ct, xc + pad + icw + 3 * s, yc + pad, you ? COLR.amber : COLR.tx); text(cs, xc + pad, yc + pad + LH + s, COLR.dim);
    const dpr = R.dpr || 1, hB = LH + pad * 2 - s, zb = tch ? Math.max(22 * s, Math.round(40 * dpr)) : hB, yB = Hb - zb - 5 * s; let tipB = null;
    const sq = (id, x, w, fn, tip, icon, on) => {
      const r = { id, x, y: yB, w, h: zb, fn, hud: true }, hot = over(x, yB, w, zb), down = U.press === id, dy = down ? s : 0; U.hud.push(r); if (hot) { U.hudHot = true; tipB = { x: x + w / 2, tip }; }
      plate(x, yB + dy, w, zb, hot || down ? { bd: COLR.bdHi, bg: COLR.bg2 } : on ? { bd: '#8a6a3a' } : {}); icon(x, yB + dy, hot || down); return r;
    };
    const glyph = (g, col) => (x, y) => { const k = Math.max(s, Math.floor(zb / 10)); PX.text(c, g, x + zb / 2, y + Math.round(zb / 2 - 3.5 * k), k, col, { align: 'c' }); };
    const label = (t, col) => (x, y) => { const k = Math.max(s, Math.floor(zb / 15)); PX.text(c, t, x + zb / 2, y + Math.round((zb - PX.LINE * k) / 2) + k, k, col, { align: 'c' }); };
    const bars = (x, y) => { const u = zb / 18; c.fillStyle = COLR.tx; if (G.paused) { for (let i = 0; i < 4; i++) c.fillRect(Math.round(x + (6.5 + i * 1.5) * u), Math.round(y + (5 + i) * u), Math.ceil(1.5 * u), Math.round((8 - 2 * i) * u)); } else { c.fillRect(Math.round(x + 6 * u), Math.round(y + 5 * u), Math.round(2.2 * u), Math.round(8 * u)); c.fillRect(Math.round(x + 9.8 * u), Math.round(y + 5 * u), Math.round(2.2 * u), Math.round(8 * u)); } };
    const corners = (x, y) => { const u = Math.round(zb / 9), q = Math.round(zb / 5), f = isFull(); c.fillStyle = COLR.tx; for (const [ax, ay] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const cx = x + (ax ? zb - q - u : q), cy = y + (ay ? zb - q - u : q), ix = f ? (ax ? -1 : 1) : (ax ? 1 : -1), iy = f ? (ay ? -1 : 1) : (ay ? 1 : -1); c.fillRect(cx, cy, u, u); c.fillRect(cx - ix * u, cy, u, u); c.fillRect(cx, cy - iy * u, u, u); } };
    const play = G.phase === 'play' || G.phase === 'defeat', nR = (fullscreenOK() && tch ? 3 : 2), rightW = nR * zb + (nR - 1) * g3;
    let xl = 5 * s + iL;
    sq('pause', xl, zb, togglePause, G.paused ? 'Resume (Space)' : 'Pause (Space)', bars, G.paused); xl += zb + g3;
    sq('speed', xl, zb, cycleSpeed, 'Speed (Tab)', label(G.speed + 'x', G.speed > 1 ? COLR.amber : COLR.tx), G.speed > 1); xl += zb + g3;
    { const on = AU.ready && !AU.muted, icn = on ? 'sound' : 'mute', k = Math.max(s, Math.floor(zb / 14)), [iw2, ih2] = PX.iconSize(icn), lbl = tch ? 'Tap for sound' : 'Click for sound', wl = iw2 * s + 3 * s + tw(lbl) + pad * 2;
      const wide = !AU.ready && xl + wl + g3 + rightW + 5 * s + iR <= W;
      U.soundRect = sq('sound', xl, wide ? wl : zb, soundTap, AU.ready ? (AU.muted ? 'Sound is off (M)' : 'Sound is on (M)') : 'Sound', (x, y) => { if (wide) { PX.icon(c, icn, x + pad, y + Math.round((zb - ih2 * s) / 2), s, .85); text(lbl, x + pad + iw2 * s + 3 * s, y + Math.round((zb - LH) / 2) + s, COLR.tx); } else PX.icon(c, icn, x + Math.round((zb - iw2 * k) / 2), y + Math.round((zb - ih2 * k) / 2), k, AU.ready ? 1 : .8); }, !AU.ready);
      xl += (wide ? wl : zb) + g3; }
    if (HASH.debug) {
      const k = Math.max(s, Math.floor(zb / 12)), [iw3, ih3] = PX.iconSize('bug');
      sq('debug', xl, zb, () => { U.dbg = !U.dbg; sfx('uiClick', CAM.x, CAM.z, .6); }, 'Debug', (x, y) => PX.icon(c, 'bug', x + Math.round((zb - iw3 * k) / 2), y + Math.round((zb - ih3 * k) / 2), k, 1), U.dbg);
      U.dbgX = xl; xl += zb + g3;
    } else U.dbg = false;
    if (G.scroll && G.phase === 'play') {
      const it = itemByKey(G.scroll), k = Math.max(s, Math.floor(zb / 12)), [iw4, ih4] = PX.iconSize('scroll');
      sq('scroll', xl, zb, doScroll, it.name + (tch ? '' : ' (Q)'), (x, y) => PX.icon(c, 'scroll', x + Math.round((zb - iw4 * k) / 2), y + Math.round((zb - ih4 * k) / 2), k, 1), true); xl += zb + g3;
    }
    let xr = Wr - 5 * s - zb; const cur = camZoomNow();
    if (nR === 3) { sq('full', xr, zb, toggleFull, 'Full screen', corners, false); xr -= zb + g3; }
    sq('zin', xr, zb, () => camZoomBy(1.5), 'Zoom in (+)', glyph('+', cur < 2.99 ? COLR.tx : '#5a5448'), false); xr -= zb + g3;
    sq('zout', xr, zb, () => camZoomBy(1 / 1.5), 'Zoom out (-)', glyph('-', cur > camZoomMin() + .01 ? COLR.tx : '#5a5448'), false);
    let yUp = yB - g3;
    if (CAM.man && play) {
      const lbl = 'Follow the fight', w = tw(lbl) + pad * 2, fits = xr - g3 - w >= xl, xf2 = fits ? xr - g3 - w : Wr - w - 5 * s, yf = fits ? yB + Math.round((zb - hB) / 2) : yB - g3 - hB, hotF = over(xf2, yf, w, hB);
      plate(xf2, yf, w, hB, hotF ? { bd: COLR.bdHi, bg: COLR.bg2 } : { bd: '#8a6a3a' }); text(lbl, xf2 + pad, yf + pad - s, COLR.tx);
      U.followRect = { id: 'follow', x: xf2, y: yf, w, h: hB, hot: hotF, fn: () => { camReset(); sfx('uiClick', CAM.x, CAM.z, .6); }, hud: true }; U.hud.push(U.followRect); if (hotF) U.hudHot = true; if (!fits) yUp = yf - g3;
    } else U.followRect = null;
    if (tipB && !tch) { const w = tw(tipB.tip) + pad * 2, x = clamp(Math.round(tipB.x - w / 2), 4 * s + iL, Wr - w - 4 * s); plate(x, yB - g3 - hB, w, hB, { bd: COLR.bdHi }); text(tipB.tip, x + pad, yB - g3 - hB + pad - s, COLR.tx); yUp = Math.min(yUp, yB - g3 - hB - g3); }
    const wrap = (str, maxW) => { const out = []; let cur2 = ''; for (const wd of str.split(' ')) { const t = cur2 ? cur2 + ' ' + wd : wd; if (cur2 && tw(t) > maxW) { out.push(cur2); cur2 = wd; } else cur2 = t; } if (cur2) out.push(cur2); return out; };
    const boxW = Wr - iL - 10 * s;
    if (G.paused) { const k = s + 1, t1 = 'Paused', w = PX.measure(t1) * k + pad * 4, h = PX.LINE * k + pad * 2; plate(Math.round(W / 2 - w / 2), yUp - h, w, h, { bd: COLR.bdHi }); PX.text(c, t1, W / 2, yUp - h + pad, k, COLR.amber, { align: 'c' }); yUp -= h + g3; }
    U.contRect = null;
    if (G.phase === 'shop' && G.shop) {
      const S = G.shop;
      if (S.ready) {
        const k = s * 2, lbl = U.playerActive() ? 'Continue' : 'Continue (' + Math.max(1, Math.ceil(S.auto)) + ')', w = PX.measure('Continue (0)') * k + pad * 4, h = PX.LINE * k + pad * 2, xC = Math.round(W / 2 - w / 2), yC = yUp - h;
        const hot = over(xC, yC, w, h), down = U.press === 'cont', dy = down ? s : 0;
        plate(xC, yC + dy, w, h, hot || down ? { bd: COLR.bdHi, bg: COLR.bg2 } : { bd: COLR.bdHi });
        PX.text(c, lbl, W / 2, yC + pad + dy, k, hot ? '#ffe2a0' : '#ffd9a8', { align: 'c' });
        U.contRect = { id: 'cont', x: xC, y: yC, w, h, hot, fn: doContinue, hud: true }; U.hud.push(U.contRect); if (hot) U.hudHot = true; yUp -= h + g3;
      }
      S.hot = -1;
      for (let i = 0; i < S.cards.length; i++) {
        const cd = S.cards[i]; if (cd.show < .9 || cd.flip > .35 || cd.gone > .05) continue;
        const r = cardRect(cd), it = cd.item, mine = S.bought === i;
        if (cd.kw !== r.w) {
          cd.kw = r.w; const words = it.name.split(' '), fits = kk => words.every(wd => PX.measure(wd) * kk <= r.w - 6 * kk) && PX.measure(ITEM_LABEL[it.type]) * kk <= r.w - 4 * kk;
          let k2 = s; while (k2 > 1 && !fits(k2)) k2--; cd.k = k2; cd.lines = []; let cur = '';
          for (const wd of words) { const t = cur ? cur + ' ' + wd : wd; if (cur && PX.measure(t) * k2 > r.w - 6 * k2) { cd.lines.push(cur); cur = wd; } else cur = t; } if (cur) cd.lines.push(cur);
        }
        const k2 = cd.k, cx = r.x + r.w / 2, LHk = PX.LINE * k2 + k2, [iw, ih] = PX.iconSize(it.icon);
        PX.text(c, ITEM_LABEL[it.type], cx, Math.round(r.y + r.h * .075 - PX.LINE * k2 / 2), k2, '#fff4dc', { align: 'c' });
        PX.icon(c, it.icon, Math.round(cx - iw * k2 / 2), Math.round(r.y + r.h * .2), k2, 1);
        let ty = Math.round(r.y + r.h * .2 + ih * k2 + 4 * k2); for (const l of cd.lines) { PX.text(c, l, cx, ty, k2, '#2a1e14', { align: 'c' }); ty += LHk; }
        const pr = mine ? 'Bought' : '' + cd.price, ok = G.gold >= cd.price, cw = (mine ? 0 : 10 * k2) + PX.measure(pr) * k2, px0 = Math.round(cx - cw / 2), py0 = Math.round(r.y + r.h - PX.LINE * k2 - 6 * k2);
        if (!mine) PX.icon(c, 'coin', px0, py0, k2, 1); PX.text(c, pr, px0 + (mine ? 0 : 10 * k2), py0, k2, mine || ok ? '#6a400c' : '#b02818');
        if (S.bought < 0) { const hot = over(r.x, r.y, r.w, r.h); if (hot) { S.hot = i; U.hudHot = true; } U.hud.push({ id: 'card' + i, x: r.x, y: r.y, w: r.w, h: r.h, hot, fn: cd.fn, hud: true }); }
      }
      S.hotBp = null;
      let nb = 0; for (const kd of TOWER_KINDS) if (!G.unlocked.has(kd)) nb++;
      if (nb && S.ready) {
        const bw = 31 * s, bh = 33 * s, gp = 3 * s, rowW = nb * bw + (nb - 1) * gp, price = blueprintPrice(), ok = G.gold >= price, w = Math.max(rowW, tw('Blueprints')) + pad * 2, h = pad * 2 + LH + s + bh;
        const side = W > H * 1.1, x = side ? 8 * s + iL : Math.round(W / 2 - w / 2), y = side ? Math.round(H * .3) : Math.round(R.hudTop + g3);
        plate(x, y, w, h); text('Blueprints', x + w / 2, y + pad - s, COLR.amber, { align: 'c' });
        let bx = x + Math.round((w - rowW) / 2); const by = y + pad + LH + s;
        for (const kd of TOWER_KINDS) {
          if (G.unlocked.has(kd)) continue;
          const d = TOWER[kd], sb = S.selBp === kd, hot = over(bx, by, bw, bh), [iw, ih] = PX.iconSize(d.icon);
          plate(bx, by, bw, bh, hot || sb ? { bd: COLR.bdHi, bg: COLR.bg2 } : {});
          PX.icon(c, d.icon, bx + Math.round((bw - iw * s) / 2), by + 4 * s, s, 1);
          const cw2 = 10 * s + tw('' + price), cx0 = bx + Math.round((bw - cw2) / 2);
          PX.icon(c, 'coin', cx0, by + bh - LH - 2 * s, s, ok ? 1 : .5); text('' + price, cx0 + 10 * s, by + bh - LH - 2 * s, ok ? COLR.amber : COLR.red);
          const fn = U.bpFn[kd] || (U.bpFn[kd] = () => selectBlueprint(kd));
          U.hud.push({ id: 'bp' + kd, x: bx, y: by, w: bw, h: bh, hot, fn, hud: true }); if (hot) { U.hudHot = true; S.hotBp = kd; }
          bx += bw + gp;
        }
      }
      const f = S.bought >= 0 ? -1 : S.sel >= 0 ? S.sel : tch ? -1 : S.hot, bpF = S.selBp || (!tch && S.sel < 0 ? S.hotBp : null);
      let pT = null, pN = '', pD = null, pP = 0, pSel = false, pBuy = null, pHint = '';
      if (bpF) { const d = TOWER[bpF]; pT = d.name + ' blueprint'; pN = 'Unlocks it for this run'; pD = d.desc; pP = blueprintPrice(); pSel = S.selBp === bpF; pBuy = doBuyBp; pHint = tch ? 'Tap it to choose' : 'Click to choose'; }
      else if (f >= 0) { const cd = S.cards[f], it = cd.item; pT = it.name; pN = ITEM_NOTE[it.type]; pD = it.desc; pP = cd.price; pSel = S.sel === f; pBuy = doBuy; pHint = tch ? 'Tap the card to choose' : 'Click to choose (1-3)'; }
      if (pT) {
        const ok = G.gold >= pP, sel = pSel, bh = LH + pad * 2 - s;
        const blbl = ok ? 'Buy for ' + pP : 'Need ' + pP + ' gold', hint = pHint;
        let w = Math.max(tw(pT), tw(pN), tw(blbl), tw(hint)); for (const l of pD) w = Math.max(w, tw(l)); w += pad * 2;
        const h = pad * 2 + LH * (2 + pD.length) + s + (sel ? bh + g3 : LH), x = Math.round(W / 2 - w / 2), y = yUp - h;
        plate(x, y, w, h, { bd: sel ? COLR.bdHi : '#8a6a3a' }); text(pT, x + pad, y + pad - s, COLR.amber); text(pN, x + pad, y + pad - s + LH, COLR.dim);
        for (let j = 0; j < pD.length; j++) text(pD[j], x + pad, y + pad + LH * (2 + j), COLR.tx);
        const yb = y + pad + LH * (2 + pD.length) + s;
        if (sel) {
          const hot = ok && over(x + pad, yb, w - pad * 2, bh), down = U.press === 'buy';
          plate(x + pad, yb + (down ? s : 0), w - pad * 2, bh, hot || down ? { bd: COLR.bdHi, bg: COLR.bg2 } : ok ? { bd: '#8a6a3a' } : {});
          PX.icon(c, 'coin', x + pad * 2, yb + Math.round((bh - 8 * s) / 2) + (down ? s : 0), s, ok ? 1 : .5); text(blbl, x + pad * 2 + 10 * s, yb + pad - s + (down ? s : 0), ok ? COLR.tx : COLR.red);
          U.hud.push({ id: 'buy', x: x + pad, y: yb, w: w - pad * 2, h: bh, hot, fn: pBuy, hud: true }); if (hot) U.hudHot = true;
        } else text(hint, x + pad, yb, COLR.dim);
        yUp = y - g3;
      } else {
        const a = sat(G.phaseT * 1.2), l1 = 'The merchant\'s camp', l2 = 'Next: ' + S.bio.name, w = Math.max(tw(l1), tw(l2)) + pad * 2, h = LH * 2 + pad * 2;
        c.globalAlpha = a; plate(Math.round(W / 2 - w / 2), yUp - h, w, h); text(l1, W / 2, yUp - h + pad, COLR.amber, { align: 'c' }); text(l2, W / 2, yUp - h + pad + LH + s, COLR.dim, { align: 'c' }); c.globalAlpha = 1; yUp -= h + g3;
      }
    }
    if (U.tip && !U.menu) {
      const d = MON[U.tip.type], a = sat(Math.min(U.tip.t * 4, (5.2 - U.tip.t) * 2)), head = (d.boss ? 'Boss: ' : 'New: ') + d.name, lines = wrap(d.tip, Math.min(boxW - pad * 2, 46 * 6 * s));
      let w = tw(head); for (const l of lines) w = Math.max(w, tw(l)); w += pad * 2; const h = LH * (lines.length + 1) + pad * 2 - s, x = Math.round((iL + Wr - w) / 2), y = yUp - h;
      c.globalAlpha = a; plate(x, y, w, h, { bd: d.boss ? COLR.ember : '#8a6a3a' }); text(head, x + w / 2, y + pad - s, COLR.amber, { align: 'c' }); lines.forEach((l, k) => text(l, x + w / 2, y + pad - s + (k + 1) * LH, COLR.tx, { align: 'c' })); c.globalAlpha = 1; yUp = y - g3;
    } else {
      const first = U.titleT < 16, a = tch ? sat(Math.min(U.titleT - 7.2, first ? 1 : 3 - U.moved, U.manual && !first ? 0 : 1, 62 - U.titleT)) : sat(Math.min(U.titleT - 7.2, 3 - Math.min(U.moved, U.idle > 20 ? U.moved : 0) + (U.titleT < 18 ? 8 : 0)));
      if (a > .02 && !U.menu && G.phase === 'play') {
        const parts = tch ? ['Tap a pad to build', 'Tap a monster to see its card', 'Drag to look around', 'Pinch or double-tap to zoom'] : ['Click a pad to build', 'Click a monster to see its card', '1-' + TOWER_KINDS.length + ' pick a tower', 'N calls the next wave', 'Wheel zooms, drag moves the view'];
        let lines = [parts.join(' · ')]; if (tw(lines[0]) + pad * 2 > boxW) { lines = parts.length > 3 ? [parts.slice(0, 2).join(' · '), parts.slice(2).join(' · ')] : parts; if (lines.some(l => tw(l) + pad * 2 > boxW)) lines = parts; }
        let w = 0; for (const l of lines) w = Math.max(w, tw(l)); w += pad * 2; const h = LH * lines.length + pad * 2 - s, hx = Math.round((iL + Wr - w) / 2), hy = yUp - h;
        if (w <= boxW) { c.globalAlpha = a; plate(hx, hy, w, h); lines.forEach((l, k) => text(l, hx + w / 2, hy + pad - s + k * LH, COLR.dim, { align: 'c' })); c.globalAlpha = 1; }
      }
    }
    for (let i = U.coins.length - 1; i >= 0; i--) {
      const q = U.coins[i]; q.t += R.frameDt; const u = sat(q.t / q.T), e = u * u * (3 - 2 * u), a = 1 - e;
      const px = a * a * q.sx + 2 * a * e * q.cx + e * e * goldPos.x, py = a * a * q.sy + 2 * a * e * q.cy + e * e * goldPos.y;
      PX.icon(c, 'coin', Math.round(px - 4 * s * .75), Math.round(py - 4 * s * .75), Math.max(2, s - 1), 1);
      if (u >= 1) { U.goldShown = Math.min(G.gold, U.goldShown + q.value); U.goldBump = 1; sfx('coin', CAM.x, CAM.z, .35, rnd()); U.coins.splice(i, 1); }
    }
    if (U.msg) {
      const m = U.msg; m.t += R.frameDt; const a = sat(Math.min(m.t * 3, (m.dur - m.t) * 2));
      if (m.t >= m.dur) U.msg = null; else { let sc = s + (m.big ? 2 : 1); while (sc > 2 && PX.measure(m.text) * sc + pad * 4 > Wr - iL - 6 * s) sc--; const w = PX.measure(m.text) * sc + pad * 4, h = PX.LINE * sc + pad * 2; c.globalAlpha = a; const yb = Math.max(Math.round(H * .2), y0 + topH + 4 * s); plate(Math.round(W / 2 - w / 2), yb, w, h, { bd: m.big ? COLR.ember : COLR.bdHi }); PX.text(c, m.text, W / 2, yb + pad, sc, m.big ? '#ffd9a8' : COLR.tx, { align: 'c' }); c.globalAlpha = 1; }
    }
    U.monRect = null;
    if (U.mon) {
      const m = U.mon, d = m.def, mp = 6 * s, maxW = Math.min(boxW - mp * 2, 34 * 6 * s), key = m.type + '|' + maxW;
      let lines = U.monCard[key];
      if (!lines) { lines = []; if (d.tip) for (const l of wrap(d.tip, maxW)) lines.push([l, COLR.dim]); for (const t of monTraits(d)) wrap(t, maxW).forEach((l, i) => lines.push([(i ? '  ' : '- ') + l, COLR.ok])); U.monCard[key] = lines; }
      const rows = [['Health', Math.ceil(Math.max(0, m.hp)) + ' / ' + Math.round(m.maxHp)], ['Speed', d.spd.toFixed(1)], ['Hits footmen', d.dmg ? Math.round(d.dmg * G.dmgMul) + ' every ' + d.atkT.toFixed(1) + 's' : 'Never'], ['Gets through', '-' + d.lives + ' fire'], ['Bounty', Math.round(d.bounty * G.bountyMul) + ' gold']];
      let st = d.boss ? 'Boss' : ''; const add = w => { st = st ? st + ' · ' + w : w; };
      if (m.dying) add('Falling'); else { if (m.eth) add('Faded'); if (m.rage) add('Enraged'); if (m.frzT > 0) add('Frozen'); else if (m.slowT > 0 && m.slowF > 0) add('Slowed'); if (m.burnT > 0) add('Burning'); if (m.haste > 0) add('Hasted'); if (m.foe && !m.foe.dead) add('Fighting'); }
      let lw = 0, vw = tw('0000 / 0000'); for (const r of rows) { lw = Math.max(lw, tw(r[0])); vw = Math.max(vw, tw(r[1])); }
      let w = Math.max(lw + 6 * s + vw, tw(d.name) + 12 * s, tw(st)); for (const l of lines) w = Math.max(w, tw(l[0])); w += mp * 2;
      const h = mp * 2 + LH + 4 * s + 2 * s + 4 * s + rows.length * (LH + s) + (st ? LH + s : 0) + (lines.length ? 3 * s + lines.length * LH : 0);
      const cx = x0, cy = y0 + topH + g3, hotM = over(cx, cy, w, h);
      U.monRect = { id: 'mon', x: cx, y: cy, w, h, hot: hotM, fn: () => { U.mon = null; sfx('uiClick', CAM.x, CAM.z, .6); }, hud: true }; U.hud.push(U.monRect); if (hotM) U.hudHot = true;
      plate(cx, cy, w, h, { bd: d.boss ? COLR.ember : hotM ? COLR.bdHi : '#8a6a3a' });
      let ty = cy + mp - s; text(d.name, cx + mp, ty, COLR.amber); text('x', cx + w - mp - tw('x'), ty, hotM ? COLR.tx : COLR.dim); ty += LH + 4 * s;
      const f = sat(m.hp / m.maxHp), bw2 = w - mp * 2; c.fillStyle = '#2a2620'; c.fillRect(cx + mp, ty, bw2, 2 * s); c.fillStyle = f > .5 ? '#d9a13c' : f > .25 ? '#e0762c' : '#e04a32'; c.fillRect(cx + mp, ty, Math.round(bw2 * f), 2 * s); ty += 6 * s;
      for (const r of rows) { text(r[0], cx + mp, ty, COLR.dim); text(r[1], cx + mp + lw + 6 * s, ty, COLR.tx); ty += LH + s; }
      if (st) { text(st, cx + mp, ty, d.boss ? COLR.ember : COLR.cold); ty += LH + s; }
      if (lines.length) { ty += 3 * s; for (const l of lines) { text(l[0], cx + mp, ty, l[1]); ty += LH; } }
    }
    U.menuRect = null;
    if (U.menu && G.phase === 'play') {
      const m = U.menu, p = proj(m.pad.x, m.pad.y + (m.tower ? Math.min(3.6, m.tower.mounts.top) : 1.2), m.pad.z), a = sat(m.t * 8), mp = 6 * s;
      const button = (bx, by, bw2, bh2, id, enabled, fn, kind, on) => {
        const ov = over(bx, by, bw2, bh2) && !U.gp.active, focused = U.gp.active && U.btns.length === m.focus;
        const b = { id, fn, kind, x: bx, y: by, w: bw2, h: bh2 }; U.btns.push(b); if (ov) hot = b; const down = U.press === id, lit = ov || focused || on || down;
        plate(bx, by + (down ? s : 0), bw2, bh2, { bg: lit ? COLR.bg2 : 'rgba(16,18,27,0.96)', bd: lit ? COLR.bdHi : (enabled ? COLR.bd : '#3a342c'), hi: lit ? 'rgba(232,176,74,0.18)' : null });
        return { lit, dy: down ? s : 0 };
      };
      const place = (wP, hP) => { const below = p.y - hP - 7 * s < y0 + topH + 2 * s && p.y + 26 * s + hP < Hb - 4 * s; return [clamp(Math.round(p.x - wP / 2), 4 * s + iL, Wr - wP - 4 * s), below ? Math.round(p.y + 26 * s) : clamp(Math.round(p.y - hP - 7 * s), Math.min(y0 + topH + 4 * s, Hb - hP - 4 * s), Hb - hP - 4 * s)]; };
      c.globalAlpha = a;
      if (!m.tower) {
        const bwid = 31 * s, bh = 35 * s, gapb = 3 * s, nk = TOWER_KINDS.length, rw = n => n * bwid + (n - 1) * gapb, cols = rw(nk) + mp * 2 + 8 * s + iL <= Wr ? nk : Math.ceil(nk / 2), rows = Math.ceil(nk / cols), rowW = rw(cols), gridH = rows * bh + (rows - 1) * gapb;
        let lit = null; const fk = U.gp.active ? TOWER_KINDS[m.focus % nk] : null;
        const lines = k => k ? [TOWER[k].name].concat(G.unlocked.has(k) ? TOWER[k].desc : ['Buy its blueprint', 'from the merchant.']) : tch ? ['Choose a tower', 'Tap one to see what it does,', 'then tap it again to build.'] : ['Choose a tower', 'Hover or press 1 to ' + nk, 'to see what each does.'];
        let textW = tw('Tap again to build'); for (const k of [null].concat(TOWER_KINDS)) for (const l of lines(k)) textW = Math.max(textW, tw(l));
        const wP = Math.max(rowW, textW) + mp * 2, hP = mp * 2 + LH + 3 * s + gridH + 4 * s + LH * 3 + 2 * s + (tch ? LH + s : 0), [px, py] = place(wP, hP);
        U.menuRect = { x: px, y: py, w: wP, h: hP };
        plate(px, py, wP, hP); text('Build here', px + mp, py + mp - s, COLR.amber);
        const bx0 = px + Math.round((wP - rowW) / 2), by0 = py + mp + LH + 3 * s;
        TOWER_KINDS.forEach((kind, i) => {
          const d = TOWER[kind], lock = !G.unlocked.has(kind), can = !lock && G.gold >= priceOf(d, 0), bx = bx0 + (i % cols) * (bwid + gapb), by = by0 + Math.floor(i / cols) * (bh + gapb);
          const r = button(bx, by, bwid, bh, 'b' + kind, can, () => { if (U.touch && m.sel !== kind) { m.sel = kind; sfx('uiHover', m.pad.x, m.pad.z, .8); } else doBuild(m.pad, kind); }, kind, m.sel === kind);
          const [iw, ih] = PX.iconSize(d.icon); PX.icon(c, d.icon, bx + Math.round((bwid - iw * s) / 2), by + 6 * s + r.dy, s, lock ? .25 : can ? 1 : .45);
          if (!tch) text('' + (i + 1), bx + 3 * s, by + 2 * s + r.dy, COLR.dim);
          const cw2 = 8 * s + 2 * s + tw('' + priceOf(d, 0)), cx0 = bx + Math.round((bwid - cw2) / 2);
          if (lock) { const [lw, lh] = PX.iconSize('lock'); PX.icon(c, 'lock', bx + Math.round((bwid - lw * s) / 2), by + bh - lh * s - 3 * s + r.dy, s, .8); }
          else { PX.icon(c, 'coin', cx0, by + bh - LH - 3 * s + r.dy, s, can ? 1 : .5); text('' + priceOf(d, 0), cx0 + 10 * s, by + bh - LH - 3 * s + r.dy, can ? COLR.amber : COLR.red); }
          if (r.lit) lit = kind;
        });
        const ls = lines(lit || fk), ty = by0 + gridH + 4 * s;
        text(ls[0], px + mp, ty, lit || fk ? COLR.tx : COLR.dim); text(ls[1], px + mp, ty + LH + s, COLR.dim); if (ls[2]) text(ls[2], px + mp, ty + LH * 2 + s, COLR.dim);
        if (tch && m.sel && !G.unlocked.has(m.sel)) text('Locked', px + mp, ty + LH * 3 + 2 * s, COLR.red);
        else if (tch && m.sel) { const can = G.gold >= priceOf(TOWER[m.sel], 0); text(can ? 'Tap again to build' : 'Not enough gold yet', px + mp, ty + LH * 3 + 2 * s, can ? COLR.amber : COLR.red); }
      } else {
        const t = m.tower, d = t.def, maxed = t.lvl >= 2, upc = maxed ? 0 : priceOf(d, t.lvl + 1), can = !maxed && G.gold >= upc && t.state === 'active', refund = sellValue(t), L1 = t.lvl + 1;
        const ul = maxed ? 'Max level' : 'Upgrade ' + upc, sl = m.sellArm ? 'Confirm +' + refund : 'Sell +' + refund, iw9 = 9 * s, bw3 = Math.max(tw(ul), tw(sl), tw('Confirm +' + refund)) + iw9 + 11 * s, bh = (tch ? 24 : 15) * s, by0 = Math.round((bh - LH) / 2);
        const st = t.kind === 'guard' ? d.n[t.lvl] + ' footmen · ' + d.hp[t.lvl] + ' health' : 'Range ' + d.range[t.lvl].toFixed(1) + ' · Damage ' + d.dmg[t.lvl];
        const nx = maxed ? t.kills + ' kills' : (t.kind === 'guard' ? 'Next: ' + d.n[L1] + ' footmen · ' + d.hp[L1] + ' health' : 'Next: range ' + d.range[L1].toFixed(1) + ' · damage ' + d.dmg[L1]);
        const wP = Math.max(bw3 * 2 + 3 * s, tw(d.name) + 26 * s, tw(st), tw(nx)) + mp * 2, hP = mp * 2 + LH * 3 + 6 * s + bh, [px, py] = place(wP, hP);
        U.menuRect = { x: px, y: py, w: wP, h: hP };
        plate(px, py, wP, hP); text(d.name, px + mp, py + mp - s, COLR.amber);
        for (let i = 0; i < 3; i++) PX.icon(c, i <= t.lvl ? 'star' : 'starEmpty', px + wP - mp - (3 - i) * 6 * s, py + mp, s);
        text(st, px + mp, py + mp + LH + s, COLR.tx); text(nx, px + mp, py + mp + LH * 2 + 2 * s, maxed ? COLR.dim : COLR.ok);
        const by = py + mp + LH * 3 + 6 * s, bwf = Math.floor((wP - mp * 2 - 3 * s) / 2);
        let r = button(px + mp, by, bwf, bh, 'up', can, () => doUpgrade(t), null, false);
        PX.icon(c, 'upgrade', px + mp + 4 * s, by + by0 + r.dy, s, can ? 1 : .4); text(ul, px + mp + 4 * s + iw9 + 3 * s, by + by0 + r.dy, can ? COLR.tx : (maxed ? COLR.dim : COLR.red));
        r = button(px + mp + bwf + 3 * s, by, bwf, bh, 'sell', true, () => { if (!m.sellArm) { m.sellArm = true; sfx('uiHover', t.x, t.z, .8); } else { buzz(16); doSell(t); } }, null, m.sellArm);
        PX.icon(c, 'sell', px + mp + bwf + 7 * s, by + by0 + r.dy, s); text(sl, px + mp + bwf + 7 * s + iw9 + 3 * s, by + by0 + r.dy, m.sellArm ? COLR.ember : COLR.tx);
      }
      c.globalAlpha = 1;
    }
    if (hot !== U.hotBtn && hot) sfx('uiHover', CAM.x, CAM.z, .5);
    U.hotBtn = hot;
    if (U.armed && mouse && G.phase === 'play') { const l = TOWER[U.armed].name + ': click a pad', w = tw(l) + pad * 2; const xx = clamp(U.mx + 10 * s, 2 * s, W - w - 2 * s), yy = clamp(U.my + 10 * s, 2 * s, H - LH - pad * 2); plate(xx, yy, w, LH + pad * 2 - s, { bd: COLR.bdHi }); text(l, xx + pad, yy + pad - s, COLR.tx); }
    if (U.titleT < 7 && !U.menu) {
      const a = sat(Math.min((U.titleT - .4) * 1.5, (6.6 - U.titleT) * 1.2));
      if (a > 0) {
        const sc = s * 2, t1 = 'Cinderwatch', go = tch ? 'Tap the play button to begin.' : 'Press Space to begin.', full = G.B.bio.name + ' · ' + go, t2 = tw(full) + pad * 4 > Wr - iL - 6 * s ? [G.B.bio.name, go] : [full]; if (G.best > 5) t2.push('Best run: wave ' + G.best);
        let w = PX.measure(t1) * sc; for (const l of t2) w = Math.max(w, tw(l)); w += pad * 4; const h = PX.LINE * sc + LH * t2.length + pad * 2 + 2 * s, yy = Hb - h - 12 * s - zb;
        c.globalAlpha = a; plate(Math.round(W / 2 - w / 2), yy, w, h); PX.text(c, t1, W / 2, yy + pad, sc, '#ffd9a8', { align: 'c' }); t2.forEach((l, k) => text(l, W / 2, yy + pad + PX.LINE * sc + s + k * LH, k === 0 && t2.length > 1 ? COLR.tx : COLR.dim, { align: 'c' })); c.globalAlpha = 1;
      }
    }
    if (U.dbg && !U.dlg) {
      const bh = LH + pad * 2 - s, bw = Math.max(tw(DBG[0][0]), tw(DBG[1][0]), tw(DBG[2][0])) + pad * 2, w = bw + pad * 2, h = pad * 2 + LH + s + DBG.length * (bh + g3) - g3, x = U.dbgX, y = yB - g3 - h;
      plate(x, y, w, h, { bd: COLR.bdHi }); text('Debug', x + pad, y + pad - s, COLR.amber);
      for (let i = 0; i < DBG.length; i++) {
        const [lbl, can, fn] = DBG[i], on = can(), bx = x + pad, by = y + pad + LH + s + i * (bh + g3), hot = on && over(bx, by, bw, bh);
        plate(bx, by, bw, bh, hot ? { bd: COLR.bdHi, bg: COLR.bg2 } : {}); text(lbl, bx + pad, by + pad - s, on ? COLR.tx : COLR.dim);
        U.hud.push({ id: 'dbg' + i, x: bx, y: by, w: bw, h: bh, hot, fn: on ? fn : () => sfx('uiDeny', CAM.x, CAM.z, .5), hud: true }); if (hot) U.hudHot = true;
      }
    }
    if (U.dlg) {
      c.fillStyle = 'rgba(4,5,9,0.6)'; c.fillRect(0, 0, W, H); U.hud.length = 0; U.btns.length = 0;
      const v = U.dlgIn.value, k = s * 2, bh = LH + pad * 2 - s, fh = PX.LINE * k + pad * 2, w = Math.max(PX.measure('0000000') * k + pad * 2, tw('How much gold?')) + pad * 2, h = pad * 2 + LH + s + fh + g3 + bh + g3, x = Math.round(W / 2 - w / 2), y = Math.round(H * .38 - h / 2);
      plate(x, y, w, h, { bd: COLR.bdHi }); text('How much gold?', x + pad, y + pad - s, COLR.amber);
      const fx = x + pad, fy = y + pad + LH + s, fw = w - pad * 2;
      plate(fx, fy, fw, fh, { bg: '#0b0d14' }); if (v) PX.text(c, v, fx + pad, fy + pad, k, '#ffe2a0');
      if (Math.floor(performance.now() / 500) % 2 === 0) { c.fillStyle = COLR.amber; c.fillRect(fx + pad + (v ? PX.measure(v) * k + k : 0), fy + pad, k, PX.LINE * k - k); }
      U.hud.push({ id: 'dlgField', x: fx, y: fy, w: fw, h: fh, fn: () => U.dlgIn.focus(), hud: true });
      const bw = Math.floor((fw - g3) / 2), by = fy + fh + g3;
      [['Okay', true], ['Cancel', false]].forEach(([lbl, ok], i) => {
        const bx = fx + i * (bw + g3), hot = over(bx, by, bw, bh), down = U.press === 'dlg' + i;
        plate(bx, by + (down ? s : 0), bw, bh, hot || down ? { bd: COLR.bdHi, bg: COLR.bg2 } : {}); text(lbl, bx + bw / 2, by + pad - s + (down ? s : 0), ok ? COLR.amber : COLR.tx, { align: 'c' });
        U.hud.push({ id: 'dlg' + i, x: bx, y: by, w: bw, h: bh, hot, fn: () => closeDlg(ok), hud: true }); if (hot) U.hudHot = true;
      });
    }
    if (HASH.fps) { text(R.fpsText || '', 6 * s + iL, Hb - 30 * s, COLR.ok, { outline: COLR.dark }); }
  }
  U.init = initUI; U.update = update; U.draw = draw;
  return U;
})();
