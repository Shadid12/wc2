// The Gloamroot Bogstrider: a barefoot raider in a thatched toadstool hat, riding a giant mantis with a glowing spore lance.
// The mantis has its own skeleton: thorax, swaying abdomen under folded leaf wings, a long neck shield, a head that turns on
// it, two folding scythe arms and four stilted legs. The saddle cloth, sash, cape, lance cords and wing marks take the
// owner's colour. x = forward, y = right (lance) side, z = up.
const MantisRaider = (() => {
  const { add, sub, dot, len, norm, cross, mix, clamp, mul, cols, axis, euler, reach, track, copy, bump, plateXZ } = Swordsman.kit, { picture, eyespot, rgb, toned, speck } = Duskmoth.art;
  const { sin, cos, PI, max, min, abs, hypot } = Math, TAU = PI * 2;
  const wob = i => R3.hash3(i, 23, 4), times = (v, k) => v.map(q => q * k), mm = (A, B) => cols(...[0, 1, 2].map(i => mul(A, axis(B, i))));
  const stand = (z, front = [1, 0, 0]) => { z = norm(z); if (abs(dot(z, front)) > .96) front = [0, 0, 1]; const x = norm(add(front, z, -dot(front, z))); return cols(x, cross(z, x), z); };

  const FRAMES = { i: 48, w: 22, k: 28, pre: 13, d: 30 }, IDLE_T = 6.6, STRIDE = 14, FALL_T = [1.7, 1.9], COMBO = [1, 0, 2, 1, 2], COMBO_B = [2, 0, 1], HIGH = 18;

  // ---------- poses. Mantis: bb thorax offset, bo [yaw, pitch (+ nose down), roll], ab abdomen [yaw, lift], nk neck [elevation, yaw],
  // hd head [yaw, pitch (+ down), roll], a0/a1 scythe arms right/left: how far each of the three parts points above level, and splay;
  // f0 f1 middle feet right/left, f2 f3 hind [x, y, z], knee: 1 knees over the back, -1 when it lies upside down
  // wg: wings folded 0, flared 1; ant [laid back, sideways]
  // Rider: st shift in the saddle, pel/tor/face eulers, r/l hands measured from the pelvis, h lance; flow: how the cape trails
  // off: 0 in the saddle, 1 thrown clear with the pelvis at rp and feet rr, rl from it; free: lance loose at ap, ah; lost: hat loose at hp, hz
  const FOLD = [-1.3, .42, -1.25, .16];
  const REST = {
    bb: [0, 0, 0], bo: [0, -.04, 0], ab: [0, -.04], nk: [.8, 0], hd: [0, .2, 0], a0: FOLD, a1: FOLD,
    f0: [8.5, 13.4, 0], f1: [10, -13.4, 0], f2: [-15.5, 14, 0], f3: [-13.5, -14, 0], knee: 1, wg: 0, ant: [0, 0],
    st: [0, 0, 0], pel: [0, .02, 0], tor: [.1, .06, 0], face: [0, 0, 0], r: [4.6, 7.4, 6.6], h: [.3, .3, .9], l: [7.4, -2.6, 5.4], flow: [.3, 0],
    off: 0, rp: [0, 0, 26], rr: [4, 4, -6], rl: [4, -4, -6], free: 0, ap: [6, 8, 32], ah: [.3, .3, .9], lost: 0, hp: [0, 0, 40], hz: [0, 0, 1],
  };
  const arms = (...a) => ({ a0: a, a1: a });

  const MOVES = [
    // Ambush leap: sinks until its belly brushes the reeds, springs with wings flashed open, and lands scythes first behind the lance
    { name: 'ambush leap', leap: true, keys: [[0, {}],
      [.15, { bb: [-3.4, 0, -6.6], bo: [0, .06, 0], ab: [0, .12], nk: [.5, 0], hd: [0, .1, 0], ...arms(-1.05, .75, -.9, .1), wg: .1, ant: [.8, 0], pel: [0, .2, 0], tor: [.2, .42, 0], face: [0, -.2, 0], r: [1.4, 7.4, 6.6], h: [.7, .1, .5], l: [7, -2.4, 3.4] }],
      [.3, { bb: [-.6, 0, 9], bo: [0, -.42, 0], ab: [0, -.24], nk: [1, 0], hd: [0, .5, 0], ...arms(-.1, 1.3, .3, .3), f0: [3, 11, 9], f1: [4, -11, 9], f2: [-17, 11, 3], f3: [-16, -11, 3], wg: 1, ant: [.5, .1], st: [0, 0, 1], pel: [0, .3, 0], tor: [.5, .16, 0], face: [-.2, .1, 0], r: [-3, 7.4, 11], h: [.86, .06, -.1], l: [7, -2.6, 6], flow: [.5, .1] }],
      [.41, { bb: [6, 0, 12], bo: [0, .02, 0], ab: [0, .1], nk: [.72, 0], hd: [0, .4, 0], ...arms(.5, 1.05, .5, .4), f0: [14, 12, 11], f1: [15, -12, 11], f2: [-10, 11, 9], f3: [-9, -11, 9], wg: 1, ant: [.9, 0], st: [0, 0, 1.6], pel: [0, .3, 0], tor: [.4, .3, 0], face: [-.1, 0, 0], r: [-1.6, 7.6, 11.4], h: [.9, 0, -.4], flow: [1, 0] }],
      [.5, { bb: [11, 0, -5], bo: [0, .24, 0], ab: [0, .3], nk: [.42, 0], hd: [0, .34, 0], ...arms(.02, -.42, -.7, .06), f0: [20, 14.4, 0], f1: [21.4, -14.4, 0], f2: [-5, 15, 0], f3: [-4, -15, 0], wg: .7, ant: [1.1, 0], st: [.6, 0, 0], pel: [0, .34, 0], tor: [-.3, .62, 0], face: [.2, -.2, 0], r: [9, 5, 6], h: [.9, -.04, -.42], l: [5, -4.6, 6], flow: [1, 0] }, true],
      [.62, { bb: [11.6, 0, -7], bo: [0, .2, 0], ab: [0, -.02], nk: [.34, 0], hd: [0, .4, 0], ...arms(-.3, -.36, -1.5, .06), f0: [20, 14.4, 0], f1: [21.4, -14.4, 0], f2: [-5, 15, 0], f3: [-4, -15, 0], wg: .3, ant: [.4, 0], pel: [0, .3, 0], tor: [-.36, .58, 0], face: [.2, -.1, 0], r: [8, 4.4, 5], h: [.9, -.08, -.42], l: [5, -4.6, 5], flow: [.2, 0] }],
      [.78, { bb: [6, 0, -.6], bo: [0, -.04, 0], nk: [.86, .06], hd: [0, .16, .1], ...arms(-1, .5, -1.3, .14), f0: [15, 13.6, 3.6], f1: [17, -13.6, 0], f2: [-9, 14, 0], f3: [-7, -14, 3.6], tor: [0, .16, 0], r: [5.6, 7, 7], h: [.5, .2, .8] }],
      [.9, { bb: [2, 0, .3], f0: [9, 13.4, 0], f1: [13, -13.4, 2.4], f2: [-13, 14, 2.4], f3: [-13.5, -14, 0] }], [1, {}]] },
    // The scythes cock back against the chest, tremble, and both lash out at once to hook and drag the victim in
    { name: 'scythe snatch', snatch: true, keys: [[0, {}],
      [.2, { bb: [-2.6, .4, -1.6], bo: [.04, -.1, 0], ab: [-.06, .06], nk: [1, .06], hd: [-.06, .34, .14], a0: [-1.5, .9, -.9, .1], a1: [-1.5, .8, -1, .1], ant: [.3, .2], tor: [.24, 0, 0], r: [3, 8, 7.4], h: [0, .4, .9] }],
      [.38, { bb: [-4.4, .4, -2.4], bo: [.05, -.16, 0], ab: [-.1, .14], nk: [1.16, .06], hd: [-.06, .56, .1], a0: [-1.62, 1.15, -.75, .06], a1: [-1.62, 1.1, -.8, .06], wg: .12, ant: [.7, .1], tor: [.34, -.06, 0], r: [2, 8.4, 8.4], h: [-.16, .4, .9], l: [8, -2.6, 6.6] }],
      [.5, { bb: [5.4, 0, -1.6], bo: [0, .12, 0], ab: [.04, -.2], nk: [.36, 0], hd: [0, .06, 0], a0: [-.04, .16, -.18, .02], a1: [0, .12, -.22, .02], f0: [13.6, 13.6, 0], f1: [10, -13.4, 0], wg: .2, ant: [1.1, 0], pel: [0, .16, 0], tor: [-.06, .36, 0], face: [0, -.1, 0], r: [5, 7.6, 7], h: [.4, .3, .8], flow: [.8, 0] }, true],
      [.59, { bb: [4.6, -.3, -2], bo: [-.04, .1, .03], ab: [.08, -.1], nk: [.46, -.1], hd: [.06, .3, -.1], a0: [-.4, .2, -1.7, .02], a1: [-.36, .16, -1.76, .02], f0: [13.6, 13.6, 0], ant: [.5, -.1], tor: [0, .24, 0], flow: [.6, 0] }],
      [.75, { bb: [-.6, 0, -.8], bo: [0, -.08, 0], nk: [.95, -.04], hd: [0, .5, .08], a0: [-1.4, .74, -2, .1], a1: [-1.3, .6, -1.9, .1], f0: [11, 13.5, 2.4], ant: [.1, 0], tor: [.14, .02, 0], flow: [.1, 0] }],
      [.89, { a0: [-1.3, .5, -1.5, .16], a1: [-1.3, .5, -1.4, .16], hd: [0, .28, .02] }], [1, {}]] },
    // The mantis dips its head aside and the raider stands in the stirrups to drive the lance over it
    { name: 'spore lance', thrust: true, keys: [[0, {}],
      [.18, { bb: [-1.6, 0, .4], bo: [-.05, -.08, 0], nk: [.72, -.14], hd: [-.1, .2, -.12], st: [-.4, 0, .4], pel: [0, -.04, 0], tor: [.7, -.04, 0], face: [-.5, 0, 0], r: [-1, 7.6, 8.4], h: [.8, .3, .4], l: [7.6, -1, 7] }],
      [.38, { bb: [-3, 0, 1], bo: [-.08, -.18, .04], ab: [.1, .08], nk: [.5, -.4], hd: [-.2, .1, -.24], a0: [-1.1, .7, -1, .3], a1: [-1.3, .6, -1, .3], f0: [10, 13.4, 3], ant: [.4, -.3], wg: .15, st: [-.8, 0, 1.2], pel: [0, -.1, 0], tor: [1.1, -.14, 0], face: [-.86, .06, 0], r: [-5, 6, 9.4], h: [.98, -.06, .06], l: [8, .6, 8], flow: [.1, .2] }],
      [.5, { bb: [6, 0, -.4], bo: [.04, .12, -.03], ab: [-.05, -.12], nk: [.24, -.46], hd: [-.1, .1, -.2], a0: [-.9, .3, -.9, .4], a1: [-1, .3, -1, .4], f0: [16.4, 13.6, 0], f3: [-9, -14, 0], ant: [1.1, -.2], wg: .3, st: [1.6, 0, 2], pel: [0, .34, 0], tor: [-.5, .46, 0], face: [.4, -.2, 0], r: [11.4, 2, 8.6], h: [.98, .02, -.18], l: [-1, -6.4, 7], flow: [1.1, 0] }, true],
      [.62, { bb: [6.4, 0, -1], bo: [.05, .13, -.03], nk: [.26, -.4], hd: [-.06, .14, -.2], a0: [-1, .3, -1, .36], a1: [-1.1, .3, -1.1, .36], f0: [16.4, 13.6, 0], f3: [-9, -14, 0], ant: [.6, -.1], st: [1.6, 0, 1.6], pel: [0, .34, 0], tor: [-.6, .5, 0], face: [.5, -.2, 0], r: [10.6, 1.4, 7.4], h: [.96, -.02, -.26], l: [-1.4, -6.4, 6.6], flow: [.6, 0] }],
      [.78, { bb: [2.6, 0, 0], nk: [.66, -.1], hd: [0, .2, -.05], f0: [12, 13.5, 2.4], f3: [-11, -14, 0], st: [.4, 0, .4], pel: [0, .1, 0], tor: [.3, .1, 0], face: [-.2, 0, 0], r: [2.6, 8, 8], h: [.76, .3, .5], l: [6, -3.6, 6] }], [1, {}]] },
  ].map(q => ({ ...q, at: track(REST, q.keys) }));

  const LIMP = [-.7, .5, -1.9, .5];
  const FALLS = [
    // Its legs go in mid-stride: it ploughs in on its scythes, and the raider is pitched over its head and rolls out of the hat
    { thud: .5, clang: .68, big: true, drop: [38, 18], spores: [40, 20], pool: [4, 2], at: track(REST, [[0, {}],
      [.1, { bb: [-1.6, 0, 1.4], bo: [.03, -.18, .05], ab: [.05, -.3], nk: [1.1, .1], hd: [.1, -.3, .2], ...arms(-.5, 1.1, -.2, .5), wg: .5, ant: [-.4, .2], tor: [.2, -.3, .08], face: [0, -.3, 0], r: [2, 9, 9], h: [0, .5, .8], l: [7, -5, 8], flow: [-.1, 0], hp: [1, 0, 41] }],
      [.26, { bb: [4, .4, -7], bo: [.05, .34, .1], ab: [.1, .34], nk: [.5, .14], hd: [.14, .1, .24], a0: [-.8, .7, -.6, .5], a1: [-1, .3, -.8, .5], f0: [6, 16, 0], f1: [5, -16, 0], f2: [-17, 15, 0], f3: [-16, -15, 0], wg: .9, ant: [.9, .1], off: .35, rp: [11, 1, 27], pel: [0, .7, 0], tor: [.1, .84, 0], face: [0, .3, 0], rr: [-1, 4, -6], rl: [0, -4, -5], r: [6, 7, 9], h: [.8, .4, .1], l: [8, -6, 8], free: .3, ap: [18, 10, 34], ah: [.8, .4, .2], lost: .4, hp: [16, -1, 41], hz: [.4, 0, .9], flow: [.6, 0] }],
      [.4, { bb: [8, .6, -11.4], bo: [.08, .3, .14], ab: [.14, .5], nk: [.06, .16], hd: [.3, -.1, .4], a0: [-.36, .3, -.7, .6], a1: [-.4, .16, -.7, .6], f0: [4, 19, 0], f1: [2, -19, 0], f2: [-19, 17, 1], f3: [-18, -17, 1], wg: .7, off: 1, rp: [29, 2, 22], pel: [0, 2.4, 0], tor: [.1, 2.5, 0], face: [0, .4, 0], rr: [-4, 3, 5], rl: [-3, -3, 6], r: [5, 6, 6], l: [6, -6, 5], free: 1, ap: [31, 13, 24], ah: [.6, .5, -.6], lost: 1, hp: [28, -6, 34], hz: [.9, -.2, -.1], flow: [.3, 0] }],
      [.5, { bb: [10, .8, -13], bo: [.1, .12, .2], ab: [.16, .34], nk: [-.04, .18], hd: [.4, .1, .6], a0: [-.1, .2, -.4, .6], a1: [-.1, .06, -.5, .6], f0: [4, 20, 0], f1: [2, -20, 0], f2: [-20, 17, 3], f3: [-18, -18, 2], wg: .4, ant: [.2, .3], rp: [38, 2, 8], pel: [0, 4, 0], tor: [.1, 3.9, 0], face: [0, .3, 0], rr: [3, 3, 6], rl: [1, -3, 7], r: [3, 6, 6], l: [4, -6, 6], ap: [36, 17, 9], ah: [.5, .4, -.76], hp: [36, -12, 22], hz: [.6, -.5, -.6] }, true],
      [.62, { bb: [10.6, .8, -12], bo: [.1, .04, .24], ab: [.18, .14], nk: [0, .2], hd: [.4, .1, .8], a0: LIMP, a1: LIMP, f0: [5, 18, 1], f1: [3, -19, 0], f2: [-18, 16, 1], f3: [-17, -17, 1], wg: .16, rp: [44, 2, 4.4], pel: [.1, 4.72, 0], tor: [.12, 4.76, 0], face: [.2, .1, 0], rr: [8, 3, 4], rl: [8, -3, 1], r: [-1, 9, 9], l: [-2, -9, 8], ap: [38, 18, 2.6], ah: [.7, .7, -.1], hp: [41, -16, 6], hz: [.1, -.7, .7] }],
      [.74, { bb: [10.6, .8, -13.2], hd: [.46, .2, .9], f0: [6, 16, 2.6], f1: [4, -17, 1], f2: [-15, 14, 2.4], f3: [-14, -15, 1], wg: .08, ant: [-.3, .5], rp: [44.6, 2, 3.2], pel: [.1, 4.72, 0], tor: [.12, 4.68, 0], face: [.4, .1, .2], rr: [9.6, 3.4, -1], rl: [9, -3.6, -1.4], ap: [38, 18, 1], ah: [.7, .7, 0], hp: [42, -17.4, 1.6], hz: [.1, -.2, 1] }],
      [.87, { nk: [-.1, .2], hd: [.5, .24, 1], f0: [7, 13, 4], f1: [6, -14, 2], f2: [-12, 12, 4], f3: [-12, -13, 2], a1: [-.7, .7, -2.1, .4], wg: .03, face: [.6, .1, .24] }],
      [1, { f0: [7, 12.4, 3.4], f1: [6, -13.4, 1.6], f2: [-12, 11.6, 3.4], f3: [-12, -12.4, 1.6], wg: 0 }]], true) },
    // Run through mid-rear, it topples over backward and ends as insects do, on its back with its legs drawn in
    { thud: .56, clang: .52, big: true, drop: [-10, -30], spores: [-14, -36], pool: [-6, 3], at: track(REST, [[0, {}],
      [.1, { bb: [-2, 0, 1], bo: [0, -.2, .04], ab: [0, -.1], nk: [1.1, .1], hd: [0, -.4, .1], ...arms(-.2, .9, .2, .7), wg: .4, ant: [-.6, 0], tor: [.1, -.3, 0], face: [0, -.2, 0], r: [2, 9, 9], h: [-.1, .4, .9], l: [7, -4, 8], hp: [-1, 0, 41] }],
      [.25, { bb: [-5, -.4, 5], bo: [.05, -.86, .2], ab: [.05, .5], nk: [.7, .2], hd: [.1, -.5, .2], ...arms(.4, 1.3, .8, .9), f0: [10, 11, 15], f1: [8, -13, 12], f2: [-12, 14, 0], f3: [-11, -14, 0], wg: 1, ant: [.2, .3], st: [-1.4, 0, 0], pel: [0, -.7, 0], tor: [.2, -.8, 0], face: [0, .3, 0], r: [-1, 10, 9], h: [-.5, .6, .6], l: [4, -8, 9], ap: [-8, 10, 40], ah: [-.5, .6, .6], hp: [-12, -2, 46], hz: [-.7, 0, .6], lost: .5, flow: [-.3, 0] }],
      [.38, { bb: [-7, -.8, 4], bo: [.12, -1.3, 1], ab: [.06, .3], nk: [.4, .16], hd: [.1, -.3, .1], ...arms(.2, 1.2, .2, .8), f0: [6, 9, 28], f1: [2, -6, 30], f2: [-12, 14, 6], f3: [-13, -8, 9], knee: .2, wg: .9, off: 1, rp: [-14, -18, 21], pel: [-.4, -1.4, 0], tor: [-.4, -1.6, 0], face: [0, .3, 0], rr: [6, 3, 2], rl: [5, -3, 4], r: [2, 8, 8], l: [2, -8, 9], free: 1, ap: [-10, -22, 34], ah: [-.6, -.5, .2], lost: 1, hp: [-20, -8, 36], hz: [-.8, -.2, -.5] }],
      [.48, { bb: [-8, -1, -5], bo: [.16, -.7, 2.3], ab: [.05, .1], nk: [.14, .1], hd: [0, -.2, 0], ...arms(-.3, 1.1, -.8, .6), f0: [1, -7, 24], f1: [0, 8, 26], f2: [-18, -8, 19], f3: [-17, 7, 20], knee: -.6, wg: .7, rp: [-16, -25, 9], pel: [-.4, -1.5, 0], tor: [-.4, -1.6, 0], ap: [-9, -28, 13], ah: [-.7, -.6, -.4], hp: [-26, -10, 20], hz: [-.4, -.4, -.8] }],
      [.56, { bb: [-8, -1, -12.4], bo: [.18, -.08, 3.1], ab: [.04, -.16], nk: [-.06, .06], hd: [0, -.2, .1], ...arms(-.6, .9, -.5, .7), f0: [2, -13, 17], f1: [1, 14, 18], f2: [-20, -12, 17], f3: [-19, 13, 18], knee: -1, wg: .8, ant: [.3, .4], rp: [-17, -29, 4], pel: [-.4, -1.5, 0], tor: [-.4, -1.45, 0], face: [.2, .2, 0], rr: [8, 3, 3], rl: [7, -3, 2], r: [-1, 9, 8], l: [-1, -9, 8], ap: [-9, -31, 2], ah: [-.7, -.7, .1], hp: [-31, -12, 5], hz: [.2, -.4, .8] }, true],
      [.66, { bb: [-8, -1, -11], bo: [.18, -.02, 3.24], nk: [.04, .1], ...arms(-1, .9, -1.2, .4), f0: [1, -9, 18], f1: [1, 10, 19], f2: [-17, -9, 18], f3: [-16, 9, 19], wg: .5, rp: [-17, -29.4, 3.2], pel: [-.4, -1.57, 0], tor: [-.4, -1.57, 0], face: [.4, .1, .1], rr: [9, 3.4, -.6], rl: [9, -3.6, -1], ap: [-9, -31.4, 1], ah: [-.7, -.7, 0], hp: [-32, -12.6, 1.4], hz: [.1, -.1, 1] }],
      [.76, { bb: [-8, -1, -12.4], bo: [.18, -.04, 3.08], ...arms(-1.3, .8, -1.7, .2), f0: [0, -4, 15], f1: [1, 5, 17], f2: [-14, -5, 15], f3: [-12, 5, 17], wg: .4, ant: [-.2, .5] }],
      [.84, { ...arms(-1, .9, -1.2, .3), f0: [1, -6, 17], f1: [0, 5, 15], f2: [-14, -5, 16], f3: [-13, 6, 17] }],
      [1, { ...arms(-1.4, .8, -2, .12), f0: [-1, -3, 13], f1: [0, 3.6, 14], f2: [-12, -3.4, 13], f3: [-11, 3.4, 14.4], face: [.6, .1, .2], wg: .34 }]], true) },
  ];

  // Idle: sways like a leaf in the wind, then goes dead still and snaps its head round at a sound, first right, then left.
  // Satisfied, it draws a scythe through its jaws while the raider pats its neck; last it shivers its wings and resettles its feet
  const mix4 = (a, b, k) => a.map((q, i) => q + (b[i] - q) * k), ease = q => { q = clamp(q, 0, 1); return q * q * (3 - 2 * q); };
  const hold = (t, a, b, up, down) => ease((t - a) / up) * (1 - ease((t - b + down) / down)); // rises from a, stays, is gone by b
  function idleAt(t) {
    const o = copy(REST), right = hold(t, .1, .27, .022, .03), left = hold(t, .255, .4, .03, .05), alert = max(right, left), wash = hold(t, .45, .74, .06, .055), lick = sin(TAU * 4 * (t - .5) / .19) * hold(t, .5, .69, .02, .02);
    const shiver = hold(t, .77, .85, .02, .03), calm = 1 - .85 * alert, rock = sin(TAU * 2 * t) * calm, late = sin(TAU * 2 * t - .7) * calm, br = sin(TAU * 3 * t), lag = sin(TAU * 3 * t - .9), look = .66 * right - .58 * left, lift = (a, b) => 3.4 * bump(t, a, b), pat = hold(t, .52, .7, .04, .05), dab = abs(sin(TAU * 3 * (t - .54) / .13)) * hold(t, .54, .67, .01, .01);
    o.bb = [.5 * late + .7 * alert - .5 * wash, 1.15 * rock, -.3 + .42 * br - .5 * wash + .5 * alert]; o.bo = [.03 * look, -.04 - .05 * alert + .03 * wash, .05 * rock]; o.ab = [-.06 * late - .05 * look, -.05 + .05 * lag + .05 * shiver];
    o.nk = [.8 + .1 * alert - .05 * wash, .16 * look - .04 * rock]; o.hd = [look - .2 * wash, .2 - .12 * alert + .3 * wash + .08 * lick, .3 * right - .26 * left - .16 * wash - .05 * rock];
    o.a0 = mix4(add4(FOLD, [.03 * lag, .06 * late + .14 * alert, .08 * late, 0]), [-.7, 1.42 + .1 * lick, 2.5 + .34 * lick, -.12], wash); o.a1 = add4(FOLD, [.03 * br, .06 * lag + .1 * alert, .08 * lag - .2 * wash, 0]);
    o.f1 = [10, -13.4, lift(.86, .93)]; o.f2 = [-15.5, 14, lift(.91, .98)]; o.ant = [.1 * lag + .1 * wash - .22 * alert, .16 * sin(TAU * 3 * t + 1) * calm + .12 * look]; o.wg = .11 * shiver; o.buzz = 0;
    o.st = [0, 0, .12 * lag + .5 * alert]; o.pel = [.1 * look, .02 + .08 * pat, -.03 * rock]; o.tor = [.1 + .45 * look - .2 * pat, .06 - .03 * br - .05 * alert + .3 * pat, -.04 * rock]; o.face = [.35 * look, .22 * pat, .04 * late + .06 * look];
    o.r = [4.6 + .5 * alert, 7.4, 6.6 + .3 * lag + .9 * alert]; o.h = [.3 + .04 * late + .16 * alert, .3 + .05 * rock, .9]; o.l = [7.4 + 1.9 * pat, -2.6 + .6 * pat, 5.4 + .2 * lag - 1.3 * pat - .7 * dab]; o.flow = [.3 + .05 * late, .1 * sin(TAU * 2 * t - 1)];
    o.sway = [.07 * late, .16 * sin(TAU * 2 * t - 1.3)]; return o;
  }
  const add4 = (a, b) => a.map((q, i) => q + b[i]);
  // Idle frames are placed by distance moved as well as by time, so the quick turns of the head get as many as they need
  // and few are spent on stillness. CLOCK[n] is the moment frame n shows.
  let clock = null; const CLOCK = () => {
    if (clock) return clock; const N = 330, run = [0]; let was = null;
    for (let i = 0; i <= N; i++) { const S = solve(pose0(idleAt(i / N % 1), i / N)), tips = [S.h, add(S.h, axis(S.hR, 0), 6), add(S.h, axis(S.hR, 2), 12), ...S.arms.flatMap(A => [A.j2, A.j3]), S.b, add(S.a, axis(S.aR, 0), -26), lanceTip(S), S.man.n, S.man.arms[1].hand, ...S.legs.map(L => L.foot)]; if (was) run.push(run[i - 1] + .16 + max(...tips.map((q, k) => len(sub(q, was[k])))) ** .7); was = tips; }
    clock = []; for (let n = 0, i = 0; n < FRAMES.i; n++) { const d = run[N] * n / FRAMES.i; while (run[i + 1] < d) i++; clock.push((i + (d - run[i]) / (run[i + 1] - run[i])) / N); } return clock;
  };
  const idleFrame = q => { const K = CLOCK(); let n = K.length - 1; while (n && K[n] > q) n--; return n; };

  // Run: a bounding trot on diagonal pairs of stilt legs, with a moment in the air after each. Over a cycle the ground passes
  // by 4 * STRIDE, and each planted foot travels with it. The body sinks over the planted pair, is thrown up as they push off
  // and lands nose first; the neck gives the other way, so the head glides level as a mantis holds it
  const DUTY = .34, SWEEP = STRIDE * 2 * DUTY, BEATS = [0, .5, .55, .05], HOME = [[11.5, 13.2], [11.5, -13.2], [-14.5, 14], [-14.5, -14]];
  function run(t) {
    const o = copy(REST), a = TAU * 2 * t, wave = (peak, w = a) => cos(w - TAU * 2 * peak), side = sin(TAU * t + .35);
    BEATS.forEach((b, i) => {
      const p = ((t - b) % 1 + 1) % 1, [hx, hy] = HOME[i]; if (p < DUTY) { o['f' + i] = [hx + SWEEP * (1 - 2 * p / DUTY), hy, 0]; return; }
      // Snatched up behind, carried through high and folded, then stretched out to meet the ground already moving back
      const q = (p - DUTY) / (1 - DUTY), q2 = q * q, q3 = q2 * q, v = -STRIDE * 4 * (1 - DUTY) * .5; o['f' + i] = [hx + (2 * q3 - 3 * q2 + 1) * -SWEEP + (q3 - 2 * q2 + q) * v + (3 * q2 - 2 * q3) * SWEEP + (q3 - q2) * v, hy * (1 + .1 * sin(PI * q)), (i < 2 ? 9.5 : 8) * sin(PI * q ** .8) ** 1.2];
    });
    const up = wave(.45), nose = wave(.02), lag = wave(.54), trail = wave(.6), dz = 1.9 * up, dp = .07 * nose;
    o.bb = [.7 * wave(.36), -.6 * side, -1.5 + dz]; o.bo = [.035 * cos(TAU * t), .05 + dp, -.05 * side]; o.ab = [-.06 * cos(TAU * t - .8), -.06 + .13 * lag];
    o.nk = [.6 - .062 * dz + .6 * dp, -.035 * cos(TAU * t)]; o.hd = [0, .14 - dp, .05 * side];
    o.a0 = [-1.14 + .09 * lag, .56 + .15 * trail, -1.1 + .2 * trail, .12]; o.a1 = [-1.14 + .09 * wave(.57), .52 + .15 * wave(.63), -1.1 + .2 * wave(.63), .12]; o.ant = [.85 + .16 * trail, .06 * side]; o.wg = .018 + .018 * lag;
    o.st = [.3, .25 * side, .95 - .72 * up]; o.pel = [0, .26 - .5 * dp, .03 * side]; o.tor = [.22, .48 - .07 * up - .4 * dp, .04 * side]; o.face = [-.14, -.28 + .05 * up, 0];
    o.r = [3.6 + .3 * lag, 7.4, 5.6 - .5 * up + .5 * trail]; o.h = [.95, .05, .24 + .07 * trail]; o.l = [8 + .4 * up, -2, 4.1 - .5 * up]; o.flow = [1.05 + .2 * trail, .16 * sin(TAU * t - 1)];
    o.sway = [.5 + .24 * trail, .14 * sin(TAU * t - .9)]; o.buzz = 0; return o;
  }

  const pose0 = (o, t) => { o.phase = TAU * t; o.fade = 1; return o; };
  function pose(act, t = 0, n = 0) {
    let o; if (act === 'blow' || act === 'fall') { const Q = (act === 'blow' ? MOVES : FALLS)[n], w = Q.at(max(0, t - .06)); o = Q.at(t); const d = sub(o.bb, w.bb); o.sway = [clamp(d[0] * .12 + (act === 'fall' ? 0 : .1), -.6, .9), clamp((o.tor[0] - w.tor[0]) * .7, -.8, .8)]; o.dead = act === 'fall'; o.buzz = sin(t * 150) * .12; }
    else if (act === 'walk') return pose0(run(t), t); else { const K = CLOCK(), n = (t % 1 + 1) % 1 * K.length, i = Math.floor(n + 1e-6), w = K[i] + max(0, n - i) * ((K[i + 1] ?? 1) - K[i]); return pose0(idleAt(w), w); }
    o.phase = TAU * t; o.fade = act === 'fall' ? 1 - clamp((t - .55) / .35, 0, 1) : 1; return o;
  }

  // ---------- skeleton
  const NECK = 17, COXA = 8.4, FEMUR = 11, TIBIA = 8.6;
  function solve(o) {
    const S = {}, B = S.b = [o.bb[0], o.bb[1], HIGH + o.bb[2]], R = S.bR = euler(...o.bo), on = S.on = q => add(B, mul(R, q)), low = (q, z) => o.dead ? [q[0], q[1], max(z, q[2])] : q;
    S.aR = mm(R, euler(o.ab[0], o.ab[1])); S.a = on([-3, 0, .4]);
    const [e, y] = o.nk, nd = S.nd = mul(R, [cos(e) * cos(y), cos(e) * sin(y), sin(e)]); S.n0 = on([4.6, 0, 1]); S.n1 = low(add(S.n0, nd, NECK), 4); S.nR = cols(norm(sub(S.n1, S.n0)), ...(() => { const x = norm(sub(S.n1, S.n0)), s = mul(R, [-sin(y), cos(y), 0]), z = norm(cross(x, s)); return [cross(z, x), z]; })());
    S.hR = mm(R, euler(y + o.hd[0], o.hd[1], o.hd[2])); S.h = low(add(add(S.n1, nd, 1), mul(S.hR, [1.4, 0, 1])), 3.6);
    S.arms = [[o.a0, 1], [o.a1, -1]].map(([a, k]) => {
      const root = add(mix(S.n0, S.n1, .72), mul(S.nR, [0, 2.6 * k, -1.8])), F = mul(R, [cos(y + a[3] * k), sin(y + a[3] * k), 0]), U = axis(R, 2), at = q => add(times(F, cos(q)), U, sin(q)), under = q => add(times(F, sin(q)), U, -cos(q));
      const j1 = low(add(root, at(a[0]), COXA), 1.6), j2 = low(add(j1, at(a[1]), FEMUR), 1.4), j3 = low(add(j2, at(a[2]), TIBIA), .7); return { root, j1, j2, j3, spine: under(a[1]), tooth: under(a[2]), k };
    });
    S.legs = [o.f0, o.f1, o.f2, o.f3].map((f, i) => {
      const k = i & 1 ? -1 : 1, mid = i < 2, root = on([mid ? 2.8 : -3.4, 3.2 * k, -2]), foot = [f[0], f[1], max(.5, f[2])], w = norm([f[0] - root[0], f[1] - root[1], 0]), hang = o.knee < 0 ? 0 : clamp(f[2] / 7, 0, 1), aim = add(add(foot, w, -1.8 * (1 - hang)), [2.4 * hang, 0, 2.6 * (o.knee < 0 ? -1 : 1)]);
      const pole = add(add(times(axis(R, 2), 1), axis(R, 1), .55 * k), axis(R, 0), mid ? .1 : -.35), [knee, ankle] = reach(root, aim, 13, 17.5, o.knee < 0 ? add([0, 0, .5], axis(R, 1), k * -o.knee) : pole); return { root, knee: low(knee, 1.4), ankle: low(ankle, 1), foot: add(ankle, sub(foot, aim)), w, i };
    });
    // Raider
    const off = clamp(o.off, 0, 1), W = S.man = {}; W.p = mix(on(add([-1.4, 0, 6.9], o.st)), o.rp, off); W.pR = off > .5 ? euler(...o.pel) : mm(euler(o.bo[0] * (1 - off), o.bo[1] * .6, o.bo[2] * .7), euler(...o.pel));
    W.cR = off > .5 ? euler(...o.tor) : mm(euler(o.bo[0], o.bo[1] * .4, o.bo[2] * .5), euler(...o.tor)); W.c = add(W.p, mul(W.pR, [0, 0, 1.4])); W.hR = mm(W.cR, euler(o.face[0], o.face[1] - o.tor[1] * (off > .5 ? 0 : .6) - .1, o.face[2])); W.n = add(add(W.c, mul(W.cR, [.3, 0, 7.6])), mul(W.hR, [.4, 0, 3]));
    W.legs = [1, -1].map(k => { const hip = add(W.p, mul(W.pR, [0, 1.9 * k, -.4])), sit = on([2.6, 6.6 * k, -1.8]), f = k > 0 ? o.rr : o.rl, to = low(mix(sit, add(W.p, f), off), 1.1), [knee, ankle] = reach(hip, to, 5.2, 5.2, off > .5 ? add(axis(W.pR, 0), [0, .3 * k, .2]) : add(axis(R, 0), axis(R, 1), .8 * k)); return { hip, knee: low(knee, 1.4), ankle, k }; });
    const Rz = euler(o.tor[0] * (1 - off) + o.bo[0]), place = q => low(add(W.p, off > .5 ? mul(W.cR, q) : mul(Rz, q)), 1);
    W.arms = [[o.r, 1], [o.l, -1]].map(([q, k]) => { const sh = add(W.c, mul(W.cR, [0, 3.7 * k, 6])), [elbow, hand] = reach(sh, place(q), 4.9, 5, add(mul(W.cR, [-.6, .8 * k, -.2]), [0, 0, -.4])); return { sh, elbow: low(elbow, 1.2), hand, k }; });
    const fr = clamp(o.free, 0, 1), h = norm(mix(norm(mul(Rz, o.h)), o.ah, fr)); S.lance = { p: mix(W.arms[0].hand, o.ap, fr), h };
    const lost = clamp(o.lost, 0, 1); tip = mm(W.hR, euler(0, -.3)); S.hat = { p: mix(add(W.n, mul(W.hR, [-.8, 0, 1.7])), o.hp, lost), R: lost ? stand(mix(axis(tip, 2), o.hz, lost)) : tip };
    const hook = S.hook = on([-5.6, 5, 4.2]), hang = S.hang = norm([-.6 * o.sway[0], .15 - .5 * o.sway[1], -1]); S.lamp = add(hook, hang, 4.2); if (o.dead) S.lamp[2] = max(1.8, S.lamp[2]); return S;
  }
  const lanceTip = S => add(S.lance.p, S.lance.h, 21), clawTip = (S, i) => S.arms[i].j3;

  // ---------- materials
  const C = {
    green: '#7c9c3a', green2: '#5f7f2e', deep: '#48642a', lime: '#a5b84e', belly: '#a98a42', belly2: '#7f6230', rim: '#c9b56a', claw: '#7a3a22', claw2: '#4d2418', leg: '#7f9a40', shin: '#6b6a34', foot: '#533a25', eye: '#b7bd42', eye2: '#c98a3c', ink: '#1a1712', ant: '#7a4a26',
    skin: '#a9b08a', skin2: '#8b9270', hair: '#a5502a', hat: '#bd7a42', hat2: '#94572d', gill: '#d9c39a', straw: '#c39a58', leather: '#6d452a', leather2: '#4e3020', leaf: '#9a7a40', leaf2: '#7d5f32', moss: '#6f8a35', trews: '#74442d', wood: '#7b5233', amber: '#ffc864', core: '#fff0b8', roll: '#8b745a',
  };
  const OLIVE = rgb('#86a340'), LIME = rgb('#a9bb55'), DEEP = rgb('#557030'), EDGE = rgb('#cbb668'), INK = rgb('#2c3018'), GAUZE = rgb('#d6c98c'), RUST = rgb('#b06a34');
  // Pictures over (distance from hinge, across). The folded wing is a leaf; the hidden hind wing flashes owl eyes
  const LEAF = picture([[-.5, 2], [5, 2.9], [12, 3.1], [19, 3], [25, 2.7], [29.4, 2.2], [27, -.4], [22, -2.9], [15, -4.4], [8, -4.3], [2, -2.9], [-.5, -1.6]], (u, v, d) => {
    const k = speck(u, v); if (d < .3) return [INK]; if (d < .75) return [toned(EDGE, k)]; const mid = v - (.5 + .03 * u); if (abs(mid) < .28) return [toned(LIME, 1.15 * k)];
    if (abs(mid + 1.75) < .55 && u > 4 && u < 22) return [[190 * k, 0, 0], 2]; if (abs((u * .8 + abs(mid) * 1.1) % 2.6 - 1.3) < .16) return [toned(DEEP, 1.1 * k)]; if (hypot(u - 15, (mid - 1.2) * 1.3) < .8) return [toned(EDGE, k)];
    return [toned(mix(OLIVE, LIME, .5 * bump(u, 3, 26)), k)];
  });
  const FAN = picture([[-.5, 1], [6, 3], [13, 4], [18.6, 2.4], [21, -2], [19.4, -7], [15, -10.6], [9, -10.4], [4, -6.4], [-.5, -1.4]], (u, v, d) => {
    const k = speck(u, v); if (d < .35) return [INK]; const e = eyespot(u, v, 12.4, -3.2, 3.3); if (e) return e; if (d < 1.5) return [[180 * k, 0, 0], d > 1.1 ? 3 : 2];
    const a = Math.atan2(v - .5, u); if (abs((a * 7 + 40) % 1 - .5) < .07) return [toned(RUST, .9)]; return [toned(mix(GAUZE, RUST, bump(hypot(u, v), 3, 9) * .5), k)];
  });
  function sail(m, map, root, out, across, side) { // a flat picture hinged at root
    const { v0, v1 } = map, L = 30.4, hw = L / 2, hh = (v1 - v0) / 2, vc = (v0 + v1) / 2, n = norm(cross(out, across)), nn = add(times(n, side), out, .08);
    m.frame(cols(cross(out, across), out, across), add(add(root, out, hw - .6), across, vc)); m.box(0, 0, 0, .24, hw, hh, C.green); Object.assign(m.p[m.p.length - 1], { map, mu: hw - .6, mv: vc, sn: [nn, nn, nn, nn], tone: [1, 1, 1, 1], hw, hh });
  }

  const HEAD = 1.24, grown = (m, k) => { const f = n => (...a) => m[n](...a.map(q => typeof q === 'number' ? q * k : q)); return { el: f('el'), cyl: f('cyl'), limb: f('limb') }; };

  // ---------- the mantis
  function mantis(m, o, S) {
    const R = S.bR; m.frame(R, S.b); m.el(0, 0, 0, 7.4, 4, 4, C.green2, 'n'); m.el(4.4, 0, .4, 3.6, 3.4, 3.4, C.green, 'n'); m.el(.6, 0, -1.6, 6.2, 3.3, 3.1, C.belly2, 'n');
    // Abdomen: overlapping plates over an amber belly, light glimmering at the seams
    m.frame(S.aR, S.a); for (let i = 0; i < 9; i++) { const k = i / 8, w = 3.3 + 2 * sin(PI * min(1, k * .86 + .14)) - 1.9 * k * k, x = -1.6 - 2.75 * i, z = -.5 - .5 * sin(PI * k); m.el(x, 0, z, 2.5, w, w * .8, i & 1 ? C.green2 : C.green, 'n'); m.el(x, 0, z - 1.1, 2.3, w * .93, w * .72, i & 1 ? C.belly : C.belly2, 'n'); if (i > 1 && i < 8 && o.fade > .1) for (const y of [1, -1]) m.el(x - 1.3, y * w * .93, z - .7, .34, .34, .42, C.amber, 'g'); }
    for (const y of [1, -1]) m.cyl(-24.6, .9 * y, -.6, -28.6, 2.2 * y, 0, .55, .08, C.shin); m.cyl(-24.4, 0, -.8, -27.6, 0, -1.4, 1.1, .1, C.green2);
    const g = o.wg, buzz = g > .3 ? o.buzz : 0, w = q => mul(S.aR, norm(q));
    for (const y of [1, -1]) {
      const a = -.045 + 1.245 * g, e = .02 + .5 * g + buzz, out = w([-cos(a) * cos(e), y * sin(a) * cos(e), sin(e)]), tilt = .25 * (1 - g), across0 = w([-sin(a), -y * cos(a), 0]), up = w([0, 0, 1]), across = norm(add(add(times(across0, cos(tilt)), up, sin(tilt)), out, 0)), acr = norm(add(across, out, -dot(across, out)));
      sail(m, LEAF, add(S.a, mul(S.aR, [2.4, 2.2 * y, y > 0 ? 4 : 3.6])), out, acr, y);
      if (g > .12) { const b = .1 + 1.0 * g, f = .3 * g - buzz, o2 = w([-cos(b) * cos(f), y * sin(b) * cos(f), sin(f)]), ac = w([sin(b), y * cos(b), 0]), a2 = norm(add(ac, o2, -dot(ac, o2))); sail(m, FAN, add(S.a, mul(S.aR, [.6, 2.2 * y, 2.6])), o2, times(a2, 1), y); }
    }
    // Neck under its long keeled shield
    m.frame(S.nR, S.n0); const N = len(sub(S.n1, S.n0)); m.cyl(-1, 0, -.4, N, 0, -.5, 3, 1.7, C.belly2, 'n'); for (let i = 0; i < 5; i++) m.cyl(1.5 + i * 3, 0, -.6, 2.2 + i * 3, 0, -.6, 2.95 - .24 * i, 2.9 - .24 * i, C.belly);
    m.el(N * .52, 0, .8, N * .52, 2.7, 1.9, C.green, 'n'); m.el(N * .74, 0, .9, N * .26, 3.4, 1.9, C.green, 'n'); m.el(N * .74, 0, 1.4, N * .18, 2.2, 1.9, C.lime, 'n'); m.limb(.4, 0, 2.2, N * .94, 0, 2.6, .5, .4, C.lime);
    for (const y of [1, -1]) { m.limb(0, 2 * y, .8, N * .5, 2.7 * y, .8, .42, .42, C.rim); m.limb(N * .5, 2.7 * y, .8, N * .74, 3.5 * y, 1, .42, .42, C.rim); m.limb(N * .74, 3.5 * y, 1, N * .98, 1.8 * y, 1.2, .42, .36, C.rim); }
    for (const [x, y] of [[.5, 1], [.62, -.8], [.86, .4]]) m.el(N * x, y, 2.6, 1.1, .8, .6, C.moss, 'f');
    head(m, o, S); for (const A of S.arms) { scythe(m, A); tarsus(m, A); } for (const L of S.legs) leg(m, L);
  }
  function head(m, o, S) {
    m.frame(S.hR, S.h); m = grown(m, HEAD); m.el(0, 0, .6, 2.5, 3.7, 2.4, C.green, 'n'); m.cyl(.6, 0, .2, 2.5, 0, -4, 2.9, 1.25, C.green, 'n'); m.el(2.1, 0, -.6, 1.5, 1.7, 1.6, C.lime, 'n'); m.el(2.7, 0, -3.3, 1.2, 1.3, 1.1, C.belly, 'n'); for (const y of [1, -1]) {
      m.el(.8, 3.7 * y, .9, 1.75, 1.7, 2.45, C.eye2); m.el(1.05, 3.85 * y, .95, 1.8, 1.66, 2.3, C.eye, 'm'); m.el(2.6, 4 * y, .9, .42, .4, .6, C.ink); m.el(2.2, 3.4 * y, 2.2, .5, .45, .42, '#fbffd8', 'g');
      m.limb(2.6, 1 * y, -4, 3.3, .3 * y, -5.4, .5, .22, C.claw); m.limb(1.8, 1.3 * y, -3.6, 1.6, 1.9 * y, -5.6, .3, .2, C.rim); m.el(2.1, .8 * y, 2, .36, .36, .36, C.eye2);
      m.limb(1.2, 1.9 * y, -2.8, -1.6, 2.6 * y, -1.4, .34, .34, C.leather); // bridle
      let p = [1.7, 1.2 * y, 2.3]; const lay = o.ant[0]; for (let i = 1; i <= 8; i++) { const k = i / 8, a = 1.25 - .5 * k + lay * (.55 + .75 * k), q = add(p, norm([cos(a), y * (.42 + .34 * k) + o.ant[1] * k * (y > 0 ? 1 : .6), sin(a)]), 2.35); m.limb(...p, ...q, .42 - .035 * i, .39 - .035 * i, i & 1 ? C.ant : C.claw2); p = q; }
    }
    m.limb(1.2, -1.9, -2.8, 3, 0, -2.6, .34, .34, C.leather); m.limb(3, 0, -2.6, 1.2, 1.9, -2.8, .34, .34, C.leather);
  }
  function scythe(m, A) {
    const { root, j1, j2, j3 } = A, at = (a, b, k) => mix(a, b, k), f = norm(sub(j2, j1)), s = norm(cross(f, A.spine)); m.frame();
    m.limb(...root, ...j1, 1.55, 1.2, C.green, 'n'); m.el(...j1, 1.45, 1.45, 1.45, C.belly, 'n'); const belly = add(at(j1, j2, .4), A.spine, -.25); m.limb(...j1, ...belly, 1.25, 2.1, C.green, 'n'); m.limb(...belly, ...j2, 2.1, 1.15, C.lime, 'n'); m.el(...j2, 1.3, 1.3, 1.3, C.belly, 'n');
    for (let i = 0; i < 6; i++) for (const e of [1, -1]) { const k = .16 + .13 * i, b = add(add(at(j1, j2, k), A.spine, 1.2), s, .8 * e); m.cyl(...b, ...add(add(b, A.spine, i & 1 ? 1.5 : 2.3), f, .7), .42, .05, C.claw); }
    const bend = add(at(j2, j3, .55), A.tooth, -.7), d = norm(sub(j3, bend)); m.limb(...j2, ...bend, 1.15, .95, C.green, 'n'); m.limb(...bend, ...at(bend, j3, .6), .95, .7, C.claw, 'n'); m.cyl(...at(bend, j3, .55), ...add(add(j3, d, 1.3), A.tooth, 1.2), .72, .05, C.claw2);
    for (let i = 0; i < 5; i++) { const k = i / 4, b = add(k < .5 ? at(j2, bend, .3 + k * 1.3) : at(bend, j3, k * 1.3 - .6), A.tooth, .6); m.cyl(...b, ...add(b, A.tooth, 1.5), .36, .05, C.claw2); }
  }
  function tarsus(m, A) { // the slim foot a mantis folds back beside its hook
    const d = norm(sub(A.j3, A.j2)), a = add(mix(A.j2, A.j3, .72), A.tooth, -1), b = add(add(a, d, 4.4), A.tooth, -1.2), c = add(add(b, d, 2.6), A.tooth, .5); for (const q of [b, c]) q[2] = max(.5, q[2]); m.frame(); m.limb(...a, ...b, .42, .34, C.shin); m.limb(...b, ...c, .34, .2, C.foot);
  }
  function leg(m, L) {
    m.frame(); m.limb(...L.root, ...mix(L.root, L.knee, .25), 1.9, 1.5, C.green2, 'n'); m.limb(...mix(L.root, L.knee, .25), ...L.knee, 1.5, .85, C.leg, 'n'); m.el(...L.knee, 1.15, 1.15, 1.15, C.belly, 'n'); const h = mix(L.knee, L.ankle, .55); m.limb(...L.knee, ...h, .85, .7, C.leg, 'n'); m.limb(...h, ...L.ankle, .7, .55, C.shin, 'n');
    const d = norm(sub(L.ankle, L.knee)); for (const k of [.7, .85]) { const b = mix(L.knee, L.ankle, k); m.cyl(...b, ...add(add(b, d, 1), L.w, -1), .28, .04, C.foot); }
    const z = norm(sub(L.foot, L.ankle)), t = L.foot; m.limb(...L.ankle, ...t, .6, .5, C.foot); for (const a of [-.45, .45]) { const w = mul(euler(a), L.w); m.cyl(...t, ...add(add(t, w, 1.9), z, .1), .42, .08, C.foot); }
  }

  // ---------- saddle and baggage
  function tack(m, o, S) {
    m.frame(S.bR, S.b); m.el(-1.4, 0, 3.4, 4.2, 3.2, 1.7, C.leather, 'n'); for (const [x, h] of [[2.6, 2.8], [-5.6, 2.6]]) for (const y of [1, -1]) { m.limb(x, 0, 4.4 + h, x, 2 * y, 4.2 + h * .6, .7, .7, C.wood, 'o'); m.limb(x, 2 * y, 4.2 + h * .6, x * .7, 3.9 * y, 2.6, .7, .55, C.wood, 'o'); }
    // Saddle cloth, hung on both flanks and scalloped at the hem
    for (const y of [1, -1]) { for (let i = 0; i < 4; i++) { const x = 2.6 - i * 2.7, sw = .1 * o.sway[1] * y; m.frame(mm(S.bR, cols([1, 0, 0], norm([0, .92 * y * y, .38 * -y]), norm([0, .38 * y - sw, .92]))), S.on([x, 3.9 * y, 2.6])); m.box(0, y * .1, -1.8, 1.42, .3, 2.6, i & 1 ? 'D' : 'T', 'n'); plateXZ(m, [[-1.35, -4.2], [1.35, -4.2], [0, -6.6]], .3, C.straw, 'n', y * .1); } }
    m.frame(S.bR, S.b); m.cyl(-7.6, -4, 4.8, -7.6, 4, 4.8, 1.75, 1.75, C.roll, 'n'); for (const y of [-2.4, 2.4]) m.cyl(-7.6, y - .35, 4.8, -7.6, y + .35, 4.8, 1.95, 1.95, C.leather); for (const y of [-4.05, 4.05]) m.cyl(-7.6, y - .06, 4.8, -7.6, y + .06, 4.8, 1, 1, C.leather2);
    // Lantern swinging from the cantle
    const { hook, hang: d, lamp: p } = S; m.frame(); m.cyl(...hook, ...add(p, d, -2), .2, .2, C.leather); m.frame(stand(times(d, -1)), p); const lit = o.fade > .1;
    m.el(0, 0, 0, 1.35, 1.35, 1.65, lit ? C.amber : C.belly2, lit ? 'g' : 'n'); for (let i = 0; i < 4; i++) { const a = i * PI / 2 + .6; m.limb(.8 * cos(a), .8 * sin(a), 1.5, 1.5 * cos(a), 1.5 * sin(a), 0, .22, .22, C.leather2); m.limb(1.5 * cos(a), 1.5 * sin(a), 0, .8 * cos(a), .8 * sin(a), -1.5, .22, .22, C.leather2); } m.cyl(0, 0, 1.3, 0, 0, 2.1, 1.05, .4, C.leather2); m.cyl(0, 0, -1.3, 0, 0, -1.8, .95, .5, C.leather2);
    // Reins
    m.frame(); const hand = o.off < .5 ? S.man.arms[1].hand : S.on([4, 0, 5]); for (const y of [1, -1]) { const bit = add(S.h, mul(S.hR, [-1.4 * HEAD, 2.6 * HEAD * y, -1.6 * HEAD])), sag = add(add(mix(bit, hand, .5), axis(S.nR, 1), 2.6 * y), [0, 0, -1.6]); if (o.dead) sag[2] = max(.6, sag[2]); m.limb(...bit, ...sag, .24, .24, C.leather); m.limb(...sag, ...hand, .24, .24, C.leather); }
  }

  // ---------- the raider
  function raider(m, o, S) {
    const W = S.man; for (const L of W.legs) { m.frame(); m.limb(...L.hip, ...L.knee, 1.85, 1.5, C.trews, 'n'); m.el(...L.knee, 1.6, 1.6, 1.6, C.leather, 'n'); m.limb(...L.knee, ...mix(L.knee, L.ankle, .8), 1.35, 1.05, C.trews, 'n'); for (const k of [.35, .55, .75]) { const a = mix(L.knee, L.ankle, k); m.el(...a, 1.3, 1.3, .5, C.leather); } const f = o.off > .5 ? norm(add(axis(W.pR, 0), [0, .3 * L.k, 0])) : add(axis(S.bR, 0), axis(S.bR, 1), .25 * L.k), a = L.ankle; m.limb(...a, ...add(add(a, f, 1.9), [0, 0, -.5]), .95, .75, C.skin); for (const q of [-.5, .5]) m.el(...add(add(add(a, f, 2.5), axis(S.bR, 1), q), [0, 0, -.6]), .5, .5, .42, C.skin2); }
    // Leaf skirt, sash and bark jerkin
    m.frame(W.pR, W.p); m.el(0, 0, .2, 2.7, 3.1, 1.9, C.leather, 'n'); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, c = cos(a), s = sin(a); m.cyl(2.2 * c, 2.7 * s, .8, 3.3 * c, 4 * s, -1.9 - .8 * wob(i), 1.15, .08, i & 1 ? C.moss : C.green2, 'n'); }
    m.cyl(0, 0, .8, 0, 0, 2.2, 2.95, 2.85, 'T', 'n'); m.cyl(0, 0, 1.3, 0, 0, 1.7, 3.1, 3.1, C.leather2); m.el(2.9, .3, 1.5, .5, .8, .7, C.straw, 'm'); m.box(.6, 3.2, .2, 1.2, .8, 1.1, C.leather, 'n'); m.el(2.2, 2.4, -.2, .7, .7, .8, C.straw, 'n');
    m.frame(W.cR, W.c); m.cyl(0, 0, .4, 0, 0, 5.4, 2.7, 3.2, C.leather, 'e'); m.el(0, 0, 5.4, 2.8, 3.5, 2, C.leather, 'n'); m.limb(2.5, -2.4, 5.8, 2.7, 1.8, 1.6, .42, .42, C.leather2); m.limb(2.5, 2.2, 5.8, 2.7, -1.8, 1.6, .42, .42, C.leather2); m.el(3.2, -.2, 3.8, .45, .6, .6, C.straw, 'm');
    m.el(.2, 0, 7, 2.8, 3.1, 1.5, C.green2, 'f'); m.cyl(2.3, .4, 6.8, 2.9, .2, 4.6, 1.3, .15, C.moss, 'f');
    for (const y of [1, -1]) for (let i = 0; i < 5; i++) { const a = (i - 2) * .55, z = 6.9 - .45 * abs(i - 2); m.cyl(sin(a) * 1.6, 3 * y, z, sin(a) * 3, (5.5 + .4 * cos(a)) * y, z - 2, 1.35, .1, i & 1 ? C.leaf2 : C.leaf, 'n'); }
    cape(m, o, S); for (const A of W.arms) {
      const f = norm(sub(A.hand, A.elbow)), at = k => mix(A.elbow, A.hand, k); m.frame(); m.limb(...A.sh, ...A.elbow, 1.45, 1.2, C.skin, 'n'); m.limb(...A.elbow, ...at(.92), 1.15, .9, C.skin); m.cyl(...at(.3), ...at(.85), 1.5, 1.3, C.leather, 't'); m.el(...A.hand, 1.1, 1.05, 1.05, C.skin); const s = norm(cross(f, [0, 0, 1])); for (const q of [-.5, .4]) m.el(...add(add(A.hand, f, .8), s, q), .55, .5, .55, C.skin2);
    }
    // Face under the brim: sage skin, big dark eyes, a tuft of rust hair and long ears
    m.frame(W.hR, W.n); m.el(0, 0, 0, 2.75, 2.8, 2.8, C.skin); m.el(.9, 0, -1.2, 1.9, 1.9, 1.5, C.skin); m.el(2.8, 0, -.5, .5, .42, .45, C.skin2); m.limb(2.55, -.6, -1.6, 2.6, .6, -1.55, .18, .18, C.leather2); for (const y of [1, -1]) { if (o.fade > .1) { m.el(2.2, 1.15 * y, .25, .6, .62, .78, C.ink); m.el(2.68, 1.15 * y + .1, .5, .24, .24, .26, '#d8e86a', 'g'); } else m.limb(2.5, .7 * y, .1, 2.2, 1.7 * y, .1, .2, .18, C.ink); m.cyl(-.2, 2.4 * y, -.1, -1.4, 5 * y, .9, .85, .08, C.skin2); m.cyl(1.2, 2.3 * y, 1.4, 1.3, 2.7 * y, -2.2, .8, .1, C.hair, 'f'); }
    m.el(-.7, 0, .7, 2.8, 3, 2.7, C.hair, 'f'); hat(m, S); lance(m, o, S);
  }
  function hat(m, S) {
    m.frame(S.hat.R, S.hat.p); m = grown(m, .9); m.cyl(0, 0, -.6, 0, 0, .1, 5.9, 6.3, C.gill, 'i'); m.cyl(0, 0, -.2, 0, 0, 1.3, 6.7, 5.4, C.hat, 'y'); m.cyl(0, 0, 1.2, 0, 0, 3.6, 5.4, 3, C.hat, 'y'); m.cyl(0, 0, 3.5, 0, 0, 6.8, 3, 1.3, C.hat2, 'y'); m.cyl(0, 0, 3.3, 0, 0, 4.1, 3.3, 2.8, 'T', 't');
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + .2, c = cos(a), s = sin(a), r = 6.5 + .25 * wob(i); m.limb(5.4 * c, 5.4 * s, .9, r * c, r * s, -.35 - .4 * wob(i + 3), 1.15, .8, i % 3 ? C.hat : C.hat2, 'y'); if (i % 5 === 1) m.cyl(4.4 * c, 4.4 * s, 1.8, 5.3 * c, 5.3 * s, 2.5, .3, .85, C.gill); }
    m.cyl(0, 0, 6.5, 0, 0, 7.3, 1.35, 1.25, C.leather, 't'); for (let i = 0; i < 13; i++) { const a = i * 2.4, r = .25 * Math.sqrt(i); m.cyl(r * cos(a), r * sin(a), 7, 3 * r * cos(a), 3 * r * sin(a), 10 + 1.4 * wob(i + 9), .4, .1, i & 1 ? C.straw : C.hat, 'y'); }
  }
  function cape(m, o, S) { // three ragged strips, hung link by link from the shoulders
    const W = S.man, back = mul(euler(o.tor[0] + o.bo[0]), [-1, 0, 0]), side = mul(euler(o.tor[0] + o.bo[0]), [0, 1, 0]), lie = o.off > .5 ? 1 : 0;
    for (let j = 0; j < 3; j++) { let p = add(W.c, mul(W.cR, [-2.2, (j - 1) * 2.3, 6.4])); for (let i = 0; i < 4; i++) { const k = i / 3, d = norm(add(add(lie ? add(times(axis(W.cR, 2), -1), [0, 0, -.2]) : [0, 0, -1], back, (o.flow[0] + .25) * (.7 + .5 * k)), side, o.flow[1] * k + (j - 1) * .12 + .1 * sin(o.phase * 2 - i + j))), L = j === 1 ? 2.5 : 2.1, z = times(d, -1), x = norm(add(side, z, -dot(side, z))), w = 1.5 - .12 * i; m.frame(cols(x, cross(z, x), z), p); plateXZ(m, i < 3 ? [[-w, .3], [w, .3], [w, -L], [-w, -L]] : [[-w, .3], [w, .3], [.4 * (j - 1), -L * 1.3]], .3, j === 1 ? 'T' : 'D', 'n'); p = add(p, d, L); if (p[2] < .6) p[2] = .6; } }
  }
  function lance(m, o, S) {
    const { p, h } = S.lance; m.frame(stand(h), p); m.limb(0, 0, -9.5, .25, 0, 0, .5, .55, C.wood, 'o'); m.limb(.25, 0, 0, 0, 0, 11, .55, .6, C.wood, 'o'); for (const z of [-.8, 8.6, 9.8, 11]) m.cyl(0, 0, z - .4, 0, 0, z + .4, .85, .85, C.straw, 't');
    const lit = o.fade > .1, tx = lit ? 'g' : 'm', c = lit ? C.amber : C.belly; m.cyl(0, 0, 11, 0, 0, 13.4, .7, 1.75, c, tx); m.cyl(0, 0, 13.4, 0, 0, 14.6, 1.75, 1.25, c, tx); m.cyl(0, 0, 14.4, 0, 0, 16, 1.2, 1.65, c, tx); m.cyl(0, 0, 16, 0, 0, 21.4, 1.65, .05, lit ? C.core : C.belly, tx); for (const a of [0, PI]) m.cyl(1 * cos(a), sin(a), 12.6, 2.4 * cos(a), 2.4 * sin(a), 14.6, .6, .06, c, tx);
    m.frame(); const s = o.sway; for (const y of [-1, 1]) { let q = add(p, h, 9.6); for (let i = 0; i < 4; i++) { const n = add(q, norm([-.9 * s[0] - .2 * h[0], y * .3 - s[1] + .15 * sin(o.phase * 2 - i), -1]), 1.7); n[2] = max(.4, n[2]); m.limb(...q, ...n, .32, .28, y > 0 ? 'T' : C.straw); q = n; } }
  }

  M.strider = (m, p) => { const o = pose(p.act || 'idle', p.t, p.n), S = solve(o); mantis(m, o, S); tack(m, o, S); raider(m, o, S); m.frame(); };
  return { FRAMES, IDLE_T, STRIDE, FALL_T, COMBO, COMBO_B, MOVES, FALLS, SWEEP, BEATS, HOME, pose, solve, lanceTip, clawTip, idleFrame };
})();
