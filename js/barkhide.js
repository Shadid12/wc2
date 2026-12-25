// The Gloamroot Barkhide: a hunched stump of a brawler in cracked bark plate, with bone antlers, shelf
// fungus round the waist, a great cap on the back and a club torn from a bog root.
// x = forward, y = right (club) side, z = up.
const Barkhide = (() => {
  const { add, sub, dot, len, norm, cross, mix, clamp, mul, cols, axis, euler, reach, track, copy, bump } = Swordsman.kit;
  const { sin, cos, PI, max, min, abs } = Math, TAU = PI * 2, neg = v => v.map(k => -k);

  const FRAMES = { i: 32, w: 20, k: 24, pre: 11, d: 28 }, IDLE_T = 5.2, STRIDE = 7.6, FALL_T = [2.1, 1.9];
  const COMBO = [1, 2, 0, 3, 1, 0, 2, 3], COMBO_B = [0, 1, 0, 2];

  // ---------- poses
  // root: pelvis offset; pel/tor/hd: [yaw, pitch, roll]; fr/fl: feet [x, y, z, toe-down pitch]
  // r/l: hands, turned with the chest; h: where the club points, v: its upper side; grip: 1 puts the left hand on it too
  // curl: left fingers; jaw: 0 shut, 1 roaring; eye: strength of the glow; cap: [forward, sideways] nod of the mushroom
  const REST = {
    root: [0, 0, -1.3], pel: [.08, .08, 0], tor: [.12, .32, 0], hd: [0, .04, 0], fr: [-3.6, 6.4, 0, 0], fl: [4, -6.2, 0, 0],
    r: [6.5, 13, 10.6], h: [.82, -.42, -.2], v: [.2, 0, .97], l: [5.4, -13.6, 9.8], curl: .45, grip: 0, jaw: 0, eye: 1, cap: [0, 0],
  };

  // ---------- blows. The whole trunk winds up first; the club trails behind the shoulders and lands at .5
  const MOVES = [
    { name: 'stump breaker', heavy: true, ground: true, keys: [[0, {}],
      [.12, { root: [-1.2, .3, -2.7], tor: [.3, .5, 0], hd: [0, .16, 0], r: [4.6, 11, 11], h: [.86, -.2, -.1], v: [.1, 0, .95], l: [8, -9, 12], grip: .4, curl: .7 }],
      [.28, { root: [-1.8, 0, .1], pel: [.1, -.06, 0], tor: [.12, -.1, 0], hd: [0, .12, 0], fl: [6.4, -6.2, 2.8, -.2], r: [3.4, 5, 31], h: [-.42, -.1, .9], v: [-.9, 0, -.42], l: [4, -6, 28], grip: 1, curl: 1, jaw: .6, cap: [-.12, 0] }],
      [.4, { root: [.2, 0, .8], pel: [.06, -.12, 0], tor: [.04, -.24, 0], hd: [0, .16, 0], fl: [9.4, -6.2, 2.4, -.35], r: [0, 4.4, 32.6], h: [-.94, -.06, .26], v: [-.26, 0, -.94], l: [2, -4, 30], grip: 1, curl: 1, jaw: 1, cap: [-.2, 0] }],
      [.5, { root: [4.6, 0, -3.4], pel: [0, .3, 0], tor: [-.04, .8, 0], hd: [0, .4, 0], fl: [10.4, -6.4, 0, 0], fr: [-4, 6.4, 0, .5], r: [13, 3.4, 10], h: [.95, -.08, -.27], v: [.27, 0, .95], l: [12, -4, 10], grip: 1, curl: 1, jaw: .9, cap: [.34, 0] }, true],
      [.58, { root: [5, 0, -4.1], pel: [0, .34, 0], tor: [-.05, .9, 0], hd: [0, .42, 0], fl: [10.4, -6.4, 0, 0], fr: [-4, 6.4, 0, .6], r: [13, 3.2, 10.6], h: [.96, -.08, -.2], v: [.2, 0, .96], l: [12, -4, 10], grip: 1, curl: 1, jaw: .5, cap: [.12, 0] }],
      [.68, { root: [4.4, 0, -3.4], pel: [0, .26, 0], tor: [0, .72, 0], hd: [0, .26, 0], fl: [10.2, -6.4, 0, 0], fr: [-3.8, 6.4, 0, .4], r: [12, 4.4, 11], h: [.96, -.12, -.2], v: [.2, 0, .96], l: [11, -5, 11], grip: 1, curl: .9, jaw: .2, cap: [-.06, 0] }],
      [.84, { root: [1.8, .2, -2.1], tor: [.08, .48, 0], fl: [6.6, -6.2, 1.3, 0], r: [8, 10.4, 11], h: [.86, -.36, -.26], l: [7.6, -11, 10.6], grip: 0 }], [1, {}]] },
    { name: 'root sweep', keys: [[0, {}],
      [.15, { root: [-.8, 1, -2.1], pel: [.36, .08, 0], tor: [.66, .3, 0], hd: [-.02, .06, 0], r: [1, 15.4, 13], h: [.1, .97, -.12], v: [0, .1, .97], l: [8, -10, 13] }],
      [.33, { root: [-1.8, 1.5, -2.6], pel: [.6, .06, .03], tor: [1.12, .22, .08], hd: [.06, .06, 0], fl: [5.2, -6.2, 2, 0], r: [-1.4, 15.6, 16.6], h: [-.52, .84, .14], v: [0, -.16, .98], l: [9, -7.6, 15], jaw: .3, cap: [0, -.12] }],
      [.41, { root: [-.2, 1, -2.7], pel: [.36, .1, 0], tor: [1.04, .28, .08], hd: [.02, .1, 0], fl: [8.4, -6.4, 1.6, -.2], r: [-.4, 16, 16], h: [-.4, .91, .06], v: [0, -.06, 1], l: [7, -10, 14], jaw: .6, cap: [0, -.2] }],
      [.5, { root: [3.8, -.6, -2.9], pel: [-.28, .16, 0], tor: [-.06, .42, -.04], hd: [.02, .16, 0], fl: [9.2, -6.4, 0, 0], fr: [-3.6, 6.4, 0, .4], r: [12.6, 8, 13], h: [.98, .12, -.08], v: [.08, 0, .99], l: [-1.4, -14.6, 12.6], curl: .2, jaw: 1, cap: [.1, .3] }, true],
      [.61, { root: [4.6, -1.4, -3.1], pel: [-.6, .16, 0], tor: [-.96, .42, -.1], hd: [-.1, .16, 0], fl: [9.2, -6.4, 0, 0], fr: [-3, 6.2, 0, .7], r: [11.4, 0, 14], h: [.36, -.92, .06], v: [.1, .1, .98], l: [-5, -13.6, 12.4], curl: .15, jaw: .6, cap: [.04, .34] }],
      [.75, { root: [3.8, -1, -2.6], pel: [-.4, .12, 0], tor: [-.74, .38, -.06], hd: [-.06, .1, 0], fl: [9, -6.4, 0, 0], fr: [-2.8, 6.2, 0, .45], r: [10.6, 3, 12.6], h: [.52, -.84, -.08], l: [-1, -14, 11.6], jaw: .2, cap: [0, -.1] }],
      [.89, { root: [1.2, -.2, -1.8], tor: [-.12, .34, 0], fl: [5.6, -6.2, 1.2, 0], r: [8, 10, 11.4], h: [.76, -.56, -.22] }], [1, {}]] },
    { name: 'bog heave', keys: [[0, {}],
      [.15, { root: [-.8, .8, -2.9], pel: [.3, .14, 0], tor: [.56, .48, 0], hd: [-.04, .12, 0], r: [0, 15, 10.6], h: [.3, .9, -.2], v: [0, .2, .97], l: [8, -9, 13] }],
      [.33, { root: [-1.6, 1.4, -3.8], pel: [.54, .16, 0], tor: [.98, .54, .1], hd: [.02, .1, 0], fr: [-3.6, 6.8, 0, 0], r: [-3.6, 15, 12], h: [-.68, .7, -.2], v: [-.1, .18, .97], l: [9, -7, 14], jaw: .2, cap: [.1, -.1] }],
      [.41, { root: [.2, .8, -3.6], pel: [.3, .14, 0], tor: [.86, .5, .1], hd: [0, .1, 0], fl: [7.6, -6.3, 1.4, -.2], r: [-.6, 16, 10.6], h: [-.14, .97, -.18], v: [0, .18, .97], l: [6, -11, 13], jaw: .5, cap: [.16, -.2] }],
      [.5, { root: [4, -.4, -1.2], pel: [-.16, .04, 0], tor: [-.02, .16, -.04], hd: [.02, .02, 0], fl: [8.8, -6.4, 0, 0], fr: [-3.6, 6.4, 0, .5], r: [13, 7, 18], h: [.9, .14, .4], v: [-.4, 0, .9], l: [0, -15, 13], curl: .2, jaw: 1, cap: [-.26, .16] }, true],
      [.61, { root: [4.6, -1, .3], pel: [-.4, -.06, 0], tor: [-.56, -.12, -.1], hd: [-.08, -.1, 0], fl: [8.8, -6.4, 0, 0], fr: [-3, 6.2, 0, .85], r: [8.4, 2, 29], h: [-.02, -.42, .9], v: [-.95, 0, 0], l: [-4, -14.6, 11], curl: .1, jaw: .8, cap: [-.3, .1] }],
      [.75, { root: [3.8, -.6, -.6], pel: [-.26, 0, 0], tor: [-.38, .02, -.06], hd: [-.04, 0, 0], fl: [8.6, -6.4, 0, 0], fr: [-3, 6.3, 0, .5], r: [9.4, 5, 24.6], h: [.32, -.32, .89], v: [-.89, 0, .32], l: [0, -14.6, 11], jaw: .3, cap: [.1, 0] }],
      [.89, { root: [1.2, 0, -1.4], tor: [.02, .24, 0], fl: [5.4, -6.2, 1.2, 0], r: [8.4, 10.6, 14.6], h: [.88, -.16, .3], v: [-.3, 0, .9] }], [1, {}]] },
    { name: 'antler gore', gore: true, keys: [[0, {}],
      [.15, { root: [-2, 0, -2.4], tor: [.04, .5, 0], hd: [0, .5, 0], r: [1.4, 15, 11.6], h: [.6, .66, -.3], v: [.2, .1, .95], l: [2, -14.8, 11.6], curl: .8 }],
      [.33, { root: [-3.8, 0, -3.4], pel: [0, .2, 0], tor: [0, .74, 0], hd: [0, .92, 0], fl: [2.4, -6.2, 1.8, 0], r: [-3, 15.4, 12.4], h: [.3, .9, -.24], v: [.1, .2, .95], l: [-3, -15.2, 12.4], curl: 1, cap: [-.1, 0] }],
      [.41, { root: [-.8, 0, -3.4], pel: [0, .24, 0], tor: [0, .78, 0], hd: [0, .98, 0], fl: [8, -6.2, 2, -.2], r: [-5, 15, 12.6], h: [.16, .94, -.2], v: [.1, .2, .95], l: [-5, -15, 12.6], curl: 1, jaw: .3, cap: [-.24, 0] }],
      [.5, { root: [7.6, 0, -2.3], pel: [0, .2, 0], tor: [0, .54, 0], hd: [0, .5, 0], fl: [12, -6.4, 0, 0], fr: [-2.4, 6.4, 0, .75], r: [-5, 14.8, 12.6], h: [.2, .93, -.2], v: [.1, .2, .95], l: [-5, -14.8, 12.6], curl: 1, jaw: .7, cap: [.36, 0] }, true],
      [.6, { root: [8, 0, -.9], pel: [0, .02, 0], tor: [0, .06, 0], hd: [0, -.52, 0], fl: [12, -6.4, 0, 0], fr: [-2, 6.4, 0, .85], r: [1, 16, 14], h: [.5, .8, -.1], v: [.1, .1, .95], l: [1, -16, 14], curl: .3, jaw: 1, cap: [-.22, 0] }],
      [.74, { root: [5.8, 0, -1.4], tor: [.04, .2, 0], hd: [0, -.26, 0], fl: [11.4, -6.4, 0, 0], fr: [-1.4, 6.4, 0, .5], r: [4, 15, 12.4], h: [.72, .4, -.24], l: [4, -15, 12], jaw: .5, cap: [.08, 0] }],
      [.89, { root: [2, 0, -1.7], fl: [6.2, -6.2, 1.4, 0], r: [6, 13.6, 11], h: [.8, -.16, -.3] }], [1, {}]] },
  ].map(q => ({ ...q, at: track(REST, q.keys) }));

  // ---------- deaths. free: the club has left the hand and lies at ap along ah; off: the cap has snapped from
  // its stem and rolls at cp, tilted ca; sprout: toadstools already coming up through the fallen bark
  const LOOSE = { ...REST, free: 0, ap: [7, 14, 9], ah: [.82, -.42, -.2], av: [.2, 0, .97], off: 0, cp: [-10, 5, 30], ca: [0, 0, 0], sprout: 0 };
  const FALLS = [
    { // The knees go; he props himself on a fist, lifts his head for one last bellow and topples onto his chest
      big: true, soft: true, thud: .72, clang: .37, drop: [18, 13], pool: [12, -2], at: track(LOOSE, [[0, {}],
        [.07, { root: [-2, 0, -.9], pel: [.05, -.04, 0], tor: [.3, 0, .1], hd: [.15, -.36, .08], r: [3, 15.4, 16], h: [.8, .3, .2], v: [-.1, 0, .95], l: [3.4, -15.6, 16], curl: .1, jaw: 1, cap: [-.34, .1] }],
        [.2, { root: [-.6, .8, -3.4], pel: [.05, .12, .04], tor: [.12, .46, .08], hd: [.05, .4, .06], r: [6, 13.4, 9.6], h: [.9, -.1, -.1], v: [.1, 0, .97], l: [9.4, -4.4, 14], curl: .9, jaw: .5, eye: .85, cap: [.3, 0], ap: [7, 14, 6.6], ah: [.94, -.1, -.1] }],
        [.31, { root: [-.2, .4, -6.6], pel: [0, .12, 0], tor: [.04, .5, -.02], hd: [0, .5, 0], fr: [-6.4, 6.4, .5, 1.1], fl: [-5.2, -6.2, .5, 1.1], r: [8, 13.6, 4.6], l: [11, -8, 4], free: 1, ap: [9, 14.4, 5], ah: [.98, -.05, -.05], av: [.05, 0, 1], jaw: .3, eye: .75, cap: [.2, 0] }],
        [.37, { root: [-.2, .2, -7.2], tor: [0, .56, -.05], hd: [-.04, .56, -.04], r: [8, 13.8, 2.6], l: [12, -10.4, 2.2], curl: 1, ap: [9.4, 14.6, 3.6], ah: [.99, -.08, 0], av: [0, 0, 1], cap: [-.1, .08] }],
        [.52, { root: [-1, 0, -6.8], pel: [0, 0, 0], tor: [-.1, .16, -.06], hd: [-.14, -.4, -.06], r: [6.4, 13.6, 4], l: [10.4, -11, 2.2], jaw: 1, eye: 1, ap: [9.4, 14.8, 3.5], cap: [-.16, 0] }],
        [.6, { root: [0, 0, -7], pel: [0, .3, 0], tor: [-.06, .6, -.04], hd: [-.1, .3, -.04], r: [10, 13.6, 4], l: [11.6, -11.4, 2], jaw: .4, eye: .6, cap: [-.24, 0] }],
        [.72, { root: [4, 0, -6.2], pel: [0, 1.34, 0], tor: [-.05, 1.5, -.02], hd: [-.2, 1.06, 0], fr: [-7.6, 7, .7, 1.35], fl: [-6.6, -6.8, .7, 1.35], r: [21, 13, 2.2], l: [15, -15, 2.2], curl: .5, jaw: .3, eye: .35, cap: [.5, 0] }, true],
        [.79, { root: [4.2, 0, -5.3], tor: [-.05, 1.42, 0], hd: [-.34, 1, 0], fr: [-7.8, 7.2, 1.7, 1.3], r: [21.4, 13.4, 3.4], l: [15.4, -15.4, 2.8], eye: .2, cap: [-.24, .1] }],
        [.87, { root: [4.4, 0, -6.3], pel: [0, 1.46, 0], tor: [-.05, 1.54, 0], hd: [-.62, 1.2, -.05], fr: [-8, 7.4, .6, 1.4], fl: [-6.8, -7, .6, 1.4], r: [21.8, 13.6, 1.9], l: [15.6, -15.8, 1.9], curl: .3, jaw: .15, eye: .05, cap: [.24, .22] }],
        [.93, { eye: 0, cap: [.12, .28], sprout: .45 }], [1, { sprout: 1, cap: [.16, .27] }]], true) },
    { // Rocked back on the heels, he goes over stiff as a felled trunk. The great cap snaps off and rolls away
      big: true, soft: true, thud: .58, clang: .72, drop: [-12, 27], pool: [-20, 3], at: track(LOOSE, [[0, {}],
        [.08, { root: [-2.4, 0, -1], pel: [.05, -.1, 0], tor: [.34, -.2, .1], hd: [.1, .12, 0], r: [4, 15.4, 20], h: [.6, .4, .6], v: [-.6, 0, .7], l: [3, -15.8, 19], curl: .1, jaw: 1, cap: [.3, .1], ap: [2, 16, 20], ah: [.6, .4, .6] }],
        [.23, { root: [-6.8, .2, -1.8], pel: [.05, -.06, .03], tor: [.16, .04, .06], hd: [.05, .1, 0], fr: [-10.4, 6.8, 0, 0], fl: [1.8, -6.2, 1.7, -.4], r: [0, 16.4, 19], h: [0, .74, .66], v: [-.4, -.3, .8], l: [3, -16.6, 20], jaw: .6, eye: .8, cap: [-.3, 0], ap: [-7, 16.6, 17.6], ah: [0, .74, .66] }],
        [.37, { root: [-7.6, .2, -.6], pel: [0, -.22, 0], tor: [.06, -.36, .02], hd: [0, -.3, 0], fr: [-9.6, 6.8, 0, -.3], fl: [.6, -6.4, .6, -.5], r: [-7, 17, 24], l: [-7, -17.4, 24], free: 1, ap: [-9, 20, 21], ah: [-.5, .8, .3], av: [-.3, 0, .9], jaw: .8, eye: .6, cap: [-.12, 0] }],
        [.5, { root: [-8.8, .1, -2.6], pel: [0, -.92, 0], tor: [.02, -1.02, 0], hd: [0, -.86, 0], fr: [-5, 6.8, 1.6, -.8], fl: [-1, -6.4, 3, -.9], r: [-18, 17.4, 16], l: [-18, -17.6, 16], ap: [-12, 25, 13], ah: [-.76, .56, -.3], av: [-.36, 0, .9], eye: .4, cp: [-25, 5, 17], ca: [0, -1, 0], cap: [-.2, 0] }],
        [.58, { root: [-9.4, 0, -4.6], pel: [0, -1.44, 0], tor: [0, -1.5, 0], hd: [0, -1.3, 0], fr: [.8, 7, 3.4, -1.2], fl: [2, -6.6, 5.4, -1.2], r: [-24, 17, 2.4], l: [-23, -17.6, 2.4], off: 1, ap: [-13, 26.4, 7.4], ah: [-.6, .76, -.2], av: [-.3, 0, .95], jaw: .4, eye: .25, cp: [-34, 7, 9], ca: [.3, -1.9, 0] }, true],
        [.66, { root: [-9.2, 0, -3.4], pel: [0, -1.36, 0], tor: [0, -1.38, 0], hd: [.1, -1.1, 0], fr: [1.6, 7.2, 3, -1.2], fl: [2.6, -6.8, 3, -1.1], r: [-24, 17.6, 4], l: [-23, -18, 3.6], ap: [-13.4, 26.8, 5.2], ah: [-.36, .93, .06], av: [0, .1, 1], cp: [-37, 11, 11], ca: [.6, -2.6, .2] }],
        [.77, { root: [-9, 0, -4.7], pel: [0, -1.5, 0], tor: [0, -1.54, 0], hd: [.35, -1.4, .05], fr: [2.4, 7.6, .4, -1.25], fl: [-1.4, -7, 0, -.1], r: [-24, 18, 2], l: [-23, -18.6, 2], curl: .3, jaw: .2, eye: .1, ap: [-13.6, 27, 3.5], ah: [-.26, .96, 0], av: [0, 0, 1], cp: [-38, 15, 4.6], ca: [.9, -2.9, .24] }],
        [.86, { hd: [.6, -1.46, .08], eye: 0, fl: [-1, -7.6, 0, 0], cp: [-38.4, 16.6, 6.4], ca: [1.1, -2.75, .1] }], [.93, { cp: [-38.4, 17, 5], ca: [1.15, -2.86, .16], sprout: .45 }], [1, { sprout: 1 }]], true) },
  ];

  // ---------- idle and march
  // Slow creaking breaths while the weight rolls over; he turns his head at a sound, hefts the club and lets it drop
  function idle(t) {
    const o = copy(REST), s = sin(TAU * t), br = sin(TAU * 2 * t), late = sin(TAU * 2 * t - .9), look = bump(t, .06, .44), heft = bump(t, .54, .86), drop = bump(t, .8, .97);
    o.root = [.2 * br, 1.2 * s, -1.45 + .32 * br - .35 * s * s - .3 * drop]; o.pel = [.08 + .05 * s, .08, -.06 * s]; o.tor = [.12 + .06 * s - .08 * look + .1 * heft, .32 - .055 * br - .05 * heft + .05 * drop, .06 * s];
    o.hd = [-.6 * look + .34 * heft, .04 + .04 * late - .08 * look + .08 * heft, .1 * look]; o.jaw = .3 * bump(t, .2, .34) + .14 * max(0, late);
    o.r = [6.5 + .8 * heft, 13, 10.6 + .5 * late + 4.4 * heft - .5 * drop]; o.h = [.82, -.42 + .1 * heft, -.2 + .26 * heft - .02 * drop]; o.v = [.2 - .26 * heft, 0, .97];
    o.l = [5.4 - .5 * s, -13.6 - .3 * look, 9.8 + .5 * late + .7 * look]; o.curl = .45 + .4 * bump(t, .3, .6) - .2 * look; o.cap = [.07 * sin(TAU * 2 * t - 1.7) + .1 * drop, .07 * sin(TAU * t - .9)]; return o;
  }
  // STRIDE is how far the planted foot travels under the body, so the root toes grip the ground
  function march(t) {
    const o = copy(REST), c = cos(TAU * t), s = sin(TAU * t);
    const foot = (p, y) => { p = (p + 1) % 1; if (p < .5) return [STRIDE * (1 - 4 * p), y, 0, p < .1 ? -.34 * (1 - p / .1) : p > .32 ? .85 * Math.pow((p - .32) / .18, 1.5) : 0]; const q = (p - .5) * 2, e = q * q * (3 - 2 * q); return [-STRIDE + 2 * STRIDE * (.35 * q + .65 * e), y, 3.6 * Math.pow(sin(PI * min(1, q * 1.02)), .9), q < .45 ? .85 - 1.8 * q : .04 - .38 * ((q - .45) / .55)]; };
    o.fr = foot(t, 5.6); o.fl = foot(t + .5, -5.6);
    // Lowest just after each footfall, when the whole mass drops onto the leg
    const bob = -cos(TAU * 2 * (t - .06)), lag = cos(TAU * t - .55), nod = sin(TAU * 2 * t - 1.1);
    o.root = [.5 * sin(TAU * 2 * t), 1.5 * s, -2.1 + 1 * bob]; o.pel = [-.26 * c, .14, -.1 * s]; o.tor = [.04 + .3 * c, .46 + .05 * sin(TAU * 2 * t + .5), .11 * s]; o.hd = [-.04 * c, .1 - .06 * bob, -.05 * s]; o.jaw = .1 + .12 * max(0, nod);
    o.r = [6 - 3.6 * lag, 13.4, 12 + 1 * lag * lag + .6 * nod]; o.h = [.82, -.22 - .12 * lag, -.14 + .13 * lag + .04 * nod]; o.v = [.14, 0, .97]; o.l = [6 + 5.4 * lag, -13.4, 11 + 1.6 * lag * lag + .4 * nod]; o.curl = .55 + .25 * lag;
    o.cap = [.12 * sin(TAU * 2 * t - 2.2), .16 * sin(TAU * t - 1)]; return o;
  }

  // act: 'idle' | 'walk' | 'blow' | 'fall'; t runs 0..1; n picks the move or the way of falling
  // sway: how far loose moss and rootlets trail the body [backward, sideways]
  function pose(act, t = 0, n = 0) {
    if (act === 'walk') { const o = march(t); o.sway = [.34 + .16 * sin(TAU * 2 * t - 1.6), .26 * sin(TAU * t - 1.2)]; return o; }
    if (act === 'blow' || act === 'fall') {
      const at = (act === 'blow' ? MOVES : FALLS)[n].at, o = at(t), w = at(max(0, t - .06)), d = sub(o.root, w.root), k = act === 'blow' ? 1 : .8;
      o.sway = [clamp(.1 + d[0] * .16 - (o.tor[1] - w.tor[1]) * .5, -.7, .9) * k, clamp((o.tor[0] - w.tor[0]) * .8 - d[1] * .1, -.8, .8) * k]; return o;
    }
    const o = idle(t); o.sway = [.05 + .08 * sin(TAU * 2 * t - 1.8), .11 * sin(TAU * t - 1.4)]; return o;
  }

  // ---------- skeleton
  const HIP = 12.4, THIGH = 6.5, SHIN = 6.3, ARM = 8.3, FORE = 8.2;
  function solve(o) {
    const S = {}, free = o.free || 0; S.pR = euler(...o.pel); S.p = [o.root[0], o.root[1], HIP + o.root[2]]; S.cR = euler(...o.tor); S.c = add(S.p, mul(S.pR, [0, 0, 2.2])); S.hR = euler(o.hd[0], o.hd[1] - .34 * cos(o.tor[1]) ** 2, o.hd[2]);   // chin up, so the scowl shows under the antlers
    S.n = add(S.c, mul(S.cR, [6.4, 0, 9.4]));
    S.legs = [[o.fr, 1], [o.fl, -1]].map(([f, y]) => {
      const hip = add(S.p, mul(S.pR, [0, 3.9 * y, -.4])), R = euler(.2 * y, f[3]), px = f[3] > 0 ? 3.4 : -1.8, piv = [f[0] + px * cos(.2 * y), f[1] + px * sin(.2 * y), f[2]];
      const [knee, ankle] = reach(hip, add(piv, mul(R, [-px, 0, 2.8])), THIGH, SHIN, add(axis(S.pR, 0), [0, .3 * y, 0])); knee[2] = max(2.4, knee[2]); return { hip, knee, ankle, R, y };
    });
    // Hands are set in a frame that turns with the chest; once the club is dropped they live in plain model space
    const Rz = euler(o.tor[0] * (1 - free)), org = o.root.map(k => k * (1 - free)), place = q => add(org, mul(Rz, q));
    let h = norm(mul(Rz, o.h)), v = mul(Rz, o.v), g; const lh = mix(place(o.l), add(place(o.r), h, -3.6), clamp(o.grip, 0, 1));
    S.arms = [[place(o.r), 1], [lh, -1]].map(([to, y]) => { to[2] = max(1.8, to[2]); const sh = add(S.c, mul(S.cR, [.4, 9.6 * y, 9.2])), pole = add(mul(S.cR, [-.8, .7 * y, -.3]), [0, 0, -.2]), [elbow, hand] = reach(sh, to, ARM, FORE, pole); elbow[2] = max(2.4, elbow[2]); return { sh, elbow, hand, y }; });
    g = S.arms[0].hand; if (free) { const f = min(1, free); h = norm(mix(h, o.ah, f)); v = mix(v, o.av, f); g = mix(g, o.ap, f); }
    v = norm(add(v, h, -dot(v, h))); S.club = { p: g, R: cols(h, v, cross(h, v)) };
    const root = mul(S.cR, [-4.8, 4.4, 12.2]), lean = euler(.3, -.16 + o.cap[0], -.1 - o.cap[1]); S.cap = { p: add(S.c, root), R: mm(S.cR, lean) };
    S.top = o.off ? { p: mix(add(S.cap.p, mul(S.cap.R, [0, 0, 5])), o.cp, min(1, o.off)), R: euler(...o.ca) } : { p: add(S.cap.p, mul(S.cap.R, [0, 0, 5])), R: S.cap.R };
    return S;
  }
  const mm = (A, B) => { const c = [0, 1, 2].map(i => mul(A, axis(B, i))); return cols(...c); };
  // A point on the club in model space: u along it from the grip, v toward its upper side
  const clubAt = (S, u, v = 0) => add(S.club.p, mul(S.club.R, [u, v, 0]));
  const browAt = S => add(S.n, mul(S.hR, [5, 0, 8]));

  // ---------- materials and small building blocks
  const C = { plate: '#8b6c50', plate2: '#765a43', plate3: '#9a7b5b', deep: '#5a4333', sinew: '#4a3028', dark: '#2e211c', heart: '#dba664', sap: '#e8951f', moss: '#5c6a30', moss2: '#747f38', moss3: '#444f27', bone: '#d8caa6', bone2: '#b9a87f', cream: '#eadfc2', gill: '#cdb88f', root: '#4c382b', web: '#cfc8b4', horn: '#cdbd97' };
  // A slab of bark lying on a limb: centre at height z and distance r from the bone, facing angle a, half-sizes
  // w, h and thickness t. Positive flare lifts its lower edge off the limb. Corners are knocked off unevenly.
  function slab(m, a, r, z, w, h, t, flare, c, x0 = 0, y0 = 0) {
    const ca = cos(a), sa = sin(a), cf = cos(flare), sf = sin(flare), n = [ca * cf, sa * cf, sf], s = [-sa, ca, 0], u = [-ca * sf, -sa * sf, cf], k = R3.hash3(Math.round(a * 9), Math.round(z * 7), Math.round(w * 9)), pl = [];
    const face = (q, d) => pl.push([...q, d]); face(n, t); face(neg(n), t); face(s, w); face(neg(s), w); face(u, h); face(neg(u), h);
    [[1, 1, .56 + .2 * k], [-1, 1, .78 - .2 * k], [1, -1, .8 - .16 * k], [-1, -1, .58 + .22 * k]].forEach(([i, j, q]) => { const l = Math.hypot(w, h), A = i * h / l, B = j * w / l; face(add(s.map(e => e * A), u, B), 2 * w * h / l * (.5 + q * .5)); });
    m.hull(x0 + ca * r, y0 + sa * r, z, Math.hypot(w, h, t), pl, c, 'e');
  }
  // Frame with z running up a limb from b to a and x to its front; returns its length. Local z runs 0 down to -length
  function bone(m, a, b, front) { const z = norm(sub(a, b)), x = norm(add(front, z, -dot(front, z))); m.frame(cols(x, cross(z, x), z), a); return len(sub(a, b)); }
  function toadstool(m, x, y, z, s, dx = 0, dy = 0) { if (s < .12) return; const X = x + dx * s, Y = y + dy * s, Z = z + 3 * s; m.cyl(x, y, z, X, Y, Z, .5 * s, .38 * s, C.cream); m.cyl(X, Y, Z - .35 * s, X, Y, Z + .3 * s, 1.75 * s, 1.5 * s, '#c9a877'); m.el(X, Y, Z + .3 * s, 1.5 * s, 1.5 * s, 1.05 * s, '#d9bd8b'); }

  // ---------- limbs
  function leg(m, S, L) {
    const f = axis(S.pR, 0), y = L.y, n = bone(m, L.hip, L.knee, f);
    m.cyl(0, 0, 1, 0, 0, -n, 3.9, 2.8, C.sinew, 'e'); m.el(0, 0, 0, 3.9, 3.9, 3.6, C.deep, 'e');
    slab(m, .1, 3.1, -n * .5, 2.2, n * .42, 1.1, .12, C.plate); slab(m, 1.5 * y, 3.2, -n * .42, 2.3, n * .46, 1.1, .16, C.plate2); slab(m, PI - .3 * y, 3, -n * .5, 2.4, n * .4, 1, .1, C.deep);
    const s = bone(m, L.knee, L.ankle, f);
    m.el(.5, 0, 0, 3.1, 3, 2.9, C.plate2, 'e'); m.el(2.7, 0, .1, 1.3, 1.7, 1.6, C.plate3, 'n');   // the knee is a knot in the wood
    m.cyl(0, 0, 0, 0, 0, -s - .4, 2.6, 3.6, C.sinew, 'e');
    slab(m, .25 * y, 2.9, -s * .56, 2, s * .44, 1, .22, C.plate3); slab(m, 1.65 * y, 3, -s * .5, 2.1, s * .5, 1.05, .24, C.plate); slab(m, -1.35 * y, 2.9, -s * .56, 1.8, s * .42, .9, .2, C.plate2); slab(m, PI, 3, -s * .52, 2.2, s * .46, 1, .2, C.deep);
    // splayed root toes, two heel roots
    m.frame(L.R, L.ankle); m.el(.2, 0, -.9, 3.7, 3.4, 2.1, C.plate2, 'e');
    for (const [a, d, r] of [[-.75, 5.6, 1.25], [-.22, 7, 1.45], [.3, 6.8, 1.4], [.85, 5.4, 1.2], [2.5, 4.6, 1.15], [-2.5, 4.4, 1.1]]) { const u = cos(a), v = sin(a) * y; m.cyl(u * 1.4, v * 1.6, -.7, u * d * .66, v * d * .66, -1.4, r * 1.35, r, C.deep, 'e'); m.cyl(u * d * .62, v * d * .62, -1.35, u * d, v * d + .4 * y, -2.5, r, .32, C.root, 'n'); }
    m.el(-1, 2.2 * y, .6, 1.8, 1.5, .9, C.moss, 'f');
  }
  function arm(m, S, A, o) {
    const f = axis(S.cR, 0), y = A.y, n = bone(m, A.sh, A.elbow, f);
    m.el(0, 0, .2, 4.4, 4.2, 4.2, C.plate2, 'e'); m.cyl(0, 0, 0, 0, 0, -n, 3.5, 2.6, C.sinew, 'e');
    slab(m, .35 * y, 3.1, -n * .52, 1.9, n * .36, 1, .1, C.plate3); slab(m, 1.6 * y, 3.3, -n * .5, 2.3, n * .42, 1.1, .16, C.plate); slab(m, PI - .3 * y, 3, -n * .55, 2, n * .36, 1, .12, C.deep);
    if (y > 0) { slab(m, .75, 3.75, -n * .5, .75, 1.9, .55, .1, C.heart); m.cyl(2.9, 2.7, -n * .62, 3, 2.8, -n * .92, .5, .3, C.sap, 'g'); }
    // the forearm swells toward the wrist like a bracer of stacked bark, its outer plates jutting past the elbow
    const s = bone(m, A.elbow, A.hand, add(f, [0, 0, .4])); m.el(0, 0, 0, 2.7, 2.7, 2.7, C.sinew, 'n'); m.cyl(0, 0, 0, 0, 0, -s, 2.6, 2.9, C.deep, 'e');
    slab(m, 1.55 * y, 3.2, -s * .4, 2.1, s * .56, 1.1, -.08, C.plate3); slab(m, .4 * y, 3.1, -s * .5, 1.8, s * .4, 1, .06, C.plate); slab(m, 2.7 * y, 3.1, -s * .36, 1.9, s * .5, 1, -.12, C.plate2); slab(m, -1.1 * y, 2.9, -s * .52, 1.7, s * .36, .9, .06, C.plate2);
    if (y > 0) { slab(m, 1, 3.9, -s * .5, .7, 1.7, .5, 0, C.heart); m.el(3.4, -1.6, -s * .3, 1, 1.5, 1.8, C.moss, 'f'); }
    else { toadstool(m, -1.4, -4, -s * .15, .62, -.4, -1.4); toadstool(m, .4, -4.2, -s * .42, .5, .5, -1.5); }
    if (y > 0 || o.grip > .5) return;
    // open left hand: broad palm, four thick twig fingers and a thumb, all curling toward the body
    m.el(0, .1, -s - 1.2, 2.5, 1.7, 2.3, C.plate2, 'e'); const c = clamp(o.curl, 0, 1);
    for (let i = 0; i < 4; i++) { const x = (i - 1.5) * 1.35, a = .15 + c * 1.1, b = a + .25 + c * 1.2, q = [x, .1, -s - 2.8], k = 2.5 - .35 * abs(i - 1.4), e = [x * 1.16, .1 + sin(a) * k, q[2] - cos(a) * k], t = [x * 1.2, e[1] + sin(b) * k * .95, e[2] - cos(b) * k * .95]; m.cyl(...q, ...e, 1, .9, C.plate, 'n'); m.el(...e, .92, .92, .92, C.plate2); m.cyl(...e, ...t, .88, .4, C.deep, 'n'); }
    m.cyl(2, .5, -s - .8, 3.4, 1.6 + c, -s - 2.6, 1, .8, C.plate, 'n'); m.cyl(3.4, 1.6 + c, -s - 2.6, 3, 2.6 + c * 1.4, -s - 4.4, .8, .4, C.deep, 'n');
  }

  // ---------- body
  function trunk(m, o, S) {
    // hips: gnarled stump, a skirt of hanging rootlets and two tiers of shelf fungus
    m.frame(S.pR, S.p); m.el(0, 0, -.2, 5.6, 6.6, 4.2, C.deep, 'e'); m.cyl(0, 0, -1, 0, 0, 4, 6, 5.6, C.sinew, 'e');
    const down = norm(add(mul([S.pR[0], S.pR[3], S.pR[6], S.pR[1], S.pR[4], S.pR[7], S.pR[2], S.pR[5], S.pR[8]], [0, 0, -1]), [-o.sway[0] * 1.1, -o.sway[1], 0]));
    for (const [a, l, r] of [[-.34, 5.4, 1.2], [0, 7.2, 1.5], [.34, 5.8, 1.2], [.8, 3.6, 1], [-.8, 3.8, 1], [2.7, 5, 1.2], [3.14, 6.6, 1.4], [-2.7, 5.2, 1.2]]) { const q = [cos(a) * 5.2, sin(a) * 5.8, -1.6]; m.cyl(...q, ...add(q, down, l), r, .3, abs(a) > .5 && abs(a) < 1 ? C.moss3 : C.root, 'n'); }
    const shelf = (a, z, r, k) => { const x = cos(a), y = sin(a), X = x * k, Y = y * (k + .7); m.cyl(X, Y, z - .75, X, Y, z, r * .55, r, C.gill, 'i'); m.cyl(X, Y, z, X, Y, z + .5, r * 1.02, r * .96, C.cream); m.cyl(X, Y, z + .4, X, Y, z + .85, r * .9, r * .74, 'T', 'n'); m.el(X * .94, Y * .94, z + .8, r * .6, r * .6, .5, 'D', 'n'); };
    for (const y of [1, -1]) { shelf(.62 * y, -.9, 2.4, 5.4); shelf(1.22 * y, -.4, 2.9, 5.6); shelf(1.9 * y, -.9, 2.5, 5.6); shelf(.9 * y, 1.7, 2.8, 5.3); shelf(1.6 * y, 2.1, 3, 5.4); shelf(2.35 * y, 1.6, 2.5, 5.4); }
    // chest: a barrel of heavy plates over dark sinew, highest at the hump behind the neck
    m.frame(S.cR, S.c); m.cyl(0, 0, -1, 0, 0, 5, 5.2, 6.6, C.sinew, 'e'); m.el(0, 0, 6.8, 6.4, 9, 5.8, C.deep, 'e'); m.el(-2.4, 0, 10.2, 5.8, 8.6, 4.2, C.plate2, 'e');
    slab(m, 0, 5.3, 1.4, 2.5, 2.4, 1, -.12, C.plate2); for (const y of [1, -1]) { slab(m, .72 * y, 5.8, 2.3, 2, 2, 1, -.2, C.deep); m.el(4.1, 3.7 * y, 7.3, 3, 4, 2.9, y > 0 ? C.plate3 : C.plate, 'e'); slab(m, 1.45 * y, 7.4, 4.2, 2.6, 2.8, 1, -.3, C.plate2); m.limb(4.6, 1.8 * y, 11, 1.6, 7 * y, 12, 1.7, 1.8, C.plate2, 'e'); }
    for (const [a, r, z, w, h, c] of [[PI, 6.4, 3, 2.6, 2.6, C.plate2], [2.55, 7, 5.4, 2.4, 3, C.plate], [-2.55, 7, 5.4, 2.4, 3, C.plate2], [PI, 7.7, 8.4, 2.8, 2.7, C.plate3], [2.4, 8, 9.4, 2.2, 2.4, C.plate3], [-2.4, 8, 9.4, 2.2, 2.4, C.plate]]) slab(m, a, r, z, w, h, 1.1, .24, c);
    // old axe cuts, still weeping amber, and a few pale threads of mycelium
    slab(m, .5, 6.9, 7.4, 1.5, 1.05, .6, -.1, C.heart, .4, .5); m.cyl(6.9, 3.6, 6.8, 6.6, 3.7, 3.6, .62, .34, C.sap, 'g'); m.el(6.5, 3.7, 3.3, .62, .62, .8, C.sap, 'g');
    for (const q of [[5.4, -1.2, 9.8, 6.6, -4.4, 8.6], [6.6, -4.4, 8.6, 4.6, -6.6, 6.2], [6.6, -4.4, 8.6, 6.4, -3.6, 5.4]]) m.cyl(...q, .3, .22, C.web);
    // moss over the shoulders: soft cushions, a ragged hanging edge that trails the motion, a few sedge blades
    for (const y of [1, -1]) for (const [x, r, z, a, b, c, k] of [[-1.4, 6.6, 12.8, 4, 3.4, 2.1, 0], [1.6, 9.4, 12.6, 2.9, 2.6, 1.9, 1], [-1.6, 10.6, 12.2, 3, 2.8, 2, 0], [-4.6, 8.6, 12, 3, 3, 2, 2], [2.6, 6.4, 12.7, 2.1, 2.3, 1.5, 2], [.6, 11.9, 11.2, 2.3, 1.9, 1.9, 2], [-4.4, 5, 13, 2.5, 2.4, 1.6, 1], [.4, 8, 14, 1.9, 2, 1.3, 1], [-3, 9.2, 13.5, 1.8, 1.8, 1.2, 1]]) if (y < 0 || r > 6) m.el(x, r * y, z, a, b, c, [C.moss, C.moss2, C.moss3][k], 'f');
    for (const y of [1, -1]) for (const [x, r, l] of [[3, 11.2, 3], [.6, 13.2, 3.8], [-2, 13, 3.2], [-4.8, 11.8, 3.6]]) m.cyl(x, r * y, 11.6, x - o.sway[0] * 2.4, r * y + .5 * y - o.sway[1] * 2.4, 11.6 - l, 1.35, .2, x > 0 ? C.moss : C.moss3, 'f');
    for (const [x, y, dx, dy] of [[-1, 10.8, -.5, 2.6], [-3.6, 8.8, -2.8, 1.4], [.4, -10.4, .4, -2.8], [-3.4, -8.4, -2.6, -1.6], [-5.4, -4, -2.6, -.4]]) m.cyl(x, y, 13.4, x + dx - o.sway[0] * 1.6, y + dy - o.sway[1] * 1.6, 17.6, .42, .12, C.moss2);
    toadstool(m, -.4, -8, 14.6, .8, -.3, -.8); toadstool(m, -2.4, -6.2, 14.8, .6, -.2, .5);
    if (o.sprout) for (const [x, y, z, s] of [[5.4, -4, 9.6, .9], [5.8, 1, 9.2, .7], [-6.6, -1, 13.2, .95], [-7.6, 2.6, 9, .75], [-7, -5.4, 9.4, .85]]) { const k = o.sprout * s, u = x > 0 ? 1 : -1; m.cyl(x, y, z, x + 3 * k * u, y, z + .4 * k, .5 * k, .4 * k, C.cream); m.cyl(x + 2.8 * k * u, y, z + .4 * k, x + 3.7 * k * u, y, z + .5 * k, 1.8 * k, .5 * k, 'T'); }
  }
  // Great cap: pale stem flaring into the bark, gills beneath, a low cone of violet with cream warts
  function cap(m, o, S) {
    m.frame(S.cap.R, S.cap.p); m.cyl(0, 0, -1.6, 0, 0, 1.4, 3.2, 2, C.cream, 'n'); m.cyl(0, 0, 1.2, 0, 0, o.off ? 3.4 : 5.6, 2, 1.7, C.cream, 'n'); m.cyl(-1, 1.6, 0, -2.4, 3.6, -2, 1, .4, C.cream);
    m.frame(S.top.R, S.top.p); m.cyl(0, 0, -.9, 0, 0, .7, 2.2, 6.7, C.gill, 'i'); m.cyl(0, 0, .5, 0, 0, 1.15, 6.95, 7, C.cream);
    // the dome is an ellipse turned in steps, each tilted like the curve it stands for
    const rim = 7, H = 4.6, N = 7, on = i => { const a = i / N * PI / 2; return [rim * cos(a), 1 + H * sin(a)]; }; for (let i = 0; i < N - 1; i++) { const [r0, z0] = on(i), [r1, z1] = on(i + 1); m.cyl(0, 0, z0, 0, 0, z1, r0, r1, 'T'); } const [rt, zt] = on(N - 1); m.el(0, 0, zt, rt, rt, .5, 'T');
    for (const [a, e, s] of [[.4, .3, .9], [1.4, .62, 1.1], [2.5, .28, .85], [3.5, .6, 1.05], [4.5, .3, .8], [5.5, .56, 1], [.8, 1.05, .8], [3, 1.1, .7], [5, 1, .85], [2, 1.4, .6]]) m.el(cos(a) * cos(e) * rim, sin(a) * cos(e) * rim, 1 + sin(e) * H, s, s, .6, C.cream);
  }
  const glow = k => { const a = [46, 40, 24], b = [214, 246, 70]; return '#' + a.map((q, i) => Math.round(q + (b[i] - q) * clamp(k, 0, 1)).toString(16).padStart(2, '0')).join(''); };
  function head(m, o, S) {
    m.frame(); m.limb(...add(S.c, mul(S.cR, [2.4, 0, 8.6])), ...add(S.n, mul(S.hR, [.4, 0, 1])), 4.2, 3.4, C.sinew, 'e');
    m.frame(S.hR, S.n); m.el(1, 0, 3, 4.3, 4.1, 4.4, C.plate2, 'e'); m.el(2.9, 0, 2.6, 2.9, 3.4, 3.4, C.plate, 'e');
    // jaw: hinged at the cheeks, a dark split with blunt root teeth when it opens
    const j = o.jaw * .5, cj = cos(j), sj = sin(j), at = (x, z) => [.6 + x * cj + z * sj, 2 - x * sj + z * cj]; const [jx, jz] = at(3.6, -2.9), [bx, bz] = at(2.2, -4);
    if (o.jaw > .12) { m.el(4.1, 0, .7 - j, 2, 2.5, 1.2 + j, C.dark); for (const y of [-1.5, -.5, .5, 1.5]) { const [x, z] = at(5, -2); m.cyl(x, y, z, x + .1, y * .95, z + 1.2, .45, .2, C.bone2); } }
    m.el(jx, 0, jz, 2.4, 3, 1.5, C.plate3, 'e'); m.el(bx, 0, bz, 2.3, 2.4, 1.2, C.plate2, 'e'); for (const y of [-1.2, 0, 1.2]) m.cyl(bx + 1.2, y, bz - .3, bx + .8, y * 1.2, bz - 2.4 + abs(y) * .5, .7, .2, C.root, 'n');
    if (o.jaw <= .12) m.box(5.9, 0, .25, .5, 2.4, .28, C.dark);
    // cheek plates, broad nose, and a scowling brow that shades the eyes
    for (const y of [1, -1]) {
      m.el(3.6, 2.7 * y, 1.8, 1.7, 1.3, 1.7, C.plate3, 'e'); m.el(5.35, 1.65 * y, 3.75, .95, 1.15, .85, C.dark); m.el(5.95, 1.6 * y, 3.75, .55, .82, .52, glow(o.eye), o.eye > .15 ? 'g' : '');
      m.limb(6.1, .5 * y, 4.5, 4.7, 3.4 * y, 5.9, 1.15, 1.05, C.plate3, 'e'); m.cyl(0, 3.8 * y, 3.4, -1.8, 5.8 * y, 4.4, 1.3, .3, C.plate2, 'n');
      antler(m, y);
    }
    m.cyl(5.4, 0, 4.4, 6.4, 0, 2.2, .8, 1.25, C.plate3, 'n');
    // crown of split bark swept back over the skull
    for (const [x, y, z, l] of [[3.4, 0, 6.6, 3.4], [2.6, 1.9, 6.4, 3], [2.6, -1.9, 6.4, 3], [.4, .9, 7, 3.4], [.2, -1.1, 7, 3.2]]) m.cyl(x + .4, y, z - .8, x - l * .9, y * 1.35, z + l * .45, 1.35, .3, C.plate, 'e');
  }
  function antler(m, y) {
    const P = [[1.4, 3, 5.4], [.8, 6.4, 6.4], [-.4, 9.4, 9.4], [-.6, 10.2, 13], [.6, 9, 16.2]], r = [1.35, 1.15, .95, .75, .2], at = q => [q[0], q[1] * y, q[2]];
    m.el(1.6, 2.9 * y, 5.3, 1.8, 1.5, 1.6, C.bone2, 'n'); for (let i = 0; i < 4; i++) { m.cyl(...at(P[i]), ...at(P[i + 1]), r[i], r[i + 1], C.horn, 'n'); if (i) m.el(...at(P[i]), r[i], r[i], r[i], C.horn); }
    for (const [a, b, k] of [[P[1], [4.2, 7.6, 9.4], .85], [P[2], [2.6, 10.6, 12.4], .75], [P[2], [-2.4, 12.8, 11.8], .75], [P[3], [-1.6, 12.8, 15.6], .65]]) m.cyl(...at(a), ...at(b), k, .18, C.bone);
  }

  // ---------- club: one torn bog root, twisted grip swelling to a hollow, peg-studded head
  function club(m, S, o) {
    m.frame(S.club.R, S.club.p); m.limb(-6.6, .5, .3, -1, 0, 0, 1.5, 1.35, C.root, 'o'); m.cyl(-7.2, .6, .4, -9.4, 1.8, 1.4, 1.2, .3, C.root, 'n'); m.cyl(-6.4, .4, .2, -8, -1.4, -.6, 1, .3, C.root, 'n');
    m.limb(-1, 0, 0, 6, .3, 0, 1.4, 2.1, C.deep, 'o'); m.cyl(6, .3, 0, 11, 0, 0, 2.2, 3.1, C.plate2, 'o'); m.cyl(11, 0, 0, 18.4, -.2, 0, 3.2, 3.9, C.plate2, 'o'); m.cyl(18.3, -.2, 0, 18.8, -.2, 0, 3.7, 3.1, C.heart, 'n'); m.cyl(18.7, -.2, 0, 19, -.2, 0, 2.1, 1.8, C.dark);
    m.cyl(5, 1.6, .8, 7.4, 3.6, 1.6, 1, .5, C.deep, 'n'); m.el(9, -1.8, 1.4, 1.5, 1.3, 1.4, C.deep, 'n');
    for (const [u, a, l] of [[10.4, .5, 2.2], [11.6, 2.5, 2], [12.2, 4.4, 2.2], [13.8, 1.4, 2.6], [14.6, 3.4, 2.4], [15.2, 5.3, 2.4], [16.8, .3, 2.5], [17, 2.4, 2.6], [17.2, 4.4, 2.3]]) { const v = cos(a), w = sin(a), r = 2.9 + (u - 10) * .09; m.cyl(u, v * r, w * r, u + .3, v * (r + l), w * (r + l), .85, .72, C.bone2); m.el(u + .3, v * (r + l), w * (r + l), 1.05, 1.05, 1.05, C.bone); }
    m.el(12.6, 1.6, -2.4, 2, 1.2, 1.2, C.moss, 'f');
    // sedge and mud caught on the head hang straight down
    m.frame(); for (const [u, l] of [[12, 3.6], [15, 4.6], [17.4, 3.4]]) { const q = clubAt(S, u), e = [q[0] - o.sway[0] * 2, q[1] - o.sway[1] * 2, max(.4, q[2] - 3 - l)]; if (q[2] > 4.4) m.cyl(q[0], q[1], q[2] - 2.6, ...e, .6, .16, C.moss3); }
    if (o.free > .5) { hand(m, S.arms[0], S); return; }
    m.frame(S.club.R, S.club.p); fist(m, 0, S.arms[0].y); if (o.grip > .5) fist(m, -3.6, -1);
  }
  function fist(m, u, y) { m.el(u, -.6, .4 * y, 2.6, 2.3, 2.3, C.plate2, 'e'); for (let i = 0; i < 4; i++) m.el(u + (i - 1.5) * 1.3, 1.1, -.6 * y, .85, 1.35, 1.9, i & 1 ? C.plate : C.plate3, 'n'); m.cyl(u + 1.6, -1.4, 1.2 * y, u + 2.4, 1.3, 1.5 * y, 1, .7, C.plate, 'n'); }
  // right hand once the club is gone: fingers slack on the ground
  function hand(m, A, S) { const s = bone(m, A.hand, add(A.hand, sub(A.hand, A.elbow)), axis(S.cR, 0)); m.el(0, 0, -.8, 2.5, 1.7, 2.2, C.plate2, 'e'); for (let i = 0; i < 4; i++) { const x = (i - 1.5) * 1.35; m.limb(x, 0, -2.4, x * 1.3, -.6, -min(s, 5) - .3 * (i & 1), .95, .5, C.plate, 'n'); } m.cyl(2, 0, -.6, 3.8, -.6, -2.8, 1, .4, C.plate, 'n'); }

  function draw(m, p) {
    const o = pose(p.act, p.t, p.n), S = solve(o);
    for (const L of S.legs) leg(m, S, L); trunk(m, o, S); for (const A of S.arms) arm(m, S, A, o); head(m, o, S); cap(m, o, S); club(m, S, o); m.frame();
  }
  M.barkhide = draw;
  return { FRAMES, IDLE_T, STRIDE, COMBO, COMBO_B, FALL_T, MOVES, FALLS, pose, solve, clubAt, browAt };
})();
