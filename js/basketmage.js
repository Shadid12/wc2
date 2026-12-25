// The Concord Mage Basket Maker: a stout dwarven weaver in a high-crowned felt hat, fur-trimmed mantle and
// tweed waistcoat, a basket of herbs on his back. His living-willow cane ends in a woven cage of light, which
// mends everyone near him and hurls balls of burning thorn. x = forward, y = right (cane) side, z = up.
const BasketMage = (() => {
  const { add, sub, dot, len, norm, cross, mix, clamp, mul, cols, axis, euler, reach, track, copy, bump } = Swordsman.kit;
  const { sin, cos, PI } = Math, TAU = PI * 2, wob = i => R3.hash3(i, 5, 8);

  const FRAMES = { i: 30, w: 16, c: 24, k: 24, pre: 9, d: 24 }, IDLE_T = 4.8, HEAL_T = 2.6, STRIDE = 5;
  const COMBO = [0, 1, 0], COMBO_B = [0, 1], CAST = 2, FALL_T = [1.35, 1.25], ORB = 24.6;

  // ---------- poses
  // root: pelvis offset; pel/tor/hd: [yaw, pitch, roll]; fr/fl: feet [x, y, z, toe-down pitch]
  // r: cane hand, h: where the cane points, g: distance from its foot to that hand; l: free hand
  // grip: 1 puts the free hand on the cane too; weave: strands of light between cane and hand
  // glow: brightness of the cage; hot: 0 green mending light, 1 the orange of the thorns
  const REST = {
    root: [0, 0, -.4], pel: [.08, .02, 0], tor: [.06, .03, 0], hd: [-.04, .02, 0], fr: [-1.3, 3.9, 0, 0], fl: [1.7, -3.8, 0, 0],
    r: [4.2, 9, 12.2], h: [.05, .08, 1], g: 12.1, l: [7, -6.2, 14.2], grip: 0, weave: 1, glow: 1, hot: 0,
  };
  const MOVES = [
    // Cane drawn back past the shoulder while thorns knot themselves in the cage, then a lunge flings them out
    { name: 'thorn weaver strike', keys: [[0, {}],
      [.15, { root: [-.7, .4, -1], pel: [.2, .04, 0], tor: [.42, .06, .03], r: [3.4, 8, 13], h: [.3, .1, .95], g: 10, l: [7, -2.4, 14.6], grip: .7, weave: 0, glow: 1.2, hot: .6 }],
      [.33, { root: [-1.7, .8, -1.3], pel: [.4, 0, 0], tor: [.82, -.08, -.05], hd: [.1, .02, 0], fr: [-2.8, 4.2, 0, .05], fl: [3.4, -3.9, 1.7, -.2], r: [1, 7, 14.4], h: [.1, .1, .99], g: 8.6, grip: 1, weave: 0, glow: 1.7, hot: 1 }],
      [.42, { root: [.4, .3, -1], pel: [.2, .04, 0], tor: [.4, .04, 0], hd: [.02, .06, 0], fr: [-2.8, 4.2, 0, .25], fl: [5.8, -3.8, 1.2, -.24], r: [3.4, 6, 15], h: [.55, .02, .83], g: 8.2, grip: 1, weave: 0, glow: 1.9, hot: 1 }],
      [.5, { root: [3, -.2, -1.7], pel: [-.14, .1, 0], tor: [-.26, .2, .04], hd: [.02, .08, 0], fl: [6.6, -3.8, 0, 0], fr: [-2.6, 4, 0, .5], r: [6.6, 4, 13], h: [.95, 0, .3], g: 8, grip: 1, weave: 0, glow: 2.1, hot: 1 }, true],
      [.6, { root: [2.5, -.1, -1.5], pel: [-.08, .06, 0], tor: [-.12, .1, .02], fl: [6.6, -3.8, 0, 0], fr: [-2.6, 4, 0, .42], r: [5.4, 4.8, 13.6], h: [.86, 0, .5], g: 8.4, grip: 1, weave: 0, glow: .5, hot: .8 }],
      [.76, { root: [1.4, .1, -.9], tor: [0, .08, 0], fl: [5.4, -3.8, .6, 0], fr: [-2, 3.9, 0, .2], r: [5, 7, 13.2], h: [.5, .06, .86], g: 10, l: [7, -4, 13.6], grip: .45, weave: 0, glow: .7, hot: .3 }],
      [.9, { root: [.4, 0, -.5], fl: [2.8, -3.8, .8, 0], r: [4.4, 8.6, 12.4], h: [.14, .08, .98], g: 11.8, l: [7, -5.8, 13.8], weave: .2, glow: .9 }], [1, {}]] },
    // The cage is swung round from the left and the thorns fly off the end of the arc
    { name: 'cast-off sweep', keys: [[0, {}],
      [.16, { root: [-.6, -.6, -1], pel: [-.14, .05, 0], tor: [-.38, .1, -.04], r: [6.4, 4.6, 13.4], h: [.4, -.4, .82], g: 10, l: [6, -4, 14], grip: .7, weave: 0, glow: 1.3, hot: .7 }],
      [.33, { root: [-1.2, -1, -1.3], pel: [-.34, .06, 0], tor: [-.86, .1, .05], hd: [-.12, .04, 0], fr: [.4, 4, 1.6, -.1], fl: [1.2, -4, 0, 0], r: [6, 1.6, 15], h: [-.1, -.66, .74], g: 8.8, grip: 1, weave: 0, glow: 1.8, hot: 1 }],
      [.42, { root: [.6, -.5, -1.1], pel: [-.16, .08, 0], tor: [-.5, .12, .03], fr: [4, 4, 1.3, -.2], fl: [.6, -4, 0, .15], r: [6.6, 2.2, 14.8], h: [.36, -.6, .72], g: 8.6, grip: 1, weave: 0, glow: 1.9, hot: 1 }],
      [.5, { root: [2.6, .2, -1.6], pel: [.12, .08, 0], tor: [.1, .16, -.03], hd: [0, .06, 0], fr: [5.8, 4, 0, 0], fl: [-1.4, -3.9, 0, .45], r: [7, 4.6, 14], h: [.93, -.04, .37], g: 8.4, grip: 1, weave: 0, glow: 2.1, hot: 1 }, true],
      [.61, { root: [2.6, .6, -1.5], pel: [.26, .04, 0], tor: [.55, .08, -.06], hd: [.06, .04, 0], fr: [5.8, 4, 0, 0], fl: [-1.4, -3.9, 0, .5], r: [5, 7.6, 14.4], h: [.6, .5, .62], g: 8.8, l: [7.4, -3, 15], grip: .7, weave: 0, glow: .5, hot: .8 }],
      [.77, { root: [1.4, .3, -.9], tor: [.3, .06, -.02], fr: [4, 3.9, .7, 0], fl: [-.6, -3.8, 0, .2], r: [4.6, 8.4, 13], h: [.3, .24, .92], g: 11, l: [7.2, -5, 14], grip: 0, weave: 0, glow: .7, hot: .3 }],
      [.9, { root: [.4, 0, -.5], fr: [0, 3.9, .8, 0], fl: [1.4, -3.8, 0, 0], r: [4.3, 9, 12.4], h: [.1, .1, .99], weave: .2, glow: .9 }], [1, {}]] },
    // Spells: cane and hand thrown high to gather light, then the foot of the cane is driven into the ground
    { name: 'great weave', keys: [[0, {}],
      [.18, { root: [-.3, .1, -1.4], tor: [.1, .2, 0], hd: [0, .14, 0], r: [5, 7.4, 11.4], h: [.12, 0, .99], g: 11.4, l: [6.4, -4, 11], weave: .4, glow: 1.4 }],
      [.36, { root: [-.4, 0, .5], tor: [.08, -.2, 0], hd: [0, -.3, 0], fl: [2.6, -3.9, .9, 0], r: [4, 7.4, 19.6], h: [.06, .05, 1], g: 11.4, l: [3.6, -7.8, 21], weave: 1, glow: 2.2 }],
      [.43, { root: [-.1, 0, .5], tor: [.06, -.16, 0], hd: [0, -.24, 0], fl: [3.4, -3.9, .7, 0], r: [4.4, 7.4, 19.2], h: [.06, .04, 1], g: 11.6, l: [4, -8, 20.6], weave: 1, glow: 2.4 }],
      [.5, { root: [.8, 0, -1.9], pel: [0, .1, 0], tor: [0, .2, 0], hd: [0, .06, 0], fl: [3.8, -4, 0, 0], r: [6, 7.6, 11.4], h: [.02, .02, 1], g: 11.4, l: [5, -9.6, 12.6], weave: .2, glow: 2.6 }, true],
      [.64, { root: [.8, 0, -1.6], tor: [0, .14, 0], fl: [3.8, -4, 0, 0], r: [6, 7.8, 11.6], h: [0, .02, 1], g: 11.6, l: [5.6, -9.4, 13.4], weave: .2, glow: 1.8 }],
      [.85, { root: [.3, 0, -.7], fl: [2.6, -3.9, .5, 0], r: [4.8, 8.6, 12], g: 12, l: [6.8, -7, 14], weave: .7, glow: 1.2 }], [1, {}]] },
  ].map(q => ({ ...q, at: track(REST, q.keys) }));

  // ---------- deaths. free: cane lies at ap along ah; off: hat at hp, crown up hu; kf: back basket at kp, mouth ku
  const LOOSE = { ...REST, free: 0, ap: [4.2, 9, 12.2], ah: [.05, .08, 1], off: 0, hp: [0, 0, 24], hu: [0, 0, 1], kf: 0, kp: [-6, 0, 16], ku: [-.2, 0, 1] };
  const FALLS = [
    // The light stutters, he sags to his knees reaching for the cane, and goes down on his face
    { thud: .7, clang: .46, drop: [10, 14], herbs: [4, -3], at: track(LOOSE, [[0, {}],
      [.08, { root: [-1.4, .3, -.8], tor: [.3, -.3, .1], hd: [.1, -.36, .08], r: [3.6, 10, 14], l: [4, -8.4, 16], weave: 0, glow: 2, h: [.2, .3, .93], ap: [4, 10, 13], ah: [.2, .3, .93] }],
      [.21, { root: [-1, .4, -2.2], tor: [.16, .3, .08], hd: [.04, .5, .08], r: [6, 8, 12], l: [5, -2.4, 12], free: 1, glow: .6, ap: [7, 10, 9.6], ah: [.6, .36, .7] }],
      [.34, { root: [-.6, .3, -4.8], pel: [0, .08, 0], tor: [.06, .32, 0], hd: [0, .6, 0], fr: [-4.6, 3.9, .3, 1.2], fl: [-3.6, -3.8, .3, 1.2], r: [7, 7, 7.6], l: [5, -3, 8], glow: .9, ap: [9, 11.6, 3.6], ah: [.87, .4, .28] }],
      [.46, { root: [-.4, .2, -4.6], tor: [0, .22, -.06], hd: [-.06, .44, -.08], r: [7.6, 7.6, 8.4], l: [4.6, -4.4, 6.6], glow: .5, ap: [9.6, 12, 1.4], ah: [.9, .4, .16], hp: [3, 0, 20] }],
      [.57, { root: [.4, 0, -4.8], pel: [0, .36, 0], tor: [-.06, .66, -.08], hd: [-.1, .9, -.1], r: [9, 7.6, 5], l: [7, -7, 5], glow: .4, hp: [9, 0, 14], hu: [.6, 0, .8] }],
      [.7, { root: [2.4, 0, -5.4], pel: [0, 1.36, 0], tor: [-.08, 1.48, -.06], hd: [-.3, 1.2, -.08], fr: [-5, 4.2, .6, 1.35], fl: [-4.4, -4, .6, 1.35], r: [13, 8.6, 1.4], l: [11.4, -9, 1.4], glow: .7, off: 1, hp: [19, -3, 5], hu: [.8, -.2, .5] }, true],
      [.8, { root: [2.6, 0, -4.9], pel: [0, 1.42, 0], tor: [-.1, 1.42, -.02], hd: [-.46, 1.18, -.08], r: [13.4, 9, 1.9], l: [11.6, -9.6, 1.8], glow: .3, hp: [21.6, -4.6, 3], hu: [.4, -.4, .8] }],
      [.9, { root: [2.7, 0, -5.6], pel: [0, 1.5, 0], tor: [-.1, 1.54, -.02], hd: [-.62, 1.34, -.08], r: [13.6, 9.2, 1.2], l: [11.8, -9.8, 1.2], glow: .12, hp: [22.4, -5, 1.5], hu: [-.08, .06, 1] }],
      [1, { glow: 0, hp: [22.4, -5, 1.3], hu: [.03, -.02, 1] }]], true) },
    // Bowled over backwards: basket, hat and cane part company with him before he lands
    { thud: .53, clang: .65, drop: [-3, 19], herbs: [-24, -12], at: track(LOOSE, [[0, {}],
      [.09, { root: [-2, .3, -.7], tor: [.34, -.44, .12], hd: [.1, 0, 0], r: [2.6, 10.4, 17], l: [3.6, -9, 17], weave: 0, glow: 2.2, h: [.1, .3, .95], ap: [2, 11, 17], ah: [.1, .4, .9], hp: [-2.4, .2, 23.6], hu: [-.3, 0, 1], kp: [-8, 0, 14] }],
      [.23, { root: [-5, .3, -1.6], pel: [.08, -.34, 0], tor: [.22, -.62, .08], hd: [.08, -.2, 0], fr: [-6.6, 4.2, 0, 0], fl: [1.4, -4, 1.4, -.5], r: [-1.6, 10.4, 19], l: [1, -10.4, 18], free: 1, glow: 1.2, ap: [1, 14, 19], ah: [-.5, .5, .7], off: 1, hp: [-11, 1, 24], hu: [-.7, .2, .6], kf: 1, kp: [-13, -3, 13], ku: [-.6, -.3, .7] }],
      [.38, { root: [-6.6, .2, -4.2], pel: [.04, -.92, 0], tor: [.1, -1.1, .04], hd: [.06, -.6, 0], fr: [-3.2, 4.4, 1.2, -.7], fl: [2.8, -4.2, 3.6, -.9], r: [-7.6, 11, 14], l: [-5.6, -11, 13.6], glow: .9, ap: [0, 16.4, 11], ah: [-.8, .5, .3], hp: [-19, 2, 17], hu: [-.7, .4, -.4], kp: [-19, -8, 9], ku: [-.9, -.4, .2] }],
      [.53, { root: [-5.6, 0, -5.6], pel: [0, -1.46, 0], tor: [.04, -1.5, 0], hd: [.04, -1.46, 0], fr: [1.6, 4.4, 2.8, -1.1], fl: [2.4, -4.2, 4, -1.2], r: [-14.4, 9.6, 1.8], l: [-12.4, -10, 1.8], glow: 1, ap: [-1.6, 18, 3.4], ah: [-.86, .5, .1], hp: [-24, 3.6, 7], hu: [.1, .5, -.8], kp: [-23, -11.6, 3.6], ku: [-.86, -.5, -.05] }, true],
      [.65, { root: [-5.3, 0, -5.1], pel: [0, -1.4, 0], tor: [.04, -1.38, 0], hd: [.1, -1.2, .04], fr: [2.4, 4.8, 1.3, -1.2], fl: [1, -4.2, 1.2, -.5], r: [-14.4, 10.4, 2.4], l: [-12.4, -10.8, 2.2], glow: .5, ap: [-2, 18.4, 1.5], ah: [-.86, .5, .17], hp: [-26, 4.2, 2.2], hu: [.2, .2, -1], kp: [-24.4, -12.6, 4], ku: [-.8, -.58, .1] }],
      [.77, { root: [-5.2, 0, -5.7], pel: [0, -1.5, 0], tor: [.04, -1.54, 0], hd: [.32, -1.46, .1], fr: [3, 5, .3, -1.2], fl: [.6, -4.2, 0, -.05], r: [-14.4, 10.8, 1.2], l: [-12.4, -11.2, 1.2], glow: .25, hp: [-26.8, 4.4, 2.6], hu: [-.1, .1, -1], kp: [-25, -13, 3.4], ku: [-.8, -.6, 0] }],
      [.9, { hd: [.56, -1.44, .14], glow: .1 }], [1, { glow: 0 }]], true) },
  ];

  // Threads of light run from the cane to his free hand, whose fingers never stop plaiting them
  function idle(t) {
    const o = copy(REST), s = sin(TAU * t), br = sin(TAU * 2 * t), late = sin(TAU * 2 * t - .9), look = bump(t, .08, .44), gaze = bump(t, .52, .92);
    o.root = [.1 * br, .5 * s, -.45 + .16 * br - .14 * s * s]; o.pel = [.08 + .03 * s, .02, -.04 * s];
    o.tor = [.06 + .04 * s - .08 * look, .03 - .035 * br, .035 * s]; o.hd = [-.04 + .42 * look - .3 * gaze, .02 + .02 * late + .16 * gaze, .04 * gaze];
    o.r = [4.2, 9 + .1 * s, 12.2 + .12 * br]; o.h = [.05 - .008 * s, .08 - .01 * s, 1];
    o.l = [7 + .35 * sin(TAU * 2 * t + .6), -6.2 + .5 * sin(TAU * t + .4), 14.2 + .8 * sin(TAU * 2 * t) + .7 * gaze]; o.curl = .3 + .25 * sin(TAU * 3 * t);
    o.glow = 1 + .16 * late; return o;
  }
  // Healing stance: cane held out over the wounded, its cage circling as it pays out thread
  function heal(t) {
    const o = copy(REST), s = sin(TAU * t), c = cos(TAU * t), late = sin(TAU * t - .8);
    Object.assign(o, { root: [.9 + .3 * s, .3 * c, -1.1 + .18 * c], pel: [.02, .06, .02 * c], tor: [.04 + .1 * s, .1 + .04 * c, .03 * s], hd: [.04 * late, .08 + .03 * late, .02 * s], fr: [-2.6, 4, 0, 0], fl: [3.8, -3.9, 0, 0],
      r: [5.4 + .3 * s, 5.4 + .3 * c, 12.8 + .4 * c], h: [.72 + .05 * s, -.06 + .15 * c, .68 + .09 * s], g: 8.8, l: [8.4, -4.4 + .8 * s, 13.8 + .9 * late], grip: 0, weave: .9, glow: 1.6 + .25 * s, curl: .3 + .2 * c });
    return o;
  }
  // A rolling dwarven walk with the cane set down beside the left foot and left standing until he has passed it
  function march(t) {
    const o = copy(REST), c = cos(TAU * t), s = sin(TAU * t);
    const swing = q => STRIDE * (2 * (.3 * q + .7 * q * q * (3 - 2 * q)) - 1);
    const foot = (p, y) => {
      p = (p + 1) % 1; if (p < .5) return [STRIDE * (1 - 4 * p), y, 0, p < .1 ? -.4 * (1 - p / .1) : p > .32 ? .85 * Math.pow((p - .32) / .18, 1.45) : 0];
      const q = (p - .5) * 2; return [swing(q), y, 2.3 * Math.pow(sin(PI * Math.min(1, q * 1.02)), .88), q < .45 ? .85 - 1.8 * q : .04 - .44 * (q - .45) / .55];
    };
    o.fr = foot(t, 3.3); o.fl = foot(t + .5, -3.3); const bob = -cos(TAU * 2 * (t - .04)), nod = sin(TAU * 2 * t - .95), lag = cos(TAU * t - .4);
    o.root = [.2 * sin(TAU * 2 * t), 1 * s, -.85 + .5 * bob]; o.pel = [-.2 * c, .06, -.08 * s]; o.tor = [.05 + .13 * c, .13 + .03 * nod, .075 * s]; o.hd = [.02 * c, .02 - .03 * bob, -.03 * s];
    const cane = foot(t + .52, 0), tip = [cane[0] + 5.4, 10.6, cane[2] * .8], hand = [5.2 + cane[0] * .5, 9.4, 12.2 + .35 * nod + cane[2] * .3], v = sub(hand, tip);
    o.h = norm(v); o.g = len(v); o.world = 1; o.r = hand; o.l = [2.6 + 4.6 * lag, -7.6, 10.4 + 1.2 * lag * lag + .3 * nod]; o.curl = .75; o.weave = 0; o.glow = .95 + .12 * nod;
    return o;
  }

  function pose(act, t = 0, n = 0) {
    let o;
    if (act === 'blow' || act === 'fall') {
      const M = (act === 'blow' ? MOVES : FALLS)[n]; o = M.at(t); const w = M.at(Math.max(0, t - .05)), d = sub(o.root, w.root), amp = act === 'blow' ? .8 : 1 - clamp((t - .5) / .35, 0, 1);
      o.sway = [clamp(.1 + d[0] * .16 - (o.tor[1] - w.tor[1]) * .5, -.4, 1), clamp((o.tor[0] - w.tor[0]) * .7 - d[1] * .08, -.7, .7)]; o.wave = [2 * t, amp];
      o.lie = act === 'fall' ? clamp((t - .35) / .3, 0, 1) : 0;
    } else if (act === 'walk') { o = march(t); o.sway = [.42 + .13 * sin(TAU * 2 * t - .8), .17 * sin(TAU * t - 1)]; o.wave = [2 * t, 1]; }
    else { o = act === 'heal' ? heal(t) : idle(t); o.sway = act === 'heal' ? [.16 + .06 * sin(TAU * t - .9), .1 * sin(TAU * t - .4)] : [.08 + .04 * sin(TAU * t - .8), .06 * sin(TAU * t - 1.1)]; o.wave = [act === 'heal' ? t : t * 2, .5]; }
    o.lie = o.lie || 0; o.curl = o.curl ?? .45; return o;
  }

  // ---------- skeleton
  const HIP = 10.2, THIGH = 5.1, SHIN = 4.8, ARM = 4.9, FORE = 5.1;
  function solve(o) {
    const S = {}, free = clamp(o.free || 0, 0, 1), grip = clamp(o.grip || 0, 0, 1) * (1 - free);
    S.pR = euler(...o.pel); S.p = [o.root[0], o.root[1], HIP + o.root[2]]; S.cR = euler(...o.tor); S.c = add(S.p, mul(S.pR, [0, 0, 1.2]));
    S.hR = euler(o.hd[0], o.hd[1] - .36 * (1 - o.lie), o.hd[2]); S.n = add(S.c, mul(S.cR, [.5, 0, 8.3]));
    S.legs = [[o.fr, 1], [o.fl, -1]].map(([f, y]) => {
      const hip = add(S.p, mul(S.pR, [0, 2.7 * y, -.5])), yaw = .24 * y, R = euler(yaw, f[3]), px = f[3] > 0 ? 2.6 : -1.3, piv = [f[0] + px * cos(yaw), f[1] + px * sin(yaw), f[2]];
      const [knee, ankle] = reach(hip, add(piv, mul(R, [-px, 0, 2.3])), THIGH, SHIN, add(axis(S.pR, 0), [0, .3 * y, 0])); knee[2] = Math.max(1.8, knee[2]); return { hip, knee, ankle, R, y };
    });
    // Walking keeps the cane in the world so that its foot can stay planted
    const turn = o.world ? 0 : o.tor[0] * (1 - free), Rz = euler(turn), place = q => o.world ? q : add(o.root.map(k => k * (1 - free)), mul(Rz, q));
    const arm = (y, to) => { const sh = add(S.c, mul(S.cR, [0, 5.2 * y, 6.5])), [elbow, hand] = reach(sh, to, ARM, FORE, add(mul(S.cR, [-.6, .7 * y, -.4]), [0, 0, -.3])); elbow[2] = Math.max(1.6, elbow[2]); return { sh, elbow, hand, y }; };
    let h = norm(mul(Rz, o.h)), right = arm(1, place(o.r)), to = place(o.l), left;
    if (free) h = norm(mix(h, o.ah, free));
    for (let i = 0; i < 6; i++) { // if the left hand cannot reach the cane, the right brings it closer
      const goal = mix(to, add(right.hand, h, 4.6), grip); left = arm(-1, goal); const miss = sub(left.hand, goal); if (!grip || len(miss) < .1) break; right = arm(1, add(right.hand, miss, grip));
    }
    let p = free ? mix(right.hand, o.ap, free) : right.hand, g = o.g + (12.1 - o.g) * free; const foot = add(p, h, -g); if (foot[2] < 0) p = add(p, [0, 0, 1], -foot[2] * free); if (!free && foot[2] < 0) g = Math.min(g, p[2] / Math.max(.2, h[2]));
    const v = Math.abs(h[0]) > .96 ? [0, 0, 1] : norm(cross(cross(h, [1, 0, 0]), h)); left.grip = grip; right.grip = 1 - free;
    S.arms = [right, left]; S.cane = { p: add(p, h, -g), h, g, R: cols(v, cross(h, v), h) }; return S;
  }
  const orbAt = S => add(S.cane.p, S.cane.h, ORB);
  const muzzle = n => orbAt(solve(pose('blow', .5, n)));

  // ---------- palette
  const C = { felt: '#7e5a40', felt2: '#573c2a', cord: '#b9935a', fur: '#83694f', fur2: '#665040', wool: '#7f5e42', wool2: '#684b35', tweed: '#b79a4c', tweed2: '#9a813d', coat: '#94794f', shirt: '#a88d64', trews: '#5f4f3c', boot: '#6b4527', boot2: '#4a2f1b', sole: '#241914', lace: '#c2a878',
    skin: '#e2ad85', skin2: '#ca9169', hair: '#4d3c30', beard: '#857c73', grey: '#bdb5aa', reed: '#bb8f50', reed2: '#94692f', rim: '#d0a869', willow: '#765436', willow2: '#8d6a44', vine: '#8fae3f', leaf: '#6f9440', straw: '#d9bd6e', herb: '#7f9b4b', bloom: '#9a86c9' };
  const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), blend = (a, b, t) => '#' + mix(hex(a), hex(b), clamp(t, 0, 1)).map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
  const light = (o, k = 1) => blend('#4a4128', blend(k > 1 ? '#f8ffd0' : '#cdee62', k > 1 ? '#fff0b8' : '#ff9a34', o.hot), Math.min(1, o.glow));
  const chain = (m, pts, r0, r1, c, tx) => pts.slice(1).forEach((q, i) => m.limb(...pts[i], ...q, r0 + (r1 - r0) * i / (pts.length - 1), r0 + (r1 - r0) * (i + 1) / (pts.length - 1), c, tx));

  // A grid of points drawn as one softly shaded sheet
  function sheet(m, G, c, trim) {
    const R = G.length - 1, N = G[0].length - 1, at = (i, j) => G[clamp(i, 0, R)][clamp(j, 0, N)], nn = (i, j) => norm(cross(sub(at(i, j + 1), at(i, j - 1)), sub(at(i + 1, j), at(i - 1, j)))), tn = (i, j) => (j & 1 ? 1.12 : .86) - .04 * i;
    const soft = (...k) => Object.assign(m.p[m.p.length - 1], { sn: k.map(q => nn(...q)), tone: k.map(q => tn(...q)) });
    for (let i = 0; i < R; i++) for (let j = 0; j <= N; j++) {
      const a = at(i, j), d = at(i + 1, j); m.frame(); m.cyl(...a, ...d, .36, .36, c); soft([i, j], [i, j], [i + 1, j], [i + 1, j]); if (j === N) continue;
      const b = at(i, j + 1), e = at(i + 1, j + 1), l = mix(a, d, .5), r = mix(b, e, .5), t = mix(a, b, .5), u = mix(d, e, .5), dn = norm(sub(u, t)), ac = sub(r, l), y = norm(add(ac, dn, -dot(ac, dn))), x = cross(dn, y), hw = len(ac) / 2, hh = len(sub(u, t)) / 2;
      m.frame(cols(x, y, dn.map(q => -q)), mix(t, u, .5)); m.box(0, 0, 0, .34, hw + .1, hh + .15, c, 'n'); Object.assign(soft([i, j], [i, j + 1], [i + 1, j], [i + 1, j + 1]), { hw, hh });
      if (i === R - 1) { m.frame(); m.limb(...mix(a, d, .86), ...mix(b, e, .86), .5, .5, trim); }
    }
    m.frame();
  }

  function legs(m, S) {
    for (const L of S.legs) {
      const dn = norm(sub(L.ankle, L.knee)), fwd = norm(add(sub(L.knee, mix(L.hip, L.ankle, .5)), axis(L.R, 0), .5)), sd = norm(cross(dn, fwd)), fr = cross(sd, dn);
      m.frame(); m.limb(...L.hip, ...L.knee, 3, 2.6, C.trews, 'n'); m.el(...add(L.knee, dn, .4), 2.75, 2.75, 2.2, C.trews, 'n');
      m.frame(cols(fr, sd, dn.map(k => -k)), L.knee); m.box(2.2, 0, 0, .6, 1.2, 1.1, C.coat, 'n');
      // Tall laced boots with a turned-down cuff
      m.cyl(0, 0, -SHIN, 0, 0, -1.2, 1.95, 2.3, C.boot, 'n'); m.cyl(0, 0, -2, 0, 0, -.9, 2.75, 2.95, C.boot2, 'n');
      for (let i = 0; i < 3; i++) for (const k of [-1, 1]) m.limb(2 - .1 * i, -.8 * k, -2.5 - i * .75, 2 - .1 * i, .8 * k, -3.05 - i * .75, .2, .2, C.lace);
      m.frame(L.R, L.ankle); m.cyl(0, 0, -1.2, 0, 0, .5, 2.1, 1.95, C.boot, 'n'); m.el(.5, 0, -.9, 2.7, 2.05, 1.6, C.boot, 'n'); m.el(2.5, 0, -1.05, 2.4, 2, 1.35, C.boot); m.box(1.4, 0, -2.05, 3.4, 1.8, .3, C.sole);
    }
  }

  function basket(m, x, y, z, r, h) { m.post(x, y, z, h, r * .8, r, C.reed, 'r'); m.post(x, y, z + h - .3, .7, r * 1.12, r * 1.12, C.rim, 't'); m.post(x, y, z + h + .3, .12, r * .9, r * .9, '#33231a'); }
  function hips(m, o, S) {
    m.frame(S.pR, S.p); const [b, s] = o.sway;
    m.cyl(-.2, 0, -4.6, 0, 0, .8, 5.5, 4.9, C.coat, 'n'); m.el(.2, 0, .8, 5, 5.2, 2.4, C.coat, 'n');
    for (const [z, r] of [[.5, 5.25], [1.5, 5.2]]) m.post(.1, 0, z, 1, r, r, C.cord, 't');
    // Coat fronts ride over the thighs
    for (const L of S.legs) { const top = add(S.p, mul(S.pR, [3.3, 2.5 * L.y, .3])), d = norm(add(norm(sub(L.knee, L.hip)).map(k => k * .5), mul(S.pR, [.1, .06 * L.y, -.7]))), y = norm(cross(d, axis(S.pR, 0))), x = cross(y, d); m.frame(cols(x, y, d.map(k => -k)), top); m.box(1, 0, -2.2, .55, 2.2, 2.3, C.coat, 'n'); m.box(1.08, 0, -4.3, .55, 2.25, .3, C.felt2); }
    m.frame(S.pR, S.p); m.el(5.2, .3, 1.5, .9, 1.2, 1, C.cord, 't');
    const hang = (x, y, l) => [x - b * l * .3, y + s * l * .4, .9 - l];
    for (const [y, l] of [[-.4, 4.4], [.9, 3.6]]) { m.cyl(...hang(5.6, y, 0), ...hang(5.9, y, l - .9), .28, .28, C.cord); m.cyl(...hang(5.9, y, l - 1), ...hang(5.9, y, l), .35, .62, C.straw, 'y'); }
    // Willow doll, two spools of thread, and craft baskets on either hip
    const D = l => hang(5.4, 3, l); m.cyl(...D(0), ...D(1), .18, .18, C.cord); m.el(...D(1.5), .75, .75, .8, C.straw, 'y'); m.cyl(...D(2.1), ...D(3.6), .55, .75, C.straw, 'y'); const a = D(2.7); m.cyl(a[0], a[1] - 1.4, a[2], a[0], a[1] + 1.4, a[2], .34, .34, C.reed2); for (const y of [-.5, .5]) m.cyl(...D(3.4), D(4.9)[0], D(4.9)[1] + y, D(4.9)[2], .4, .34, C.straw);
    for (const [y, l, c] of [[-2.7, 2.6, 'T'], [-3.8, 1.7, C.tweed]]) { const p = hang(4.8, y, l); m.cyl(4.4, y, .9, ...p, .16, .16, C.cord); m.post(p[0], p[1], p[2] - 1.5, 1.5, .62, .62, c); for (const z of [0, -1.7]) m.post(p[0], p[1], p[2] + z, .28, .85, .85, C.willow2); }
    basket(m, 1.4, 6.2, -3.4, 2.3, 3); for (const [x, y, c] of [[.6, 6.8, C.straw], [2.2, 6.9, C.wool], [1.5, 5.3, C.beard]]) m.el(x, y, .1, 1.15, 1.15, 1, c, 't');
    basket(m, .6, -6.4, -3.6, 1.9, 3.4); for (let i = 0; i < 6; i++) m.cyl(.6 + .8 * cos(i * 1.3), -6.4 + .8 * sin(i * 1.3), -.6, .6 + 1.9 * cos(i * 1.3) - b, -6.6 + 1.7 * sin(i * 1.3), 2.4 + wob(i), .24, .16, i & 1 ? C.herb : C.straw);
  }

  function torso(m, o, S) {
    m.frame(S.cR, S.c);
    m.el(.5, 0, 2, 5, 5.4, 4.2, C.tweed, 'w'); m.el(.2, 0, 5.2, 4.4, 5.3, 3.8, C.tweed2, 'w');
    // Laced panel in the owner's colour, and horn buttons
    for (const [x, z, p] of [[5, 1.3, .06], [4.85, 3.6, -.16], [4.2, 5.8, -.42]]) m.box(x, 0, z, .5, 1.3, 1.35, 'T', 'n', p);
    for (let i = 0; i < 4; i++) { const z = .8 + i * 1.45, x = 5.75 - .07 * i * i - (i === 3 ? .35 : 0); for (const k of [-1, 1]) m.limb(x, -.9 * k, z, x - .08, .9 * k, z + 1.1, .17, .17, C.lace); }
    for (const y of [-1, 1]) for (let i = 0; i < 3; i++) m.el(5 - i * .22, 2.4 * y, 1 + i * 1.9, .4, .42, .42, C.felt2);
    m.cyl(0, 0, 6.8, .4, 0, 9, 3.6, 2.4, C.shirt, 'n'); m.el(2.9, 0, 7.5, .9, 1, 1, C.felt2, 'n');
    // Fur-edged mantle, folded collar and the corded toggle that closes it
    for (const y of [1, -1]) {
      chain(m, [[-3.7, 0, 8], [-3, 3 * y, 8.2], [-.6, 5.3 * y, 7.9], [2.3, 4.8 * y, 6.8], [3.9, 3 * y, 6]], 1.7, 1.35, C.fur, 'f'); chain(m, [[-4.6, 0, 6.4], [-3.4, 4.2 * y, 6.6], [-.4, 6.5 * y, 6.3]], 1.5, 1.4, C.fur2, 'f');
      m.box(1.7, 2.2 * y, 8.6, 1.7, 1.3, .4, C.wool, 'n', -.5, .5 * y); chain(m, [[4.7, 3 * y, 6.3], [5.3, 1.4 * y, 5.9], [5.3, 0, 6]], .34, .34, C.cord, 't'); m.el(5.1, 2.9 * y, 6.2, .5, .5, .6, C.willow2);
    }
  }
  function cloak(m, o, S) {
    const [turn, amp] = o.wave, [b, s] = o.sway, up = 1 - o.lie, G = [];
    for (let i = 0; i <= 5; i++) {
      const g = i / 5, row = [];
      for (let j = 0; j <= 8; j++) {
        const a = PI * (.42 + 1.16 * j / 8), rp = amp * .5 * g * sin(TAU * turn - g * 2.2 + j * 1.2), pl = (j & 1 ? .6 : -.1) * g + rp, rx = 5 + 1.6 * g + pl, ry = 6.1 + 1.5 * g + pl;
        const q = [rx * cos(a) - .3, ry * sin(a), 7.4 - 12.6 * g]; let v = add(S.c, mul(S.cR, q));
        // The hem hangs straight down however far he leans, then streams behind him
        if (up) { const w = add(add(S.c, mul(euler(o.tor[0]), [q[0] - b * 5 * g * g, q[1] + s * 4 * g * g, q[2]])), sub(mul(S.cR, [0, 0, 7.4]), [0, 0, 7.4])); v = mix(v, w, up * Math.min(1, g * 1.6)); }
        v[2] = Math.max(.5 + .2 * (j & 1), v[2]); row.push(v);
      }
      G.push(row);
    }
    sheet(m, G, C.wool, 'T');
  }
  // Harvest basket: reeds, wheat, squash and marsh flowers
  function pack(m, o, S) {
    let up = mul(S.cR, norm([-.16, 0, 1])), fw = axis(S.cR, 0), p = add(S.c, mul(S.cR, [-6.8, -1, 1.6])); const k = clamp(o.kf || 0, 0, 1);
    if (k) { up = norm(mix(up, o.ku, k)); p = mix(p, add(o.kp, up, -3), k); } fw = norm(add(fw, up, -dot(fw, up))); m.frame(cols(fw, cross(up, fw), up), p);
    basket(m, 0, 0, 0, 3.3, 6.2); m.post(0, 0, 2.6, .6, 3.15, 3.2, C.reed2, 't');
    for (const [x, y, c] of [[.9, 1.2, '#d8b448'], [-1, .3, '#c08a3c'], [.8, -1.2, '#a9b45a']]) m.el(x, y, 6.9, 1.3, 1.3, 1.1, c, 'n');
    const [b, s] = o.sway; for (let i = 0; i < 13; i++) { const a = i * 2.4, r = 1.1 + 1.2 * wob(i), l = 3 + 2.6 * wob(i + 20), q = [r * cos(a), r * sin(a), 6.3], e = [r * 1.75 * cos(a) - b * 1.2, r * 1.75 * sin(a) + s, 6.6 + l]; m.cyl(...q, ...e, .2, .14, i % 3 ? C.herb : C.reed2); if (i % 3 === 0) m.cyl(...add(e, [0, 0, -.8]), ...add(e, [.1, 0, 1.3]), .5, .15, C.straw, 'y'); else if (i % 3 === 1) m.el(...e, .5, .5, .6, C.bloom); else m.el(...mix(q, e, .8), .75, .45, .35, C.leaf); }
    if (!k) for (const y of [2.6, -3.4]) m.limb(3, y, 5.2, 5.6, y, 7.2, .4, .4, C.boot2);
  }

  function head(m, o, S) {
    m.frame(S.hR, S.n); m.cyl(-.2, 0, -1.4, .1, 0, 1.6, 2.2, 2.1, C.skin2);
    m.el(.4, 0, 3.3, 3.15, 2.95, 3.1, C.skin); m.limb(3.3, 0, 3.4, 4, 0, 2.5, .5, .72, C.skin2);
    for (const y of [1, -1]) {
      m.el(2.6, 1.4 * y, 2.6, 1.05, 1, .8, C.skin); m.el(3.15, 1.15 * y, 3.5, .36, .5, .32, '#e8dcc6'); m.el(3.4, 1.12 * y, 3.48, .22, .26, .28, '#1f1713'); m.limb(3.6, .5 * y, 4.15, 2.8, 2 * y, 4.25, .42, .34, C.hair, 'n');
      m.limb(3.8, .3 * y, 1.7, 3, 1.9 * y, 1, .55, .42, C.beard, 'n'); m.limb(1.2, 2.7 * y, 2.6, 2.2, 1.9 * y, .6, .75, 1, C.beard, 'n'); m.el(.2, 2.95 * y, 2.9, .6, .4, .85, C.skin2);
      chain(m, [[-.2, 2.7 * y, 4.4], [-.5, 3.3 * y, 2.2], [0, 3 * y, .4], [-.4, 3.5 * y, -1.1]], 1, .55, C.hair, 'f'); chain(m, [[-1.8, 1.7 * y, 4], [-2.8, 2 * y, 1.6], [-2.7, 2.3 * y, -.9]], 1.4, .7, C.hair, 'f');
    }
    m.el(2.2, 0, .3, 2, 2, 1.4, C.beard, 'n'); m.el(3, 0, .1, 1.1, 1.05, 1.35, C.grey, 'n'); m.limb(3.95, -.45, 1.15, 3.95, .45, 1.15, .17, .17, '#6b3a2c'); m.el(-.5, 0, 4.2, 3.1, 2.9, 2.6, C.hair, 'f'); m.limb(-2, 0, 3.4, -2.8, 0, -.6, 1.9, 1.4, C.hair, 'f');
    // High-crowned felt hat, a corded band with a sprig of marsh herb
    let up = mul(S.hR, norm([-.2, .02, 1])), fw = axis(S.hR, 0), p = add(S.n, mul(S.hR, [-.5, 0, 5.5])); const off = clamp(o.off || 0, 0, 1);
    if (off) { up = norm(mix(up, o.hu, off)); fw = mix(fw, [.8, .5, .1], off); p = mix(p, o.hp, off); } fw = norm(add(fw, up, -dot(fw, up))); m.frame(cols(fw, cross(up, fw), up), p);
    m.cyl(0, 0, -.35, 0, 0, .25, 4.95, 4.6, C.felt, 'n'); for (let i = 0; i < 16; i++) { const a = i * TAU / 16, e = (i + 1) * TAU / 16, z = q => -.1 - .55 * cos(q) * cos(q) + .5 * sin(q) * sin(q); m.limb(4.85 * cos(a), 4.85 * sin(a), z(a), 4.85 * cos(e), 4.85 * sin(e), z(e), .42, .42, C.felt2); }
    m.cyl(0, 0, .1, -.1, 0, 4.6, 3.35, 2.75, C.felt, 'n'); m.el(-.1, 0, 4.6, 2.75, 2.75, .75, C.felt, 'n'); m.el(-.1, 0, 5.2, 1.5, .8, .35, C.felt2, 'n');
    m.post(0, 0, .3, 1.1, 3.5, 3.42, 'T'); m.post(0, 0, 1.3, .5, 3.52, 3.5, C.cord, 't');
    for (const [x, y, z] of [[-1.6, 5, 4.4], [-2.9, 4.4, 3], [-.4, 5.2, 3.2]]) { m.cyl(-.6, 3.2, .8, x, y, z, .2, .14, C.herb); for (const f of [.55, .8, 1]) { const q = mix([-.6, 3.2, .8], [x, y, z], f); m.el(q[0], q[1], q[2], .75, .32, .5, C.leaf); } }
  }

  function arms(m, o, S) {
    for (const A of S.arms) {
      const f = norm(sub(A.hand, A.elbow)), al = t => mix(A.elbow, A.hand, t), g = A.grip || 0; m.frame();
      m.limb(...A.sh, ...A.elbow, 2.3, 2, C.shirt, 'n'); m.cyl(...A.elbow, ...al(.78), 2, 1.75, C.shirt, 'n'); m.cyl(...al(.6), ...al(.86), 2.15, 2.05, C.wool2, 'n'); m.cyl(...al(.7), ...A.hand, 1.1, 1.1, C.skin2);
      if (g > .5) { const { R } = S.cane, d = [dot(f, axis(R, 0)), dot(f, axis(R, 1))], a0 = Math.atan2(d[1], d[0]); m.frame(R, A.hand); m.el(-.7 * cos(a0), -.7 * sin(a0), 0, 1.45, 1.45, 1.5, C.skin); for (let i = 0; i < 4; i++) { const z = (i - 1.5) * .74, P = q => [1.25 * cos(a0 + q), 1.25 * sin(a0 + q), z]; m.limb(...P(-1.4), ...P(-.2), .46, .46, C.skin); m.limb(...P(-.2), ...P(1), .46, .4, C.skin2); } }
      else { // open palm, turned up when he is weaving
        const up = norm(add([0, 0, 1], f, -f[2])), sd = cross(up, f), w = o.weave, d = norm(add(f, up, .9 * w)), n = norm(cross(sd, d)); m.frame(cols(d, sd, n), A.hand); m.el(.5, 0, 0, 1.45, 1.3, .8, C.skin);
        for (let i = 0; i < 4; i++) { const y = (i - 1.5) * .72, c = o.curl * (1 + .5 * sin(TAU * o.wave[0] + i * 1.1)), a = [1.5, y, .1], b = [1.5 + 1.25 * cos(c), y * 1.15, .1 + 1.25 * sin(c)], e = add(b, [1.1 * cos(c * 2.2), y * .05, 1.1 * sin(c * 2.2)]); m.limb(...a, ...b, .44, .4, C.skin); m.limb(...b, ...e, .4, .32, C.skin2); }
        m.limb(.3, 1.1 * A.y, .3, 1.4, 1.9 * A.y, .8, .48, .38, C.skin);
      }
    }
  }

  function cane(m, o, S) {
    const { p, h, g, R } = S.cane, [b, s] = o.sway, live = o.glow > .05, L = light(o), W = light(o, 2), tx = live ? 'g' : ''; m.frame(R, p);
    // A crooked living stem, thickening upward, with a second shoot wound round it
    const stem = z => [.32 * sin(z * .55) * Math.min(1, z / 5), .28 * sin(z * .42 + 1) * Math.min(1, z / 5), z], pts = Array.from({ length: 11 }, (_, i) => stem(i * 2)); chain(m, pts, .62, 1.05, C.willow, 'n');
    const vine = z => { const a = z * .85, r = .85 + z * .022, q = stem(z); return [q[0] + r * cos(a), q[1] + r * sin(a), z]; }; for (let z = 5; z < 20.4; z += .9) m.limb(...vine(z), ...vine(z + .9), .34, .34, z > 12 && live ? blend(C.vine, L, .45) : C.vine);
    for (const [z, a] of [[8, 1], [13, 3.4], [17, 5], [18.6, 2]]) { const q = stem(z); m.cyl(...q, q[0] + 2 * cos(a), q[1] + 2 * sin(a), z + .9, .16, .1, C.leaf); m.el(q[0] + 2.2 * cos(a), q[1] + 2.2 * sin(a), z + 1, .7, .7, .3, C.leaf); }
    // The woven cage and the light inside it
    m.el(0, 0, ORB, 2.45, 2.45, 2.6, L, tx); m.el(0, 0, ORB + .1, 2.52, 1.3, 1.5, W, tx);
    const ring = (n, f) => { for (let i = 0; i < n; i++) m.limb(...f(i * TAU / n), ...f((i + 1) * TAU / n), .27, .27, i & 1 ? C.willow2 : C.reed); };
    for (let k = 0; k < 4; k++) ring(12, a => { const x = 2.95 * cos(a), z = 3.15 * sin(a), y = .5 * sin(2 * a), t = k * PI / 4; return [x * cos(t) - y * sin(t), x * sin(t) + y * cos(t), ORB + z]; }); ring(12, a => [2.95 * cos(a), 2.95 * sin(a), ORB + .35 * sin(3 * a)]);
    for (const a of [0, 2.1, 4.2]) m.limb(.7 * cos(a), .7 * sin(a), 20, 2.2 * cos(a + .5), 2.2 * sin(a + .5), 22.6, .7, .45, C.willow, 'n');
    chain(m, [[0, .4, 27.4], [.2, 1.8, 28.8], [.2, 2, 30.6], [.1, .9, 31.8]], .62, .15, C.willow, 'n'); chain(m, [[0, -.4, 27.4], [-.2, -1.4, 28.6], [-.2, -1.2, 29.8]], .55, .14, C.willow2, 'n');
    m.frame(); const k = add(p, h, 20.4), back = [-axis(S.cR, 0)[0], -axis(S.cR, 0)[1], 0];
    for (const [l, c, q] of [[4.8, 'T', .5], [3.6, 'T', -.4]]) { let a = k; for (let i = 1; i <= 4; i++) { const e = add(a, norm([back[0] * b * 1.4 + .16 * q, back[1] * b * 1.4 + s + .14 * sin(TAU * o.wave[0] - i), -1]), l / 4); e[2] = Math.max(.4, e[2]); m.limb(...a, ...e, .45, .4, c); a = e; } }
    // Strands plaited between the cage and his open hand
    if (o.weave > .15 && live) {
      const A = orbAt(S), H = add(S.arms[1].hand, [1.2, 0, 1.6]), n = 12; for (let q = 0; q < 2; q++) { let last = null; for (let i = 0; i <= n; i++) { const u = i / n, e = sin(PI * u), w = TAU * (u * 1.5 - o.wave[0]) + q * PI, v = add(mix(A, H, u), [2.2 * e + .55 * e * cos(w), .3 * e, -2.4 * e + .75 * e * sin(w)]); if (last) m.limb(...last, ...v, .2 * o.weave, .2 * o.weave, q ? W : L, 'g'); last = v; } }
      for (let i = 0, a = H; i < 6; i++) { const w = i * 1.15 - TAU * o.wave[0], e = add(H, [1.1 * cos(w) * (1 - i / 8), 1.1 * sin(w) * (1 - i / 8), .75 * (i + 1)]); m.limb(...a, ...e, .22 - .02 * i, .2 - .02 * i, L, 'g'); a = e; }
    }
    if (o.hot > .5 && o.glow > 1.05) for (let i = 0; i < 9; i++) { const a = i * 2.4 + o.wave[0] * 5, z = 1 - 2 * (i + .5) / 9, r = Math.sqrt(1 - z * z), d = [r * cos(a), r * sin(a), z], O = orbAt(S); m.cyl(...add(O, d, 2.9), ...add(O, d, 2.9 + 2 * (o.glow - 1)), .42, .04, '#ffd98a', 'g'); }
  }

  M.weaver = (m, p) => { const o = pose(p.act || 'idle', p.t, p.n), S = solve(o); legs(m, S); hips(m, o, S); torso(m, o, S); cloak(m, o, S); pack(m, o, S); arms(m, o, S); head(m, o, S); cane(m, o, S); m.frame(); };
  return { FRAMES, FALLS, FALL_T, IDLE_T, HEAL_T, STRIDE, COMBO, COMBO_B, CAST, MOVES, pose, solve, orbAt, muzzle };
})();
