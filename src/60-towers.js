
const G = {
  B: null, t: 0, gold: 0, lives: 20, maxLives: 20, wave: 0, slain: 0, level: 0, run: 1,
  towers: [], mons: [], men: [], arrows: [], spears: [], shells: [], stuck: [], hbars: [], phase: 'play',
};
const TOWER = {
  archer: { name: 'Archer tower', short: 'Archers', icon: 'archer', cost: [70, 90, 140], range: [7.4, 8.0, 8.6], dmg: [9, 11, 14], rate: [.85, .78, .7], n: [1, 2, 3], air: true, ground: true, light: [80, 105, 140], desc: ['Fast flaming arrows.', 'Can hit flyers.'] },
  bombard: { name: 'Bombard', short: 'Bombard', icon: 'bombard', cost: [120, 130, 190], range: [6.2, 6.8, 7.4], minRange: 2.3, dmg: [36, 60, 98], splash: [1.55, 1.8, 2.1], rate: [2.9, 2.7, 2.5], air: false, ground: true, light: [50, 62, 80], desc: ['Slow shells that burst.', 'Ground targets only.'] },
  spire: { name: 'Storm spire', short: 'Spire', icon: 'spire', cost: [110, 120, 180], range: [5.5, 6.0, 6.5], dmg: [17, 25, 35], jumps: [3, 4, 6], rate: [2.3, 2.1, 1.9], slow: [.36, .42, .48], slowT: [1.3, 1.5, 1.7], air: true, ground: true, light: [16, 20, 26], desc: ['Chain lightning that slows.', 'Can hit flyers.'] },
  guard: { name: 'Guard post', short: 'Guards', icon: 'guard', cost: [80, 90, 150], range: [3.4, 3.7, 4.0], n: [2, 3, 3], hp: [62, 90, 135], dmg: [7, 10, 15], rate: [7, 6, 5], air: false, ground: true, light: [55, 70, 90], desc: ['Footmen who block', 'and duel on the road.'] },
  // dmg and burn are per second; cone is the half-angle of the spray
  flame: { name: 'Flame thrower', short: 'Flamer', icon: 'flamer', cost: [100, 110, 170], range: [4.4, 4.7, 5.0], dmg: [3.5, 5, 7.5], burn: [1.5, 2.25, 3.25], burnT: 5, cone: .5, rate: .25, air: true, ground: true, light: [60, 75, 95], desc: ['Sprays fire at anything near.', 'Burns for 5 seconds.'] },
  // slow is the fraction of speed taken away
  ice: { name: 'Ice tower', short: 'Ice', icon: 'ice', cost: [100, 110, 170], range: [4.4, 4.7, 5.0], dmg: [3.5, 5, 7.5], slow: [.3, .45, .6], slowT: 5, cone: .5, rate: .25, air: true, ground: true, light: [40, 50, 65], desc: ['Sprays frost that slows', 'monsters for 5 seconds.'] },
  // knock is how far a skeleton-weight monster is pushed back
  ballista: { name: 'Ballista', short: 'Ballista', icon: 'ballista', cost: [140, 150, 210], range: [7.5, 8.5, 9.5], dmg: [80, 120, 175], rate: [3.4, 3.1, 2.8], pierce: [2, 3, 4], knock: [.8, 1.4, 2.0], air: false, ground: true, light: [45, 55, 70], desc: ['Giant bolts that pierce.', 'Aims for bosses first.'] },
};
const TOWER_KINDS = ['archer', 'bombard', 'spire', 'guard', 'flame', 'ice', 'ballista'];

function blueprint(kind, lvl) {
  const pieces = [], mounts = {};
  const piece = (id, order, fn) => {
    const S = new Soup(); fn(S); if (!S.verts) return; let minY = 1e9; for (let i = 1; i < S.P.length; i += 3) minY = Math.min(minY, S.P[i]);
    for (let i = 1; i < S.P.length; i += 3) S.P[i] -= minY; pieces.push({ id, order, y: minY, soup: S });
  };
  const w = COL.wood, wd = COL.woodD, wl = COL.woodL, st = COL.stone, sdk = COL.stoneD, sl = COL.stoneL, iron = COL.iron, rng = soupRng;
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  const brazier = (S, x, y, z, bs) => {
    for (let k = 0; k < 3; k++) { const a = k * TAU / 3 + .5; S.seg([x + Math.cos(a) * bs * .42, y, z + Math.sin(a) * bs * .42], [x + Math.cos(a) * bs * .2, y + bs * .5, z + Math.sin(a) * bs * .2], .028, .028, iron, { l: L_METAL, n: 4 }); }
    S.cyl(bs * .3, bs * .22, x, y + bs * .56, z, iron, { n: 8, l: L_METAL, rt: 1.5, rough: .6 });
    S.cyl(bs * .4, .04, x, y + bs * .68, z, COL.ember, { n: 8, emis: .55, jit: 0 });
  };
  if (kind === 'archer') {
    const bH = [.25, 1.0, 1.9][lvl], H = [2.0, 2.7, 3.35][lvl], W = [.75, .85, .93][lvl], bs = [.5, .62, .8][lvl];
    piece('base', 0, S => {
      if (lvl === 0) { S.box(1.6, .25, 1.6, 0, .125, 0, sdk, { l: L_MASON }); for (const [a, b] of corners) S.box(.3, .32, .3, a * .66, .16, b * .66, sl, { l: L_MASON }); }
      else {
        S.box(1.8, .3, 1.8, 0, .15, 0, sdk, { l: L_MASON });
        S.cyl(1.02, bH - .3, 0, .3 + (bH - .3) / 2, 0, st, { n: 4, l: L_MASON, rt: .9, r: [0, PI / 4, 0] });
        S.box(1.42, .14, 1.42, 0, bH - .04, 0, sl, { l: L_MASON });
        S.box(.3, .5, .06, 0, .56, .71, COL.black, { jit: 0 });
        if (lvl === 2) { for (const [a, b] of corners) for (let q = 0; q < 3; q++) S.box(.22, .2, .22, a * (.7 - q * .025), .5 + q * .5, b * (.7 - q * .025), sl, { l: L_MASON }); for (const sg of [-1, 1]) S.box(.06, .5, .12, sg * .7, 1.1, 0, COL.black, { jit: 0 }); }
      }
    });
    piece('posts', 1, S => {
      for (const [a, b] of corners) S.seg([a * .62, bH, b * .62], [a * (W - .1), H, b * (W - .1)], .085, .075, wd, { l: L_WOOD });
      const ym = (bH + H) / 2, r = lerp(.62, W - .1, .5);
      for (let k = 0; k < 4; k++) { const [a, b] = corners[k], [c, d] = corners[(k + 1) % 4]; S.seg([a * r, ym, b * r], [c * r, ym, d * r], .05, .05, w, { l: L_WOOD, n: 4 }); }
    });
    piece('brace', 2, S => {
      for (let k = 0; k < 4; k++) { const [a, b] = corners[k], [c, d] = corners[(k + 1) % 4]; S.seg([a * .62, bH + .1, b * .62], [c * (W - .12), H - .15, d * (W - .12)], .035, .035, w, { l: L_WOOD, n: 4 }); S.seg([c * .62, bH + .1, d * .62], [a * (W - .12), H - .15, b * (W - .12)], .035, .035, wl, { l: L_WOOD, n: 4 }); }
    });
    piece('deck', 3, S => {
      S.box(W * 2 + .16, .1, W * 2 + .16, 0, H + .05, 0, w, { l: L_WOOD }); for (const sg of [-1, 1]) S.box(W * 2 + .3, .09, .1, 0, H - .04, sg * (W - .1), wd, { l: L_WOOD });
      for (const sg of [-1, 1]) S.box(.1, .09, W * 2 + .3, sg * (W - .1), H - .04, 0, wd, { l: L_WOOD });
      if (lvl >= 1) for (const [a, b] of corners) S.seg([a * (W - .1), H - .55, b * (W - .1)], [a * (W + .06), H - .02, b * (W + .06)], .04, .04, wd, { l: L_WOOD, n: 4 });
    });
    piece('rail', 4, S => {
      const y0 = H + .1;
      for (let k = 0; k < 4; k++) {
        const ang = k * HPI, cs = Math.cos(ang), sn = Math.sin(ang);
        for (let j = 0; j < 5; j++) {
          if (k === 2 && (j === 1 || j === 2)) continue;
          const u = (j - 2) * W * .42, hh = (j & 1) ? .34 : .5, x = u * cs + (W + .02) * sn, z = -u * sn + (W + .02) * cs;
          S.box(W * .4, hh, .06, x, y0 + hh / 2, z, (j & 1) ? w : wl, { l: L_WOOD, r: [0, ang, 0] });
        }
      }
      for (const [a, b] of corners) S.box(.1, .66, .1, a * (W + .02), y0 + .33, b * (W + .02), wd, { l: L_WOOD });
      if (lvl >= 1) for (const u of lvl === 2 ? [-.5, 0, .5] : [-.35, .35]) { S.cyl(.2, .04, u, y0 + .22, W + .08, lvl === 2 ? COL.ironL : COL.clothB, { n: 8, r: [HPI, 0, 0], l: lvl === 2 ? L_METAL : L_WOOD }); S.sph(.05, u, y0 + .22, W + .11, COL.ironL, { l: L_METAL, w: 5, h: 3, smooth: false }); }
      if (lvl === 2) for (const sg of [-1, 1]) S.cyl(.2, .04, sg * (W + .08), y0 + .22, .1, COL.clothR, { n: 8, r: [0, 0, HPI], l: L_WOOD });
    });
    piece('ladder', 5, S => {
      for (const sg of [-1, 1]) S.seg([sg * .17, 0, -W - .5], [sg * .17, H + .15, -W - .06], .035, .035, wd, { l: L_WOOD, n: 4 });
      for (let y = .3; y < H; y += .34) { const u = y / (H + .15); S.box(.36, .04, .05, 0, y, lerp(-W - .5, -W - .06, u), wl, { l: L_WOOD }); }
    });
    const bx = -W + .34, bz = -W + .36, by = H + .1 + (lvl === 2 ? .35 : 0);
    piece('brazier', 6, S => { if (lvl === 2) S.cyl(.2, .38, bx, H + .29, bz, sdk, { n: 6, l: L_MASON }); brazier(S, bx, by, bz, bs); });
    if (lvl >= 1) piece('flag', 7, S => { S.seg([W - .08, H + .1, -W + .08], [W - .08, H + 1.75, -W + .08], .035, .025, wd, { l: L_WOOD, n: 4 }); const T = new Soup(); clothPanel(T, { x0: 0, x1: .62, yTop: 0, len: .36, z: 0, col: COL.clothR, rng, nx: 3, ny: 2, rag: 0, sway: 1.2 }); S.merge(T, { p: [W - .06, H + 1.7, -W + .08], ao: null }); });
    mounts.flame = [bx, by + bs * .7, bz]; mounts.flameSize = bs; mounts.top = H + 1.7;
    mounts.archers = [[[.12, H + .1, .28]], [[-.3, H + .1, .42], [.42, H + .1, .1]], [[-.35, H + .1, .5], [.5, H + .1, .3], [.25, H + .1, -.4]]][lvl];
  } else if (kind === 'bombard') {
    const Rr = [1.0, 1.08, 1.15][lvl], H = [1.1, 1.5, 1.9][lvl];
    piece('plinth', 0, S => { S.cyl(Rr + .22, .26, 0, .13, 0, sdk, { n: 10, l: L_MASON }); if (lvl === 2) S.cyl(Rr + .12, .2, 0, .36, 0, st, { n: 10, l: L_MASON }); });
    piece('drum', 1, S => {
      S.cyl(Rr, H, 0, H / 2, 0, st, { n: 10, l: L_MASON, rt: .93, jit: .03 });
      for (let c = 0; c < 2 + lvl; c++) S.cyl(Rr * (1 - .05 * (.5 + c) / (2 + lvl)) + .012, .16, 0, .35 + c * (H - .5) / (1.5 + lvl), 0, mixC(sdk, sl, rng()), { n: 10, l: L_MASON });
      S.box(.34, .55, .1, 0, .3, Rr * .97, COL.black, { jit: 0 });
    });
    if (lvl >= 1) piece('butt', 2, S => { for (let k = 0; k < 4; k++) { const a = k * HPI + PI / 4; S.box(.36, H * .8, .5, Math.cos(a) * (Rr + .06), H * .36, Math.sin(a) * (Rr + .06), sdk, { l: L_MASON, r: [0, -a + HPI, 0] }); S.box(.4, .12, .56, Math.cos(a) * (Rr + .06), H * .78, Math.sin(a) * (Rr + .06), sl, { l: L_MASON, r: [0, -a + HPI, 0] }); } });
    if (lvl >= 1) piece('bands', 3, S => { for (const y of lvl === 2 ? [H * .45, H * .8] : [H * .65]) S.cyl(Rr * .965 + .02, .07, 0, y, 0, iron, { n: 10, l: L_METAL, rough: .55 }); });
    piece('deck', 4, S => { S.cyl(Rr * .93 + .14, .16, 0, H + .02, 0, sl, { n: 10, l: L_MASON }); S.cyl(Rr * .8, .06, 0, H + .12, 0, w, { n: 10, l: L_WOOD }); });
    piece('rim', 5, S => { for (let k = 0; k < 10; k++) { if (k % 5 === 0) continue; const a = (k + .5) / 10 * TAU + HPI; S.box(.46, .34, .22, Math.cos(a) * Rr * .96, H + .27, Math.sin(a) * Rr * .96, lvl === 2 && (k & 1) ? iron : mixC(sdk, sl, rng()), { l: lvl === 2 && (k & 1) ? L_METAL : L_MASON, r: [0, -a + HPI, 0] }); } });
    piece('ammo', 6, S => { for (const [x, z] of [[-.42, -.5], [-.24, -.52], [-.33, -.36]]) S.sph(.09, x, H + .22, z, mulC(iron, .8), { l: L_METAL, w: 6, h: 4, smooth: false }); S.sph(.09, -.33, H + .36, -.46, mulC(iron, .8), { l: L_METAL, w: 6, h: 4, smooth: false }); PROP.barrel(S, .45, H + .13, -.5, .75, rng); });
    const lx = -Rr * .78, lz = .2, lh = H + 1.25 + lvl * .12;
    piece('lantern', 7, S => {
      for (const sg of lvl === 2 ? [-1, 1] : [1]) {
        const x = lx * sg;
        S.seg([x, H + .1, lz], [x, lh, lz], .04, .035, iron, { l: L_METAL, n: 4 }); S.seg([x, lh, lz], [x - sg * -.0, lh, lz + .32], .03, .03, iron, { l: L_METAL, n: 4 });
        S.box(.2, .05, .2, x, lh - .08, lz + .32, iron, { l: L_METAL }); S.box(.16, .2, .16, x, lh - .22, lz + .32, COL.ember, { emis: .8, jit: 0 }); S.box(.2, .04, .2, x, lh - .34, lz + .32, iron, { l: L_METAL });
        for (const [a, b] of corners) S.box(.025, .22, .025, x + a * .09, lh - .22, lz + .32 + b * .09, iron, { l: L_METAL });
      }
    });
    mounts.flame = [lx, lh - .3, lz + .32]; mounts.flameSize = .26 + lvl * .05; mounts.flame2 = lvl === 2 ? [-lx, lh - .3, lz + .32] : null; mounts.top = H + 1.6;
    mounts.gun = [0, H + .15, .05]; mounts.gunLen = [.95, 1.12, 1.25][lvl]; mounts.gunR = [.15, .18, .215][lvl];
  } else if (kind === 'spire') {
    const H = [2.7, 3.4, 4.1][lvl], bas = COL.basalt, basL = COL.basaltL, cu = C(0x8a5a3a);
    piece('plinth', 0, S => { S.box(1.55, .22, 1.55, 0, .11, 0, basL, { l: L_ROCK }); S.box(1.18, .2, 1.18, 0, .32, 0, bas, { l: L_ROCK }); if (lvl >= 1) for (const [a, b] of corners) S.cone(.16, .5, a * .62, .5, b * .62, basL, { n: 4, l: L_ROCK }); });
    piece('shaft', 1, S => {
      S.cyl(.62, H - .42, 0, .42 + (H - .42) / 2, 0, bas, { n: 4, l: L_ROCK, rt: .52, r: [0, PI / 4, 0], jit: .03 });
      for (let k = 0; k < 4; k++) { const a = k * HPI, n = 3 + lvl; for (let j = 0; j < n; j++) { const u = (j + .7) / (n + .6), y = .42 + u * (H - .42), rr2 = lerp(.62, .32, u) * .7072 + .012; S.box(.07, .2, .02, Math.sin(a) * rr2, y, Math.cos(a) * rr2, COL.crystal, { emis: .5, jit: 0, r: [-.12, a, 0], ro: 'YXZ' }); } }
    });
    if (lvl >= 1) piece('bands', 2, S => { for (const u of lvl === 2 ? [.3, .58, .82] : [.4, .75]) S.cyl(lerp(.62, .32, u) + .03, .09, 0, .42 + u * (H - .42), 0, cu, { n: 4, l: L_METAL, r: [0, PI / 4, 0], rough: .45 }); });
    piece('claws', 3, S => { for (let k = 0; k < 4; k++) { const a = k * HPI + PI / 4, cs = Math.cos(a), sn = Math.sin(a); S.seg([cs * .22, H - .12, sn * .22], [cs * .46, H + .26, sn * .46], .06, .045, basL, { l: L_ROCK, n: 4 }); S.seg([cs * .46, H + .26, sn * .46], [cs * .26, H + .74, sn * .26], .045, .012, lvl ? cu : basL, { l: lvl ? L_METAL : L_ROCK, n: 4 }); } S.cyl(.34, .12, 0, H - .02, 0, basL, { n: 4, l: L_ROCK, r: [0, PI / 4, 0] }); });
    mounts.crystal = [0, H + .42, 0]; mounts.crystalS = [.2, .24, .29][lvl]; mounts.shards = [0, 2, 4][lvl]; mounts.rings = lvl === 2; mounts.top = H + 1.2; mounts.flame = null; mounts.lightAt = [0, H + .45, 0];
  } else if (kind === 'flame') {
    const Rr = [.82, .9, .98][lvl], H = [1.3, 1.75, 2.2][lvl], rAt = y => Rr * lerp(1, .82, y / H);
    piece('plinth', 0, S => { S.box(1.9, .24, 1.9, 0, .12, 0, sdk, { l: L_MASON }); if (lvl === 2) S.box(1.62, .16, 1.62, 0, .32, 0, sl, { l: L_MASON }); });
    piece('furnace', 1, S => {
      S.cyl(Rr, H, 0, H / 2, 0, st, { n: 8, l: L_MASON, rt: .82, jit: .03 });
      S.box(.5, .38, .1, 0, .46, Rr * .93, COL.black, { jit: 0 }); S.box(.4, .26, .04, 0, .44, Rr * .96, COL.ember, { emis: .9, jit: 0 });
      for (let k = 0; k < 4; k++) S.box(.045, .34, .05, -.15 + k * .1, .45, Rr * 1.0, iron, { l: L_METAL });
      S.box(.6, .07, .12, 0, .68, Rr * .97, iron, { l: L_METAL });
    });
    piece('hoops', 2, S => { for (let c = 0; c <= lvl; c++) { const y = .3 + (c + .6) * (H - .5) / (lvl + 1.2); S.cyl(rAt(y) + .025, .08, 0, y, 0, iron, { n: 8, l: L_METAL, rough: .55 }); } });
    const tanks = [[[-Rr - .28, -.25]], [[-Rr - .28, -.25], [Rr + .28, -.25]], [[-Rr - .28, -.25], [Rr + .28, -.25], [0, -Rr - .3]]][lvl];
    piece('tanks', 3, S => {
      for (const [x, z] of tanks) {
        PROP.barrel(S, x, .24, z, .95, rng); const ty = .24 + .54 * .95, wx = x * .72, wz = z * .72;
        S.seg([x, ty - .04, z], [x, H * .72, z], .04, .04, iron, { l: L_METAL, n: 4 }); S.seg([x, H * .72, z], [wx, H * .82, wz], .04, .04, iron, { l: L_METAL, n: 4 });
        S.cyl(.06, .08, x, ty + .02, z, COL.bronze, { n: 6, l: L_METAL });
      }
    });
    const cx = -rAt(H) * .5, cz = -rAt(H) * .45, ch = .45 + lvl * .15;
    piece('deck', 4, S => {
      S.cyl(rAt(H) + .1, .14, 0, H + .02, 0, sl, { n: 8, l: L_MASON }); S.cyl(rAt(H) * .7, .05, 0, H + .1, 0, iron, { n: 8, l: L_METAL, rough: .5 });
      S.cyl(.12, ch, cx, H + ch / 2, cz, sdk, { n: 6, l: L_MASON, rt: .85 }); S.cyl(.15, .07, cx, H + ch, cz, iron, { n: 6, l: L_METAL });
      if (lvl >= 1) for (let k = 0; k < 8; k++) { if (k === 2) continue; const a = (k + .5) / 8 * TAU; S.box(.26, .2 + lvl * .06, .12, Math.cos(a) * (rAt(H) + .02), H + .18, Math.sin(a) * (rAt(H) + .02), lvl === 2 && (k & 1) ? iron : mixC(sdk, sl, rng()), { l: lvl === 2 && (k & 1) ? L_METAL : L_MASON, r: [0, -a + HPI, 0] }); }
    });
    mounts.flame = [cx, H + ch + .06, cz]; mounts.flameSize = .2 + lvl * .04; mounts.top = H + 1.1;
    mounts.turret = [0, H + .12, .05]; mounts.nozLen = [.8, .95, 1.1][lvl]; mounts.nozR = [.1, .12, .14][lvl];
  } else if (kind === 'ice') {
    const Rr = [.8, .88, .96][lvl], H = [1.4, 1.85, 2.3][lvl], rAt = y => Rr * lerp(1, .8, y / H), fs = C(0x76808f), fsL = C(0xa3aebd), ice = COL.ice, cry = COL.crystal;
    piece('plinth', 0, S => { S.box(1.9, .24, 1.9, 0, .12, 0, sdk, { l: L_MASON }); if (lvl === 2) S.box(1.62, .16, 1.62, 0, .32, 0, fsL, { l: L_MASON }); });
    piece('body', 1, S => {
      S.cyl(Rr, H, 0, H / 2, 0, fs, { n: 6, l: L_MASON, rt: .8, jit: .03, r: [0, PI / 6, 0] });
      S.box(.22, H * .5, .1, 0, H * .42, Rr * .86, COL.black, { jit: 0 }); S.box(.12, H * .44, .04, 0, H * .42, Rr * .9, cry, { emis: .7, jit: 0 });
    });
    piece('bands', 2, S => { for (let c = 0; c <= lvl; c++) { const y = .3 + (c + .6) * (H - .5) / (lvl + 1.2); S.cyl(rAt(y) + .03, .08, 0, y, 0, COL.steel, { n: 6, l: L_METAL, rough: .45, r: [0, PI / 6, 0] }); } });
    const tanks = [[[-Rr - .26, -.25]], [[-Rr - .26, -.25], [Rr + .26, -.25]], [[-Rr - .26, -.25], [Rr + .26, -.25], [0, -Rr - .28]]][lvl];
    piece('tanks', 3, S => {
      for (const [x, z] of tanks) {
        const th = .72, wx = x * .72, wz = z * .72;
        S.cyl(.2, th, x, .24 + th / 2, z, COL.steel, { n: 8, l: L_METAL, rough: .4 }); S.cyl(.22, .06, x, .27, z, COL.iron, { n: 8, l: L_METAL }); S.cyl(.22, .06, x, .21 + th, z, COL.iron, { n: 8, l: L_METAL });
        S.cyl(.205, .08, x, .24 + th * .55, z, cry, { n: 8, emis: .6, jit: 0 }); S.sph(.1, x, .26 + th, z, COL.snow, { l: L_PLAIN, w: 6, h: 3, sc: [1.6, .5, 1.6] });
        S.seg([x, .24 + th, z], [x, H * .72, z], .04, .04, COL.ironL, { l: L_METAL, n: 4 }); S.seg([x, H * .72, z], [wx, H * .82, wz], .04, .04, COL.ironL, { l: L_METAL, n: 4 });
      }
    });
    const cx = -rAt(H) * .45, cz = -rAt(H) * .4;
    piece('deck', 4, S => {
      S.cyl(rAt(H) + .1, .14, 0, H + .02, 0, fsL, { n: 6, l: L_MASON, r: [0, PI / 6, 0] }); S.cyl(rAt(H) + .06, .06, 0, H + .1, 0, COL.snow, { n: 6, l: L_PLAIN, r: [0, PI / 6, 0] });
      for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + PI / 6, rr2 = rAt(H) + .08; for (let j = -1; j <= 1; j++) { const b = a + j * .3, h = j ? .18 : .3; S.cone(.045, h, Math.sin(b) * rr2, H - .05 - h / 2, Math.cos(b) * rr2, ice, { n: 4, l: L_PLAIN, r: [PI, 0, 0] }); } }
      for (let j = 0; j < 2 + lvl; j++) { const a = j * 2.1, h = .35 + j * .12; S.cone(.08, h, cx + Math.cos(a) * .1, H + .1 + h / 2, cz + Math.sin(a) * .1, cry, { n: 4, emis: .45, jit: 0, r: [Math.cos(a) * .25, 0, Math.sin(a) * .25] }); }
      if (lvl >= 1) for (let k = 0; k < 6; k++) { const a = (k + .5) / 6 * TAU; S.box(.3, .2 + lvl * .06, .12, Math.cos(a) * (rAt(H) + .02), H + .18, Math.sin(a) * (rAt(H) + .02), lvl === 2 && (k & 1) ? COL.steel : mixC(fs, fsL, rng()), { l: lvl === 2 && (k & 1) ? L_METAL : L_MASON, r: [0, -a + HPI, 0] }); }
    });
    mounts.flame = null; mounts.lightAt = [cx, H + .55, cz]; mounts.top = H + 1.1;
    mounts.turret = [0, H + .12, .05]; mounts.nozLen = [.8, .95, 1.1][lvl]; mounts.nozR = [.1, .12, .14][lvl];
  } else if (kind === 'ballista') {
    const H = [.9, 1.35, 1.8][lvl], W = [1.0, 1.08, 1.16][lvl], bs = .45 + lvl * .08;
    piece('plinth', 0, S => { S.box(2.1 + lvl * .1, .24, 2.1 + lvl * .1, 0, .12, 0, sdk, { l: L_MASON }); });
    piece('base', 1, S => {
      S.box(W * 2, H - .24, W * 2, 0, .24 + (H - .24) / 2, 0, st, { l: L_MASON, jit: .03 });
      for (let c = 1; c <= 1 + lvl; c++) S.box(W * 2 + .04, .08, W * 2 + .04, 0, .24 + c * (H - .24) / (2 + lvl), 0, sl, { l: L_MASON });
      S.box(.36, .55, .06, 0, .52, W + .01, COL.black, { jit: 0 });
      if (lvl === 2) for (const [a, b] of corners) S.box(.14, H - .3, .14, a * (W + .01), .24 + (H - .3) / 2 + .03, b * (W + .01), iron, { l: L_METAL, rough: .55 });
    });
    piece('deck', 2, S => {
      S.box(W * 2 + .2, .12, W * 2 + .2, 0, H + .06, 0, w, { l: L_WOOD });
      for (const sg of [-1, 1]) { S.box(W * 2 + .3, .1, .1, 0, H - .02, sg * (W + .05), wd, { l: L_WOOD }); S.box(.1, .1, W * 2 + .3, sg * (W + .05), H - .02, 0, wd, { l: L_WOOD }); }
    });
    piece('rail', 3, S => {
      for (let k = 0; k < 4; k++) {
        const ang = k * HPI, cs = Math.cos(ang), sn = Math.sin(ang);
        for (let j = -1; j <= 1; j++) { const u = j * W * .68, x = u * cs + (W + .03) * sn, z = -u * sn + (W + .03) * cs; S.box(W * .42, .22 + lvl * .04, .16, x, H + .23, z, mixC(sdk, sl, rng()), { l: L_MASON, r: [0, ang, 0] }); }
      }
    });
    const rx = W - .5, rz = -W + .3;
    piece('rack', 4, S => {
      for (const sg of [-1, 1]) S.box(.08, .3, .14, rx + sg * .3, H + .27, rz, wd, { l: L_WOOD });
      for (let i = 0; i < 2 + lvl; i++) { const y = H + .44 + i * .07, z = rz + (i - 1) * .05; S.seg([rx - .5, y, z], [rx + .4, y, z], .025, .025, wl, { l: L_WOOD, n: 4 }); S.cone(.05, .14, rx + .47, y, z, iron, { n: 4, r: [0, 0, -HPI], l: L_METAL }); }
    });
    const wx = -W + .4, wz = -W + .35;
    piece('winch', 5, S => {
      for (const sg of [-1, 1]) S.box(.07, .5, .07, wx + sg * .16, H + .37, wz, wd, { l: L_WOOD });
      S.cyl(.24, .06, wx, H + .5, wz, wd, { n: 8, r: [0, 0, HPI], l: L_WOOD }); S.cyl(.05, .4, wx, H + .5, wz, iron, { n: 6, r: [0, 0, HPI], l: L_METAL });
      for (let k = 0; k < 4; k++) S.box(.04, .44, .04, wx, H + .5, wz, wl, { l: L_WOOD, r: [k * PI / 4, 0, 0] });
    });
    const fx = -W + .32, fz = W - .32;
    piece('brazier', 6, S => brazier(S, fx, H + .12, fz, bs));
    if (lvl >= 1) piece('flag', 7, S => { S.seg([W - .1, H + .1, W - .1], [W - .1, H + 1.7, W - .1], .035, .025, wd, { l: L_WOOD, n: 4 }); const T = new Soup(); clothPanel(T, { x0: 0, x1: .6, yTop: 0, len: .36, z: 0, col: COL.clothR, rng, nx: 3, ny: 2, rag: 0, sway: 1.2 }); S.merge(T, { p: [W - .08, H + 1.65, W - .1], ao: null }); });
    mounts.flame = [fx, H + .12 + bs * .7, fz]; mounts.flameSize = bs; mounts.top = H + 1.6;
    mounts.gun = [0, H + .12, .1]; mounts.bowW = [.95, 1.1, 1.25][lvl]; mounts.stock = [1.5, 1.65, 1.8][lvl];
  } else {
    const W = [1.5, 1.7, 1.9][lvl], D = [1.3, 1.4, 1.5][lvl], wh = [1.05, 1.25, 1.5][lvl], stoneWalls = lvl === 2;
    piece('floor', 0, S => { S.box(W + .5, .16, D + .7, 0, .08, .1, sdk, { l: L_MASON }); S.box(.7, .1, .4, 0, .05, D / 2 + .55, st, { l: L_MASON }); });
    piece('walls', 1, S => {
      const wc = stoneWalls ? st : C(0x8f8468), wlay = stoneWalls ? L_MASON : L_PLAIN;
      if (lvl === 1) S.box(W + .04, .5, D + .04, 0, .41, 0, st, { l: L_MASON });
      S.box(W, wh, D, 0, .16 + wh / 2, 0, wc, { l: wlay, jit: .03 });
      if (!stoneWalls) { for (const [a, b] of corners) S.box(.12, wh + .04, .12, a * W / 2, .16 + wh / 2, b * D / 2, wd, { l: L_WOOD }); for (const sg of [-1, 1]) { S.box(W, .1, .08, 0, .16 + wh * .55, sg * D / 2, wd, { l: L_WOOD }); S.seg([sg * W * .5, .2, D / 2 + .01], [sg * W * .22, .16 + wh, D / 2 + .01], .04, .04, wd, { l: L_WOOD, n: 4 }); } S.box(.08, .1, D, W / 2, .16 + wh * .55, 0, wd, { l: L_WOOD }); S.box(.08, .1, D, -W / 2, .16 + wh * .55, 0, wd, { l: L_WOOD }); }
      S.box(.5, .82, .12, 0, .57, D / 2, COL.black, { jit: 0 }); S.box(.66, .1, .16, 0, 1.02, D / 2 + .02, wd, { l: L_WOOD }); for (const sg of [-1, 1]) S.box(.09, .86, .16, sg * .29, .59, D / 2 + .02, wd, { l: L_WOOD });
      S.box(.24, .24, .08, W * .32, .16 + wh * .62, D / 2 + .01, COL.black, { jit: 0 }); S.box(.08, .3, .3, W / 2 + .01, .16 + wh * .6, 0, COL.black, { jit: 0 });
    });
    piece('roof', 2, S => {
      const rl = lvl === 0 ? L_THATCH : L_SLATE, rc = lvl === 0 ? COL.thatch : COL.slate, y0 = .16 + wh, rh = [.75, .85, .9][lvl], sl2 = Math.atan2(rh, D / 2 + .2), len = Math.hypot(rh, D / 2 + .2) + .12;
      for (const sg of [-1, 1]) S.box(W + .36, .09, len, 0, y0 + rh / 2 - .02, sg * (D / 4 + .1), rc, { l: rl, r: [sg * sl2, 0, 0] });
      for (const sg of [-1, 1]) { const T = [[sg * W / 2, y0, -D / 2], [sg * W / 2, y0, D / 2], [sg * W / 2, y0 + rh, 0]]; const gc = stoneWalls ? st : C(0x8f8468); if (sg > 0) S.tri(T[0], T[2], T[1], gc, stoneWalls ? L_MASON : L_PLAIN, .95); else S.tri(T[0], T[1], T[2], gc, stoneWalls ? L_MASON : L_PLAIN, .95); }
      S.box(W + .44, .1, .14, 0, y0 + rh + .02, 0, wd, { l: L_WOOD });
      S.box(.26, .5, .26, -W * .3, y0 + rh * .7 + .1, -D * .2, sdk, { l: L_MASON });
    });
    piece('rack', 3, S => { const x = -W / 2 - .28; S.box(.06, .7, .06, x, .5, -.3, wd, { l: L_WOOD }); S.box(.06, .7, .06, x, .5, .3, wd, { l: L_WOOD }); S.box(.05, .05, .7, x, .78, 0, w, { l: L_WOOD }); for (const z of [-.2, 0, .2]) { S.seg([x + .06, .12, z], [x - .04, 1.5, z], .018, .018, wl, { l: L_WOOD, n: 4 }); S.cone(.035, .14, x - .045, 1.56, z, COL.steel, { n: 4, l: L_METAL }); } if (lvl >= 1) { S.cyl(.2, .04, W / 2 + .03, .75, -.25, COL.clothB, { n: 8, r: [0, 0, HPI], l: L_WOOD }); } });
    if (lvl === 2) piece('turret', 4, S => { const x = W / 2 - .2, z = -D / 2 + .2, th = 2.7; S.box(.8, th, .8, x, th / 2 + .16, z, st, { l: L_MASON }); S.box(.94, .16, .94, x, th + .2, z, sl, { l: L_MASON }); for (const [a, b] of corners) S.box(.24, .26, .24, x + a * .35, th + .4, z + b * .35, mixC(sdk, sl, rng()), { l: L_MASON }); S.box(.1, .4, .06, x, th * .7, z + .41, COL.black, { jit: 0 }); });
    const fx = W / 2 + .12, fz = D / 2 + .5, bs = [.34, .46, .6][lvl];
    piece('fire', 5, S => { if (lvl === 0) { S.seg([fx, 0, fz], [fx, 1.05, fz], .04, .035, wd, { l: L_WOOD, n: 4 }); S.cyl(.07, .12, fx, 1.1, fz, iron, { n: 6, l: L_METAL, rt: 1.4 }); } else brazier(S, fx, .08, fz, bs + .1); });
    piece('flag', 6, S => { const x = lvl === 2 ? W / 2 - .2 : -W / 2 + .1, z = lvl === 2 ? -D / 2 + .2 : -D / 2 + .1, y0 = lvl === 2 ? 3.1 : .2, y1 = lvl === 2 ? 4.5 : 2.9; S.seg([x, y0, z], [x, y1, z], .04, .028, wd, { l: L_WOOD, n: 4 }); const T = new Soup(); clothPanel(T, { x0: 0, x1: .7, yTop: 0, len: .46, z: 0, col: COL.clothB, col2: mulC(COL.gold, .6), rng, nx: 4, ny: 3, rag: .2, sway: 1.1 }); S.merge(T, { p: [x + .03, y1 - .06, z], ao: null }); });
    mounts.flame = lvl === 0 ? [fx, 1.2, fz] : [fx, .08 + (bs + .1) * .72, fz]; mounts.flameSize = bs; mounts.door = [0, 0, D / 2 + .45]; mounts.top = lvl === 2 ? 3.4 : 2.2;
  }
  pieces.sort((a, b) => a.order - b.order);
  return { pieces, mounts };
}

function scaffoldGeo(w, h) {
  const S = new Soup(), c = mulC(COL.woodL, .9), c2 = COL.wood;
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) S.seg([a * w, 0, b * w], [a * w, h, b * w], .04, .035, c, { l: L_WOOD, n: 4 });
  for (let y = .9; y < h; y += 1.05) for (let k = 0; k < 4; k++) { const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]], [a, b] = q[k], [cc, d] = q[(k + 1) % 4]; S.seg([a * w, y, b * w], [cc * w, y, d * w], .03, .03, c2, { l: L_WOOD, n: 4 }); if (k & 1) S.seg([a * w, y - .9, b * w], [cc * w, y, d * w], .022, .022, c, { l: L_WOOD, n: 3 }); }
  S.box(w * 1.2, .05, .34, 0, Math.min(h - .2, 1.95), w + .12, c2, { l: L_WOOD }); S.box(.34, .05, w * 1.2, -w - .12, Math.min(h - .25, .95), 0, c, { l: L_WOOD });
  return S.build();
}

let TOWER_STUN = false;
function findTarget(x, z, range, air, ground, minRange = 0) {
  if (G.phase !== 'play' || TOWER_STUN) return null;
  let best = null, bp = -1; const r2 = range * range, m2 = minRange * minRange;
  for (const m of G.mons) {
    if (m.dead || m.hp <= 0 || !m.vis) continue; if (m.fly ? !air : !ground) continue;
    const d = dist2(x, z, m.x, m.z); if (d > r2 || d < m2) continue;
    const sc = m.prog + (m.fly ? 2 : 0) + (m.def.boss ? -.0 : 0); if (sc > bp) { bp = sc; best = m; }
  }
  return best;
}
function findTough(x, z, range) {
  if (G.phase !== 'play' || TOWER_STUN) return null;
  let best = null, bs = -1; const r2 = range * range;
  for (const m of G.mons) {
    if (m.dead || m.hp <= 0 || !m.vis || m.fly || m.dying) continue; if (dist2(x, z, m.x, m.z) > r2) continue;
    const sc = m.hp + (m.def.boss ? 1e6 : 0); if (sc > bs) { bs = sc; best = m; }
  }
  return best;
}
function aimPoint(m, dt, out) {
  if (m.fly) { out.x = m.x + m.vx * dt; out.y = m.y; out.z = m.z + m.vz * dt; return out; }
  const B = G.B, adv = m.blocked ? 0 : m.spdNow * dt, s2 = Math.min(B.L - .1, m.s + adv);
  pathAt(B, s2, out); out.x += -out.tz * m.lat; out.z += out.tx * m.lat; out.y += m.hitH; return out;
}

const _tv = new THREE.Vector3(), _tq = new THREE.Quaternion(), _tm = new THREE.Matrix4(), _tz = new THREE.Vector3(0, 0, 1), _ts = new THREE.Vector3(1, 1, 1), _ap = { x: 0, y: 0, z: 0, tx: 0, tz: 0 };

class Tower {
  constructor(pad, kind, idx) {
    this.pad = pad; this.kind = kind; this.idx = idx; this.lvl = 0; this.def = TOWER[kind];
    this.x = pad.x; this.y = pad.y; this.z = pad.z; this.yaw = pad.face; this.cs = Math.cos(this.yaw); this.sn = Math.sin(this.yaw);
    this.spent = this.lastPaid = this.def.cost[0]; this.state = 'build'; this.bt = 0; this.cool = rr(.2, .8); this.kills = 0; this.dealt = 0; this.alive = true; this.recent = 0;
    this.group = new THREE.Group(); this.group.position.set(this.x, this.y, this.z); this.group.rotation.y = this.yaw; R.scene.add(this.group);
    this.pieces = []; this.staticMesh = null; this.scaf = null; this.flame = null; this.flame2 = null; this.archers = []; this.men = []; this.respawn = 0;
    this.em = { x: this.x, y: this.y + 3, z: this.z, r: 1, g: .56, b: .26, I: 0, range: 13, on: 0, alive: true, seed: rnd() * 50, spot: kind !== 'spire', dx: this.sn, dz: this.cs, fl: 1, _spot: 0 };
    LT.emitters[idx] = this.em; pad.tower = this;
    this.gunYaw = 0; this.gunPitch = 0; this.spray = 0; this.puff = 0; this.recoil = 0; this.charge = 0; this.spin = rnd() * 6; this.hover = 0; this.appear = 0;
    this.begin();
  }
  get range() { return this.def.range[this.lvl]; }
  w(l, out) { out.x = this.x + l[0] * this.cs + l[2] * this.sn; out.y = this.y + l[1]; out.z = this.z - l[0] * this.sn + l[2] * this.cs; return out; }
  begin() {
    const bp = blueprint(this.kind, this.lvl); this.bp = bp; this.mounts = bp.mounts; this.bt = 0; this.state = this.lvl ? 'upgrade' : 'build';
    this.clearModel(true);
    const n = bp.pieces.length, gap = Math.min(.2, 1.45 / n);
    bp.pieces.forEach((p, i) => {
      const mesh = new THREE.Mesh(p.soup.build(), MAT.world); mesh.castShadow = mesh.receiveShadow = true; mesh.visible = false; mesh.position.y = p.y + 2.4;
      this.group.add(mesh); this.pieces.push({ mesh, y: p.y, t0: .32 + i * gap, landed: false, soup: p.soup });
    });
    this.tEnd = .32 + n * gap + .3;
    this.scaf = new THREE.Mesh(scaffoldGeo(1.25, Math.min(4.4, bp.mounts.top + .3)), MAT.world); this.scaf.castShadow = true; this.scaf.scale.set(1, .01, 1); this.group.add(this.scaf); this.st = 0;
    fxDust(this.x, this.y + .1, this.z, 7, 1.0, { speed: 1.6 });
    sfx('hammer', this.x, this.z, .8, .3);
    addRipple(this.x, this.z, 1, RIPPLE.build);
  }
  clearModel(keepLights) {
    for (const p of this.pieces) { this.group.remove(p.mesh); p.mesh.geometry.dispose(); } this.pieces.length = 0;
    for (const k of ['staticMesh', 'scaf', 'carriage', 'crystal', 'turret']) if (this[k]) { this.group.remove(this[k]); this[k].traverse(o => { if (o.geometry) o.geometry.dispose(); }); this[k] = null; }
    this.barrel = null; this.noz = null; this.loaded = null; this.strL = this.strR = null; this.shards = null; this.ringG = null; this.spray = 0;
    removeFlame(this.flame); removeFlame(this.flame2); this.flame = this.flame2 = null; this.em.on = keepLights ? this.em.on * .4 : 0;
    this.archers.length = 0;
  }
  finish() {
    const M = new Soup(); for (const p of this.pieces) M.merge(p.soup, { p: [0, p.y, 0], ao: [0, 1.0, .72] });
    for (const p of this.pieces) { this.group.remove(p.mesh); p.mesh.geometry.dispose(); } this.pieces.length = 0;
    this.staticMesh = new THREE.Mesh(M.build(), MAT.world); this.staticMesh.castShadow = this.staticMesh.receiveShadow = true; this.group.add(this.staticMesh);
    if (this.scaf) { this.group.remove(this.scaf); this.scaf.geometry.dispose(); this.scaf = null; }
    const mt = this.mounts, lvl = this.lvl, d = this.def;
    if (mt.flame) { const p = this.w(mt.flame, {}); this.flame = addFlame({ x: p.x, y: p.y, z: p.z, size: mt.flameSize, on: 0, layers: mt.flameSize > .7 ? 2 : 1, glow: 1 }); this.em.x = p.x; this.em.y = p.y + .25; this.em.z = p.z; this.em.r = 1; this.em.g = .56; this.em.b = .26; }
    if (mt.flame2) { const p = this.w(mt.flame2, {}); this.flame2 = addFlame({ x: p.x, y: p.y, z: p.z, size: mt.flameSize, on: 0 }); }
    if (mt.lightAt) { const p = this.w(mt.lightAt, {}); this.em.x = p.x; this.em.y = p.y; this.em.z = p.z; this.em.r = .45; this.em.g = .72; this.em.b = 1; }
    this.em.I = d.light[lvl]; this.em.range = this.kind === 'archer' ? 12 : 10.5;
    if (this.kind === 'archer') mt.archers.forEach((a, i) => this.archers.push({ l: a, yaw: this.yaw, draw: 0, cool: .4 + i * .3, e: { scale: .82, ph: 0, mv: 0, atk: -1, bow: true, draw: 0, pitch: 0, tint: [1, .9, .7], x: 0, y: 0, z: 0, yaw: 0, flash: 0 } }));
    if (this.kind === 'bombard') this.makeGun();
    if (this.kind === 'ballista') this.makeBallista();
    if (this.kind === 'spire') this.makeCrystal();
    if (this.kind === 'flame' || this.kind === 'ice') { this.makeNozzle(); this.lx = this.em.x; this.ly = this.em.y; this.lz = this.em.z; }
    if (this.kind === 'guard') { this.respawn = .2; }
    this.state = 'active'; this.appear = 0;
    fxDust(this.x, this.y + .2, this.z, 10, 1.3, { speed: 2.2 });
    sfx('buildDone', this.x, this.z, 1);
    if (this.flame) fxEmbers(this.flame.x, this.flame.y, this.flame.z, 10, .2);
  }
  makeGun() {
    const mt = this.mounts, L = mt.gunLen, r = mt.gunR, S = new Soup(), br = this.lvl === 2 ? COL.iron : COL.bronze;
    S.cyl(.42, .12, 0, .06, 0, COL.woodD, { n: 8, l: L_WOOD }); for (const sg of [-1, 1]) { S.box(.09, .34, .62, sg * (r + .07), .26, 0, COL.wood, { l: L_WOOD }); S.cyl(.17, .07, sg * (r + .16), .17, -.12, COL.woodD, { n: 8, r: [0, 0, HPI], l: L_WOOD }); }
    this.carriage = new THREE.Mesh(S.build(), MAT.world); this.carriage.castShadow = this.carriage.receiveShadow = true; this.carriage.position.set(mt.gun[0], mt.gun[1], mt.gun[2]); this.group.add(this.carriage);
    const Bq = new Soup(), o = () => ({ n: 8, l: L_METAL, r: [HPI, 0, 0], rough: .42 });
    Bq.cyl(r, L, 0, 0, L / 2 - .28, br, Object.assign(o(), { rt: .8 })); Bq.cyl(r * 1.16, .12, 0, 0, L - .3, br, o()); Bq.cyl(r * .62, .03, 0, 0, L - .235, COL.black, Object.assign(o(), { jit: 0 }));
    for (const z of [-.2, L * .25, L * .55]) Bq.cyl(r * 1.1 - z * .03, .07, 0, 0, z, mulC(br, .8), o());
    Bq.sph(r * .9, 0, 0, -.3, br, { l: L_METAL, w: 6, h: 4, smooth: false, rough: .42 }); Bq.sph(r * .32, 0, 0, -.3 - r * .9, mulC(br, .8), { l: L_METAL, w: 5, h: 3, smooth: false });
    this.barrel = new THREE.Mesh(Bq.build(), MAT.world); this.barrel.castShadow = this.barrel.receiveShadow = true; this.barrel.position.set(0, .4, 0); this.barrel.rotation.x = -.42; this.carriage.add(this.barrel);
    this.gunYaw = this.yaw;
  }
  makeBallista() {
    const mt = this.mounts, L = mt.stock, bw = mt.bowW, zf = L - .75, lvl = this.lvl, S = new Soup(), w = COL.wood, wd = COL.woodD, iron = COL.iron;
    S.cyl(.36, .14, 0, .07, 0, wd, { n: 8, l: L_WOOD }); S.box(.22, .36, .22, 0, .3, 0, wd, { l: L_WOOD });
    S.box(.22, .14, L, 0, .55, L / 2 - .6, w, { l: L_WOOD }); S.box(.07, .02, L - .2, 0, .63, L / 2 - .5, COL.black, { jit: 0 });
    S.box(.32, .22, .22, 0, .55, zf, wd, { l: L_WOOD });
    for (const sg of [-1, 1]) {
      S.seg([sg * .14, .55, zf], [sg * bw * .55, .55, zf - .1], .075, .065, wd, { l: L_WOOD, n: 6 }); S.seg([sg * bw * .55, .55, zf - .1], [sg * bw, .55, zf - .34], .065, .045, wd, { l: L_WOOD, n: 6 });
      if (lvl === 2) for (const u of [.35, .7]) S.cyl(.08, .06, sg * bw * u, .55, zf - .1 * u / .55, iron, { n: 6, r: [0, 0, HPI], l: L_METAL });
      S.sph(.05, sg * bw, .55, zf - .34, iron, { l: L_METAL, w: 5, h: 3, smooth: false });
    }
    S.cyl(.11, .34, 0, .52, -.45, iron, { n: 8, r: [0, 0, HPI], l: L_METAL }); for (const sg of [-1, 1]) S.box(.04, .22, .04, sg * .2, .52, -.45, COL.ironL, { l: L_METAL });
    if (lvl >= 1) S.box(.26, .05, .5, 0, .48, zf - .45, iron, { l: L_METAL });
    this.carriage = new THREE.Mesh(S.build(), MAT.world); this.carriage.castShadow = this.carriage.receiveShadow = true; this.carriage.position.set(mt.gun[0], mt.gun[1], mt.gun[2]); this.carriage.scale.setScalar(1.4); this.group.add(this.carriage);
    const Sg = new Soup(); Sg.box(.03, .03, 1, 0, 0, .5, COL.bone, { jit: 0 }); const sgeo = Sg.build();
    this.strL = new THREE.Mesh(sgeo, MAT.world); this.strR = new THREE.Mesh(sgeo, MAT.world); this.carriage.add(this.strL, this.strR);
    const Bq = new Soup(); boltSoup(Bq); this.loaded = new THREE.Mesh(Bq.build(), MAT.world); this.loaded.castShadow = true; this.carriage.add(this.loaded);
    this.zf = zf; this.pull = .55 + lvl * .05; this.draw = 1; this.gunYaw = this.yaw; this.recoil = 0;
  }
  makeCrystal() {
    const mt = this.mounts, mk = (sx, sy) => { const S = new Soup(); S.add(gOct(), { s: [sx, sy, sx], c: [1, 1, 1], jit: 0, cf: v => .55 + .45 * smooth(-sy, sy, v.y) + (v.x > 0 ? .12 : 0) }); return S.build(); };
    this.cmat = new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(.3, .6, 1) });
    this.crystal = new THREE.Group(); this.crystal.position.set(mt.crystal[0], mt.crystal[1], mt.crystal[2]);
    const c = new THREE.Mesh(mk(mt.crystalS, mt.crystalS * 1.9), this.cmat); c.castShadow = true; this.crystal.add(c); this.core = c;
    this.shards = [];
    for (let i = 0; i < mt.shards; i++) { const s = new THREE.Mesh(mk(.07, .16), this.cmat); this.crystal.add(s); this.shards.push(s); }
    if (mt.rings) { const S = new Soup(); for (let k = 0; k < 7; k++) { if (k === 3) continue; const a = k / 7 * TAU; S.box(.5, .16, .2, Math.cos(a) * 1.0, 0, Math.sin(a) * 1.0, COL.basaltL, { l: L_ROCK, r: [0, -a + HPI, 0] }); } this.ringG = new THREE.Mesh(S.build(), MAT.world); this.ringG.castShadow = true; this.ringG.position.y = -1.25; this.crystal.add(this.ringG); }
    this.group.add(this.crystal);
  }
  makeNozzle() {
    const mt = this.mounts, L = mt.nozLen, r = mt.nozR, S = new Soup(), ice = this.kind === 'ice', body = ice ? COL.ironL : COL.iron, tipC = ice ? COL.crystal : COL.bronze;
    S.cyl(.3, .14, 0, .07, 0, body, { n: 8, l: L_METAL, rough: .5 }); S.cyl(.16, .2, 0, .24, 0, body, { n: 6, l: L_METAL });
    if (ice) S.sph(.2, 0, .32, -.3, COL.ice, { emis: .3, w: 8, h: 5, jit: 0 }); else S.sph(.2, 0, .32, -.3, COL.bronze, { l: L_METAL, w: 8, h: 5, rough: .4 }); S.seg([0, .32, -.12], [0, .36, .05], .04, .04, COL.iron, { l: L_METAL, n: 4 });
    this.turret = new THREE.Mesh(S.build(), MAT.world); this.turret.castShadow = this.turret.receiveShadow = true; this.turret.position.set(mt.turret[0], mt.turret[1], mt.turret[2]); this.group.add(this.turret);
    const N = new Soup(), o = () => ({ n: 8, l: L_METAL, r: [HPI, 0, 0], rough: .42 });
    N.cyl(r, L, 0, 0, L / 2 - .12, body, Object.assign(o(), { rt: .6 })); N.cyl(r * .8, .1, 0, 0, L - .14, tipC, ice ? Object.assign(o(), { emis: .6, jit: 0 }) : o()); N.cyl(r * .45, .03, 0, 0, L - .085, COL.black, Object.assign(o(), { jit: 0 }));
    for (const z of [.05, L * .45]) N.cyl(r * 1.12 - z * .04, .06, 0, 0, z, mulC(body, .8), o());
    this.noz = new THREE.Mesh(N.build(), MAT.world); this.noz.castShadow = true; this.noz.position.set(0, .38, .05); this.turret.add(this.noz);
    this.gunYaw = this.yaw; this.gunPitch = 0;
    if (!this.puffs) { this.puffs = []; for (let i = 0; i < 40; i++) this.puffs.push({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, t: 1, life: 1, s: 0, seed: 0 }); this.pi = 0; }
  }
  upgrade() { if (this.lvl >= 2 || this.state !== 'active') return false; this.lvl++; for (const m of this.men) m.lvlUp = true; this.begin(); return true; }
  sell() {
    this.alive = false; this.em.alive = false; this.em.on = 0; LT.emitters[this.idx] = null; this.pad.tower = null;
    for (let i = 0; i < 14; i++) { _tm.compose(_tv.set(this.x + rr(-.7, .7), this.y + rr(.3, 2.4), this.z + rr(-.7, .7)), _tq.set(rr(-1, 1), rr(-1, 1), rr(-1, 1), 1).normalize(), _ts.set(1, 1, 1)); addDebris(this.kind === 'archer' || this.kind === 'guard' ? KIT.plank : KIT.rubble, _tm, null, rr(-2, 2), rr(1, 4), rr(-2, 2), rr(3, 9), rr(2, 3.5)); }
    fxDust(this.x, this.y + .4, this.z, 16, 1.6, { speed: 2.6 }); sfx('sell', this.x, this.z, 1);
    for (const m of this.men) m.leave = true;
    this.clearModel(false); R.scene.remove(this.group);
  }
  raiseScaffold(dt) { this.st += dt; if (this.scaf) this.scaf.scale.y = easeOutBack(this.st / .3); }
  update(dt) {
    const d = this.def, lvl = this.lvl; this.recent = Math.max(0, this.recent - dt * .25);
    if (this.state !== 'active') {
      this.bt += dt; const bt = this.bt;
      if (bt < this.tEnd - .25) this.raiseScaffold(dt); else if (this.scaf) this.scaf.scale.y = Math.max(.01, 1 - (bt - (this.tEnd - .25)) / .25);
      for (const p of this.pieces) {
        const u = (bt - p.t0) / .24;
        if (u < 0) continue; p.mesh.visible = true;
        if (u < 1) p.mesh.position.y = p.y + (1 - u * u) * 2.2;
        else { p.mesh.position.y = p.y; const sq = clamp((u - 1) / .5, 0, 1); p.mesh.scale.y = 1 - .1 * Math.sin(sq * PI) * (1 - sq);
          if (!p.landed) { p.landed = true; fxDust(this.x + rr(-.5, .5), this.y + p.y + .1, this.z + rr(-.5, .5), 3, .55, { speed: 1.2, a: .4 }); sfx('hammer', this.x, this.z, .7, rnd()); } }
      }
      this.em.on = damp(this.em.on, 0, 4, dt);
      if (bt >= this.tEnd) this.finish();
      return;
    }
    this.appear = Math.min(1, this.appear + dt * 2.2);
    TOWER_STUN = this.stun > 0;
    if (TOWER_STUN) { this.stun -= dt; const k = Math.min(1, this.stun * 2); FX.add.push(this.x, this.y + 1.7, this.z, 4.2, 5.6, 0, 0, .2, .5, 1.2, .3 * k, 2, 0, 0, 0); if (rnd() < dt * 5) { const a = rnd() * TAU, h = rr(.6, 3); fxBolt([this.x + Math.cos(a) * .8, this.y + h, this.z + Math.sin(a) * .8], [this.x + Math.cos(a + 1.2) * .8, this.y + h + rr(-.5, .5), this.z + Math.sin(a + 1.2) * .8], .12, [.5, .85, 1.5], .03); } if (rnd() < dt * 18) fxPart(this.x + rr(-.7, .7), this.y + rr(.4, 3.2), this.z + rr(-.7, .7), 0, rr(-.5, .1), 0, rr(.4, .9), rr(.05, .08), .6, 1.1, 2.0, { drag: .5 }); }
    this.em.on = damp(this.em.on, TOWER_STUN ? .12 : 1, TOWER_STUN ? 8 : 3, dt);
    if (this.flame) this.flame.on = this.em.on; if (this.flame2) this.flame2.on = this.em.on;
    this.cool -= dt;
    if (this.kind === 'archer') this.updArcher(dt, d, lvl);
    else if (this.kind === 'bombard') this.updBombard(dt, d, lvl);
    else if (this.kind === 'spire') this.updSpire(dt, d, lvl);
    else if (this.kind === 'flame' || this.kind === 'ice') this.updSpray(dt, d, lvl, this.kind === 'ice');
    else if (this.kind === 'ballista') this.updBallista(dt, d, lvl);
    else this.updGuard(dt, d, lvl);
    TOWER_STUN = false;
  }
  updArcher(dt, d, lvl) {
    const tgt = findTarget(this.x, this.z, d.range[lvl], true, true);
    for (const a of this.archers) {
      const p = this.w(a.l, _ap), e = a.e; e.x = p.x; e.y = p.y - (1 - easeOut(this.appear)) * .5; e.z = p.z; e.scale = .82 * (.3 + .7 * this.appear);
      a.cool -= dt;
      if (tgt) {
        const T = clamp(Math.hypot(tgt.x - p.x, tgt.z - p.z) / 14, .22, .62), q = aimPoint(tgt, T, _ap2);
        a.yaw = angDamp(a.yaw, Math.atan2(q.x - p.x, q.z - p.z), 12, dt);
        e.pitch = clamp(Math.atan2(q.y - (p.y + 1), Math.hypot(q.x - p.x, q.z - p.z)) * .7 + .2, -.5, .6);
        a.draw = a.cool < .34 ? Math.min(1, a.draw + dt * 3.6) : Math.max(0, a.draw - dt * 6);
        if (a.cool <= 0 && a.draw > .95) {
          a.cool = d.rate[lvl] * rr(.9, 1.12); a.draw = 0;
          shootArrow(p.x + Math.sin(a.yaw) * .3, p.y + 1.0, p.z + Math.cos(a.yaw) * .3, tgt, d.dmg[lvl] * (perk('steel') ? 1.2 : 1), this);
          sfx('bow', p.x, p.z, .6, rnd());
        }
      } else { a.draw = Math.max(0, a.draw - dt * 3); a.yaw = angDamp(a.yaw, this.yaw + Math.sin(G.t * .5 + a.l[0] * 3) * .5, 2, dt); e.pitch = damp(e.pitch, 0, 4, dt); if (a.cool < .3) a.cool = .3; }
      e.yaw = a.yaw; e.draw = a.draw;
      rigHuman(KIT.foot, SPEC.foot, e);
    }
  }
  updBombard(dt, d, lvl) {
    const tgt = findTarget(this.x, this.z, d.range[lvl], false, true, d.minRange);
    this.recoil = Math.max(0, this.recoil - dt * 1.6);
    let aligned = false;
    if (tgt) {
      const dist = Math.hypot(tgt.x - this.x, tgt.z - this.z), T = clamp(dist / 7.2, .75, 1.45), q = aimPoint(tgt, T, _ap2);
      const want = Math.atan2(q.x - this.x, q.z - this.z); this.gunYaw = angDamp(this.gunYaw, want, 5, dt); aligned = Math.abs(angDiff(this.gunYaw, want)) < .12;
      if (aligned && this.cool <= 0) {
        this.cool = d.rate[lvl] * rr(.95, 1.08); this.recoil = 1;
        this.carriage.updateMatrixWorld(true); const mz = _tv.set(0, 0, this.mounts.gunLen - .2).applyMatrix4(this.barrel.matrixWorld);
        const gy = G.B.heightAt(q.x, q.z);
        G.shells.push({ x0: mz.x, y0: mz.y, z0: mz.z, tx: q.x, ty: Math.max(gy, q.y - tgt.hitH) + .05, tz: q.z, t: 0, T, dmg: d.dmg[lvl], splash: d.splash[lvl] * (perk('powder') ? 1.25 : 1), tower: this, x: mz.x, y: mz.y, z: mz.z, sm: 0, arc: 1.5 + dist * .2 });
        const dx = Math.sin(this.gunYaw), dz = Math.cos(this.gunYaw);
        lightFlash(mz.x, mz.y + .2, mz.z, 0xffc880, 420, .16, 15);
        fxTimed(5, mz.x + dx * .2, mz.y + .1, mz.z + dz * .2, 1.9, 1.9, 4, 3, 1.6, 1, .1); fxTimed(3, mz.x + dx * .3, mz.y + .12, mz.z + dz * .3, .9, .9, 4, 3.2, 2.2, 1, .2, { grow: .8 });
        for (let i = 0; i < 6; i++) fxSmoke(mz.x + dx * .3, mz.y + .1, mz.z + dz * .3, dx * rr(1, 3.4) + rr(-.5, .5), rr(.3, 1.2), dz * rr(1, 3.4) + rr(-.5, .5), rr(1.2, 2.4), rr(.35, .6), .9, .3, .29, .28, .5, { drag: 2.2, rise: .2 });
        fxSparks(mz.x + dx * .2, mz.y, mz.z + dz * .2, 8, 5, 3, 1.8, .6, { lo: 0, hi: .6 });
        sfx('cannon', this.x, this.z, 1, lvl / 2); FX.shake = Math.min(1, FX.shake + .12);
      }
    } else this.gunYaw = angDamp(this.gunYaw, this.yaw + Math.sin(G.t * .3 + this.idx) * .7, 1.2, dt);
    this.carriage.rotation.y = this.gunYaw - this.yaw;
    const k = this.recoil; this.barrel.position.z = -.3 * k * k; this.barrel.rotation.x = -.42 - .1 * k * k;
    if (this.cool > 0 && this.cool < 1.2 && rnd() < dt * 5) { this.carriage.updateMatrixWorld(true); const mz = _tv.set(0, 0, this.mounts.gunLen - .2).applyMatrix4(this.barrel.matrixWorld); fxSmoke(mz.x, mz.y, mz.z, rr(-.1, .1), rr(.3, .6), rr(-.1, .1), 1.2, .18, .35, .3, .3, .3, .22, { drag: 1 }); }
  }
  updSpire(dt, d, lvl) {
    const tgt = findTarget(this.x, this.z, d.range[lvl], true, true);
    const was = this.charge;
    this.charge = tgt ? Math.min(1, this.charge + dt / d.rate[lvl]) : Math.max(0, this.charge - dt * .25);
    if (was < .68 && this.charge >= .68 && tgt) sfx('charge', this.x, this.z, .5);
    const c = this.charge, pulse = .85 + .15 * Math.sin(G.t * (6 + c * 20));
    this.spin += dt * (.8 + c * 5); this.core.rotation.y = this.spin; this.core.position.y = Math.sin(G.t * 1.6 + this.idx) * .05;
    this.shards.forEach((s, i) => { const a = this.spin * .7 + i * TAU / this.shards.length; s.position.set(Math.cos(a) * .58, Math.sin(a * 1.3) * .14 - .05, Math.sin(a) * .58); s.rotation.y = -a * 2; });
    if (this.ringG) this.ringG.rotation.y = -this.spin * .25;
    const k = (.9 + 4.5 * c * c) * pulse * this.appear; this.cmat.color.setRGB(.28 * k, .62 * k, 1.15 * k);
    this.em.I = (d.light[lvl] + 70 * c * c) * pulse;
    const cp = this.w(this.mounts.crystal, _ap);
    FX.add.push(cp.x, cp.y, cp.z, 1.5 + c, 1.5 + c, 0, 0, .25, .55, 1.0, (.1 + .22 * c) * pulse, 2, 0, 0, 0);
    if (c > .5 && rnd() < dt * 14 * c) { const a = rnd() * TAU; fxBolt([cp.x, cp.y, cp.z], [cp.x + Math.cos(a) * .7, cp.y + rr(-.5, .5), cp.z + Math.sin(a) * .7], .1, [.45, .7, 1.4], .035); }
    if (c >= 1 && tgt) {
      this.charge = 0; let from = [cp.x, cp.y, cp.z], cur = tgt, dmg = d.dmg[lvl]; const hit = [];
      for (let j = 0, nj = d.jumps[lvl] + (perk('coils') ? 1 : 0); j < nj && cur; j++) {
        hit.push(cur); const to = [cur.x, cur.y + cur.hitH, cur.z];
        fxBolt(from, to, .26 - j * .015, [.5, .78, 1.6], .1 - j * .008);
        fxSparks(to[0], to[1], to[2], 5, 3.5, 1.2, 2, 4, { grav: 3, size: .06 }); fxTimed(2, to[0], to[1], to[2], 1.6, 1.6, .5, .9, 2, .7, .16);
        const cx = cur.x, cz = cur.z; slowMonster(cur, d.slow[lvl], d.slowT[lvl]); hitMonster(cur, dmg, 'bolt', 0, 0, this);
        dmg *= .86; from = to; let nb = null, nd = 3.0 * 3.0;
        for (const m of G.mons) { if (m.dead || m.hp <= 0 || !m.vis || hit.includes(m)) continue; const dd = dist2(cx, cz, m.x, m.z); if (dd < nd) { nd = dd; nb = m; } }
        cur = nb;
      }
      lightFlash(tgt.x, tgt.y + 1.2, tgt.z, 0x9fd0ff, 520, .22, 16); lightFlash(cp.x, cp.y, cp.z, 0x9fd0ff, 300, .18, 12);
      sfx('zap', this.x, this.z, 1, lvl / 2); FX.shake = Math.min(1, FX.shake + .08);
    }
  }
  updSpray(dt, d, lvl, ice) {
    const R = d.range[lvl], tgt = findTarget(this.x, this.z, R, d.air, d.ground), mt = this.mounts;
    let want = this.yaw + Math.sin(G.t * .3 + this.idx) * .7, pw = 0, aim = false;
    this.turret.updateMatrixWorld(true); const tip = _tv.set(0, 0, mt.nozLen - .1).applyMatrix4(this.noz.matrixWorld);
    if (tgt) {
      want = Math.atan2(tgt.x - this.x, tgt.z - this.z); aim = Math.abs(angDiff(this.gunYaw, want)) < .35;
      pw = clamp(Math.atan2(tgt.y + tgt.hitH * .5 - tip.y, Math.max(.5, Math.hypot(tgt.x - tip.x, tgt.z - tip.z) * .8)), -.6, .7);
    }
    this.gunYaw = angDamp(this.gunYaw, want, tgt ? 7 : 1.2, dt); this.gunPitch = damp(this.gunPitch, pw, 5, dt);
    this.turret.rotation.y = this.gunYaw - this.yaw; this.noz.rotation.x = -this.gunPitch;
    const was = this.spray; this.spray = aim ? Math.min(1, this.spray + dt * 6) : Math.max(0, this.spray - dt * 4);
    const k = this.spray, cp = Math.cos(this.gunPitch), hx = Math.sin(this.gunYaw), hz = Math.cos(this.gunYaw), dx = hx * cp, dy = Math.sin(this.gunPitch), dz = hz * cp;
    FX.add.push(tip.x, tip.y, tip.z, .16, .16, 0, 0, .6, .9, 2.2, .5 + .3 * Math.sin(G.t * 23 + this.idx), 0, 0, 0, 0);
    if (was <= .05 && k > .05) sfx(ice ? 'frost' : 'ignite', this.x, this.z, .5, rnd());
    if (k > .02) {
      const fl = .8 + .2 * Math.sin(G.t * 31 + this.idx * 3);
      this.puff += dt * 55 * k;
      while (this.puff > 1) {
        this.puff -= 1; const p = this.puffs[this.pi++ % this.puffs.length], sp = rr(.85, 1.1) * R * 3.3, ox = rr(-d.cone, d.cone) * .75, oy = rr(-d.cone, d.cone) * .35;
        p.x = tip.x; p.y = tip.y; p.z = tip.z; p.vx = (dx + hz * ox) * sp; p.vy = (dy + oy) * sp; p.vz = (dz - hx * ox) * sp; p.t = 0; p.life = rr(.38, .5); p.s = rr(.25, .4); p.seed = rnd() * 50; p.ex = p.rx = p.x; p.ey = p.ry = p.y; p.ez = p.rz = p.z; p.f = FX.frameN;
        if (rnd() < .6) { if (ice) fxPart(tip.x, tip.y, tip.z, p.vx * rr(.6, 1), p.vy * rr(.6, 1), p.vz * rr(.6, 1), rr(.4, .7), rr(.04, .07), 1.4, 2.0, 2.8, { drag: 2, grav: 1.5, wob: 1 }); else fxPart(tip.x, tip.y, tip.z, p.vx * rr(.6, 1), p.vy * rr(.6, 1) + .5, p.vz * rr(.6, 1), rr(.3, .5), rr(.05, .08), 2.8, 1.5, .3, { drag: 2, rise: 2 }); }
      }
      for (let i = 1; i <= 5; i++) { const u = i / 5, w = (.35 + u * 1.5) * k; FX.add.push(tip.x + dx * R * .85 * u, tip.y + dy * R * .85 * u + u * .25, tip.z + dz * R * .85 * u, w, w, 0, 0, ice ? .35 : 2.2, ice ? .6 : .95, ice ? 1.3 : .22, (ice ? .2 : .3) * (1 - u * .5) * fl, 2, 0, 0, 0); }
      if (rnd() < dt * 10 * k) { if (ice) fxSmoke(tip.x + dx * R * .8, tip.y + dy * R * .8, tip.z + dz * R * .8, rr(-.4, .4), rr(-.2, .1), rr(-.4, .4), rr(1, 1.6), .4, .9, .75, .84, .95, .3, { drag: 1.5 }); else fxSmoke(tip.x + dx * R * .8, tip.y + dy * R * .8 + .3, tip.z + dz * R * .8, rr(-.3, .3), rr(.6, 1.2), rr(-.3, .3), rr(.8, 1.4), .3, .6, .16, .14, .13, .35, { drag: 1.2, rise: .3 }); }
      this.em.I = d.light[lvl] + (ice ? 110 : 170) * k * fl; this.em.x = lerp(this.lx, tip.x + dx * R * .5, k); this.em.y = lerp(this.ly, tip.y + .3, k); this.em.z = lerp(this.lz, tip.z + dz * R * .5, k);
      this.em.dx = hx; this.em.dz = hz;
    } else { this.em.I = d.light[lvl]; this.em.x = this.lx; this.em.y = this.ly; this.em.z = this.lz; }
    const dr = Math.exp(-2.4 * dt);
    for (const p of this.puffs) {
      if (p.t >= p.life) continue; p.t += dt; p.vx *= dr; p.vy = p.vy * dr + (ice ? -.4 : 1.6) * dt; p.vz *= dr; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      const u = Math.min(1, p.t / p.life), w = p.s + u * (ice ? 1.5 : 1.3);
      if (p.f !== FX.frameN) { p.f = FX.frameN; p.rx = p.ex; p.ry = p.ey; p.rz = p.ez; } p.ex = p.x; p.ey = p.y; p.ez = p.z;
      if (ice) { FX.alpha.push(p.x, p.y, p.z, w, w, p.seed, 0, .8, .9, 1.0, .6 * (1 - u) * Math.min(1, u * 6), 0, p.seed, u, 0, p.rx, p.ry, p.rz); FX.add.push(p.x, p.y, p.z, w * .8, w * .8, 0, 0, .25, .5, 1.1, .3 * (1 - u), 2, 0, 0, 0, p.rx, p.ry, p.rz); }
      else FX.add.push(p.x, p.y, p.z, w, w, p.seed, 0, 2.2, 1.8, 1.4, 1, 3, p.seed, u, 0, p.rx, p.ry, p.rz);
    }
    if (k > .5 && this.cool <= 0) {
      this.cool = d.rate; const r2 = R * R, cc = Math.cos(d.cone);
      for (const m of G.mons) {
        if (m.dead || m.hp <= 0 || !m.vis || m.dying) continue; if (m.fly ? !d.air : !d.ground) continue;
        const ex = m.x - this.x, ez = m.z - this.z, l2 = ex * ex + ez * ez; if (l2 > r2) continue;
        const l = Math.sqrt(l2) || 1; if (ex * hx + ez * hz + m.rad < cc * l) continue;
        if (ice) { freezeMonster(m, Math.min(.85, d.slow[lvl] + (perk('frostbite') ? .1 : 0)), d.slowT); hitMonster(m, d.dmg[lvl] * d.rate, 'frost', ex / l, ez / l, this); }
        else { burnMonster(m, d.burn[lvl] * (perk('oil') ? 1.5 : 1), d.burnT, this); hitMonster(m, d.dmg[lvl] * d.rate, 'fire', ex / l, ez / l, this); }
      }
      sfx(ice ? 'frost' : 'flame', this.x, this.z, .7, lvl / 2);
    }
  }
  updBallista(dt, d, lvl) {
    const tgt = findTough(this.x, this.z, d.range[lvl]), mt = this.mounts, rate = d.rate[lvl];
    this.recoil = Math.max(0, this.recoil - dt * 2.5);
    if (this.cool < rate * .7) this.draw = Math.min(1, this.draw + dt * 1.4);
    if (tgt) {
      const dist = Math.hypot(tgt.x - this.x, tgt.z - this.z), q = aimPoint(tgt, dist / 24, _ap2), want = Math.atan2(q.x - this.x, q.z - this.z);
      this.gunYaw = angDamp(this.gunYaw, want, 4, dt);
      if (this.cool <= 0 && this.draw >= 1 && Math.abs(angDiff(this.gunYaw, want)) < .06) {
        this.cool = rate; this.recoil = 1; this.draw = 0;
        this.carriage.updateMatrixWorld(true); const mz = _tv.set(0, .66, this.zf + .2).applyMatrix4(this.carriage.matrixWorld);
        shootBolt(mz.x, mz.y, mz.z, q.x, q.y, q.z, d.range[lvl], d.dmg[lvl], d.pierce[lvl] + (perk('barbs') ? 1 : 0), d.knock[lvl], this);
        fxDust(mz.x, mz.y - .1, mz.z, 3, .5, { speed: 1.4, a: .35 }); sfx('ballista', this.x, this.z, 1, lvl / 2); FX.shake = Math.min(1, FX.shake + .06);
      }
    } else this.gunYaw = angDamp(this.gunYaw, this.yaw + Math.sin(G.t * .25 + this.idx) * .6, 1, dt);
    const ry = this.gunYaw - this.yaw, k = this.recoil * this.recoil;
    this.carriage.rotation.y = ry; this.carriage.position.set(mt.gun[0] - Math.sin(ry) * .15 * k, mt.gun[1], mt.gun[2] - Math.cos(ry) * .15 * k);
    const bw = mt.bowW, tz = this.zf - .34, nz = tz - this.pull * this.draw, vz = nz - tz, len = Math.hypot(bw, vz);
    this.strL.position.set(-bw, .58, tz); this.strL.rotation.y = Math.atan2(bw, vz); this.strL.scale.z = len;
    this.strR.position.set(bw, .58, tz); this.strR.rotation.y = Math.atan2(-bw, vz); this.strR.scale.z = len;
    this.loaded.visible = this.draw > .9; this.loaded.position.set(0, .68, nz + .76);
  }
  updGuard(dt, d, lvl) {
    for (let i = this.men.length - 1; i >= 0; i--) if (this.men[i].gone) this.men.splice(i, 1);
    if (this.men.length < d.n[lvl]) { this.respawn -= dt; if (this.respawn <= 0) { this.respawn = this.men.length === 0 && G.t < 4 ? .5 : d.rate[lvl]; spawnFootman(this); } }
  }
  dispose() { this.alive = false; this.em.alive = false; LT.emitters[this.idx] = null; this.clearModel(false); R.scene.remove(this.group); this.pad.tower = null; }
}
const _ap2 = { x: 0, y: 0, z: 0, tx: 0, tz: 0 };

function shootArrow(x, y, z, m, dmg, tower) {
  const dist = Math.hypot(m.x - x, m.z - z), T = clamp(dist / 14, .22, .62), q = aimPoint(m, T, _ap2);
  G.arrows.push({ x0: x, y0: y, z0: z, tx: q.x, ty: q.y, tz: q.z, t: 0, T, m, dmg, tower, x, y, z, dx: 0, dy: 0, dz: 1, arc: .25 + dist * .07, alive: true, lI: 22, lCol: 0xff9040, lx: x, ly: y, lz: z, lseed: rnd() * 9, ember: 0 });
}
function shootBolt(x, y, z, tx, ty, tz, range, dmg, pierce, knock, tower) {
  const ex = tx - x, ey = ty - y, ez = tz - z, l = Math.hypot(ex, ey, ez) || 1;
  G.spears.push({ x, y, z, dx: ex / l, dy: ey / l, dz: ez / l, left: range + 2, sp: 24, dmg, pierce, knock, tower, hit: [null, null, null, null, null], nh: 0 });
}
function arrowMatrix(x, y, z, dx, dy, dz) { _tq.setFromUnitVectors(_tz, _tv.set(dx, dy, dz).normalize()); return _tm.compose(_tv.set(x, y, z), _tq, _ts.set(1, 1, 1)); }
function updateProjectiles(dt) {
  const A = G.arrows, B = G.B;
  for (let i = A.length - 1; i >= 0; i--) {
    const a = A[i]; a.t += dt; const u = Math.min(1, a.t / a.T), m = a.m;
    if (m && !m.dead && m.hp > 0) { const q = aimPoint(m, Math.max(0, a.T - a.t), _ap2), k = Math.min(1, dt * 9); a.tx = lerp(a.tx, q.x, k); a.ty = lerp(a.ty, q.y, k); a.tz = lerp(a.tz, q.z, k); }
    const px = a.x, py = a.y, pz = a.z;
    a.x = lerp(a.x0, a.tx, u); a.z = lerp(a.z0, a.tz, u); a.y = lerp(a.y0, a.ty, u) + a.arc * 4 * u * (1 - u);
    const dx = a.x - px, dy = a.y - py, dz = a.z - pz, l = Math.hypot(dx, dy, dz) || 1; a.dx = dx / l; a.dy = dy / l; a.dz = dz / l;
    a.lx = a.x; a.ly = a.y; a.lz = a.z;
    KIT.arrow.put(arrowMatrix(a.x, a.y, a.z, a.dx, a.dy, a.dz), 0, null);
    const hx = a.x + a.dx * .25, hy = a.y + a.dy * .25, hz = a.z + a.dz * .25;
    FX.segs.push(hx, hy, hz, .055, hx - a.dx * .95, hy - a.dy * .95, hz - a.dz * .95, .0, 2.6, 1.05, .25, .85);
    FX.add.push(hx, hy, hz, .3, .3, 0, 0, 3.6, 1.9, .5, 1, 0, 0, 0, 0); FX.add.push(hx, hy, hz, 1.0, 1.0, 0, 0, 1, .45, .12, .22, 2, 0, 0, 0);
    a.ember += dt * 26; while (a.ember > 1) { a.ember -= 1; fxPart(hx, hy, hz, rr(-.4, .4), rr(-.1, .6), rr(-.4, .4), rr(.25, .6), .05, 2.6, 1.1, .2, { drag: 1.5, rise: .6 }); }
    if (u >= 1) {
      a.alive = false; swapRemove(A, i);
      if (m && !m.dead && m.hp > 0 && dist2(a.tx, a.tz, m.x, m.z) < 1.0) {
        fxSparks(a.x, a.y, a.z, 5, 3, 3, 1.5, .4, { size: .055, grav: 6 }); fxTimed(2, a.x, a.y, a.z, .9, .9, 1.6, .8, .25, .8, .12);
        sfx('arrowHit', a.x, a.z, .55, rnd()); hitMonster(m, a.dmg, 'arrow', a.dx, a.dz, a.tower);
      } else if (!m || !m.fly) {
        const gy = B.heightAt(a.x, a.z);
        G.stuck.push({ x: a.x, y: gy + .12, z: a.z, dx: a.dx, dy: Math.min(-.5, a.dy), dz: a.dz, life: 3.2 });
        fxSparks(a.x, gy + .1, a.z, 3, 2, 3, 1.5, .4, { size: .05 });
      }
    }
  }
  const Sp = G.spears;
  for (let i = Sp.length - 1; i >= 0; i--) {
    const b = Sp[i], st = Math.min(b.left, b.sp * dt), x0 = b.x, z0 = b.z;
    b.x += b.dx * st; b.y += b.dy * st; b.z += b.dz * st; b.left -= st;
    const sx = b.x - x0, sz = b.z - z0, l2 = sx * sx + sz * sz || 1e-6;
    for (const m of G.mons) {
      if (b.nh >= b.pierce) break;
      if (m.dead || m.hp <= 0 || !m.vis || m.fly || m.dying || m.eth || b.hit.includes(m)) continue;
      const u = clamp(((m.x - x0) * sx + (m.z - z0) * sz) / l2, 0, 1), px = x0 + sx * u - m.x, pz = z0 + sz * u - m.z, rr2 = m.rad + .25;
      if (px * px + pz * pz > rr2 * rr2 || Math.abs(b.y - (m.y + m.hitH)) > m.hitH + .9) continue;
      b.hit[b.nh++] = m;
      fxSparks(m.x, m.y + m.hitH, m.z, 6, 3.5, 2.6, 2.2, 1.6, { size: .06, grav: 6 }); fxDust(m.x, m.y + .1, m.z, 2, .5, { a: .35 });
      sfx('arrowHit', m.x, m.z, .9, rnd()); FX.shake = Math.min(1, FX.shake + .05);
      if (!hitMonster(m, b.dmg, 'spear', 0, 0, b.tower)) m.ks -= b.knock * 7 / Math.sqrt(m.mass);
      b.dmg *= .8;
    }
    KIT.bolt.put(arrowMatrix(b.x, b.y, b.z, b.dx, b.dy, b.dz), 0, null);
    FX.segs.push(b.x - b.dx * .7, b.y - b.dy * .7, b.z - b.dz * .7, .04, b.x - b.dx * 2.2, b.y - b.dy * 2.2, b.z - b.dz * 2.2, 0, .9, .8, .7, .35);
    if (b.nh >= b.pierce) { swapRemove(Sp, i); continue; }
    const gy = B.heightAt(b.x, b.z);
    if (b.left <= 0 || b.y < gy + .1) { swapRemove(Sp, i); G.stuck.push({ x: b.x, y: gy + .35, z: b.z, dx: b.dx, dy: Math.min(-.5, b.dy), dz: b.dz, life: 3.2, big: true }); fxDust(b.x, gy + .1, b.z, 3, .5, { a: .35 }); }
  }
  const St = G.stuck;
  for (let i = St.length - 1; i >= 0; i--) {
    const s = St[i]; s.life -= dt; if (s.life <= 0) { swapRemove(St, i); continue; }
    (s.big ? KIT.bolt : KIT.arrow).put(arrowMatrix(s.x, s.y - Math.max(0, .5 - s.life) * .5, s.z, s.dx, s.dy, s.dz), 0, null);
    if (!s.big && s.life > 1.4) { FX.add.push(s.x - s.dx * .25, s.y - s.dy * .25 + .04, s.z - s.dz * .25, .2, .2, 0, 0, 3, 1.4, .3, Math.min(1, (s.life - 1.4)), 0, 0, 0, 0); if (rnd() < dt * 5) fxPart(s.x, s.y + .1, s.z, rr(-.1, .1), rr(.4, .9), rr(-.1, .1), .6, .045, 2.4, 1, .2, { drag: .5, wob: 1 }); }
  }
  const Sh = G.shells;
  for (let i = Sh.length - 1; i >= 0; i--) {
    const s = Sh[i]; s.t += dt; const u = Math.min(1, s.t / s.T);
    s.x = lerp(s.x0, s.tx, u); s.z = lerp(s.z0, s.tz, u); s.y = lerp(s.y0, s.ty, u) + s.arc * 4 * u * (1 - u);
    _tm.compose(_tv.set(s.x, s.y, s.z), _tq.setFromAxisAngle(_tz, s.t * 9), _ts.set(1, 1, 1)); KIT.shell.put(_tm, 0, null);
    FX.add.push(s.x, s.y + .1, s.z, .3, .3, 0, 0, 3.2, 1.5, .3, 1, 0, 0, 0, 0);
    s.sm += dt * 30; while (s.sm > 1) { s.sm -= 1; fxSmoke(s.x, s.y, s.z, rr(-.1, .1), rr(0, .2), rr(-.1, .1), rr(.5, .9), .16, .3, .26, .25, .25, .32, { drag: 1 }); if (rnd() < .5) fxPart(s.x, s.y, s.z, rr(-.5, .5), rr(-.2, .5), rr(-.5, .5), .4, .05, 2.5, 1.1, .2, { grav: 2 }); }
    if (u >= 1) { swapRemove(Sh, i); explodeAt(s.tx, s.ty, s.tz, s.dmg, s.splash, s.tower); }
  }
}
function explodeAt(x, y, z, dmg, splash, tower) {
  const sc = splash / 1.7;
  fxExplosion(x, y, z, sc); addRipple(x, z, RIPPLE.blast * sc, tower ? .5 : 1);
  FX.decals.add(G.B.heightAt, x, z, splash * 1.2, .016, .013, .011, .85, 45);
  sfx('explode', x, z, 1, clamp(sc - .6, 0, 1));
  for (const m of G.mons) {
    if (m.dead || m.hp <= 0 || m.fly || !m.vis) continue;
    const d = Math.hypot(m.x - x, m.z - z); if (d > splash + m.rad) continue;
    const k = lerp(1, .45, sat(d / splash)), l = d || 1;
    hitMonster(m, dmg * k, 'blast', (m.x - x) / l, (m.z - z) / l, tower);
  }
  for (let i = 0; i < 5; i++) { _tm.compose(_tv.set(x + rr(-.3, .3), y + .2, z + rr(-.3, .3)), _tq.set(rr(-1, 1), rr(-1, 1), rr(-1, 1), 1).normalize(), _ts.set(.6, .6, .6)); addDebris(KIT.rubble, _tm, [.5, .45, .4], rr(-3, 3), rr(3, 6), rr(-3, 3), rr(4, 10), rr(1.6, 2.6)); }
}
