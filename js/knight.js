// The Concord Mounted Knight: the Swordsman's gilded armour on a barded warhorse. The horse has its own
// skeleton (barrel, neck, head, tail and four two-bone legs); the rider sits on it, is posed in the same
// terms as the Swordsman, and is modelled at full size and then scaled by K to suit the horse.
// x = forward, y = right (saber) side, z = up.
const Knight = (() => {
  const { add, sub, dot, len, norm, cross, mix, clamp, mul, cols, axis, euler, reach, track, copy, bump, plateXZ } = Swordsman.kit;
  const { sin, cos, PI } = Math, TAU = PI * 2, K = .9, FRAMES = { i: 36, w: 20, k: 22, pre: 10, d: 24 }, IDLE_T = 5.4;
  const COMBO = [0, 1, 2, 1, 0, 1], COMBO_B = [2, 0], FALL_T = [1.55, 1.6];
  const comp = (A, B) => cols(mul(A, axis(B, 0)), mul(A, axis(B, 1)), mul(A, axis(B, 2)));
  const GOLD = '#d8a63e', HI = '#f2cd72';

  // ---------- poses. Horse: hb barrel offset, ho [yaw, pitch (+ nose down), roll (+ lifts the right side)],
  // nk [neck elevation, neck yaw, slope of the face], f0 f1 fore right/left, f2 f3 hind right/left hooves
  // [x, y, z, toe-down pitch], tl tail [lift, side]. Rider: as Swordsman, but r and l are measured from a
  // pelvis at height 12. off: 0 in the saddle, 1 thrown clear, with the pelvis at rp and the feet at rr, rl from it.
  const REST = {
    hb: [0, 0, 0], ho: [0, 0, 0], nk: [.95, 0, .92], f0: [11.4, 3.3, 0, 0], f1: [10.2, -3.3, 0, 0], f2: [-12.4, 3.7, 0, 0], f3: [-14.6, -3.7, 0, 0], tl: [.15, 0],
    st: [0, 0, 0], pel: [0, .02, 0], tor: [.12, .04, 0], hd: [-.02, 0, 0], r: [6, 8.4, 13.4], h: [.55, .1, .83], v: [.83, -.05, -.55], l: [7, -2, 13.6], cape: [.3, -.06],
    off: 0, rp: [0, 0, 32], rr: [3, 7, -12, 0], rl: [3, -7, -12, 0], free: 0, ap: [6, 8, 34], ah: [.55, .1, .83], av: [.83, 0, -.55], hang: 0,
  };
  const STEP = { f0: [17, 3.4, 0, 0], f1: [12, -3.4, 0, .1], f2: [-7, 3.8, 0, 0], f3: [-13, -3.8, 0, .35] };
  const MOVES = [
    { name: 'passing cleave', keys: [[0, {}],
      [.15, { hb: [-1.4, 0, -1], ho: [.04, -.05, 0], nk: [1.05, -.12, 1], f0: [12, 3.3, 2.5, .4], tor: [.5, -.02, .04], hd: [-.05, 0, 0], r: [3, 11, 20], h: [.2, .4, .9], v: [.9, 0, -.2], cape: [.24, -.16] }],
      [.33, { hb: [-2.6, -.4, -1.6], ho: [.07, -.13, 0], nk: [1.12, -.4, 1.05], f0: [14, 3.4, 7, .9], f1: [10, -3.4, 0, 0], f2: [-10, 3.8, 0, 0], tor: [.85, -.2, -.08], hd: [-.04, .02, 0], r: [-2, 11.6, 27], h: [-.45, .2, .87], v: [.87, .1, .45], cape: [.36, -.28] }],
      [.41, { hb: [.4, -.4, -.6], ho: [.05, -.06, -.03], nk: [1, -.5, .95], f0: [18, 3.4, 5, .3], f2: [-8.5, 3.8, 1.5, .2], tor: [.7, -.06, -.1], r: [-1, 12, 28], h: [-.4, .3, .86], v: [.86, .1, .4], cape: [.5, -.2] }],
      [.5, { hb: [4.6, 0, -1.6], ho: [-.04, .08, -.06], nk: [.7, -.46, .8], ...STEP, tl: [.45, .1], tor: [-.12, .42, .14], hd: [.05, .16, 0], r: [10.4, 10.6, 14.6], h: [.94, .08, -.33], v: [-.33, 0, -.94], l: [6.4, -3, 13.4], cape: [.8, .22] }, true],
      [.6, { hb: [5.2, .2, -2], ho: [-.05, .1, -.08], nk: [.62, -.4, .78], ...STEP, tl: [.4, .2], tor: [-.4, .5, .24], hd: [.08, .24, .04], r: [5, 14, 8], h: [.2, .5, -.84], v: [-.95, .1, -.2], l: [6.4, -3, 13.4], cape: [.8, .4] }],
      [.75, { hb: [3.4, .1, -1], ho: [-.02, .03, -.03], nk: [.85, -.16, .9], ...STEP, f3: [-12, -3.8, 2.6, .8], tl: [.25, 0], tor: [-.1, .24, .1], hd: [.02, .1, 0], r: [4, 13, 12], h: [.3, .75, .58], v: [.4, -.7, -.5], cape: [.5, .16] }],
      [.9, { hb: [1.1, 0, -.4], f0: [13.4, 3.3, 1.4, .3], f2: [-10.6, 3.7, 1.2, .3], tor: [.1, .08, .02], r: [5.4, 9.6, 13.4], h: [.5, .26, .82] }], [1, {}]] },
    // Saber drawn back over the bridle arm, then a level backhand over the ducking horse's head
    { name: 'sweeping backhand', keys: [[0, {}],
      [.16, { hb: [-1, 0, -.8], ho: [-.05, -.03, 0], nk: [.8, .12, .95], f1: [11.5, -3.3, 2.2, .4], tor: [-.45, .08, -.04], hd: [.04, 0, 0], r: [7, 1, 18], h: [.35, -.8, .5], v: [.9, .4, 0], l: [6, -3.4, 13] }],
      [.33, { hb: [-1.8, .4, -1.2], ho: [-.09, -.06, 0], nk: [.55, .34, .7], f1: [13.5, -3.4, 6, .8], tor: [-1, .1, -.1], hd: [.1, 0, 0], r: [4.6, -4.6, 21.6], h: [-.35, -.9, .3], v: [.92, -.36, 0], l: [5, -4.4, 12.6], cape: [.34, .34] }],
      [.41, { hb: [.6, .4, -.8], ho: [-.05, -.02, .02], nk: [.36, .4, .55], f1: [17, -3.4, 4, .2], tor: [-.8, .16, -.08], r: [6.8, -3.4, 21.6], h: [.1, -.97, .2], v: [.97, .1, 0], l: [5, -4.4, 12.6], cape: [.5, .4] }],
      [.5, { hb: [4, 0, -1.4], ho: [.05, .06, .04], nk: [.3, .3, .5], f0: [11.6, 3.4, 0, .1], f1: [16.4, -3.4, 0, 0], f2: [-13, 3.8, 0, .3], f3: [-8.4, -3.8, 0, 0], tl: [.4, -.2], tor: [.1, .26, .04], hd: [0, .08, 0], r: [11, 5.4, 19.6], h: [.97, .2, .06], v: [-.2, .97, 0], cape: [.7, -.3] }, true],
      [.61, { hb: [4.6, -.2, -1.6], ho: [.08, .06, .06], nk: [.4, .16, .6], f0: [11.6, 3.4, 0, .1], f1: [16.4, -3.4, 0, 0], f2: [-13, 3.8, 0, .4], f3: [-8.4, -3.8, 0, 0], tl: [.3, -.3], tor: [.95, .1, .14], hd: [-.08, .02, 0], r: [2.6, 13, 20], h: [-.3, .93, .2], v: [-.93, -.3, 0], cape: [.7, -.55] }],
      [.76, { hb: [2.8, 0, -.8], ho: [.04, .02, .02], nk: [.75, .04, .85], f0: [11.6, 3.4, 0, 0], f1: [15, -3.4, 1.6, .2], f2: [-12.4, 3.8, 2, .6], f3: [-9.6, -3.8, 0, 0], tor: [.6, .06, .08], r: [4, 11.6, 18], h: [.3, .6, .74], v: [.7, .2, -.6], cape: [.45, -.26] }],
      [.9, { hb: [.8, 0, -.3], f1: [11.6, -3.3, 1, .2], f3: [-13, -3.7, 1.3, .3], tor: [.26, .05, .02], r: [5.4, 9.4, 15] }], [1, {}]] },
    // The horse rears, hooves flailing, and comes down behind an overhead cut
    { name: 'rearing strike', heavy: true, keys: [[0, {}],
      [.12, { hb: [-2.4, 0, -2.6], ho: [0, -.12, 0], nk: [.85, 0, 1.1], f0: [9, 3.3, 1, .4], f1: [8, -3.3, 1, .4], f2: [-10.4, 3.9, 0, 0], f3: [-12, -3.9, 0, 0], tl: [.5, 0], tor: [.2, .24, 0], r: [4.4, 9, 17], h: [.4, .1, .9] }],
      [.27, { hb: [-4.4, 0, 4.4], ho: [0, -.72, 0], nk: [.62, -.18, 1.2], f0: [11, 3.4, 20, 1.5], f1: [7.6, -3.4, 16, 1.7], f2: [-9.4, 4.1, 0, 0], f3: [-11.4, -4.1, 0, 0], tl: [.7, .1], tor: [.4, .3, 0], hd: [0, .06, 0], r: [1.4, 9.6, 26], h: [-.1, .16, .98], v: [.98, 0, .1], cape: [.2, -.1] }],
      [.38, { hb: [-3.4, 0, 6.2], ho: [0, -.84, 0], nk: [.6, -.28, 1.15], f0: [15.4, 3.4, 27, .7], f1: [14, -3.4, 21, 1.2], f2: [-8.6, 4.1, 0, 0], f3: [-10.6, -4.1, 0, 0], tl: [.8, -.1], tor: [.5, .16, -.04], hd: [0, .1, 0], r: [-1.6, 8, 29], h: [-.72, .1, .68], v: [.68, 0, .72], cape: [.4, -.14] }],
      [.5, { hb: [4.8, 0, -3], ho: [0, .16, 0], nk: [.66, -.42, .72], f0: [17.4, 3.6, 0, 0], f1: [15, -3.6, 0, 0], f2: [-7.4, 4.1, 0, .2], f3: [-9.4, -4.1, 0, .3], tl: [.1, 0], tor: [-.1, .62, .08], hd: [0, .3, 0], r: [11, 8, 13], h: [.95, 0, -.32], v: [-.32, 0, -.95], cape: [.95, .1] }, true],
      [.6, { hb: [5, 0, -4], ho: [0, .2, 0], nk: [.5, -.4, .7], f0: [17.4, 3.6, 0, 0], f1: [15, -3.6, 0, 0], f2: [-7.4, 4.1, 0, .2], f3: [-9.4, -4.1, 0, .3], tl: [0, .2], tor: [-.26, .74, .14], hd: [0, .4, 0], r: [8.4, 11, 8], h: [.6, .2, -.77], v: [-.77, 0, -.6], cape: [.9, .2] }],
      [.76, { hb: [3.4, 0, -1.2], ho: [0, .04, 0], nk: [.9, -.1, .95], f0: [15.4, 3.4, 0, 0], f1: [14, -3.4, 0, 0], f2: [-9, 3.9, 1.8, .4], f3: [-10.6, -3.9, 0, 0], tor: [0, .3, .06], hd: [0, .14, 0], r: [6.4, 11.4, 12], h: [.7, .5, .3], v: [.3, 0, -.8], cape: [.5, .1] }],
      [.9, { hb: [1.2, 0, -.4], f0: [12.6, 3.3, 1.4, .3], f1: [11, -3.3, 0, 0], f2: [-11.6, 3.7, 0, 0], f3: [-13, -3.7, 1.2, .3], tor: [.1, .1, 0], r: [6, 9.4, 13.4] }], [1, {}]] },
  ].map(q => ({ ...q, at: track(REST, q.keys) }));

  const BACK = { rr: [11.4, 4.4, -3.2, -1.2], rl: [9.6, -4.4, -4, -.6], l: [-10.6, -11.6, 9.2], r: [-9, 12, 9.2] };
  const FALLS = [
    // Forelegs go: the horse ploughs in on its chest and rolls; the rider somersaults over its head
    { thud: .6, clang: .66, drop: [34, 26], big: true, at: track(REST, [[0, {}],
      [.09, { hb: [-1.6, 0, .6], ho: [0, -.16, .03], nk: [1.15, .15, .7], f0: [13, 3.3, 4, .7], tl: [.7, 0], tor: [.2, -.36, .08], hd: [.05, -.3, 0], r: [3, 12, 19], h: [.1, .5, .86], l: [6, -4, 16], cape: [-.05, 0] }],
      [.24, { hb: [2.6, 0, -4.6], ho: [.02, .26, -.05], nk: [.7, .1, .9], f0: [8, 3.6, 1.4, 1.5], f1: [6, -3.6, 1.2, 1.5], f2: [-10, 3.9, 0, .2], f3: [-13, -3.9, 0, .4], tl: [.5, .2], st: [2, 0, 2], pel: [0, .5, 0], tor: [.1, .62, .04], hd: [0, .4, 0], r: [9, 11, 16], h: [.6, .5, .5], l: [10, -5, 14], ap: [16, 14, 36], ah: [.6, .5, .6], cape: [.5, 0] }],
      [.38, { hb: [6.4, 0, -9.6], ho: [.05, .36, -.16], nk: [.16, .1, .62], f0: [6, 5, 1, 1.5], f1: [3, -5, 1, 1.5], f2: [-7, 4.4, 1.4, .7], f3: [-11, -4.4, 0, .7], tl: [.8, -.1], off: 1, rp: [24, 9, 38], pel: [.05, 1.9, 0], tor: [.1, 2.1, 0], hd: [0, 1.9, 0], rr: [-7, 5, 5, 1.6], rl: [-9, -4, 1, 1.4], r: [12, 11, 6], l: [12, -9, 6], free: 1, ap: [27, 20, 37], ah: [.4, .3, .86], av: [.86, 0, -.4], cape: [.7, 0] }],
      [.5, { hb: [8, .4, -11.6], ho: [.07, .24, -.6], nk: [-.02, .08, .4], f0: [12, -8, 2.4, 1], f1: [8, -9, 5, 1], f2: [-6, -5, 5, .9], f3: [-12, -9, 3, .8], tl: [.6, -.3], rp: [35, 15, 19], pel: [.08, 3.4, 0], tor: [.1, 3.3, 0], hd: [0, 2.7, 0], rr: [5, 5, 11, 2.8], rl: [1, -4, 12, 2.6], r: [4, 12, 3], l: [5, -11, 4], ap: [35, 28, 22], ah: [-.6, .6, -.4], av: [0, .4, .9], hang: .7, cape: [.4, 0] }],
      [.6, { hb: [8.6, 1, -12.9], ho: [.08, .08, -1.16], nk: [.02, .02, .3], f0: [17, -13, 4, .6], f1: [12, -13, 9, .5], f2: [-8, -12, 5, .6], f3: [-12, -13, 9, .6], tl: [.3, -.4], rp: [38, 17, 5.2], pel: [.1, 4.5, 0], tor: [.12, 4.45, 0], hd: [0, 4.3, 0], ...BACK, rr: [8, 5, 6, 4.4], rl: [6.4, -4.6, 5, 4.6], ap: [39, 31, 5], ah: [-.4, .8, -.4], av: [.8, .4, .3], hang: 1, cape: [.1, 0] }, true],
      [.72, { hb: [8.8, 1.2, -13.3], ho: [.08, .01, -1.5], nk: [.1, 0, .22], f0: [19, -14.4, 2.4, .3], f1: [15, -15, 8, .3], f2: [-9, -14, 2.4, .4], f3: [-11, -15, 7.6, .4], tl: [.1, -.2], rp: [37.6, 17, 4.9], pel: [.1, 4.72, 0], tor: [.12, 4.68, 0], hd: [.15, 4.72, .1], ...BACK, rr: [11.4, 4.4, -1, 4.9], rl: [9.6, -4.4, -3.6, 5.4], ap: [39, 31.4, 1], ah: [-.3, .95, 0], av: [.95, .3, 0] }],
      [.86, { nk: [.02, 0, .12], f0: [19.6, -14.8, 2.2, .2], f1: [16, -14.4, 5.4, .2], f2: [-9.6, -14.6, 2.2, .3], f3: [-10.6, -14.4, 5.4, .3], tl: [-.1, 0], rp: [37.6, 17, 4.6], hd: [.4, 4.74, .2], rr: [11.4, 4.4, -3.2, 5], rl: [9.6, -4.4, -4, 5.6] }],
      [1, { f1: [16.4, -14.2, 5, .2], f3: [-10.4, -14.2, 5, .3] }]], true) },
    // Speared mid-rear: the horse goes up, topples onto its side, and the rider spills off its croup
    { thud: .62, clang: .56, drop: [-26, 24], big: true, at: track(REST, [[0, {}],
      [.1, { hb: [-2.4, 0, -1.6], ho: [0, -.2, 0], nk: [1.1, .1, .8], f0: [11, 3.3, 5, 1], f1: [9, -3.3, 3, .9], f2: [-10.4, 3.9, 0, 0], f3: [-12, -3.9, 0, 0], tl: [.6, 0], tor: [.3, -.3, .06], hd: [0, -.24, 0], r: [1, 12, 20], h: [-.1, .5, .86], l: [6, -4, 16], cape: [0, 0] }],
      [.27, { hb: [-5, -.4, 6], ho: [.03, -.92, .1], nk: [.7, .24, .55], f0: [10, 5, 30, .8], f1: [6, -4, 24, 1.3], f2: [-8.6, 4.1, 0, 0], f3: [-10.6, -4.1, 0, 0], tl: [.9, .2], st: [-1.4, 0, .6], pel: [0, -.8, .06], tor: [.2, -.95, .1], hd: [0, -.6, 0], r: [-4, 13, 21], h: [-.6, .5, .6], v: [.7, 0, .7], l: [1, -8, 20], ap: [-14, 14, 44], ah: [-.6, .5, .6], cape: [.3, 0] }],
      [.4, { hb: [-6.6, -1.6, 4], ho: [.08, -.8, .5], nk: [.6, .1, .4], f0: [10, 9, 27, .6], f1: [5, 3, 29, .9], f2: [-9, 5, 0, .1], f3: [-9, -2.6, 2, .4], tl: [.7, .4], off: .8, rp: [-20, -8, 24], pel: [-.15, -1.3, .1], tor: [-.1, -1.45, .1], hd: [0, -1.1, 0], rr: [9, 5, 1, -.6], rl: [7, -5, 4, -.8], r: [-6, 13, 15], l: [-5, -13, 15], free: 1, ap: [-26, 20, 36], ah: [-.9, .2, -.3], av: [-.3, .1, .9], hang: .5, cape: [.3, 0] }],
      [.51, { hb: [-6, -3, -5.4], ho: [.1, -.3, 1.08], nk: [.4, 0, .3], f0: [11, 13, 15, .4], f1: [6, 9, 21, .6], f2: [-9, 11, 5, .3], f3: [-9, 5, 10, .5], tl: [.5, .3], off: 1, rp: [-24, -17, 5], pel: [-.25, -1.5, .05], tor: [-.2, -1.55, .02], hd: [0, -1.5, 0], ...BACK, rr: [8, 5, 5, -1.2], rl: [7, -5, 4, -1.2], ap: [-29, 25.6, 11], ah: [-.2, .4, -.9], av: [-.9, .2, .2], hang: 1, cape: [.1, 0] }],
      [.62, { hb: [-5, -3.6, -13], ho: [.1, 0, 1.46], nk: [.1, 0, .2], f0: [9, 13.4, 3, .2], f1: [5, 12.6, 10, .3], f2: [-13, 11.4, 3, .2], f3: [-14, 11, 9.4, .3], tl: [.2, .2], rp: [-25, -18.4, 4.9], pel: [-.25, -1.46, 0], tor: [-.2, -1.44, .02], hd: [.1, -1.3, 0], ...BACK, rr: [11, 5, -1, -1.2], ap: [-30, 26, 1.4], ah: [.5, .86, 0], av: [-.86, .5, 0] }, true],
      [.72, { hb: [-5, -3.6, -12.5], ho: [.1, -.02, 1.4], nk: [.22, 0, .3], f1: [6, 13, 11, .3], f3: [-13, 11.4, 10, .3], rp: [-25, -18.4, 4.6], pel: [-.25, -1.53, 0], tor: [-.2, -1.57, .02], hd: [.3, -1.5, .1], ap: [-30.2, 26.2, 1], rr: [11.4, 4.6, -3, -1.2] }],
      [.86, { hb: [-5, -3.6, -13.3], ho: [.1, 0, 1.5], nk: [0, 0, .12], f0: [9.6, 13.4, 2.2, .1], f1: [7, 12.8, 5.6, .2], f2: [-13, 11.6, 2.2, .2], f3: [-12, 11.4, 5.4, .2], tl: [-.1, 0], hd: [.6, -1.52, .16] }],
      [1, { f1: [7.4, 12.6, 5, .2] }]], true) },
  ];

  // ---------- idle: breathing, a slow shift of weight, a toss of the head, then one forehoof paws the ground
  function idle(t) {
    const o = copy(REST), s = sin(TAU * t), br = sin(TAU * 2 * t), late = sin(TAU * 2 * t - .9), toss = bump(t, .06, .3), look = bump(t, .28, .56), paw = bump(t, .58, .9), beat = sin(clamp((t - .58) / .32, 0, 1) * TAU * 2);
    o.hb = [.3 * s - .5 * paw, .55 * s, -.12 + .16 * br - .3 * paw]; o.ho = [0, .012 * br - .02 * paw, .022 * s];
    o.nk = [.95 + .03 * br + .22 * toss - .16 * paw, .24 * look - .12 * paw + .03 * s, .92 - .35 * toss * cos(TAU * 6 * t) + .2 * paw];
    o.f0 = [11.4 + (1.6 + 2.6 * beat) * paw, 3.3, paw * (3 - 2.2 * beat), paw * (.55 - .4 * beat)]; o.f3 = [-13.8, -3.7, .1, .34]; // near hind rests on its toe
    o.tl = [.15 + .04 * br, .35 * sin(TAU * 2 * t) * (.4 + .6 * bump(t, .3, .75))];
    o.tor = [.12 + .04 * s + .1 * look, .04 - .035 * br + .04 * paw, -.02 * s]; o.hd = [-.02 - .5 * bump(t, .32, .7) + .3 * toss, .02 * late + .08 * paw, 0];
    const roll = bump(t, .02, .26); o.r = [6 + .3 * roll, 8.4 + .2 * s, 13.4 + .4 * late + .8 * roll]; o.h = [.55 - .14 * roll, .1 + .16 * sin(TAU * 4 * t) * roll, .83 + .02 * late];
    o.l = [7 - .5 * toss, -2, 13.6 + .3 * late + .4 * toss]; o.cape = [.3, -.06]; return o;
  }

  // Four-beat gallop: hind, hind, fore, fore, then a moment with every hoof off the ground.
  // Over one cycle the ground passes by 4 * STRIDE, so each planted hoof travels exactly with it.
  const STRIDE = 14.5, DUTY = .26, SWEEP = STRIDE * 4 * DUTY / 2, BEATS = [.47, .33, .13, 0], HOME = [10.6, 10.6, -10.6, -10.6];
  function gallop(t) {
    const o = copy(REST);
    BEATS.forEach((b, i) => {
      const p = ((t - b) % 1 + 1) % 1, y = (i < 2 ? 3 : 3.3) * (i & 1 ? -1 : 1), fore = i < 2;
      if (p < DUTY) { const q = p / DUTY; o['f' + i] = [HOME[i] + SWEEP * (1 - 2 * q), y, 0, q > .6 ? .9 * Math.pow((q - .6) / .4, 1.5) : -.12 * (1 - q)]; return; }
      const q = (p - DUTY) / (1 - DUTY), q2 = q * q, q3 = q2 * q, v = -STRIDE * 4 * (1 - DUTY) * .55; // leaves and meets the ground moving with it
      o['f' + i] = [HOME[i] + (2 * q3 - 3 * q2 + 1) * -SWEEP + (q3 - 2 * q2 + q) * v + (3 * q2 - 2 * q3) * SWEEP + (q3 - q2) * v, y, (fore ? 11 : 8.5) * Math.pow(sin(PI * Math.pow(q, .85)), 1.1), q < .5 ? .9 + 1.1 * sin(PI * q) : 2 * (1 - q) * (1 - q) * 4 * .9 - .12 * (2 * q - 1)];
    });
    const lift = cos(TAU * (t - .87)), rock = sin(TAU * (t - .3)), late = cos(TAU * (t - .97));
    o.hb = [.6 * rock, 0, -1.3 + 1.5 * lift]; o.ho = [0, .105 * rock, .02 * sin(TAU * t)];
    o.nk = [.66 - .13 * rock, .02 * sin(TAU * t), .72 - .08 * rock]; o.tl = [.95 + .16 * late, .14 * sin(TAU * t - 1)];
    // He stands in the stirrups and lets the horse move under him, point of the saber leading
    o.st = [.8, 0, 1.4 - .9 * lift]; o.pel = [0, .16 + .05 * rock, 0]; o.tor = [.22 + .03 * rock, .42 + .07 * rock, .02]; o.hd = [0, .06 - .04 * rock, 0];
    o.r = [8 - .6 * rock, 8.6, 14.4 + .7 * late]; o.h = [.88, -.04, .46 + .07 * late]; o.v = [.46, -.04, -.88]; o.l = [8.8 - .9 * rock, -1.8, 12.4 + .4 * late]; o.cape = [1, 0]; return o;
  }

  // ---------- pose lookup, with trailing cape, plume and sash as the Swordsman wears them
  const ROWS = 7;
  function pose(act, t = 0, n = 0) {
    if (act === 'blow' || act === 'fall') {
      const M = (act === 'blow' ? MOVES : FALLS)[n], o = M.at(t), was = i => M.at(Math.max(0, t - .028 - .034 * i)), amp = act === 'blow' ? .6 + .4 * sin(PI * t) : 1 - clamp((t - .6) / .3, 0, 1), k = act === 'blow' ? 1 : .6;
      o.flow = Array.from({ length: ROWS }, (_, i) => { const w = was(i), d = sub(o.hb, w.hb); return [clamp(o.cape[0] + (d[0] * .1 - (o.tor[1] - w.tor[1]) * .45) * k, -.05, 1.3), clamp(o.cape[1] + (o.tor[0] - w.tor[0]) * .7 * k, -.9, .9)]; });
      const w = was(2), d = sub(o.hb, w.hb), ph = TAU * 2 * t; o.sway = [clamp(d[0] * .1, -.4, .5), amp];
      o.plume = [clamp((d[0] * .08 + (o.hd[1] - w.hd[1]) * .8) * k + .1 * amp * sin(ph), -.6, .9), clamp((o.hd[0] - w.hd[0]) * .8 * k, -.7, .7), amp]; o.sash = [.2 + d[0] * .05, 0]; o.wave = [2 * t, amp]; return o;
    }
    const run = act === 'walk', o = run ? gallop(t) : idle(t), ph = TAU * (run ? 1 : 2) * t;
    o.flow = Array.from({ length: ROWS }, (_, i) => run ? [1.08 + .2 * sin(ph - .6 - i * .55), .16 * sin(ph - 1 - i * .5)] : [.3 + .06 * sin(ph - i * .3), -.06 + .07 * sin(TAU * t - i * .36)]);
    o.plume = run ? [.55 + .16 * sin(ph - .6), .12 * sin(ph - 1), 1] : [.08 + .06 * sin(ph - .7), .08 * sin(TAU * t - .9), .5]; o.sash = run ? [.5 + .14 * sin(ph), .1 * sin(ph - 1)] : [.12, .06 * sin(TAU * t)];
    o.sway = run ? [.32 + .16 * sin(ph - .8), 1] : [.02 * sin(ph), .35]; o.wave = [run ? t : 2 * t, run ? 1 : .5]; return o;
  }

  // ---------- skeletons
  const NECK = 15;
  function solve(o) {
    const S = {}, B = S.b = [o.hb[0], o.hb[1], 20 + o.hb[2]], R = S.bR = euler(...o.ho), on = S.on = q => add(B, mul(R, q)); S.o = o;
    S.hooves = [o.f0, o.f1, o.f2, o.f3].map((f, i) => {
      const fore = i < 2, y = i & 1 ? -1 : 1, root = on(fore ? [10.4, 3.4 * y, -1.6] : [-9.2, 3.8 * y, -2]), hR = euler(o.ho[0], f[3]), px = f[3] > 0 ? 1.6 : -1;
      const fet = add(add([f[0], f[1], f[2]], mul(hR, [-px - 1.1, 0, 3.2])), [px, 0, 0]);
      const [knee, end] = reach(root, fet, fore ? 8.3 : 8.8, fore ? 7.7 : 8.5, add(axis(R, 0).map(q => q * (fore ? 1 : -1)), axis(R, 1), .06 * y));
      knee[2] = Math.max(1.7, knee[2]); end[2] = Math.max(1.4, end[2]); return { root, knee, ankle: end, hR, y, fore };
    });
    const e = o.nk[0], a = o.nk[1], dir = [cos(e) * cos(a), cos(e) * sin(a), sin(e)], base = on([11.4, 0, 3.4]), up = mul(R, norm([-sin(e), 0, cos(e)])), nd = mul(R, dir);
    S.neck = [0, .3, .62, 1].map((g, i) => { const q = add(add(base, nd, NECK * g), up, 1.5 * sin(PI * g)); q[2] = Math.max([5, 4.4, 3.4, 2.7][i], q[2]); return q; }); S.crest = up;
    S.headR = comp(R, euler(a * 1.35, o.nk[2], 0)); S.poll = S.neck[3];

    // Rider, in his own scale
    const inK = q => q.map(k => k / K), off = clamp(o.off, 0, 1), W = S.man = {};
    W.p = mix(inK(on(add([-.4, 0, 9.2], o.st))), o.rp, off); W.pR = off > .5 ? euler(...o.pel) : euler(o.pel[0] + o.ho[0], o.pel[1] + o.ho[1] * .7, o.pel[2] + o.ho[2] * .8 * (1 - off));
    W.cR = euler(o.tor[0], o.tor[1], o.tor[2]); W.c = add(W.p, mul(W.pR, [0, 0, 1.8])); W.hR = euler(...o.hd); W.n = add(W.c, mul(W.cR, [.65, 0, 9.6]));
    W.legs = [1, -1].map(y => {
      const f = y > 0 ? o.rr : o.rl, hip = add(W.p, mul(W.pR, [0, 2.95 * y, -.6])), seat = inK(on([3, 8.3 * y, -4.6])), sit = add(seat, [0, 0, 2.45]), lie = add(W.p, [f[0], f[1], f[2]]);
      const fR = off > .5 ? euler(.2 * y, f[3]) : comp(R, euler(.22 * y, -.12)), pole = off > .5 ? add(axis(W.pR, 0), [0, .25 * y, 0]) : add(axis(R, 0), axis(R, 1), .75 * y), [knee, ankle] = reach(hip, mix(sit, lie, off), 7.7, 7.2, pole);
      knee[2] = Math.max(2, knee[2]); ankle[2] = Math.max(1.8, ankle[2]); return { hip, knee, ankle, R: fR, y };
    });
    const Rz = euler(o.tor[0] * (1 - off)), place = q => { const v = add(W.p, mul(Rz, sub(q, [0, 0, 12]))); return off > .5 ? [v[0], v[1], Math.max(1.4, v[2])] : v; };
    const arm = (y, to) => { const sh = add(W.c, mul(W.cR, [0, 6.65 * y, 7.8])), [elbow, hand] = reach(sh, to, 5.25, 5.45, add(mul(W.cR, [-.75, .78 * y, -.45]), [0, 0, -.25])); elbow[2] = Math.max(1.6, elbow[2]); return { sh, elbow, hand, y }; };
    W.arms = [arm(1, place(o.r)), arm(-1, place(o.l))]; W.arms[1].grip = off < .5 ? 1 : 0;
    const fr = clamp(o.free, 0, 1); let h = norm(mix(norm(mul(Rz, o.h)), o.ah, fr)), v = mix(mul(Rz, o.v), o.av, fr); v = norm(add(v, h, -dot(v, h)));
    W.sword = { p: mix(W.arms[0].hand, o.ap, fr), R: cols(h, v, cross(h, v)) };
    S.legs = [S.hooves[0], S.hooves[1]]; return S; // the leading hooves, where dust is thrown up on impact
  }
  const bladeAt = (S, u, v = 0, w = 0) => add(S.man.sword.p, mul(S.man.sword.R, [u, v, w])).map(q => q * K);

  // ---------- the horse
  const C = { coat: '#94714d', coat2: '#83623f', dark: '#523c2b', mane: '#45311f', mane2: '#5a4229', muzzle: '#4a372b', hoof: '#372a21', sock: '#b39a78', strap: '#6a4024', saddle: '#7d4a28', ivory: '#f0e7d2', steel: '#a4afb7' };

  // Barding: a grid of cloth points shaded as one sheet, with a gold hem of pointed, tasselled tabs
  function sheet(m, G, amp, ph, tabs) {
    const N = G.length - 1, Q = G[0].length - 1, at = (i, j) => G[clamp(i, 0, N)][clamp(j, 0, Q)], nn = (i, j) => norm(cross(sub(at(i, j + 1), at(i, j - 1)), sub(at(i + 1, j), at(i - 1, j)))), tn = (i, j) => 1.02 - .06 * i + (j & 1 ? .07 : -.05);
    const soft = (...k) => Object.assign(m.p[m.p.length - 1], { sn: k.map(q => nn(...q)), tone: k.map(q => tn(...q)) });
    for (let i = 0; i < N; i++) for (let j = 0; j <= Q; j++) {
      const a = at(i, j), c = at(i + 1, j); m.frame(); m.cyl(...a, ...c, .38, .38, 'T'); soft([i, j], [i, j], [i + 1, j], [i + 1, j]); if (j === Q) continue;
      const b = at(i, j + 1), e = at(i + 1, j + 1), l = mix(a, c, .5), r = mix(b, e, .5), t = mix(a, b, .5), u = mix(c, e, .5), dn = norm(sub(u, t)), ac = sub(r, l), y = norm(add(ac, dn, -dot(ac, dn))), x = cross(dn, y), hw = len(ac) / 2, hh = len(sub(u, t)) / 2;
      m.frame(cols(x, y, dn.map(q => -q)), mix(t, u, .5)); m.box(0, 0, 0, .36, hw + .1, hh + .15, 'T'); Object.assign(soft([i, j], [i, j + 1], [i + 1, j], [i + 1, j + 1]), { hw, hh });
      if (i === N - 1) {
        m.el(0, 0, .2, .62, .42, 1.25, HI, 'm'); m.el(0, 0, -.1, .62, .95, .34, GOLD, 'm'); // fleur-de-lis
        if (tabs) { const w = hw * .86, sw = amp * .5 * sin(ph + j * 1.2); m.frame(cols(y, x, dn.map(q => -q)), u); plateXZ(m, [[-w, .3], [w, .3], [w, -1.5], [sw, -3], [-w, -1.5]], .42, GOLD); plateXZ(m, [[-w + .42, .5], [w - .42, .5], [w - .42, -1.3], [sw, -2.45], [-w + .42, -1.3]], .5, 'T', ''); m.frame(); const tip = add(add(u, dn, 3), y, sw); if (tip[2] > 1) m.cyl(...tip, ...add(tip, dn, 1.5), .3, .62, HI, 'f'); }
        else { m.frame(); m.limb(...c, ...e, .5, .5, GOLD, 'm'); }
      }
    }
  }
  function barding(m, o, S) {
    const [back, amp] = o.sway, ph = TAU * o.wave[0], floor = q => { const v = S.on(q); v[2] = Math.max(.6, v[2]); return v; };
    // a knee lifted through the cloth carries it along
    const push = S.hooves.map((L, i) => clamp(Math.abs(dot(sub(L.knee, S.b), axis(S.bR, 0))) + 2.6 - (i < 2 ? 15.6 : 15), 0, i < 2 ? 8 : 3));
    const lead = (x, y, g) => { const i = x > 0 ? 0 : 2, v = y > 1 ? push[i] : y < -1 ? push[i + 1] : (push[i] + push[i + 1]) / 2; return Math.sign(x) * g * v * clamp((Math.abs(x) - 9) / 5, 0, 1); };
    // plan-view outline of each section (right side to left side), and the heights of its rows
    const wrap = (P, rows) => rows.map(([z, k, g], i) => P.map(([x, y, dz], j) => floor([(x < 0 && k < 1 ? -9 + (x + 9) * (.5 + .5 * k) : x) - back * 4.2 * g * g + amp * .3 * g * sin(ph - i + j * .9) + lead(x, y, Math.pow(g, .3)), y * k * (1 + .1 * Math.abs(lead(x, y, Math.pow(g, .3)))) + amp * .35 * g * Math.sign(y) * sin(ph - i * .8 + j), z + (dz || 0) * (1 - g)])));
    const mir = P => [...P, ...P.slice(0, -1).reverse().map(([x, y, dz]) => [x, -y, dz])];
    const fore = wrap(mir([[4.6, 6.8], [8, 7.3], [11.4, 7.2, -.3], [14.6, 6.2, -1.4], [16.8, 3.7, -2.4], [17.2, 0, -2.8]]), [[4.6, .74, 0], [1.4, 1.02, .3], [-1.2, 1.06, .65], [-3.3, 1.09, 1]]);
    const hind = wrap(mir([[-5, 6.9], [-8.4, 7.7], [-11.8, 7.7], [-15, 6, -1], [-16.9, 2.8, -2.4]]).filter((_, j) => j !== 5), [[7.3, .06, 0], [6.3, .54, 0], [1.9, 1.01, .3], [-.9, 1.06, .65], [-2.9, 1.09, 1]]);
    sheet(m, fore, amp, ph, true); sheet(m, hind, amp, ph + 1, true);
    // Leather breast and crupper bands, studded with gold
    for (const G of [fore, hind.slice(1)]) for (let j = 0; j < G[1].length - 1; j++) { const a = mix(G[0][j], G[1][j], .86), b = mix(G[0][j + 1], G[1][j + 1], .86); m.frame(); m.limb(...a, ...b, .78, .78, C.strap); m.el(...mix(a, b, .5), .95, .95, .95, HI, 'm'); }
    // Saddle cloth with a gold border
    for (const y of [1, -1]) { const G = [[5.6, 4.4], [1.2, 6.9], [-3.6, 7.5]].map(([z, w]) => [-4.6, -1.5, 1.6, 4.7].map(x => floor([x, w * y, z]))); sheet(m, G, 0, 0, false); m.frame(); for (const j of [0, 3]) for (let i = 0; i < 2; i++) m.limb(...G[i][j], ...G[i + 1][j], .5, .5, GOLD, 'm'); }
  }

  function horse(m, o, S) {
    const B = S.b, R = S.bR, [turn, amp] = o.wave, ph = TAU * turn; m.frame(R, B);
    m.el(0, 0, 0, 13.6, 6.1, 6.4, C.coat, 'n'); m.el(8.8, 0, .4, 7.2, 5.9, 6.9, C.coat, 'n'); m.el(-9.8, 0, .6, 6.6, 5.7, 6, 'T'); m.el(8.6, 0, 1, 7.3, 6.2, 6.7, 'T'); m.el(-1, 0, -1.6, 10, 5.2, 5.6, C.coat2, 'n');
    m.cyl(1.4, 0, -.2, 2.8, 0, -.2, 6.55, 6.55, C.strap);
    for (const [a, b] of [[[-5.6, 0, 6.7], [-9.8, 0, 7.6]], [[-9.8, 0, 7.6], [-14, 0, 6.3]], [[-14, 0, 6.3], [-16.6, 0, 3.4]]]) m.limb(...a, ...b, .75, .75, C.strap); for (const [x, z] of [[-7.6, 7.7], [-10, 8.1], [-12.4, 7.5]]) m.el(x, 0, z, .8, .8, .6, HI, 'm');
    // High-backed saddle, gilded at pommel and cantle
    m.el(0, 0, 6.5, 5.6, 4.4, 1.7, C.saddle); m.el(-5, 0, 8.6, 1.15, 4.1, 3.3, C.saddle); m.el(-5.4, 0, 8.7, .95, 4.45, 3.65, GOLD, 'm'); m.el(5, 0, 7.9, 1.05, 2.9, 2.9, C.saddle); m.el(5.4, 0, 7.9, .85, 3.2, 3.2, GOLD, 'm');
    m.frame();
    for (const L of S.hooves) {
      const { root, knee, ankle: fet, hR, y } = L, up = L.fore ? S.on([9.6, 3.3 * y, 2]) : S.on([-10.4, 3.6 * y, 1]), d = norm(sub(fet, knee)), at = f => mix(knee, fet, f); m.frame();
      if (L.fore) { m.limb(...up, ...root, 3, 2.8, C.coat, 'n'); m.limb(...root, ...knee, 2.75, 1.65, C.coat, 'n'); m.el(...knee, 1.85, 1.75, 1.9, C.coat2, 'n'); }
      else { m.limb(...up, ...root, 3.7, 3.4, C.coat, 'n'); m.limb(...root, ...knee, 3.3, 1.7, C.coat, 'n'); m.el(...knee, 1.85, 1.6, 1.9, C.coat2, 'n'); m.el(...add(knee, axis(S.bR, 0), -.7), 1.1, 1, 1.2, C.coat2, 'n'); }
      m.limb(...at(.05), ...at(.95), 1.4, 1.15, C.dark, 'n'); m.el(...fet, 1.55, 1.45, 1.5, C.dark, 'n');
      m.frame(hR, fet); m.limb(.1, 0, -.2, .9, 0, -1.5, 1.35, 1.4, C.sock, 'f'); m.cyl(1.1, 0, -1.5, 1.5, 0, -3.1, 1.55, 2.15, C.hoof); m.cyl(1.05, 0, -1.3, 1.15, 0, -1.7, 1.66, 1.72, C.sock, 'f'); m.limb(-1, 0, -.1, -1.5, 0, -1.8, .75, .35, C.sock, 'f'); void d;
    }
    // Neck, crest and braided mane tied in the owner's colour
    m.frame(); const N = S.neck, rad = [5.6, 4.5, 3.5, 2.8]; for (let i = 0; i < 3; i++) m.limb(...N[i], ...N[i + 1], rad[i], rad[i + 1], C.coat, 'n'); m.limb(...S.on([9, 0, 0]), ...N[1], 5.4, 4, C.coat, 'n');
    const along = g => { const f = clamp(g, 0, .999) * 3, i = f | 0; return [mix(N[i], N[i + 1], f - i), rad[i] + (rad[i + 1] - rad[i]) * (f - i)]; }, sideV = axis(S.headR, 1);
    for (let i = 0; i < 8; i++) {
      const g = .12 + i * .125, [q, r] = along(g), top = add(q, S.crest, r * .9), [q2, r2] = along(g + .12); m.limb(...top, ...add(q2, S.crest, r2 * .95), 1.25, 1.05, i & 1 ? C.mane : C.mane2, 'f');
      const s = i & 1 ? -1 : 1; if (i & 1) for (const y of i > 1 ? [1, -1] : [s]) { let p = top; const sw = -o.sway[0] * .9 + amp * .16 * sin(ph - i * .7), L = y > 0 ? 7 : 5; for (let k = 0; k < L; k++) { const th = (k + .6) * 1.25 / (r + .35), over = Math.max(0, th - 1.45) * (r + .35), c = Math.min(th, 1.45), n = add(add(add(q, S.crest, (r + .35) * cos(c)), sideV, y * (r + .35) * sin(c)), axis(S.bR, 0), sw * k * .55); n[2] -= over; n[2] = Math.max(.7, n[2]); m.el(...n, .92 - .06 * k, .7, .85, k & 1 ? C.mane : C.mane2, 'f'); p = n; } m.el(...p, .7, .7, .7, 'T'); }
    }
    // Head: skull, jaw, tapering muzzle
    m.frame(S.headR, S.poll); m.el(2, 0, -.5, 3.6, 2.5, 3.1, C.coat, 'n'); m.el(3.2, 0, -2.2, 2.9, 2.1, 2.5, C.coat, 'n'); m.cyl(3.4, 0, -1, 10.4, 0, -1.5, 2.6, 1.75, C.coat, 'n'); m.el(10.9, 0, -1.6, 2.1, 1.85, 1.95, C.muzzle, 'n'); m.el(10.6, 0, -2.9, 1.3, 1.2, .8, C.muzzle);
    for (const y of [1, -1]) {
      m.el(12.4, .95 * y, -1, .42, .4, .55, '#1d1411'); m.el(4.6, 2.25 * y, -.4, .8, .42, .62, '#1c1310'); m.el(4.9, 2.5 * y, -.15, .22, .2, .2, '#e8dcc4');
      m.cyl(.3, 1.35 * y, 1.9, -.6, 1.95 * y, 5.6, 1, .12, C.coat2, 'n'); m.cyl(.65, 1.45 * y, 2.2, -.2, 1.9 * y, 4.7, .55, .08, C.dark);
      m.limb(.8, 2.4 * y, -.6, 8.4, 2.05 * y, -2.6, .42, .42, C.strap); m.limb(.6, 2.45 * y, .8, .8, 2.45 * y, -.6, .45, .45, C.strap); m.el(.9, 2.65 * y, .2, .75, .4, .75, HI, 'm'); m.el(9.2, 2.05 * y, -2.8, .75, .4, .75, GOLD, 'm');
      m.limb(1.4, 1.95 * y, 2, 9.8, 1.15 * y, .55, .38, .32, GOLD, 'm');
    }
    m.cyl(8, 0, -1.4, 8.8, 0, -1.45, 2.3, 2.2, C.strap); m.limb(.4, -2.2, 1.4, .4, 2.2, 1.4, .5, .5, C.strap);
    // Gilded chamfron
    m.el(2.2, 0, .5, 2.9, 2.15, 2.6, C.steel, 'm'); plate(m); m.limb(.6, 0, 3.1, 10.2, 0, .95, .42, .34, HI, 'm'); m.el(3.4, 0, 2.7, 1.3, .8, .7, GOLD, 'm'); m.el(6.6, 0, 1.9, .9, .55, .5, GOLD, 'm');
    m.cyl(.4, 0, 2.6, .1, 0, 4, .8, .6, GOLD, 'm'); const [pp, ps] = o.plume;
    for (const [c, y, lift, bk, r] of [['T', 0, 6.6, 4.6, 1.15], [C.ivory, .8, 5.4, 5.6, 1], ['T', -.8, 4.4, 5.8, .95]]) { let p = [.1, 0, 3.8]; for (let i = 1; i <= 6; i++) { const u = i / 6, q = [.1 - bk * Math.pow(u, 1.3) - pp * 1.6 * u * u, y * u * 1.4 + ps * 2 * u * u + .2 * amp * u * sin(ph - u * 2), 3.8 + lift * sin(u * PI * .68) - pp * u * u]; m.limb(...p, ...q, r * (.6 + .4 * sin(PI * (i - 1) / 6)), i === 6 ? .3 : r * (.6 + .4 * sin(PI * u)), c, 'f'); p = q; } }
    // Tail
    m.frame(); let p = S.on([-16.4, 0, 3.6]); const bk = axis(S.bR, 0).map(q => -q), sd = axis(S.bR, 1);
    for (let i = 1; i <= 9; i++) { const g = i / 9, a = .2 + o.tl[0] - (2.05 - o.tl[0] * .7) * Math.pow(g, .6), d = norm(add(add(bk.map(q => q * Math.max(.12, cos(a))), [0, 0, 1], sin(a)), sd, o.tl[1] * (.3 + g) + .16 * amp * sin(ph - g * 4))), q = add(p, d, 2.5); q[2] = Math.max(1, q[2]); const R1 = i => .8 + .95 * sin(PI * Math.pow(i / 9, .8)), r = R1(i), r0 = R1(i - 1); m.limb(...p, ...q, r0 * .8, i === 9 ? .25 : r * .8, C.mane, 'f'); for (const y of [1, -1]) { const w = i => .75 * R1(i) + .12 * i * (1 + .4 * sin(ph - i + y)); m.limb(...add(p, sd, y * w(i - 1) * (i > 1)), ...add(q, sd, y * w(i)), r0 * .5, i === 9 ? .15 : r * .5, y > 0 ? C.mane2 : C.coat2, 'f'); } p = q; }
  }
  const plate = m => m.hull(6, 0, .3, 5.6, [[0, 0, 1, 1.25], [.12, 0, .99, 1.55], [0, 0, -1, .4], [1, 0, 0, 4.4], [-1, 0, 0, 4], [.09, .8, .6, 1.72], [.09, -.8, .6, 1.72]], C.steel, 'm');

  function tack(m, o, S) { // reins to the bridle hand, stirrups to the boots
    const off = clamp(o.off, 0, 1), W = S.man; m.frame(); const hand = off < .5 ? W.arms[1].hand.map(q => q * K) : S.on([7, 0, 7]);
    for (const y of [1, -1]) { const bit = add(S.poll, mul(S.headR, [9.2, 2.3 * y, -2.8])), side = add(mix(bit, hand, .55), axis(S.headR, 1), y * 2.4); side[2] -= .8; for (const q of [bit, side, hand]) q[2] = Math.max(.8, q[2]); m.limb(...bit, ...side, .32, .32, C.strap); m.limb(...side, ...hand, .32, .32, C.strap); }
    for (const [i, y] of [[0, 1], [1, -1]]) { const foot = off < .5 ? W.legs[i].ankle.map(q => q * K) : S.on([1.6, 8 * y, -4]), top = S.on([.8, 6.9 * y, 3.6]), a = add(foot, axis(S.bR, 2), 1.4); foot[2] = Math.max(1, foot[2]); m.limb(...top, ...a, .42, .42, C.strap); const u = axis(S.bR, 0), v = axis(S.bR, 2); m.limb(...a, ...add(add(foot, v, -2.2), u, 1.4), .3, .3, GOLD, 'm'); m.limb(...a, ...add(add(foot, v, -2.2), u, -1), .3, .3, GOLD, 'm'); }
  }

  // Shrinks everything added since index n toward the origin
  function shrink(m, n, k) {
    const frames = new Map(); for (let i = n; i < m.p.length; i++) { const q = m.p[i]; for (const s of ['x', 'y', 'z', 'bx', 'by', 'bz', 'br', 'rx', 'ry', 'rz', 'h', 'r1', 'r2', 'hw', 'hh']) if (q[s] !== undefined) q[s] *= k; if (q.pl) q.pl = q.pl.map(p => [p[0], p[1], p[2], p[3] * k]); if (q.f) { if (!frames.has(q.f)) frames.set(q.f, { R: q.f.R, p: q.f.p.map(v => v * k) }); q.f = frames.get(q.f); } }
  }
  function draw(m, p) {
    const o = pose(p.act || 'idle', p.t, p.n), S = solve(o); horse(m, o, S); barding(m, o, S); tack(m, o, S);
    // The cape lies on the croup instead of passing through it
    if (o.off < .5) o.floor = v => { const x = v[0] * K - S.b[0], y = (v[1] * K - S.b[1]) / 7.4; return x > -18 && Math.abs(y) < 1 ? (S.b[2] + 1 + 7.2 * Math.sqrt(1 - y * y) + o.ho[1] * -x) / K : .75; };
    const n = m.p.length; Swordsman.wear(m, o, S.man); shrink(m, n, K); m.frame();
  }
  M.knight = draw;
  return { MOVES, FALLS, FALL_T, STRIDE, FRAMES, IDLE_T, COMBO, COMBO_B, pose, solve, bladeAt };
})();
