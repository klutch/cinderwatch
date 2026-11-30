
const SHOP = { R: 8.4, ry: PI / 4, wedges: 10, auto: 10, view: [16.8, 20.8], camY: -3.2, cardW: 2.2, cardH: 2.9, cardK: 1.6, cardGap: 3.9, cardY: 2.15, cardZ: 6.7, hills: 1.4, rough: .3 };
const _shv = { x: 0, z: 0 };

// gem: lasts until the run is lost; bottle: next level only; scroll: one use in battle
const ITEMS = {
  gem: [
    { key: 'steel', name: 'Steel arrowheads', icon: 'archer', base: 180, desc: ['Archers do 20% more', 'damage.'] },
    { key: 'powder', name: 'Black powder', icon: 'bombard', base: 180, desc: ['Bombard blasts are', '25% wider.'] },
    { key: 'coils', name: 'Copper coils', icon: 'spire', base: 180, desc: ['Storm spire lightning', 'jumps once more.'] },
    { key: 'drill', name: 'Drill sergeant', icon: 'guard', base: 160, desc: ['Footmen have 30%', 'more health.'] },
    { key: 'oil', name: 'Lamp oil', icon: 'flamer', base: 170, desc: ['Flame thrower burns', 'do 50% more damage.'] },
    { key: 'frostbite', name: 'Frostbite', icon: 'ice', base: 170, desc: ['Ice towers slow', '10% more.'] },
    { key: 'barbs', name: 'Barbed bolts', icon: 'ballista', base: 190, desc: ['Ballista bolts pierce', 'one more monster.'] },
    { key: 'stones', name: 'Beacon stones', icon: 'flame', base: 200, desc: ['The beacon holds', '5 more lives.'] },
    { key: 'charter', name: 'Trade charter', icon: 'sell', base: 150, desc: ['Towers sell back', 'for 40%.'] },
    { key: 'guild', name: 'Builders guild', icon: 'upgrade', base: 220, desc: ['Towers and upgrades', 'cost 10% less.'] },
    { key: 'lender', name: 'Moneylender', icon: 'coin', base: 200, desc: ['After each wave, earn', '5% of your gold.'] },
  ],
  bottle: [
    { key: 'fury', name: 'Oil of fury', icon: 'potion', base: 120, desc: ['All towers act 25%', 'faster.'] },
    { key: 'lucky', name: 'Lucky coin', icon: 'coin', base: 110, desc: ['Monsters drop 50%', 'more gold.'] },
    { key: 'timber', name: 'Timber wagon', icon: 'potion', base: 120, desc: ['Towers and upgrades', 'cost 30% less.'] },
    { key: 'tar', name: 'Tar pots', icon: 'potion', base: 100, desc: ['Monsters walk 15%', 'slower.'] },
    { key: 'ward', name: 'Beacon ward', icon: 'potion', base: 90, desc: ['Start with 5', 'extra lives.'] },
  ],
  scroll: [
    { key: 'firestorm', name: 'Firestorm', icon: 'scroll', base: 90, desc: ['Sets every monster', 'on fire.'] },
    { key: 'nova', name: 'Frost nova', icon: 'scroll', base: 90, desc: ['Freezes every monster', 'for 4 seconds.'] },
    { key: 'meteor', name: 'Meteor', icon: 'scroll', base: 100, desc: ['A huge blast on the', 'leading monsters.'] },
    { key: 'rekindle', name: 'Rekindle', icon: 'scroll', base: 80, desc: ['Gives back 5 lives.'] },
    { key: 'bounty', name: 'Bounty', icon: 'scroll', base: 80, desc: ['Double gold for', '20 seconds.'] },
  ],
};
for (const type in ITEMS) for (const it of ITEMS[type]) it.type = type;
const ITEM_KINDS = ['gem', 'bottle', 'scroll'];
const ITEM_NOTE = { gem: 'Lasts until you lose', bottle: 'Next level only', scroll: 'Use once in battle' };
const ITEM_LABEL = { gem: 'Lasting', bottle: 'Next level', scroll: 'One use' };
const ITEM_COL = { gem: 0x3f78c0, bottle: 0x3f9a58, scroll: 0xc08a36 };
const SLOT_GLOW = [[1.6, .4, .3], [1.5, 1.2, .7], [.5, .9, 1.7]];
const BASIC_TOWERS = ['archer', 'bombard', 'guard'];
const BLUEPRINT_PRICE = [300, 500, 800, 1200];
Object.assign(G, { perks: new Set(), boost: null, scroll: null, bountyT: 0, unlocked: new Set(BASIC_TOWERS) });
function blueprintPrice() { return BLUEPRINT_PRICE[Math.min(BLUEPRINT_PRICE.length - 1, G.unlocked.size - BASIC_TOWERS.length)]; }
function perk(k) { return G.perks.has(k); }
function itemByKey(k) { for (const type in ITEMS) for (const it of ITEMS[type]) if (it.key === k) return it; return null; }
function itemPrice(it) { return Math.round(it.base * (1 + .3 * Math.max(0, G.level - 1)) / 5) * 5; }
function resetRun() { G.unlocked.clear(); for (const k of BASIC_TOWERS) G.unlocked.add(k); G.perks.clear(); G.maxLives = 20; G.boost = null; G.scroll = null; G.bountyT = 0; }
function shopW(lx, lz) { const c = Math.cos(SHOP.ry), s = Math.sin(SHOP.ry); _shv.x = lx * c + lz * s; _shv.z = -lx * s + lz * c; return _shv; }

function buildShop(bio, seed) {
  applyBiomePalette(bio);
  const rng = makeRng(seed * 7919 + 3); soupRng = makeRng(seed * 131 + 9);
  const sd = seed % 997, RAD = SHOP.R, NW = SHOP.wedges, SEG = 8, NA = NW * SEG, NR = 12;
  const shop = { group: new THREE.Group(), pieces: [], flames: [], lights: [], slots: [], bio, t: 0, lit: false, ready: false, leaving: false, auto: SHOP.auto, igniteAt: 0, k: 0 };
  const edge = a => RAD * (1 + SHOP.rough * (vnoise(Math.cos(a) * 1.6 + 3, Math.sin(a) * 1.6, sd) - .5) + .1 * (vnoise(Math.cos(a) * 5 + 1, Math.sin(a) * 5, sd + 2) - .5));
  const hTop = (x, z) => { const r = Math.hypot(x, z); return (fbm(x * .35 + sd, z * .35, sd, 2) - .5) * .3 * smooth(1.6, 3.4, r) + (fbm(x * .2 + sd, z * .2 + 5, sd + 1, 3) - .35) * SHOP.hills * smooth(3.2, 6.5, r) - .5 * Math.pow(smooth(5, RAD * 1.1, r), 2); };
  const strata = bio.strata.map(h => C(h));
  const topCol = (x, z) => { const n = fbm(x * .5 + 7, z * .5, sd + 3, 2), r = Math.hypot(x, z); let c = mixC(COL.grassD, COL.grass, n); c = mixC(c, COL.moss, smooth(.55, .8, fbm(x * .9, z * .9 + 4, sd + 5, 2)) * .6); return mixC(c, COL.earth, smooth(.9, .3, r / RAD) * .55 + smooth(.8, 1, r / RAD) * .5); };

  const chunks = [];
  for (let wi = 0; wi < NW; wi++) {
    const S = new Soup();
    for (let j = wi * SEG; j < (wi + 1) * SEG; j++) {
      const a0 = j / NA * TAU, a1 = (j + 1) / NA * TAU, e0 = edge(a0), e1 = edge(a1);
      const P = (r, a, e) => { const x = Math.cos(a) * e * r, z = Math.sin(a) * e * r; return [x, hTop(x, z), z]; };
      for (let i = 0; i < NR; i++) {
        const r0 = i / NR, r1 = (i + 1) / NR, A = P(r0, a1, e1), B = P(r1, a1, e1), Cc = P(r1, a0, e0), D = P(r0, a0, e0), mx = (B[0] + D[0]) / 2, mz = (B[2] + D[2]) / 2, c = topCol(mx, mz);
        S.tri(A, B, Cc, c, L_DIRT, .95); if (i) S.tri(A, Cc, D, c, L_DIRT, .95);
      }
      const ring = (k, a, e) => { const u = k / 5, rr2 = e * (1 - Math.pow(u, 1.25) * .97) * (1 + .2 * (vnoise(a * 3 + k, k * 2.3, sd + 9) - .5)), y = k === 0 ? hTop(Math.cos(a) * e, Math.sin(a) * e) : -.25 - u * 5.5 * (1 + .45 * (vnoise(a * 2.2, k, sd + 11) - .5)); return [Math.cos(a) * rr2, y, Math.sin(a) * rr2]; };
      for (let k = 0; k < 5; k++) { const A = ring(k, a0, e0), B = ring(k, a1, e1), Cc = ring(k + 1, a1, e1), D = ring(k + 1, a0, e0), c = mulC(strata[(k * 3 + j) % strata.length], .85 + .25 * rng()); S.tri(A, B, Cc, c, L_ROCK, .9); S.tri(A, Cc, D, c, L_ROCK, .9); }
    }
    const am = (wi + .5) / NW * TAU;
    chunks.push({ soup: S, cx: Math.cos(am) * RAD * .5, cz: Math.sin(am) * RAD * .5 });
  }
  const chunkAt = (x, z) => chunks[Math.floor(((Math.atan2(z, x) / TAU) % 1 + 1) % 1 * NW) % NW].soup;
  const yAt = (lx, lz) => { const p = shopW(lx, lz); return hTop(p.x, p.z); };

  const structs = [];
  const struct = (lx, lz, fn, kind) => { const T = new Soup(); const out = fn(T); const W = new Soup(), p = shopW(lx, lz), y = hTop(p.x, p.z); W.merge(T, { p: [p.x, y, p.z], ry: SHOP.ry, ao: [0, .7, .72] }); structs.push({ soup: W, cx: p.x, cy: y, cz: p.z, kind: kind || 'struct' }); return { out, x: p.x, y, z: p.z }; };
  const toWorld = (o, lx, ly, lz) => { const c = Math.cos(SHOP.ry), s = Math.sin(SHOP.ry); return [o.x + lx * c + lz * s, o.y + ly, o.z - lx * s + lz * c]; };

  const cA = mixC(COL.clothR, C(0xb03a2a), .5), cB = C(0xe8dcc0);
  const stall = struct(0, -.4, T => {
    PROP.stall(T, rng, 2.6, 1.1, cA, cB); T.box(.8, .22, .45, 0, .11, -.1, COL.woodD, { l: L_WOOD });
    const glass = [C(0x60e080), C(0xe05050), C(0x60a0ff), C(0xf0c040)];
    for (let i = 0; i < 6; i++) { const x = -1.05 + i * .42, g = glass[i % 4]; T.cyl(.06, .2, x, 1.65, -.45, g, { n: 6, emis: .35, jit: 0 }); T.cyl(.025, .07, x, 1.79, -.45, COL.woodL, { n: 4 }); }
    T.box(.5, .3, .3, -.75, 1.68, -.45, COL.woodD, { l: L_WOOD });
    for (const [x, kind] of [[-.75, 0], [0, 1], [.75, 2]]) {
      T.box(.38, .02, .3, x, .99, .45, kind === 1 ? COL.clothB : COL.clothR, { l: L_CLOTH, jit: 0 });
      if (kind === 0) { T.cyl(.08, .2, x, 1.11, .45, C(0xe05050), { n: 6, emis: .5, jit: 0 }); T.cyl(.03, .06, x, 1.24, .45, COL.woodL, { n: 4 }); }
      if (kind === 1) { T.cyl(.06, .3, x, 1.06, .45, C(0xe8dcc0), { n: 6, r: [0, 0, HPI], l: L_CLOTH }); T.box(.04, .13, .02, x, 1.06, .45, COL.clothR, { jit: 0 }); }
      if (kind === 2) T.add(gOct(), { s: [.08, .14, .08], p: [x, 1.14, .45], c: COL.crystal, emis: .6, jit: 0 });
    }
  }, 'stall');
  for (const [x, k] of [[-.75, 0], [0, 1], [.75, 2]]) { const p = toWorld(stall, x, 1.16, .45 - 1.0 * 0); shop.slots.push({ x: p[0], y: p[1], z: p[2], kind: k }); }

  struct(-2.55, -.5, T => {
    PROP.cart(T, rng, false);
    for (let k = 0; k <= 6; k++) { const a = k / 6 * PI, y = .95 + Math.sin(a) * .55, z = Math.cos(a) * .5; T.box(1.5, .05, .3, -.05, y, z, COL.clothT, { l: L_CLOTH, r: [a - HPI, 0, 0], emis: .02 }); }
  });
  struct(2.0, -.7, T => { PROP.crate(T, -.2, 0, 0, .55, rng, .3); PROP.crate(T, -.15, .55, .05, .4, rng, -.2); PROP.barrel(T, .45, 0, -.25, 1, rng); PROP.sack(T, .35, 0, .35, 1, rng); PROP.sack(T, .65, 0, .1, .85, rng); });
  struct(-2.0, 1.25, T => { PROP.barrel(T, 0, 0, 0, .9, rng); PROP.sack(T, .45, 0, .1, .9, rng); PROP.crate(T, -.1, .48, 0, .3, rng, .5); });
  struct(2.4, .55, T => PROP.rack(T, 0, 0, 0, rng));
  const lampL = struct(-1.6, .35, T => PROP.lantern(T, 0, 0, 0, 2.0)), lampR = struct(1.55, .35, T => PROP.lantern(T, 0, 0, 0, 2.0));
  const fire = struct(.9, 1.7, T => { const f = PROP.campfire(T, 0, 0, 0, rng); T.seg([-.9, .14, -.35], [-.55, .14, .45], .13, .12, COL.bark, { l: L_WOOD, n: 6 }); return f; });
  struct(-1.2, 2.3, T => PROP.signpost(T, rng));

  const trees = bio.trees.map(t => t[0]);
  for (let i = 0; i < 3; i++) {
    const a = -HPI + (i - 1) * .75 + rng.range(-.15, .15), r = 4.2 * rng.range(.72, .82), lx = Math.cos(a) * r, lz = Math.sin(a) * r * .9 - .4, kind = trees[i % trees.length], [, , h0, h1] = bio.trees[i % trees.length];
    struct(lx, lz, T => PROP[kind](T, rng, rng.range(h0, h1) * .85), 'tree');
  }
  for (let i = 0; i < 7; i++) {
    const a = -PI * .1 - i / 6 * PI * .8 + rng.range(-.12, .12), r = RAD * rng.range(.55, .8), kind = trees[i % trees.length], [, , h0, h1] = bio.trees[i % trees.length];
    struct(Math.cos(a) * r, Math.sin(a) * r, T => PROP[kind](T, rng, rng.range(h0, h1) * .9), 'tree');
  }
  for (let k = 0; k < 70; k++) {
    const a = rng() * TAU, r = RAD * rng.range(.62, .95), x = Math.cos(a) * r, z = Math.sin(a) * r, T = new Soup(); T.rock(rng() < .2 ? rng.range(.5, .9) : rng.range(.15, .4), 0, 0, 0, mulC(COL.stone, .8 + .35 * rng()), {});
    chunkAt(x, z).merge(T, { p: [x, hTop(x, z) - .05, z] });
  }
  for (let k = 0; k < 150; k++) {
    const a = rng() * TAU, r = RAD * Math.sqrt(rng.range(.02, .85)), x = Math.cos(a) * r, z = Math.sin(a) * r;
    const lx = x * Math.cos(-SHOP.ry) + z * Math.sin(-SHOP.ry), lz = -x * Math.sin(-SHOP.ry) + z * Math.cos(-SHOP.ry);
    if (lz < .9 && lz > -1.2 && Math.abs(lx) < 3) continue;
    const T = new Soup(); PROP.tuft(T, rng); chunkAt(x, z).merge(T, { p: [x, hTop(x, z), z], ry: rng() * TAU });
  }

  const mk = (soup, cx, cy, cz, kind) => {
    const P = soup.P; for (let i = 0; i < P.length; i += 3) { P[i] -= cx; P[i + 1] -= cy; P[i + 2] -= cz; }
    const mesh = new THREE.Mesh(soup.build(), MAT.world); mesh.castShadow = mesh.receiveShadow = true; mesh.position.set(cx, cy, cz); mesh.visible = false; shop.group.add(mesh);
    const p = { mesh, cx, cy, cz, kind, t: 0, delay: 0, spin: new THREE.Vector3(rr(-1, 1), rr(-1, 1), rr(-1, 1)) }; shop.pieces.push(p); return p;
  };
  chunks.forEach((c, i) => { const p = mk(c.soup, c.cx, 0, c.cz, 'chunk'); p.delay = i * .12 + rnd() * .1; });
  structs.forEach((s, i) => { const p = mk(s.soup, s.cx, s.cy, s.cz, s.kind); p.delay = 1.35 + i * .12; if (s.kind === 'stall') shop.stallP = p; });

  const lampAt = (o, f) => toWorld(o, f[0], f[1], f[2]);
  const fires = [[lampAt(lampL, lampL.out), .26, false], [lampAt(lampR, lampR.out), .26, false], [lampAt(fire, fire.out), .55, true]];
  fires.forEach(([p, size, big], i) => {
    shop.flames.push(addFlame({ x: p[0], y: p[1], z: p[2], size, on: 0, embers: big ? 1.2 : .3, glow: big ? 1 : .7, layers: big ? 2 : 1 }));
    const em = { x: p[0], y: p[1] + (big ? .5 : .1), z: p[2], r: 1, g: .56, b: .26, I: big ? 80 : 45, range: big ? 11 : 7, on: 0, alive: true, seed: rnd() * 50, spot: big, dx: 0, dz: 0, fl: 1, _spot: 0 };
    LT.emitters[i] = em; shop.lights.push(em);
  });
  const mp = toWorld(stall, 0, .22, -.1);
  shop.merchant = { x: mp[0], y: mp[1], z: mp[2], y0: mp[1], yaw: SHOP.ry, scale: 1.1, ph: 0, mv: 0, atk: -1, hood: true, robe: true, tint: [1, .86, .72], cast: 0, flash: 0, flinch: 0 };
  shop.cards = []; shop.selBp = null; shop.hotBp = null; shop.sel = -1; shop.hot = -1; shop.bought = -1; shop.dealT = 0; shop.aiT = 0;
  ITEM_KINDS.forEach((type, i) => {
    const pool = ITEMS[type].filter(it => type !== 'gem' || !perk(it.key)), it = pool[Math.floor(rnd() * pool.length)];
    if (!it) return;
    const p = toWorld(stall, (i - 1) * SHOP.cardGap, SHOP.cardY, SHOP.cardZ), g = new THREE.Group(); g.position.set(p[0], p[1], p[2]); g.rotation.order = 'YXZ'; g.scale.setScalar(.001);
    const m = new THREE.Mesh(cardGeo(C(ITEM_COL[type])), MAT.world); m.rotation.y = PI; g.add(m); shop.group.add(g);
    const idx = shop.cards.length; shop.cards.push({ fn: () => tapCard(idx), item: it, price: itemPrice(it), g, m, y0: p[1], flip: PI, lift: 0, show: 0, gone: 0, faced: false, rect: { x: 0, y: 0, w: 0, h: 0 }, kw: -1, lines: null, k: 1 });
  });
  R.scene.add(shop.group);
  return shop;
}
function cardGeo(band) {
  const S = new Soup(), W = SHOP.cardW, H = SHOP.cardH;
  S.box(W, H, .05, 0, 0, 0, COL.woodD, { l: L_WOOD, jit: 0 });
  S.box(W - .14, H - .14, .01, 0, 0, .03, C(0xd8c8a0), { l: L_PLAIN, emis: .3, jit: 0 }); S.box(W - .14, H * .13, .012, 0, H * .4, .032, band, { l: L_PLAIN, emis: .35, jit: 0 });
  S.box(W - .14, H - .14, .01, 0, 0, -.03, C(0x5a1e1a), { l: L_PLAIN, emis: .25, jit: 0 }); S.box(W * .3, W * .3, .012, 0, 0, -.036, COL.gold, { l: L_METAL, emis: .4, r: [0, 0, PI / 4], jit: 0 });
  return S.build();
}
const _cv = new THREE.Vector3();
function cardRect(c) {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; c.m.updateMatrixWorld(true);
  for (let i = 0; i < 4; i++) {
    _cv.set((i & 1 ? .5 : -.5) * (SHOP.cardW - .14), (i & 2 ? .5 : -.5) * (SHOP.cardH - .14), .04).applyMatrix4(c.m.matrixWorld).project(R.cam);
    const x = (_cv.x * .5 + .5) * R.dw, y = (1 - (_cv.y * .5 + .5)) * R.dh; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
  }
  const r = c.rect; r.x = Math.round(x0); r.y = Math.round(y0); r.w = Math.round(x1 - x0); r.h = Math.round(y1 - y0); return r;
}
function cardOpen(S, i) { const c = S.cards[i]; return c && c.flip < .3 && c.show > .9 && S.bought < 0 && !S.leaving; }
// touch has no hover, so the first tap shows the details
function tapCard(i) {
  const S = G.shop; if (!S || !cardOpen(S, i)) return;
  if (UI.touch && S.sel !== i) { S.sel = i; S.selBp = null; sfx('uiHover', CAM.x, CAM.z, .8); return; }
  if (!buyCard(i)) sfx('uiDeny', CAM.x, CAM.z, .5);
}
function tapBlueprint(kind) {
  const S = G.shop; if (!S || S.leaving || G.unlocked.has(kind)) return;
  if (UI.touch && S.selBp !== kind) { S.selBp = kind; S.sel = -1; sfx('uiHover', CAM.x, CAM.z, .8); return; }
  if (!buyBlueprint(kind)) sfx('uiDeny', CAM.x, CAM.z, .5);
}
function buyBlueprint(kind) {
  const S = G.shop; if (!S || G.phase !== 'shop' || S.leaving || !kind || G.unlocked.has(kind)) return false;
  const p = blueprintPrice(); if (G.gold < p) return false;
  G.gold -= p; UI.goldShown = Math.min(UI.goldShown, G.gold); G.unlocked.add(kind); S.selBp = null;
  sfx('coin', CAM.x, CAM.z, 1); sfx('buildDone', CAM.x, CAM.z, .8); S.merchant.cast = 1; UI.banner(TOWER[kind].name + ' unlocked', 2.4, false); UI.log(TOWER[kind].name + ' blueprint bought · ' + p + ' gold', 'shop');
  return true;
}
function aiPickBlueprint() {
  let air = 0, armor = 0, swarm = 0; for (const ty in G.leakTypes) { const c = MON[ty].cat, n = G.leakTypes[ty]; if (c === 'air') air += n; else if (c === 'armor') armor += n; else if (c === 'swarm') swarm += n; }
  let best = null, bs = 0;
  for (const k of TOWER_KINDS) {
    if (G.unlocked.has(k)) continue;
    const sc = k === 'spire' ? 1.1 + air * 2 : k === 'flame' ? 1 + swarm * 2 : k === 'ballista' ? 1 + armor * 2 : k === 'ice' ? .9 + G.leaks * .1 : 0;
    if (sc > bs) { bs = sc; best = k; }
  }
  return best;
}
function buyCard(i) {
  const S = G.shop; if (!S || G.phase !== 'shop' || !cardOpen(S, i)) return false;
  const c = S.cards[i]; if (G.gold < c.price) return false;
  G.gold -= c.price; UI.goldShown = Math.min(UI.goldShown, G.gold); S.bought = i; S.sel = -1;
  const it = c.item;
  if (it.type === 'gem') { G.perks.add(it.key); if (it.key === 'stones') { G.maxLives += 5; G.lives += 5; } }
  else if (it.type === 'bottle') G.boost = it.key; else G.scroll = it.key;
  sfx('coin', CAM.x, CAM.z, 1); sfx('buildDone', CAM.x, CAM.z, .8); S.merchant.cast = 1; UI.banner(it.name, 2.4, false); UI.log(it.name + ' bought · ' + c.price + ' gold', 'shop');
  return true;
}
function aiPickCard(S) {
  let best = -1, bs = 0;
  S.cards.forEach((c, i) => { if (G.gold < c.price) return; const sc = (c.item.type === 'gem' ? 3 : c.item.type === 'bottle' ? 2 : 1) * (G.gold - c.price >= 120 ? 1 : .4); if (sc > bs) { bs = sc; best = i; } });
  return best;
}
function useScroll() {
  const k = G.scroll; if (!k || G.phase !== 'play') return false;
  let n = 0;
  if (k === 'firestorm') { for (const m of G.mons) if (!m.dead && m.vis && !m.dying) { burnMonster(m, 10 + 5 * G.level, 5, null); fxEmbers(m.x, m.y + m.hitH, m.z, 4, .3); n++; } if (n) { sfx('ignite', CAM.x, CAM.z, 1, 1); FX.shake = Math.min(1, FX.shake + .3); } }
  else if (k === 'nova') { for (const m of G.mons) if (!m.dead && m.vis && !m.dying) { freezeMonster(m, .85, 4); n++; } if (n) { sfx('frost', CAM.x, CAM.z, 1, 1); lightFlash(CAM.x, 6, CAM.z, 0x9fd0ff, 1600, .5, 40); } }
  else if (k === 'meteor') {
    let best = null; for (const m of G.mons) if (!m.dead && m.vis && !m.fly && !m.dying && (!best || m.prog > best.prog)) best = m;
    if (best) { n = 1; explodeAt(best.x, best.y, best.z, 120 + 60 * G.level, 3, null); lightFlash(best.x, best.y + 2, best.z, 0xffa050, 2000, .5, 30); }
  }
  else if (k === 'rekindle') { if (G.lives < G.maxLives) { n = 1; G.lives = Math.min(G.maxLives, G.lives + 5); const b = G.B.beacon; fxEmbers(b.x, b.y, b.z, 40, .6); sfx('ignite', b.x, b.z, 1.2, 1); } }
  else if (k === 'bounty') { n = 1; G.bountyT = 20; sfx('coin', CAM.x, CAM.z, 1); }
  if (!n) return false;
  UI.banner(itemByKey(k).name, 2.2, false); UI.log(itemByKey(k).name + ' used', 'shop'); G.scroll = null; return true;
}

function updateShop(dt) {
  const S = G.shop; if (!S) return;
  S.t += dt; S.k = damp(S.k, S.lit && !S.leaving ? 1 : 0, S.leaving ? 8 : 3, dt);
  for (const f of S.flames) f.on = S.k; for (const e of S.lights) e.on = S.k;
  const sp = S.stallP, m = S.merchant;
  if (sp && sp.mesh.visible) {
    m.y = m.y0 + (sp.mesh.position.y - sp.cy); m.ph += dt * .8; m.yaw = SHOP.ry + Math.sin(S.t * .4) * .25; m.cast = Math.max(0, m.cast - dt * .8);
    rigHuman(KIT.foot, SPEC.foot, m);
  }
  if (S.ready || S.leaving) {
    if (!S.leaving) S.dealT += dt;
    S.cards.forEach((c, i) => {
      const faceUp = !S.leaving && S.dealT > .5 + i * .6 && (S.bought < 0 || S.bought === i);
      const away = S.leaving || (S.bought >= 0 && S.bought !== i && c.flip > 2.8);
      c.show = Math.max(0, Math.min(1, c.show + dt * (away ? -3 : 3)));
      c.flip = damp(c.flip, faceUp ? 0 : PI, 7, dt);
      if (!c.faced && c.flip < HPI) { c.faced = true; sfx('uiClick', CAM.x, CAM.z, .7); }
      if (S.bought === i) c.gone = Math.min(1, c.gone + dt * .8);
      c.lift = damp(c.lift, S.sel === i ? .3 : S.hot === i ? .15 : 0, 10, dt);
      const e = easeOutBack(Math.min(1, c.show)) * (1 - c.gone);
      c.g.scale.setScalar(Math.max(.001, e * SHOP.cardK)); c.g.position.y = c.y0 + c.lift + c.gone * 1.4 + Math.sin(S.t * 1.3 + i) * .05;
      c.g.rotation.set(-CAM.elev, CAM.yaw, 0); c.m.rotation.y = c.flip;
      if (S.sel === i && c.show > .9) FX.add.push(c.g.position.x, c.g.position.y, c.g.position.z, 3.4 * SHOP.cardK, 3.9 * SHOP.cardK, 0, 0, 1, .7, .3, .1, 2, 0, 0, 0);
    });
  }
  if (S.k > .5) for (const s of S.slots) {
    const tw = .6 + .4 * Math.sin(S.t * 3 + s.kind * 2), c = SLOT_GLOW[s.kind];
    FX.add.push(s.x, s.y, s.z, .7, .7, 0, 0, c[0] * .5, c[1] * .5, c[2] * .5, .35 * tw * S.k, 2, 0, 0, 0);
    if (rnd() < dt * 2) fxPart(s.x + rr(-.12, .12), s.y + rr(-.05, .15), s.z + rr(-.12, .12), 0, rr(.1, .3), 0, rr(.4, .8), .05, c[0] * 1.5, c[1] * 1.5, c[2] * 1.5, { drag: 1, wob: 1 });
  }
}

function startShop() {
  G.shop = buildShop(biomeFor(G.boardIndex), G.boardSeed * 3 + 17);
  setBiomeLook({ bio: G.shop.bio, mirrored: false }, false);
  sfx('rise', 0, 0, 1); UI.banner('The merchant\'s camp', 3, false);
}
function leaveShop() {
  const S = G.shop; S.leaving = true; S.ready = false;
  for (const p of S.pieces) { p.t = 0; p.dusted = false; p.delay = (p.kind === 'chunk' ? .35 : 0) + rnd() * .5; }
  for (const f of S.flames) fxEmbers(f.x, f.y, f.z, 8, .2);
  sfx('crumble', 0, 0, .9); FX.shake = Math.min(1.2, FX.shake + .6);
}
function disposeShop() {
  const S = G.shop; if (!S) return;
  for (const f of S.flames) removeFlame(f);
  for (const e of S.lights) { e.alive = false; const i = LT.emitters.indexOf(e); if (i >= 0) LT.emitters[i] = null; }
  S.group.traverse(o => { if (o.geometry) o.geometry.dispose(); }); R.scene.remove(S.group);
  G.shop = null;
}
function continueShop() {
  if (G.phase !== 'shop' || !G.shop || !G.shop.ready) return false;
  setPhase('shopOut'); return true;
}
