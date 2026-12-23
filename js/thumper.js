// Wicker siege mortar. The crew, tackle and gun share one model space: +x downrange,
// +y on the slow-match side. The trunnions stay on the carriage as the tube elevates.
const Thumper = (() => {
  const { add, sub, mix, norm, mul, cols, euler, track, clamp, bump, plateXZ, plate } = Swordsman.kit;
  const { sin, cos, PI } = Math, TAU = 2 * PI;
  const FRAMES = { i: 32, w: 16, p: 9, k: 36, pre: 7, d: 22 }, IDLE_T = 4.6;
  const FALLS = [{ big: true, thud: .58, clang: .72, drop: [7, 21] }, { big: true, thud: .51, clang: .69, drop: [-14, -22] }];
  const RADIUS = 7, STRIDE = TAU * RADIUS * 5 / 32; // five spokes per two steps
  const oak = '#986037', dark = '#58351f', ash = '#bf8b51', iron = '#535761', steel = '#a1a3a2',
    brass = '#d5a34d', cord = '#e1bb79', reed = '#c38a44', soot = '#27232a';
  const smooth = (t, a, b) => { const k = clamp((t - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
  const local = (p, R) => q => add(p, mul(R, q));
  const line = (m, a, b, r, c, tx) => m.cyl(...a, ...b, r, r, c, tx);

  // Time .5 is the simulation shot. Drop the muzzle within the loader's reach,
  // lift the round to the lip, seat it, withdraw the rammer and re-elevate.
  const drill = track({ angle: .72, kick: 0, roll: 0, brace: 0, reach: 0, fetch: 0, load: 0, ram: 0 }, [
    [0, {}], [.24, { angle: .84, brace: .7 }], [.44, { angle: .91, brace: 1 }], [.5, { angle: .91, brace: 1 }],
    [.518, { angle: 1.01, kick: 1, roll: -2.7, brace: 1 }], [.557, { angle: .81, kick: .16, roll: -1.8, brace: .87 }],
    [.59, { angle: .87, roll: -2, brace: .6, fetch: .48 }], [.67, { angle: .47, roll: -.8, fetch: 1, brace: .2 }],
    [.735, { angle: .3, fetch: .45, reach: .42, load: .32 }], [.79, { angle: .29, reach: 1, load: 1 }],
    [.82, { angle: .29, reach: 1, load: 1, ram: .15 }], [.86, { angle: .29, reach: .83, load: .36, ram: 1 }],
    [.91, { angle: .37, reach: .48, ram: .42 }], [.96, { angle: .62, reach: .1 }], [1, {}],
  ]);
  function pose(act, t = 0, n = 0) {
    const firing = act === 'blow', walking = act === 'walk', dying = act === 'fall';
    const o = drill(firing ? t : 0), ph = TAU * t;
    o.t = t; o.act = act; o.haul = walking ? 1 : act === 'pack' ? smooth(t, 0, 1) : 0;
    o.walk = walking; o.fall = dying ? t : 0; o.side = n ? -1 : 1;
    o.bob = walking ? .32 * sin(2 * ph - .7) : 0;
    o.sway = walking ? -.4 + .32 * sin(ph - .9) : firing ? -o.kick + .42 * bump(t, .53, .62) : .11 * sin(ph);
    o.spin = (walking ? 5 * PI / 4 * t : 0) + o.roll / RADIUS;
    o.break = smooth(o.fall, .12, .58); o.angle -= .13 * o.haul + .66 * o.break;
    o.angle += o.bob * .05 + .12 * bump(o.fall, .58, .77);
    o.pivot = [-4 + o.roll, 0, 18 + o.bob - 5.5 * o.break];
    o.dir = [cos(o.angle), 0, sin(o.angle)];
    o.origin = add(o.pivot, o.dir, -3.2 * o.kick);
    o.lip = add(o.origin, o.dir, 17.6);
    return o;
  }
  const firingLip = pose('blow', .5).lip;
  const muzzle = () => firingLip;

  // The local z axis follows the bore, keeping the courses of woven willow and
  // twisted lashings perpendicular to it. The muzzle has an open, bevelled lip.
  function tube(m, o) {
    const d = o.dir;
    m.frame(cols([d[2], 0, -d[0]], [0, 1, 0], d), o.origin);
    m.el(0, 0, -3.4, 7, 7, 5.4, iron, 'm');
    m.post(0, 0, -9.1, 2.5, 2, 3.6, steel, 'm'); m.el(0, 0, -9.6, 1.8, 1.8, 1.6, iron, 'm');
    m.post(0, 0, -4.6, 16.8, 7.5, 6.55, reed, 'r');
    for (const [z, r, h, c, tx] of [[-5.4, 7.65, 1.25, iron, 'm'], [-4.2, 7.75, .7, cord, 't'],
      [-2.8, 7.57, .5, dark, 't'], [2.5, 7.45, .6, dark, 't'], [3, 7.46, 1.55, 'T'], [4.5, 7.3, .5, brass, 'm'],
      [10.6, 6.98, .65, dark, 't'], [11.2, 7.15, .8, cord, 't'], [12, 6.85, 4, iron, 'm'], [12, 7.05, .52, steel, 'm'],
      [15.4, 7.3, .65, soot, 'm']]) m.post(0, 0, z, h, r, r - .06, c, tx);
    // A dark recess, with a real inner wall visible at grazing angles.
    m.post(0, 0, 15.95, .14, 6.9, 6.9, '#100e16');
    const at = (a, r) => [r * cos(a), r * sin(a)];
    for (let i = 0; i < 24; i++) {
      const a = TAU * i / 24, b = TAU * (i + 1) / 24;
      plate(m, [at(a, 4.65), at(a, 7.45), at(b, 7.45), at(b, 4.65)], .8, '#82858a', 'n', 16.8);
      plate(m, [at(a, 7.1), at(a, 7.46), at(b, 7.46), at(b, 7.1)], .17, steel, 'm', 17.47);
      plate(m, [at(a, 4.54), at(a, 4.8), at(b, 4.8), at(b, 4.54)], .71, soot, '', 16.8);
      if (!(i % 3)) m.el(...at(a, 6.58), 17.62, .32, .32, .16, iron, 'm');
    }
    for (const y of [-1, 1]) {
      m.box(-5.3, y * 5.35, 3.8, .95, .79, .9, brass, 'm', 0, -y * .78);
      m.el(-5.95, y * 5.75, 3.8, .42, .42, .42, iron, 'm');
    }
    for (const z of [6.5, 9.2]) m.limb(-6.6, 0, z, -8.55, 0, z, .44, .52, iron, 'm');
    m.limb(-8.55, 0, 6.5, -8.55, 0, 9.2, .52, .52, steel, 'm');
    m.cyl(0, 5, -5.7, 0, 7.2, -5.7, .95, .72, brass, 'm');
    m.frame();
  }

  function wheel(m, o, x, s) {
    const loose = s === o.side && x > 0 ? smooth(o.fall, .16, .74) : 0;
    const spin = o.spin + loose * 2.6, tilt = loose * s * 1.52;
    const hub = [x + o.roll + 8 * loose, s * (11.1 + 12 * loose), RADIUS - 5.3 * loose + 2 * bump(o.fall, .25, .68)];
    m.frame(euler(0, 0, tilt), hub);
    // Forged tyre, oak felloes and eight individually mortised spokes.
    const rim = (a, r) => [cos(a) * r, sin(a) * r];
    for (let i = 0; i < 16; i++) {
      const a = i * PI / 8 - spin, b = a + PI / 8;
      const arc = (r, R) => [rim(a, r), rim(a, R), rim(b, R), rim(b, r)];
      plateXZ(m, arc(5.15, 6.58), 1.03, oak, 'o'); plateXZ(m, arc(6.33, 7.08), 1.16, iron, 'm');
      if (i & 1) continue;
      m.cyl(cos(a), 0, sin(a), 5.5 * cos(a), 0, 5.5 * sin(a), .75, .5, ash, 'o');
      m.el(6.65 * cos(a), s * 1.19, 6.65 * sin(a), .32, .23, .32, steel, 'm');
    }
    for (const [a, b, r, c] of [[-1.6, 1.3, 2.15, dark], [1.2, 1.8, 2.35, steel], [1.8, 2.4, 1.9, 'T'], [2.3, 3, 1.22, iron], [2.9, 3.25, .68, brass]])
      m.cyl(0, s * a, 0, 0, s * b, 0, r, r, c, 'm');
    m.frame();
  }

  function doll(m, p, sway) {
    const q = (z, y = 0) => add(p, [sway * z * .52, y, -z]);
    line(m, p, q(1.5), .21, cord); m.el(...q(2), .75, .75, .8, cord, 'y');
    line(m, q(3, -1.55), q(3, 1.55), .36, reed); m.cyl(...q(2.55), ...q(4.2), .5, .82, cord, 'y');
    line(m, q(3.38), q(3.88), .78, 'T');
    for (const s of [-1, 1]) m.cyl(...q(4, s * .3), ...q(5.55, s * .74), .36, .5, cord, 'y');
  }

  const stock = [-17.3, -4.3, 15.4];
  function carriage(m, o) {
    m.frame(euler(0), [o.roll, 0, o.bob]);
    for (const x of [-14.6, 1.4]) m.cyl(x, -12, 7, x, 12, 7, 1.25, 1.25, dark, 'o');
    for (let i = 0; i < 6; i++) m.box(-6.8, i * 3 - 7.5, 8, 13.9, 1.46, 1, i % 2 ? oak : ash, 'o');
    // Woven crib across the front, capped with a pair of bound rails.
    m.box(4.85, 0, 10.92, .64, 7.6, 1.98, reed, 'v');
    for (const z of [9.32, 12.8]) m.cyl(5, -7.7, z, 5, 7.7, z, .51, .51, dark);
    for (const y of [-6.8, -3.3, 3.3, 6.8]) m.post(5.62, y, 9, 4.2, .32, .32, cord, 'y');
    for (const s of [-1, 1]) {
      m.box(-6.9, 8.45 * s, 8, 14, .86, 1.6, dark, 'o');
      m.box(-4, 7.5 * s, 11.6, 9.5, .86, 2.18, reed, 'l');
      const z = 18 - 5.5 * o.break;
      plateXZ(m, [[-13, 9], [-7, z + .8], [-1, z + .8], [5.4, 9]], .93, oak, 'o', 8.1 * s);
      for (const a of [-1, 1]) {
        const end = [-4 + a * 9, s * 8.85, 9], top = [-4 + a * 2.5, s * 8.85, z];
        line(m, end, top, .92, ash, 'o'); line(m, mix(end, top, .55), mix(end, top, .76), 1.04, iron, 'm');
        m.el(...add(mix(end, top, .64), [0, s, 0]), .43, .38, .43, steel, 'm');
      }
      m.box(-4, s * 8.7, z, 3.6, 1, 1, iron, 'm');
      m.cyl(-4, 6 * s, z, -4, 10.7 * s, z, 1.85, 2.15, iron, 'm');
      m.cyl(-4, 10.65 * s, z, -4, 11.25 * s, z, 1.53, 1.53, steel, 'm');
      m.el(-4, 11.4 * s, z, .82, .49, .82, brass, 'm');
      // Graduated brass quadrant and a pointer coupled to the barrel.
      const dial = (a, r) => [-4 + r * cos(a), z + r * sin(a)];
      for (let i = 0; i < 7; i++) {
        const a = -.42 + i * .22, b = a + .22;
        plateXZ(m, [dial(a, 3.3), dial(a, 4.35), dial(b, 4.35), dial(b, 3.3)], .4, brass, 'm', s * 9.74);
        const [x, h] = dial(a, 3.85); m.el(x, s * 10.17, h, .18, .16, .22, dark);
      }
      const [px, pz] = dial(o.angle, 4.8);
      m.cyl(-4, 10.3 * s, z, px, 10.3 * s, pz, .54, .21, 'D');
      m.el(px, 10.3 * s, pz, .45, .34, .45, 'T');
      for (const x of [6, -19.8]) {
        m.box(x, s * 8.35, 8.1, 1.08, 1.28, 1.85, iron, 'm');
        m.el(x, s * 9.75, 8, .53, .36, .53, steel, 'm');
      }
      doll(m, [6.7, 7.5 * s, 7.4], o.sway * s);
    }
    // Powder keg, fuse bundle and open shot basket, strapped to the rear deck.
    m.post(-17.4, 4.45, 9, 6.4, 3.1, 3, oak, 'p');
    for (const z of [9.45, 12, 14.35]) m.post(-17.4, 4.45, z, .64, 3.26, 3.26, iron, 'm');
    m.post(-17.4, 4.45, 15.4, .27, 2.75, 2.75, ash, 'p'); m.post(-18, 5, 15.6, .6, .66, .66, dark);
    m.post(-17.3, -4.3, 9, 5.45, 3.65, 4.3, reed, 'r');
    for (const z of [9.25, 13.9]) m.post(-17.3, -4.3, z, .72, z < 10 ? 4 : 4.58, z < 10 ? 4 : 4.58, cord, 't');
    m.post(-17.3, -4.3, 14.6, .1, 3.9, 3.9, dark);
    for (let i = 0; i < 4; i++) {
      const a = .6 + i * PI / 2, p = add(stock, [2.49 * cos(a), 2.49 * sin(a), 0]);
      m.el(...p, 1.78, 1.78, 1.78, iron, 'm');
    }
    for (let i = -1; i <= 1; i++) line(m, [-19, 0, 9], [-21.6 + i, i * .67, 17.2 + sin(i)], .39, cord, 't');
    m.frame();
    for (const x of [-14.6, 1.4]) for (const s of [-1, 1]) wheel(m, o, x, s);
    tube(m, o);
  }

  // Figure the two men independently. While hauling, both feet follow distance travelled;
  // on deployment each man steps out around his own front wheel and turns to his station.
  function crew(o, s) {
    const gunner = s > 0, h = o.haul, t = o.t, ph = (t + (gunner ? 0 : .42)) % 1;
    const a = TAU * ph, step = o.walk ? sin(a) : 0, bob = o.walk ? -cos(2 * a - .5) : 0;
    const rest = o.act === 'idle', breath = rest ? sin(2 * a) : 0;
    const check = rest ? bump(ph, .42, .84) : 0, scan = rest ? bump(ph, .03, .36) : 0;
    const recoil = bump(o.act === 'blow' ? t : 0, .5, .594), duck = o.brace, travel = sin(PI * h);
    const fetch = gunner ? 0 : o.fetch, reach = gunner ? 0 : o.reach;
    const fall = smooth(o.fall, gunner === (o.side > 0) ? .06 : .18, .62), down = smooth(fall, .35, .98);
    const tumble = bump(o.fall, .6, .78), flinch = bump(o.fall, .01, .31);
    const x = (gunner ? -10 : 6 - 19 * fetch + 7.6 * reach) * (1 - h) + (gunner ? 19 : 13) * h;
    const y = s * (18 - 8.9 * h + 3.7 * travel - 4.9 * reach + 4 * fall);
    const yaw = ((gunner ? -.81 : 1.02 + 1.26 * fetch + .44 * reach) * (1 - h)) - s * .72 * travel;
    const pitch = .1 + .22 * h + .18 * duck + .1 * check + .32 * fetch + .36 * reach - .23 * recoil - .23 * flinch;
    const sink = -.7 + .26 * breath + .61 * bob - .47 * h - (gunner ? 6.1 : 2.65) * duck - 1.9 * fetch - 1.2 * travel;
    const root = [x + .34 * step - 3 * fall - 1.65 * recoil, y + .65 * step + .5 * breath + s * 1.3 * recoil, sink * (1 - fall) - 10.6 * fall + tumble];
    const face = yaw * (1 - down) + (s * PI / 2) * down, tip = (gunner === (o.side > 0) ? 1 : -1) * down;
    const foot = k => {
      const f = (ph + (k > 0 ? 0 : .5)) % 1, q = Math.max(0, 2 * f - 1);
      const stride = f < .5 ? 1 - f * 4 : 2 * (.32 * q + .68 * smooth(q, 0, 1)) - 1;
      const march = o.walk ? STRIDE * stride : 0, swing = o.walk ? sin(PI * q) : 0;
      const ankle = o.walk ? f < .5 ? -.31 * smooth(f, .12, 0) + .87 * smooth(f, .32, .5) : .87 - 1.18 * q : 0;
      const kneel = gunner && k > 0 ? duck : 0;
      const spread = -k * (2.8 + 2.1 * duck) * (1 - h) - 3.2 * kneel;
      const P = add([x, y - s * 4 * fall, 0], mul(euler(yaw), [spread + march, k * (3.75 + .65 * duck - .8 * h), 0]));
      // Stagger the planted feet on the long step past the axle and back to the basket.
      P[0] += k * (3.7 * sin(TAU * h) + 2.7 * sin(TAU * fetch));
      const F = mix(P, [x - 3 + 4 * k, y - 9.3 * s * tip, .45], down);
      return [F[0], F[1], F[2] + 3 * swing + 2.2 * bump(h, k > 0 ? .05 : .4, k > 0 ? .56 : .97) + 2 * bump(fetch, k > 0 ? .4 : 0, k > 0 ? 1 : .6), ankle + 1.22 * kneel + 1.24 * tip, face];
    };
    const oMan = {
      root, fr: foot(1), fl: foot(-1), pel: [face - .22 * (o.walk ? cos(a) : 0), .05 + 1.32 * tip, -.06 * step],
      tor: [face + .13 * step - .13 * s * check, pitch * (1 - down) + 1.54 * tip, .05 * step + s * .12 * recoil],
      hd: [face * .74 + s * (.63 * scan - .42 * check) + .2 * s * duck + s * .27 * down,
        .04 + .04 * breath + .42 * check + .4 * fetch - .16 * reach - .15 * duck + .48 * recoil + 1.42 * tip, -.07 * step + s * .21 * flinch],
      hem: [.1 + .28 * h + .12 * bob + .25 * recoil, .13 * step + .05 * breath],
      wave: [ph * 2, (1 - down) * (.58 + .5 * h)], rib: [.16 + .57 * h + .19 * bob + .54 * recoil, .19 * step + .11 * breath],
      flat: down, off: smooth(fall, .45, .87), hp: [x + 8 * s, y + s * 8, 2.1 + 22 * (1 - down) + 3 * tumble], hu: [sin(TAU * down), .15, cos(TAU * down)],
    };
    const hand = local([root[0], root[1], 14.2 + root[2]], euler(face));
    const grips = [1, -1].map(k => {
      let p = hand([6.5 + 1.4 * check, 6 * k, 1.8 + .38 * breath]);
      if (gunner) {
        // Right hand brings a lit match to the vent, left hand braces against the wheel.
        p = k > 0 ? mix(hand([6, 5, 4 + 1.5 * check]), [-6.9, 13.1, 13.6], duck) : mix(p, [-4.8, 11.8, 16], duck);
        p = mix(p, hand([7.4, 4.2 * k, 6 + .6 * bob]), h);
      } else {
        // Left hand carries the rammer. The other brings a shell from basket to muzzle.
        if (k > 0) {
          p = mix(p, add(stock, [o.roll, -1.5, 2.55]), fetch);
          p = mix(p, add(o.lip, [2.7, -2.1, .9]), o.load);
        } else p = mix(p, add(o.lip, [7 - 4 * o.ram, -2.5, 2.4]), o.ram);
        p = mix(p, hand([8.4, k * 4.65, 1 + .32 * bob]), h);
      }
      return mix(p, [x + 6.8 * k, y + s * (8 + 4 * k), 1.65 + 19 * (1 - down)], fall);
    });
    const S = Crossbowman.solve(oMan, grips);
    return { body: oMan, S, right: S.arms[0].hand, left: S.arms[1].hand, check };
  }

  function outfit(m, man, s) {
    const { S, body } = man;
    Crossbowman.wear(m, body, S);
    // Padded shoulder harness, brass keepers and hand-stitched team flashes.
    m.frame(S.cR, S.c);
    for (const k of [-1, 1]) {
      const strap = [[-3.7, 2.9 * k, 1], [-3.4, 3.2 * k, 6.5], [-1, 3.7 * k, 8.9], [1.7, 3.62 * k, 8.5], [3.5, 3 * k, 5.5], [3.95, 2.65 * k, .2]];
      for (let i = 0; i < strap.length - 1; i++) line(m, strap[i], strap[i + 1], .86, i === 2 ? 'T' : dark, 'n');
      m.box(3.86, k * 3, 5.2, .62, 1, .76, brass, 'm'); m.box(4.13, k * 3, 5.2, .48, .59, .42, dark);
    }
    if (s < 0) {
      m.box(4.45, 0, 2.7, .52, 2.71, 2.9, '#ccb58c', 'n'); m.box(5, 0, 2.45, .22, 1.8, 1.4, '#ac9064', 'n');
      for (let i = -2; i <= 2; i++) m.box(5.25, i * .69, 3.65, .1, .2, .12, dark);
      m.box(-4.7, 0, 3, 1.45, 3.9, 3.6, oak, 'n');
      m.box(-6.18, 0, 4.23, .27, 3.91, 1.3, dark, 'n');
      for (const k of [-1, 1]) {
        m.box(-6.49, 2.44 * k, 2.95, .17, .42, 3.15, '#734325');
        m.box(-6.7, 2.44 * k, 3.18, .21, .61, .58, brass, 'm');
        m.box(-6.92, 2.44 * k, 3.18, .16, .29, .31, dark);
      }
      m.box(-6.55, 0, 4.2, .18, 1.17, .88, 'T', 'n');
      m.cyl(-5.3, -4.4, 6.4, -5.3, 4.4, 6.4, 1.86, 1.86, '#b6a17e', 'n');
      for (const y of [-3, 3]) m.cyl(-5.3, y - .42, 6.4, -5.3, y + .42, 6.4, 2, 2, dark);
    } else {
      m.frame(S.pR, S.p); m.limb(0, 5.2, 0, -2, 6, -2.5, 1.21, 1, '#dfc79a');
      m.cyl(-2, 6, -2.5, -5.1, 6, -.65, 1.03, .22, '#dfc79a'); m.post(0, 5.2, 0, .8, 1.45, 1.45, brass, 'm');
    }
    m.frame();
  }

  function tackle(m, o, gunner, loader) {
    const h = o.haul, loose = smooth(o.fall, .08, .44);
    const hitch = [6.9 + o.roll, 0, 8 + o.bob];
    const bar = mix([13 + o.roll, 0, 1], mix(loader.right, loader.left, .5), h);
    const across = norm(mix([0, 1, 0], norm(sub(loader.right, loader.left)), h));
    const end = k => add(bar, across, k);
    line(m, hitch, bar, .77, oak, 'o'); line(m, end(-7), end(7), .74, ash, 'o');
    for (const k of [-1, 1]) {
      line(m, end(6.2 * k), end(7.1 * k), .86, iron, 'm'); line(m, end(k * .25), end(k * 1.1), .91, cord, 't');
      const p = [hitch[0], 4.8 * k, hitch[2]], grip = k === 1 ? gunner.right : gunner.left;
      const q = mix(end(4.2 * k), grip, h), mid = mix(p, q, .52);
      mid[2] -= (1 - h) * 2.6 + .45 + .29 * o.sway;
      line(m, p, mid, .44, cord, 't'); line(m, mid, q, .44, cord, 't');
      const strap = add(gunner.S.c, mul(gunner.S.cR, [.5, k * 3.7, 8.8]));
      line(m, grip, strap, .52, dark);
    }
    if (h > .42) doll(m, end(-6.45), o.sway);
    const start = gunner.right, vent = add(o.origin, [-5.7 * o.dir[0], 7.2, -5.7 * o.dir[2]]);
    const touch = o.act === 'blow' ? smooth(o.t, .24, .47) * (1 - smooth(o.t, .5, .535)) : 0;
    const tip = mix(add(start, [2.4, -2.8, 5.3 + gunner.check]), vent, touch);
    const fire = mix(tip, add(start, [5, 1, .5]), loose);
    if (h < .86) line(m, start, fire, .4, dark);
    if (h < .86 && loose < .65) {
      const flame = (1 - h) * (.82 + .2 * sin(o.t * 31) + o.brace);
      m.el(...fire, .72, .72, .95, '#ff8520', 'g');
      m.cyl(...fire, ...add(fire, [-.6 * flame, .34, 2.2 * flame]), .85, .09, '#ffbb30', 'g');
      m.el(...add(fire, [.23, .32, .38]), .53, .53, .87, '#fff39f', 'g');
    }
    // Rammer rests diagonally over the pack on the road. On the downstroke the
    // padded head vanishes inside the bore, leaving only the shaft above the lip.
    const carry = add(loader.S.c, mul(loader.S.cR, [-5.9, -3, 2])), hand = mix(loader.left, carry, h);
    const dir = norm(mix([-.39 + .48 * h, -.33 - .14 * h, .88], [-o.dir[0], .19, -o.dir[2]], o.ram));
    const stick = norm(mix(dir, [-.9, -.45, 0], loose));
    const head = mix(add(hand, stick, 13 + 6 * h), add(o.lip, o.dir, -3), o.ram);
    line(m, add(hand, norm(sub(hand, head)), 7), head, .53, ash, 'o');
    if (o.ram < .84) {
      m.cyl(...add(head, stick, -3.6), ...head, 1.19, 1.49, '#b89467', 'n');
      line(m, add(head, stick, -3.7), add(head, stick, -3.05), 1.32, iron, 'm');
    }
    const lift = o.act === 'blow' ? smooth(o.t, .645, .695) : 0, seat = o.act === 'blow' ? smooth(o.t, .775, .828) : 0;
    if (seat < 1) {
      const round = mix(mix(add(stock, [o.roll, 0, 2 + o.bob]), add(loader.right, [0, 1.4, 1.2]), lift), add(o.lip, o.dir, 3.5 - seat * 6), seat);
      m.el(...round, 2.52, 2.52, 2.52, iron, 'm');
      m.post(...add(round, [0, 0, 2]), .83, .74, .6, brass, 'm');
    }
  }
  M.thumper = (m, p) => {
    const o = pose(p.act || 'idle', p.t, p.n), gunner = crew(o, 1), loader = crew(o, -1);
    carriage(m, o); outfit(m, gunner, 1); outfit(m, loader, -1); tackle(m, o, gunner, loader);
  };
  return { FRAMES, FALLS, FALL_T: [1.45, 1.32], STRIDE, IDLE_T, COMBO: [0], COMBO_B: [0], muzzle, pose };
})();
