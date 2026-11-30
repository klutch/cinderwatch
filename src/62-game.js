
Object.assign(G, {
  press: 1, bountyMul: 1, dmgMul: 1, waveKills: 0, waveLeaks: 0, leaks: 0, leakTypes: {}, slowmo: 0, bossDown: false, envT: 0, carry: false,
  queue: [], waveT: 0, nextIn: 0, spawning: false, bossWave: false, bossAlive: false, k: 0, phaseT: 0, banner: null, started: false, timeScale: 1, trickle: 0, clearT: 0, paused: true, speed: 1, best: 0, seen: {},
});

function waveNumber() { return G.level * 5 + (G.phase === 'rise' ? 1 : Math.max(1, G.k)); }
const ROSTER = {
  skel: [4, 3, 6, .5, 1, 5], rat: [1.7, 5, 9, .2, 2, 3], bat: [4.2, 3, 5, .35, 2, 1.3], ghoul: [5.5, 2, 4, .4, 2, 2],
  slime: [9.5, 1, 3, .9, 3, 2], spider: [3, 3, 6, .25, 3, 2], scarab: [1.9, 5, 8, .18, 2, 0], knight: [12.5, 1, 3, .5, 4, 2], wolf: [5.5, 2, 4, .35, 4, 1.6], bomber: [6, 1, 2, .8, 4, 1.2],
  wraith: [9, 1, 3, .7, 5, 1.4], toad: [8, 1, 3, .7, 5, .7], wisp: [2.6, 4, 7, .22, 5, .8], drummer: [13, 1, 1, 1, 6, .9], gargoyle: [11, 1, 3, .6, 6, .9],
  necro: [18, 1, 1, 1.2, 7, .9], mummy: [15, 1, 2, .9, 7, .9], brute: [32, 1, 1, 2, 8, .7], golem: [40, 1, 1, 2, 8, .7], brood: [30, 1, 1, 2, 9, .6],
};
function waveMenu(k, level) {
  const w = level * 5 + k, bio = G.B.bio, menu = [];
  for (const ty in ROSTER) {
    const r = ROSTER[ty], mul = bio.mobs[ty] === undefined ? 1 : bio.mobs[ty], un = Math.min(r[4], bio.early[ty] || 99), wt = r[5] ? r[5] * mul : (bio.mobs[ty] || 0);
    if (w >= un && wt > 0) menu.push([ty, wt * (w === un && w > 1 ? 2.2 : 1)]);
  }
  return menu;
}
function bossType() { const b = G.B.bio.boss; return b[Math.floor(G.level / BIOMES.length) % b.length]; }
function buildWave(k, level) {
  const q = [], boss = k === 5, lv = 1 + .25 * level;
  let budget = (34 + 25 * (k - 1)) * lv * G.press * (boss ? .7 : 1), heavy = 0, air = budget * .42;
  const hpMul = (1 + .13 * (k - 1)) * (1 + .27 * level) * (.85 + .15 * G.press);
  const menu = waveMenu(k, level), tot = menu.reduce((a, b) => a + b[1], 0);
  let t = .6;
  if (boss) q.push({ t: 2.2, type: bossType(), hpMul: (1 + .4 * level) * Math.pow(G.press, .4) });
  while (budget > 0) {
    let r = rnd() * tot, type = 'skel'; for (const [ty, w] of menu) { r -= w; if (r <= 0) { type = ty; break; } }
    let R = ROSTER[type];
    if (R[0] > budget + 5 || (R[0] >= 30 && heavy >= 1 + (level >> 1)) || (MON[type].fly && air <= 0)) { type = 'skel'; R = ROSTER.skel; }
    if (R[0] >= 30) heavy++;
    const n = Math.floor(rr(R[1], R[2] + .999)), gap = R[3];
    for (let i = 0; i < n && budget > 0; i++) { q.push({ t, type, hpMul }); t += gap * rr(.8, 1.25); budget -= R[0]; if (MON[type].fly) air -= R[0]; }
    t += rr(1.1, 2.3) * (boss ? 1.5 : 1);
  }
  q.sort((a, b) => a.t - b.t);
  return q;
}
function startWave() {
  G.k = G.k % 5 + 1; G.queue = buildWave(G.k, G.level); if (waveNumber() > G.best) { G.best = waveNumber(); try { localStorage.setItem('cinderwatch.best', '' + G.best); } catch (e) {} } G.waveT = 0; G.spawning = true; G.bossWave = G.k === 5; G.waveKills = 0; G.waveLeaks = 0; G.bossDown = false; G.trickle = 6; G.trickleN = 0;
  sfx(G.bossWave ? 'hornBoss' : 'horn', G.B.cave.x, G.B.cave.z, 1.1);
  UI.banner(G.bossWave ? 'Wave ' + waveNumber() + ' · ' + MON[bossType()].name : 'Wave ' + waveNumber(), G.bossWave ? 3.6 : 2.2, G.bossWave);
  UI.log(G.bossWave ? 'Wave ' + waveNumber() + ' begins · ' + MON[bossType()].name + ' approaches' : 'Wave ' + waveNumber() + ' begins', 'wave');
}
function endWave() {
  const l = G.waveLeaks;
  if (l === 0) G.press *= 1.17; else if (l >= 6) G.press *= .8; else if (l >= 3) G.press *= .9;
  if (G.lives <= 6) G.press *= .9;
  G.press = clamp(G.press, .6, 2.2);
  let bonus = 24 + 9 * G.k + 10 * G.level;
  if (perk('lender')) bonus += Math.min(150, Math.floor((G.gold + bonus) * .05));
  G.gold += bonus; UI.log('Wave ' + waveNumber() + ' bonus · +' + bonus + ' gold', 'wave');
}
function updateWaves(dt) {
  if (G.phase !== 'play') return;
  G.bountyT = Math.max(0, G.bountyT - dt);
  const B = G.B;
  if (G.spawning) {
    G.waveT += dt;
    while (G.queue.length && G.queue[0].t <= G.waveT) {
      if (G.mons.length > 84) break;
      const e = G.queue.shift(); spawnMonster(e.type, { hpMul: e.hpMul });
    }
    if (!G.queue.length) {
      G.bossAlive = G.mons.some(m => m.def.boss && !m.dead);
      if (G.bossWave && G.bossAlive) {
        G.trickle -= dt;
        if (G.trickle <= 0 && G.trickleN < 9) { G.trickleN++; G.trickle = rr(3.2, 4.6); const tm = waveMenu(5, G.level).filter(e => ROSTER[e[0]][0] < 13), ty = tm[Math.floor(rnd() * tm.length)][0], n = Math.max(1, Math.min(5, Math.round(8 / ROSTER[ty][0]))), hpMul = (1 + .5) * (1 + .22 * G.level); for (let i = 0; i < n; i++) G.queue.push({ t: G.waveT + i * .4, type: ty, hpMul }); }
      } else { G.spawning = false; endWave(); G.nextIn = G.bossWave ? -1 : 6.5; G.clearT = 0; }
    }
  } else if (G.bossWave) {
    G.clearT += dt;
    if (!G.mons.some(m => !m.dead) || G.clearT > 40) { setPhase('clear'); }
  } else {
    G.nextIn -= dt;
    if (G.nextIn <= 0) startWave();
  }
  if (G.lives <= 0 && G.phase === 'play') setPhase('defeat');
}
function callWaveEarly() { if (G.phase === 'play' && !G.spawning && !G.bossWave && G.nextIn > .4) { G.gold += Math.round(G.nextIn * 3); G.nextIn = .05; return true; } return false; }

function padCoverage(pad, range, air) {
  const B = G.B; let c = 0; const r2 = range * range;
  for (let i = 0; i < B.n; i += 2) if (dist2(pad.x, pad.z, B.px[i], B.pz[i]) < r2) c += PATH_STEP * 2;
  return c;
}
function costMul() { return (perk('guild') ? .9 : 1) * (G.boost === 'timber' ? .7 : 1); }
function priceOf(def, lvl) { return Math.round(def.cost[lvl] * costMul()); }
function buildTower(pad, kind, byPlayer) {
  const def = TOWER[kind], c = priceOf(def, 0); if (pad.tower || G.gold < c || G.phase !== 'play' || !G.unlocked.has(kind)) return null;
  G.gold -= c; UI.goldShown = Math.min(UI.goldShown, G.gold);
  const t = new Tower(pad, kind, G.B.pads.indexOf(pad)); t.spent = t.lastPaid = c; G.towers.push(t); UI.ping(pad.x, pad.y, pad.z, byPlayer); UI.log(def.name + ' built · ' + c + ' gold'); return t;
}
function upgradeTower(t, byPlayer) {
  if (!t || t.lvl >= 2 || t.state !== 'active' || G.phase !== 'play') return false; const c = priceOf(t.def, t.lvl + 1); if (G.gold < c) return false;
  G.gold -= c; UI.goldShown = Math.min(UI.goldShown, G.gold); t.upgrade(); t.spent += c; t.lastPaid = c; UI.ping(t.x, t.y, t.z, byPlayer); UI.log(t.def.name + ' upgraded to level ' + (t.lvl + 1) + ' · ' + c + ' gold'); return true;
}
const RIPPLE = { amp: 2.4, speed: 18, dur: .4, reach: 9, blast: .5, boss: 1.5, build: .25 }, RIP = [];
let _ripOn = false;
function addRipple(x, z, k = 1, h = 1) { RIP.push({ x, z, t: 0, k, h }); }
function tileAt(x, z) {
  const B = G.B; if (!B.tileGrid) { B.tileGrid = new Array(NCH * NCH).fill(null); for (const p of B.pieces) if (p.kind === 'chunk') B.tileGrid[clamp(Math.floor((p.cz + BH) / CHUNK), 0, NCH - 1) * NCH + clamp(Math.floor((p.cx + BH) / CHUNK), 0, NCH - 1)] = p; }
  return B.tileGrid[clamp(Math.floor((z + BH) / CHUNK), 0, NCH - 1) * NCH + clamp(Math.floor((x + BH) / CHUNK), 0, NCH - 1)];
}
function liftAt(x, z) { if (!_ripOn) return 0; const p = tileAt(x, z); return p && p.lift || 0; }
function updateRipples(dt) {
  if (!RIP.length && !_ripOn) return;
  const B = G.B, { amp, speed, dur, reach } = RIPPLE;
  for (let i = RIP.length - 1; i >= 0; i--) { RIP[i].t += dt; if (RIP[i].t > reach * RIP[i].k / speed + dur) swapRemove(RIP, i); }
  for (const p of B.pieces) {
    if (p.kind !== 'chunk') continue;
    let h = 0;
    for (const r of RIP) { const d = Math.hypot(p.cx - r.x, p.cz - r.z), u = r.t - d / speed, R = reach * r.k; if (d < R && u > 0 && u < dur) h += amp * r.k * r.h * (1 - d / R) * Math.sin(2 * PI * u / dur); }
    p.lift = h; p.mesh.position.y = p.cy + h;
  }
  for (const t of G.towers) {
    if (!t.tile) t.tile = tileAt(t.x, t.z);
    const dy = t.tile.lift - (t.lift || 0); t.lift = t.tile.lift; t.y += dy; t.group.position.y = t.y; t.em.y += dy;
    if (t.flame) t.flame.y += dy; if (t.flame2) t.flame2.y += dy;
  }
  for (const p of B.pads) { if (!p.tile) p.tile = tileAt(p.x, p.z); p.lift = p.tile.lift; }
  _ripOn = RIP.length > 0;
}
function clearRipples() { RIP.length = 0; updateRipples(0); }
const TRACE = { gap: .6, size: 1.4, waves: 3, delay: .5, travel: 2, trail: 3, col: [.4, 3, .7] }, TR = { mesh: null, t: -1, s0: 0, s1: 0 }, TR_CAP = 512;
const _trm = new THREE.Matrix4(), _trv = new THREE.Vector3(), _trq = new THREE.Quaternion(), _trs = new THREE.Vector3(1, 1, 1), _tru = new THREE.Vector3(0, 1, 0), _trc = new THREE.Color(), _trp = { x: 0, y: 0, z: 0, tx: 0, tz: 0 };
function traceMesh() {
  if (TR.mesh) return TR.mesh;
  const k = TRACE.size, w = .28 * k, t = .12 * k, l = .2 * k, pts = [[0, l], [-w, l - w], [-w, l - w - t], [0, l - t], [w, l - w - t], [w, l - w]], P = [];
  for (const [a, b, c] of [[0, 1, 2], [0, 2, 3], [0, 3, 4], [0, 4, 5]]) for (const k of [a, b, c]) P.push(pts[k][0], 0, pts[k][1]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  const m = TR.mesh = new THREE.InstancedMesh(g, mat, TR_CAP); m.frustumCulled = false; m.renderOrder = 3; m.count = 0;
  for (let i = 0; i < TR_CAP; i++) m.setColorAt(i, _trc.setRGB(0, 0, 0));
  R.scene.add(m); return m;
}
function startTrace() {
  const B = G.B; if (!B) return; traceMesh();
  TR.s0 = B.cave.s + 1.7; TR.s1 = (B.n - 1) * PATH_STEP - .5; TR.t = 0;
}
function stopTrace() { TR.t = -1; if (TR.mesh) TR.mesh.count = 0; }
function updateTrace(dt) {
  if (TR.t < 0) return;
  const m = TR.mesh, B = G.B, { gap, waves, delay, travel, trail, col } = TRACE, span = TR.s1 - TR.s0, v = span / travel;
  TR.t += dt; let k = 0;
  for (let i = 0; i * gap <= span && k < TR_CAP; i++) {
    let b = 0;
    for (let w = 0; w < waves; w++) { const d = (TR.t - w * delay) * v - i * gap; if (d >= 0 && d < trail) b = Math.max(b, 1 - d / trail); }
    if (b <= 0) continue;
    const p = pathAt(B, TR.s0 + i * gap, _trp);
    _trm.compose(_trv.set(p.x, p.y + .08 + liftAt(p.x, p.z), p.z), _trq.setFromAxisAngle(_tru, Math.atan2(p.tx, p.tz)), _trs);
    m.setMatrixAt(k, _trm); m.setColorAt(k, _trc.setRGB(col[0] * b, col[1] * b, col[2] * b)); k++;
  }
  m.count = k; m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true;
  if (TR.t > (waves - 1) * delay + travel + trail / v) stopTrace();
}
const SELL_BACK = .25;
// work not yet started (placed while paused) is refunded in full
function sellValue(t) { const last = t.lastPaid, rate = perk('charter') ? .4 : SELL_BACK; return t.state !== 'active' && t.bt === 0 ? Math.round((t.spent - last) * rate + last) : Math.round(t.spent * rate); }
function sellTower(t) {
  if (!t || !t.alive || G.phase !== 'play') return false; const refund = sellValue(t);
  G.gold += refund; UI.log(t.def.name + ' sold · +' + refund + ' gold'); t.sell(); const i = G.towers.indexOf(t); if (i >= 0) G.towers.splice(i, 1); return true;
}
function autoSell(t, i) {
  const refund = sellValue(t); t.sell(); G.towers.splice(i, 1);
  dropCoins(t.x, t.y + 1.6, t.z, refund, Math.min(8, 2 + Math.round(refund / 60)));
}

const AI = { think: .15, wait: 0, last: '' };
function aiThink(dt) {
  if (G.phase !== 'play' || UI.playerActive()) return;
  AI.think -= dt; if (AI.think > 0) return; AI.think = .5;
  if (G.scroll) {
    const k = G.scroll, n = G.mons.length; let boss = null; for (const m of G.mons) if (m.def.boss && !m.dead) boss = m;
    const go = k === 'rekindle' ? G.lives <= G.maxLives - 5 : k === 'bounty' ? G.spawning && G.waveT < 3 && G.queue.length > 8 : (boss && boss.prog > .45) || n > 22 || G.lives < G.maxLives * .5;
    if (go) useScroll();
  }
  const B = G.B, towers = G.towers.filter(t => t.alive), empty = B.pads.filter(p => !p.tower), N = towers.length;
  const cnt = { archer: 0, bombard: 0, spire: 0, guard: 0, flame: 0, ice: 0, ballista: 0 }; for (const t of towers) cnt[t.kind]++;
  const ideal = { archer: .28, bombard: .16, spire: .15, guard: .15, flame: .09, ice: .08, ballista: .09 };
  const lt = G.leakTypes; let air = 0, armor = 0, swarm = 0; for (const ty in lt) { const c = MON[ty].cat; if (c === 'air') air += lt[ty]; else if (c === 'armor') armor += lt[ty]; else if (c === 'swarm') swarm += lt[ty]; }
  const gatePress = sat(G.leaks / 8);
  const opts = [];
  for (const kind of TOWER_KINDS) {
    if (!G.unlocked.has(kind)) continue;
    const def = TOWER[kind];
    let need = ideal[kind] * (N + 1.6) - cnt[kind] + .35;
    if (kind === 'archer') need += air * .2 + (N === 0 ? 1 : 0); if (kind === 'spire') need += air * .12 + armor * .1; if (kind === 'bombard') need += armor * .08 + swarm * .06 + (N >= 2 && cnt.bombard === 0 ? .5 : 0); if (kind === 'guard') need += swarm * .04 + (N >= 1 && cnt.guard === 0 ? .9 : 0); if (kind === 'flame') need += swarm * .07 + (N >= 3 && cnt.flame === 0 ? .6 : 0); if (kind === 'ice') need += air * .05 + gatePress * .4 + (N >= 4 && cnt.ice === 0 ? .5 : 0); if (kind === 'ballista') need += armor * .1 + (N >= 4 && cnt.ballista === 0 ? .5 : 0);
    if (need <= 0) continue;
    for (const pad of empty) {
      const cov = padCoverage(pad, def.range[0]) / (def.range[0] * 2);
      let sc = need * (.55 + cov * .5);
      const rel = pad.s / B.L;
      if (N < 2) sc *= 1 - Math.abs(rel - .42) * .9;
      sc *= 1 + gatePress * (rel - .5) * .8;
      let syn = 0;
      for (const t of towers) { const d = Math.hypot(t.x - pad.x, t.z - pad.z); if (kind === 'guard' && t.kind !== 'guard' && d < t.range + 1.5) syn += .16; if (kind !== 'guard' && t.kind === 'guard' && d < def.range[0] + 1) syn += kind === 'flame' ? .35 : .2; if (t.kind === kind && d < 6) syn -= .12; if (kind === 'ice' && t.kind !== 'ice' && t.kind !== 'guard' && d < 6) syn += .08; }
      if (kind === 'guard') { sc *= .8 + .5 * rel; for (const t of towers) if (t.kind === 'guard' && Math.abs(t.pad.s - pad.s) < 9) syn -= .5; }
      sc *= 1 + syn;
      opts.push({ sc, cost: priceOf(def, 0), act: 'build', kind, pad });
    }
  }
  for (const t of towers) {
    if (t.state !== 'active' || t.lvl >= 2) continue;
    const c = priceOf(t.def, t.lvl + 1), use = sat(t.recent / 60);
    let sc = (.5 + use * .9 + (t.lvl === 0 ? .12 : 0)) * (N >= 4 ? 1.25 : .7) * (empty.length === 0 ? 1.6 : 1) * (110 / c);
    if (t.kind === 'archer') sc *= 1 + air * .06; if (t.kind === 'spire' || t.kind === 'ballista') sc *= 1 + armor * .05;
    opts.push({ sc, cost: c, act: 'up', t });
  }
  if (!opts.length) return;
  opts.sort((a, b) => b.sc - a.sc);
  let pick = opts[0];
  if (pick.cost > G.gold) {
    AI.wait += .5;
    const aff = opts.find(o => o.cost <= G.gold && o.sc > pick.sc * (AI.wait > 9 ? .45 : .8));
    if (!aff) return; pick = aff;
  }
  AI.wait = 0;
  if (pick.act === 'build') buildTower(pick.pad, pick.kind, false); else upgradeTower(pick.t, false);
  AI.think = N < 3 ? .12 : .8;
}

function setPhase(p) {
  G.phase = p; G.phaseT = 0;
  if (p === 'clear' || p === 'defeat') { G.boost = null; G.bountyT = 0; }
  if (p === 'clear') { G.advance = true; UI.banner('The pass holds', 3.2, false); UI.log('The pass holds', 'wave'); UI.closeMenu(); G.towers.sort((a, b) => a.pad.s - b.pad.s); const n = G.towers.length; for (let i = 0; i < n; i++) G.towers[i].sellAt = .5 + i * Math.min(.18, 1.4 / n); }
  if (p === 'defeat') { UI.banner('The beacon is out', 4.2, true); UI.log('The beacon is out', 'leak'); UI.closeMenu(); sfx('beaconOut', G.B.beacon.x, G.B.beacon.z, 1.2); fxEmbers(G.B.beacon.x, G.B.beacon.y, G.B.beacon.z, 60, .8); for (let i = 0; i < 14; i++) fxSmoke(G.B.beacon.x + rr(-.4, .4), G.B.beacon.y + rr(0, 1), G.B.beacon.z + rr(-.4, .4), rr(-.3, .3), rr(.8, 2), rr(-.3, .3), rr(2, 4), 1, 2, .2, .2, .22, .6, { drag: .5, rise: .2 }); }
  if (p === 'crumble') startCrumble();
  if (p === 'rise') startRise();
  if (p === 'shop') startShop();
  if (p === 'shopOut') leaveShop();
}
function startCrumble() {
  const B = G.B; clearRipples(); stopTrace();
  for (const m of G.mons) if (!m.dead) { shatter(e => rigMonster(e), m, [0, 1, 0], { spread: 1.2, life: 1 }); removeMonster(m); }
  for (const f of G.men) if (!f.dead) { f.weapon = KIT.item.blade; shatter(e => rigHuman(KIT.foot, SPEC.foot, e), f, [0, 1, 0], { spread: 1, life: 1 }); f.dead = f.gone = true; f.alive = false; if (f.flame) removeFlame(f.flame); }
  G.mons.length = 0; G.men.length = 0; G.arrows.length = 0; G.spears.length = 0; G.shells.length = 0; G.stuck.length = 0;
  for (const t of G.towers) {
    t.em.alive = false; LT.emitters[t.idx] = null; removeFlame(t.flame); removeFlame(t.flame2); t.flame = t.flame2 = null; t.archers.length = 0; t.alive = false; t.state = 'gone';
    let best = null, bd = 1e9; for (const p of B.pieces) if (p.kind === 'chunk') { const d = dist2(p.cx, p.cz, t.x, t.z); if (d < bd) { bd = d; best = p; } }
    if (best) best.mesh.attach(t.group);
  }
  for (const f of B.flames) removeFlame(f); B.flames.length = 0;
  for (const p of B.pieces) { p.t = 0; p.delay = .25 + rnd() * .9 + sat((36 - (p.cx + p.cz)) / 72) * 1.3 + (p.kind !== 'chunk' ? .2 : 0); p.vy = 0; }
  FX.groundAt = () => -500; clearFX(); setBoardCasting(B, true);
  sfx('crumble', 0, 0, 1.3); FX.shake = 1.2;
}
function startRise() {
  if (G.B) { for (const t of G.towers) { t.clearModel(false); } G.towers.length = 0; clearDebris(); disposeBoard(G.B); }
  for (let i = 0; i < LT.emitters.length; i++) LT.emitters[i] = null;
  const B = G.B = buildBoard(G.boardSeed++, G.boardIndex++);
  R.scene.add(B.group); activateBoard(B, false);
  setBoardCasting(B, true);
  for (const p of B.pieces) { p.t = 0; p.delay = sat((p.cx + p.cz + 36) / 72) * 1.7 + rnd() * .25 + (p.kind === 'chunk' ? 0 : 2.0 + rnd() * .3); p.mesh.visible = false; }
  sfx('rise', 0, 0, 1.2); UI.banner(B.bio.name, 3.6, false);
}
function activateBoard(B, lit) {
  B.flames = [];
  const b = B.beacon;
  B.beaconFlame = addFlame({ x: b.x, y: b.y - .12, z: b.z, size: 2.3, layers: 3, embers: 2.6, glow: 1.1, smoke: 5, on: lit ? 1 : 0 }); B.flames.push(B.beaconFlame);
  for (const f of B.fires) B.flames.push(addFlame(Object.assign({ x: f.x, y: f.y, z: f.z, size: f.size, embers: .5, glow: .8, on: lit ? 1 : 0 }, f.fx)));
  LT.beaconPos = b; LT.beaconOn = lit ? 1 : 0; LT.beaconLevel = 1; LT.envSrc = B.env.slice(0, LT.env.length); LT.envK = lit ? 1 : 0; setBiomeLook(B, lit);
  FX.groundAt = B.heightAt;
  G.padCov = null;
}
function beginBattle(first) {
  G.lives = G.maxLives + (G.boost === 'ward' ? 5 : 0); G.gold = (G.carry ? G.gold : 0) + 300 + 80 * G.level; G.carry = false; G.bountyMul = (1 + .18 * G.level) * (G.boost === 'lucky' ? 1.5 : 1); G.dmgMul = 1.55 + .2 * G.level; G.press = lerp(G.press, 1, .5); UI.goldShown = G.gold; G.k = 0; G.leaks = 0; G.leakTypes = {}; G.spawning = false; G.bossWave = false; G.nextIn = first ? .9 : 1.6; G.queue = []; AI.think = .15; AI.wait = 0;
  G.phase = 'play'; G.phaseT = 0; G.paused = true;
  startTrace();
}
function fallStep(pieces, t) {
  let done = true;
  for (const p of pieces) {
    const u = t - p.delay;
    if (u < 0) { p.mesh.position.set(p.cx + rr(-.03, .03) * sat(t * 2), p.cy, p.cz + rr(-.03, .03) * sat(t * 2)); done = false; continue; }
    const y = p.cy - 9 * u * u - u * 1.2; p.mesh.position.set(p.cx, y, p.cz); p.mesh.rotation.set(p.spin.x * u * .5, p.spin.y * u * .25, p.spin.z * u * .5);
    if (!p.dusted) { p.dusted = true; fxDust(p.cx, 0, p.cz, 5, 2.2, { speed: 2.5, life: 1.4 }); FX.shake = Math.min(1, FX.shake + .12); }
    if (y > -60) done = false; else p.mesh.visible = false;
  }
  return done;
}
function riseStep(pieces, t) {
  let done = true;
  for (const p of pieces) {
    const u = (t - p.delay) / (p.kind === 'chunk' ? 1.15 : .8);
    if (u < 0) { done = false; continue; }
    p.mesh.visible = true;
    if (u >= 1) { p.mesh.position.set(p.cx, p.cy, p.cz); p.mesh.rotation.set(0, 0, 0); if (!p.set) { p.set = true; if (p.kind !== 'chunk') { fxDust(p.cx, p.cy + .2, p.cz, 12, 2.2, { speed: 3 }); FX.shake = Math.min(1, FX.shake + .3); sfx('hammer', p.cx, p.cz, 1, .1); } } continue; }
    done = false; const e = easeOut(u), k = 1 - e;
    if (p.kind === 'chunk') { p.mesh.position.set(p.cx, p.cy - 30 * k, p.cz); p.mesh.rotation.set(p.spin.x * k * .7, p.spin.y * k * .5, p.spin.z * k * .7); }
    else { const d = 1 - u * u; p.mesh.position.set(p.cx, p.cy + 16 * d, p.cz); p.mesh.rotation.set(0, 0, 0); }
  }
  return done;
}
function updatePhase(dt) {
  G.phaseT += dt; const B = G.B, t = G.phaseT;
  updateBiomeLook(dt); const inShop = G.phase === 'shop' || G.phase === 'shopOut'; LT.envK = damp(LT.envK, G.phase === 'crumble' || inShop ? 0 : (G.phase === 'rise' && t < 2.4 ? 0 : 1), 2, dt); LT.beaconMul = damp(LT.beaconMul, B.bio.beacon || 1, 2, dt);
  const want = G.phase === 'defeat' || inShop ? 0 : (G.phase === 'rise' ? (t > B.igniteAt ? 1 : 0) : 1);
  LT.beaconOn = damp(LT.beaconOn, want, want ? 3 : 1.6, dt);
  LT.beaconLevel = damp(LT.beaconLevel, Math.min(1, G.lives / G.maxLives), 3, dt);
  if (B.beaconFlame) { const f = B.beaconFlame, lv = LT.beaconLevel; f.on = LT.beaconOn; f.size = 2.35 * (.42 + .58 * lv) * (1 - .32 * LT.beaconGutter); f.embers = 1 + 2 * lv + 6 * LT.beaconGutter; }
  for (let i = 1; i < B.flames.length; i++) B.flames[i].on = LT.beaconOn;
  if (G.phase === 'clear') { for (let i = G.towers.length - 1; i >= 0; i--) if (t >= G.towers[i].sellAt) autoSell(G.towers[i], i); if (t > 2.6) setPhase('crumble'); }
  else if (G.phase === 'defeat') {
    for (const tw of G.towers) { tw.em.on = damp(tw.em.on, 0, 1.5 + tw.idx * .15, dt); if (tw.flame) tw.flame.on = tw.em.on; if (tw.flame2) tw.flame2.on = tw.em.on; }
    if (t > 4.4) { G.level = 0; G.press = Math.max(.8, G.press * .85); G.run++; resetRun(); setPhase('crumble'); }
  } else if (G.phase === 'crumble') {
    const done = fallStep(B.pieces, t);
    if (done || t > 5.2) { if (G.advance) { G.level++; G.advance = false; G.carry = true; setPhase('shop'); } else setPhase('rise'); }
  } else if (G.phase === 'shop') {
    const S = G.shop;
    if (riseStep(S.pieces, t) && !S.igniteAt) S.igniteAt = t + .3;
    if (S.igniteAt && t > S.igniteAt && !S.lit) { S.lit = true; sfx('ignite', 0, 0, 1, .4); lightFlash(0, 2, 0, 0xffa050, 900, .5, 22); S.merchant.cast = 1; }
    if (S.lit && t > S.igniteAt + .8) S.ready = true;
    if (S.ready && !UI.playerActive()) {
      S.aiT += dt;
      if (S.aiT > 2.5 && !S.aiBp) { S.aiBp = true; const k = aiPickBlueprint(); if (k && G.gold - blueprintPrice() >= 150) buyBlueprint(k); }
      if (S.aiT > 3 && !S.aiDone) { S.aiDone = true; if (S.bought < 0 && S.sel < 0) S.sel = aiPickCard(S); }
      if (S.aiT > 4.2 && S.sel >= 0 && S.bought < 0) buyCard(S.sel);
      S.auto -= dt; if (S.auto <= 0) continueShop();
    }
  } else if (G.phase === 'shopOut') {
    if (fallStep(G.shop.pieces, t) || t > 4) { disposeShop(); setPhase('rise'); }
  } else if (G.phase === 'rise') {
    const done = riseStep(B.pieces, t);
    if (done && !B.igniteAt) { B.igniteAt = t + .25; }
    if (B.igniteAt && t > B.igniteAt && !B.lit) { B.lit = true; sfx('ignite', B.beacon.x, B.beacon.z, 1.3, 1); lightFlash(B.beacon.x, B.beacon.y + 1, B.beacon.z, 0xffa050, 2600, .7, 60); fxEmbers(B.beacon.x, B.beacon.y, B.beacon.z, 50, .6); FX.shake = .5; }
    if (B.lit && t > B.igniteAt + .7) { setBoardCasting(B, false); beginBattle(false); }
  }
}
