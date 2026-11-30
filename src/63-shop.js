
const SHOP = { R: 4.2, ry: PI / 4, wedges: 6, auto: 10, view: [11, 14], camY: -1.4 };
const _shv = { x: 0, z: 0 };
function shopW(lx, lz) { const c = Math.cos(SHOP.ry), s = Math.sin(SHOP.ry); _shv.x = lx * c + lz * s; _shv.z = -lx * s + lz * c; return _shv; }

function buildShop(bio, seed) {
  applyBiomePalette(bio);
  const rng = makeRng(seed * 7919 + 3); soupRng = makeRng(seed * 131 + 9);
  const sd = seed % 997, RAD = SHOP.R, NW = SHOP.wedges, SEG = 8, NA = NW * SEG, NR = 6;
  const shop = { group: new THREE.Group(), pieces: [], flames: [], lights: [], slots: [], bio, t: 0, lit: false, ready: false, leaving: false, auto: SHOP.auto, igniteAt: 0, k: 0 };
  const edge = a => RAD * (1 + .16 * (vnoise(Math.cos(a) * 1.6 + 3, Math.sin(a) * 1.6, sd) - .5));
  const hTop = (x, z) => { const r = Math.hypot(x, z); return (fbm(x * .35 + sd, z * .35, sd, 2) - .5) * .3 * smooth(1.6, 3.4, r) - .3 * Math.pow(smooth(2.6, RAD * 1.1, r), 2); };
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
      const ring = (k, a, e) => { const u = k / 5, rr2 = e * (1 - Math.pow(u, 1.25) * .97) * (1 + .1 * (vnoise(a * 3 + k, k * 2.3, sd + 9) - .5)), y = k === 0 ? hTop(Math.cos(a) * e, Math.sin(a) * e) : -.25 - u * 3.4 * (1 + .25 * (vnoise(a * 2.2, k, sd + 11) - .5)); return [Math.cos(a) * rr2, y, Math.sin(a) * rr2]; };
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
  const stall = struct(0, -1.0, T => {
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
  struct(-1.6, .55, T => { PROP.barrel(T, 0, 0, 0, .9, rng); PROP.sack(T, .45, 0, .1, .9, rng); PROP.crate(T, -.1, .48, 0, .3, rng, .5); });
  struct(2.4, .55, T => PROP.rack(T, 0, 0, 0, rng));
  const lampL = struct(-1.6, -.25, T => PROP.lantern(T, 0, 0, 0, 2.0)), lampR = struct(1.55, -.25, T => PROP.lantern(T, 0, 0, 0, 2.0));
  const fire = struct(.9, 1.7, T => { const f = PROP.campfire(T, 0, 0, 0, rng); T.seg([-.9, .14, -.35], [-.55, .14, .45], .13, .12, COL.bark, { l: L_WOOD, n: 6 }); return f; });
  struct(-1.2, 2.3, T => PROP.signpost(T, rng));

  const trees = bio.trees.map(t => t[0]);
  for (let i = 0; i < 3; i++) {
    const a = -HPI + (i - 1) * .75 + rng.range(-.15, .15), r = RAD * rng.range(.72, .82), lx = Math.cos(a) * r, lz = Math.sin(a) * r * .9 - .4, kind = trees[i % trees.length], [, , h0, h1] = bio.trees[i % trees.length];
    struct(lx, lz, T => PROP[kind](T, rng, rng.range(h0, h1) * .85), 'tree');
  }
  for (let k = 0; k < 18; k++) {
    const a = rng() * TAU, r = RAD * rng.range(.62, .95), x = Math.cos(a) * r, z = Math.sin(a) * r, T = new Soup(); T.rock(rng.range(.15, .4), 0, 0, 0, mulC(COL.stone, .8 + .35 * rng()), {});
    chunkAt(x, z).merge(T, { p: [x, hTop(x, z) - .05, z] });
  }
  for (let k = 0; k < 40; k++) {
    const a = rng() * TAU, r = RAD * Math.sqrt(rng.range(.08, .85)), x = Math.cos(a) * r, z = Math.sin(a) * r;
    const lx = x * Math.cos(-SHOP.ry) + z * Math.sin(-SHOP.ry), lz = -x * Math.sin(-SHOP.ry) + z * Math.cos(-SHOP.ry);
    if (lz < .3 && lz > -1.8 && Math.abs(lx) < 3) continue;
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
  R.scene.add(shop.group);
  return shop;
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
  if (S.k > .5) for (const s of S.slots) {
    const tw = .6 + .4 * Math.sin(S.t * 3 + s.kind * 2), c = s.kind === 0 ? [1.6, .4, .3] : s.kind === 1 ? [1.5, 1.2, .7] : [.5, .9, 1.7];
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
