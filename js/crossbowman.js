// The Concord Crossbowman: frayed straw hat with wheat ears and ribbons, split-reed cuirass and layered
// shoulder plates over torn linen, rope belt hung with charms, bolt quiver, bound shins and a heavy
// wicker-bound crossbow. He shoots, spans the bow and lays a fresh bolt every time.
// x = forward, y = right (trigger) side, z = up.
const Crossbowman = (() => {
  const { add, sub, dot, len, norm, cross, mix, clamp, mul, cols, axis, euler, reach, track, copy, bump, plateXZ } = Swordsman.kit;
  const { sin, cos, PI } = Math, TAU = PI * 2;

  // Reloading takes most of the cooldown, so only `pre` of the k frames come before the shot
  const FRAMES = { i: 32, w: 16, k: 32, pre: 9, d: 20 };
  const COMBO = [0, 1], COMBO_B = [0, 1], COMBO_A = [2];

  // ---------- poses
  // root: pelvis offset; pel/tor/hd: [yaw, pitch, roll]; fr/fl: feet [x, y, z, toe-down pitch]
  // b: trigger grip of the crossbow, h: where it points, v: its upper side (all relative to the pelvis offset, not the chest)
  // gr/gl: hands on the stock (0 lets go and uses r/l), sr/sl: hands on the string
  const REST = {
    root: [0, 0, -.55], pel: [.22, .02, 0], tor: [.4, .07, 0], hd: [-.06, -.02, 0],
    fr: [-3.2, 4.3, 0, 0], fl: [3.2, -3.9, 0, 0],
    b: [4.3, 3.4, 15.8], h: [.74, -.56, -.36], v: [.2, -.12, .96],
    r: [3, 7.5, 13], l: [4, -7, 14], gr: 1, gl: 1, sr: 0, sl: 0, hem: [.1, 0],
  };

  // Stirrup on the ground, both hands on the string, legs and back do the lifting
  const SPAN = [
    [.555, { root: [-1.3, .1, -.9], pel: [.36, -.02, 0], tor: [.62, -.1, .02], hd: [-.02, .02, .08], b: [3.6, 3.8, 23.4], h: [.98, -.05, .16], v: [-.16, 0, .98], hem: [-.1, .05] }],
    [.605, { root: [-.4, .2, -1.2], pel: [.2, .1, 0], tor: [.36, .22, 0], hd: [0, .3, 0], fr: [.6, 3.4, 1.8, 0], b: [6, 2.4, 17.2], h: [.72, -.1, -.68], v: [.55, 0, .8], gl: .8, hem: [.2, 0] }],
    [.655, { root: [-1.4, 0, -4.1], pel: [0, .42, 0], tor: [0, 1.04, 0], hd: [0, .8, 0], fr: [6.6, 1.2, .5, 0], fl: [-1.6, -4.2, 0, .3], b: [6.3, .3, 16.3], h: [.16, 0, -.98], v: [-.98, 0, -.16], gr: 0, gl: 0, sr: 1, sl: 1, hem: [.3, 0] }],
    [.69, { root: [-1.4, 0, -4.1], pel: [0, .42, 0], tor: [0, 1.04, 0], hd: [0, .8, 0], fr: [6.6, 1.2, .5, 0], fl: [-1.6, -4.2, 0, .3], b: [6.4, .3, 16.2], h: [.16, 0, -.98], v: [-.98, 0, -.16], gr: 0, gl: 0, sr: 1, sl: 1, hem: [.3, 0] }],
    [.755, { root: [-2, 0, -2.4], pel: [0, .2, 0], tor: [0, .5, 0], hd: [0, .5, 0], fr: [6.6, 1.2, .5, 0], fl: [-1.8, -4.2, 0, .3], b: [6.8, .3, 14.9], h: [.16, 0, -.98], v: [-.98, 0, -.16], gr: 0, gl: 0, sr: 1, sl: 1, hem: [.1, 0] }],
    [.82, { root: [-.8, 0, -.7], pel: [.12, .06, 0], tor: [.3, .14, .04], hd: [.1, .3, .02], fr: [2, 3.4, 1.7, 0], fl: [.6, -4, 0, 0], b: [5, 2.2, 15.4], h: [.84, -.4, -.3], v: [.28, 0, .96], gr: .25, r: [-1.5, 8, 16.4], hem: [.12, 0] }],
  ];
  // Reach back to the quiver, draw a bolt and thumb it into the groove
  const NOCK = [
    [.87, { root: [-.3, .3, -.7], pel: [.3, .04, 0], tor: [.62, .08, .12], hd: [.5, .26, .08], fr: [-2.6, 4.2, 0, 0], fl: [2.8, -4, 0, 0], b: [4.7, 2.8, 15.4], h: [.86, -.44, -.22], gr: 0, r: [-3.9, 7.6, 17.4] }],
    [.94, { root: [0, 0, -.6], tor: [.32, .16, 0], hd: [-.06, .42, 0], b: [4.8, 3, 15.4], h: [.84, -.46, -.26], gr: 0, r: [6.6, 2.2, 17.3] }],
    [1, {}],
  ];
  const AIM = { b: [5, 3.5, 23.7], h: [1, -.03, 0], v: [0, .04, 1], tor: [.72, .06, .02], hd: [.04, .1, .2] };
  const MOVES = [
    { name: 'shouldered shot', keys: [[0, {}],
      [.2, { root: [-.2, .2, -.9], pel: [.34, .02, 0], tor: [.62, .02, .02], hd: [-.02, .04, .08], fl: [4.4, -4, 1, -.15], b: [4.6, 3.8, 20.6], h: [.94, -.24, .05], v: [0, 0, 1] }],
      [.36, { ...AIM, root: [.7, 0, -1], pel: [.4, .04, 0], fl: [5.4, -4, 0, 0], fr: [-3.8, 4.4, 0, .1] }],
      [.5, { ...AIM, root: [.9, 0, -1.1], pel: [.4, .05, 0], fl: [5.4, -4, 0, 0], fr: [-3.8, 4.4, 0, .12] }], ...SPAN, ...NOCK] },
    // The wide, low combat stance of the concept sheet; the string is drawn by hand with the butt braced on the hip
    { name: 'braced shot', hand: true, keys: [[0, {}],
      [.2, { root: [.3, .1, -1.9], pel: [.42, .04, 0], tor: [.66, .1, 0], hd: [0, .06, .08], fl: [6, -4.6, 1.3, -.2], fr: [-4.4, 4.8, 0, .1], b: [4.6, 3.8, 20.6], h: [.95, -.2, .06], v: [0, 0, 1] }],
      [.36, { ...AIM, root: [1.2, 0, -2.9], pel: [.46, .08, 0], tor: [.76, .14, .02], fl: [7.6, -4.9, 0, 0], fr: [-5.4, 5.2, 0, .3], b: [5.6, 3.5, 23.4] }],
      [.5, { ...AIM, root: [1.4, 0, -3], pel: [.46, .08, 0], tor: [.76, .14, .02], fl: [7.6, -4.9, 0, 0], fr: [-5.4, 5.2, 0, .32], b: [5.6, 3.5, 23.4] }],
      [.555, { root: [-.2, .1, -2.6], pel: [.42, 0, 0], tor: [.66, -.06, .02], hd: [0, .02, .06], fl: [7.6, -4.9, 0, 0], fr: [-5.4, 5.2, 0, .2], b: [4.2, 3.7, 23.2], h: [.98, -.05, .18], v: [-.18, 0, .98], hem: [-.1, .05] }],
      [.625, { root: [0, .2, -2.2], pel: [.36, .06, 0], tor: [.3, .34, 0], hd: [0, .36, .04], fl: [7.4, -4.8, 0, 0], fr: [-5, 5, 0, .15], b: [3.4, 3.4, 16.4], h: [.92, -.28, -.26], v: [.26, 0, .96], gr: .2, sr: .8, hem: [.15, 0] }],
      [.665, { root: [.2, .1, -2.3], pel: [.3, .08, 0], tor: [.16, .42, -.02], hd: [0, .4, .04], fl: [7.4, -4.8, 0, 0], fr: [-5, 5, 0, .15], b: [3.1, 3.4, 16.2], h: [.92, -.28, -.26], v: [.26, 0, .96], gr: 0, sr: 1, hem: [.18, 0] }],
      [.755, { root: [-.9, .3, -2], pel: [.44, 0, 0], tor: [.74, .02, .06], hd: [-.02, .3, .04], fl: [7.2, -4.8, 0, 0], fr: [-4.8, 5, 0, .1], b: [4.5, 3.4, 16.4], h: [.92, -.28, -.26], v: [.26, 0, .96], gr: 0, sr: 1, hem: [.02, .06] }],
      [.82, { root: [-.5, .3, -1.4], pel: [.36, .04, 0], tor: [.68, .08, .1], hd: [.3, .28, .06], fl: [5.4, -4.4, .8, 0], fr: [-4, 4.6, 0, 0], b: [4.8, 2.8, 15.6], h: [.86, -.42, -.26], gr: 0, r: [1.5, 8, 16.6] }], ...NOCK] },
    // Leaning back to lead a flyer
    { name: 'skyward shot', keys: [[0, {}],
      [.2, { root: [-.4, .2, -1], pel: [.34, -.04, 0], tor: [.62, -.14, .02], hd: [0, -.22, .06], fl: [3.8, -4.2, .8, -.1], b: [4.4, 3.8, 21], h: [.84, -.2, .4], v: [-.4, 0, .9] }],
      [.36, { root: [-.9, .1, -1.3], pel: [.4, -.12, 0], tor: [.74, -.3, .02], hd: [.04, -.42, .16], fl: [4.6, -4.4, 0, 0], fr: [-4.6, 4.8, 0, 0], b: [4.2, 3.6, 25], h: [.8, -.02, .6], v: [-.6, .03, .8] }],
      [.5, { root: [-.9, .1, -1.4], pel: [.4, -.12, 0], tor: [.74, -.31, .02], hd: [.04, -.43, .16], fl: [4.6, -4.4, 0, 0], fr: [-4.6, 4.8, 0, 0], b: [4.2, 3.6, 25], h: [.79, -.02, .61], v: [-.61, .03, .79] }], ...SPAN, ...NOCK] },
  ].map(q => ({ ...q, at: track(REST, q.keys) }));

  // The mechanism: how far the string is drawn (0..1), and whether the bolt lies on the stock or in the hand
  function mechanism(o, t, by) {
    const s = clamp((t - (by ? .665 : .69)) / (by ? .09 : .065), 0, 1), since = t - .5;
    o.draw = since < 0 ? 1 : s > 0 ? s : .12 * Math.exp(-since * 60) * cos(since * 260);
    o.bolt = since < 0 || t >= .945 ? 1 : 0; o.pinch = t >= .872 && t < .945 ? 1 : 0;
    return o;
  }

  // ---------- deaths: free lets go of the crossbow (ap/ah/av), off lets go of the hat (hp, hu = its up axis)
  const LOOSE = { ...REST, free: 0, ap: [4.7, 3.7, 15], ah: [.74, -.56, -.36], av: [.2, -.12, .96], off: 0, hp: [0, 0, 30], hu: [-.2, 0, 1], flat: 0 };
  const FALLS = [
    // Hit in the chest: folds over the wound, the bow drops, knees go, then he pitches onto his face and the hat rolls clear
    { thud: .7, clang: .42, drop: [12, 8], at: track(LOOSE, [[0, {}],
      [.08, { root: [-1.8, .4, -1], pel: [.1, -.12, 0], tor: [.5, -.34, .12], hd: [.1, -.42, .1], b: [4.2, 4.6, 17.4], h: [.7, -.4, .3], gl: .4, l: [3.8, -8.4, 17.6], hem: [-.2, .1] }],
      [.2, { root: [-1.7, .6, -2.7], pel: [.08, .06, .04], tor: [.3, .34, .1], hd: [.05, .56, .1], gr: 0, gl: 0, r: [4.8, 2.6, 17], l: [5, -1.6, 15.6], free: 1, ap: [8, 6, 10], ah: [.72, -.4, -.56], av: [.5, .4, .7], hem: [.3, 0] }],
      [.34, { root: [-.6, .4, -7.9], pel: [0, .08, .02], tor: [.1, .4, -.02], hd: [0, .7, 0], fr: [-6.2, 4, .4, 1.2], fl: [-5.4, -3.8, .4, 1.2], r: [4.4, 2.4, 11.6], l: [4.8, -1.8, 10.4], ap: [9.4, 8, 2.6], ah: [.8, -.56, -.2], av: [.3, .3, .9], hem: [.4, 0] }],
      [.42, { root: [-.5, .2, -7.7], tor: [0, .3, -.06], hd: [-.06, .58, -.08], ap: [9.8, 8.6, 1.4], ah: [.83, -.55, .04], av: [-.03, .04, 1], hem: [.1, 0] }],
      [.55, { root: [.1, 0, -7.9], pel: [0, .26, -.02], tor: [-.08, .54, -.1], hd: [-.1, .86, -.12], r: [6.4, 6.4, 7], l: [6, -7.4, 7], ap: [10, 8.8, 1.7], ah: [.85, -.52, .03], hp: [9, -.4, 18], hu: [.5, -.1, .86] }],
      [.7, { root: [2.8, 0, -9.9], pel: [0, 1.38, -.02], tor: [-.1, 1.55, -.08], hd: [-.35, 1.34, -.1], fr: [-7.8, 4.6, .6, 1.35], fl: [-7, -4.2, .6, 1.35], r: [13.6, 9.2, 1.5], l: [11.6, -10, 1.5], ap: [10, 8.9, 1.2], ah: [.87, -.49, 0], av: [0, 0, 1], off: 1, hp: [19.5, -3, 5.4], hu: [.86, -.2, .3], flat: 1, hem: [.3, 0] }, true],
      [.8, { root: [3, 0, -9.5], pel: [0, 1.44, 0], tor: [-.12, 1.48, -.04], hd: [-.55, 1.32, -.1], fr: [-8, 4.8, 1.4, 1.3], fl: [-7.2, -4.4, 1, 1.3], r: [14.2, 10, 1.9], l: [12, -10.6, 1.8], hp: [22.6, -5, 3.4], hu: [.5, -.42, .7], hem: [.1, 0] }],
      [.9, { root: [3.1, 0, -10.1], pel: [0, 1.53, 0], tor: [-.12, 1.58, -.04], hd: [-.75, 1.44, -.1], fr: [-8.2, 5, .5, 1.4], fl: [-7.2, -4.6, .5, 1.4], r: [14.6, 10.4, 1.3], l: [12.2, -11, 1.3], hp: [23.6, -5.8, 1.5], hu: [-.12, .1, .98], hem: [0, 0] }],
      [1, { hp: [23.6, -5.8, 1.2], hu: [.03, -.03, 1] }]], true) },
    // Knocked off his feet: the bow is flung aside, the hat sails off behind him and he lands flat on his back
    { thud: .52, clang: .63, drop: [-1, 19], at: track(LOOSE, [[0, {}],
      [.09, { root: [-2.6, .4, -1], pel: [.1, -.2, 0], tor: [.46, -.5, .14], hd: [.1, .06, 0], b: [3.6, 6, 19.6], h: [.6, .1, .7], gl: 0, l: [4.2, -10, 20], hp: [-3.4, .4, 29.6], hu: [-.4, 0, .9], ap: [2.2, 7, 19], ah: [.6, .1, .7], hem: [-.3, .1] }],
      [.22, { root: [-6.2, .4, -2.2], pel: [.1, -.36, .04], tor: [.3, -.66, .1], hd: [.1, -.2, 0], fr: [-8.8, 4.8, 0, 0], fl: [1.6, -4.4, 1.4, -.5], gr: 0, r: [-1, 12, 24], l: [2.6, -12, 22], free: 1, ap: [1.4, 13, 22], ah: [-.1, .5, .8], av: [-.8, .4, .2], off: 1, hp: [-14, 1.4, 29], hu: [-.8, .2, .4], hem: [-.3, .05] }],
      [.38, { root: [-8, .2, -7.2], pel: [.05, -.96, .04], tor: [.14, -1.12, .06], hd: [.08, -.6, 0], fr: [-3.6, 4.8, 1.2, -.7], fl: [3.4, -4.6, 4.4, -.9], r: [-8, 13.4, 18], l: [-6, -13, 17], ap: [.4, 16.4, 14], ah: [-.6, .6, .1], av: [-.2, .2, -.9], hp: [-22, 2.8, 20], hu: [-.5, .4, -.7], flat: .6, hem: [.2, 0] }],
      [.52, { root: [-6.4, 0, -9.7], pel: [0, -1.5, 0], tor: [.06, -1.55, .02], hd: [.05, -1.58, 0], fr: [2.6, 4.8, 3.6, -1.2], fl: [3.8, -4.6, 5, -1.2], r: [-17, 11.4, 2.4], l: [-14.4, -11.8, 2.4], ap: [0, 18, 5], ah: [-.5, .8, -.3], av: [.3, -.3, -.9], hp: [-27, 4.4, 8], hu: [.2, .5, -.8], flat: 1, hem: [.3, 0] }, true],
      [.63, { root: [-6, 0, -9], pel: [0, -1.42, 0], tor: [.06, -1.4, .02], hd: [.1, -1.24, .04], fr: [3.6, 5.2, 1.6, -1.2], fl: [1.4, -4.6, 1.4, -.5], r: [-17, 12.2, 3], l: [-14.4, -12.6, 2.6], ap: [-.4, 18.8, 1.6], ah: [-.42, .9, .05], av: [.05, 0, -1], hp: [-29.4, 5.2, 2], hu: [.3, .2, -.93], hem: [.1, 0] }],
      [.75, { root: [-5.8, 0, -9.9], pel: [0, -1.52, 0], tor: [.06, -1.57, .02], hd: [.32, -1.52, .1], fr: [4.4, 5.6, .4, -1.2], fl: [.8, -4.6, 0, -.05], r: [-17, 12.8, 1.4], l: [-14.4, -13, 1.4], ap: [-.6, 19, 1.7], ah: [-.4, .91, 0], av: [0, 0, -1], hp: [-30.4, 5.4, 2.6], hu: [-.2, .1, -.97], hem: [0, 0] }],
      [.89, { hd: [.6, -1.5, .16], fr: [4.8, 6.2, .2, -1.25], fl: [1, -5.4, 0, 0], hp: [-30.6, 5.4, 2.5], hu: [.04, .05, -1] }],
      [1, {}]], true) },
  ];

  // ---------- idle: two breaths a loop, a slow look along the horizon, then he hefts the bow and checks the string
  function idle(t) {
    const o = copy(REST), s = sin(TAU * t), c = cos(TAU * t), br = sin(TAU * 2 * t), late = sin(TAU * 2 * t - .85);
    const scan = bump(t, .05, .42), look = bump(t, .3, .5), check = bump(t, .54, .94);
    o.root = [.14 * br, .75 * s, -.62 + .2 * br - .18 * s * s];
    o.pel = [.22 + .04 * s, .02, -.045 * s];
    o.tor = [.4 + .04 * s - .1 * scan + .06 * check, .07 - .035 * br + .05 * check, .04 * s];
    o.hd = [-.06 - .5 * scan + .34 * look - .26 * check, -.02 + .025 * late + .36 * check, -.04 * scan + .02 * c];
    o.b = [4.3 + .2 * check, 3.4 - .2 * check, 15.8 + .36 * late + 1.5 * check - .4 * scan];
    o.h = [.74, -.56, -.36 + .3 * check + .025 * late]; o.v = [.2 - .3 * check, -.12 + .34 * check, .96];
    o.hem = [.1 + .04 * sin(TAU * t - .9), .05 * sin(TAU * t - 1.2)];
    return o;
  }

  // STRIDE is how far the planted foot travels under the body, so the boots grip the ground
  const STRIDE = 6.9;
  function march(t) {
    const o = copy(REST), c = cos(TAU * t), s = sin(TAU * t);
    const foot = (p, y) => {
      p = (p + 1) % 1;
      if (p < .5) return [STRIDE * (1 - 4 * p), y, 0, p < .11 ? -.42 * (1 - p / .11) : p > .31 ? .95 * Math.pow((p - .31) / .19, 1.45) : 0];
      const q = (p - .5) * 2, e = q * q * (3 - 2 * q);
      return [-STRIDE + 2 * STRIDE * (.34 * q + .66 * e), y, 3 * Math.pow(sin(PI * Math.min(1, q * 1.02)), .88), q < .45 ? .95 - 1.98 * q : .06 - .48 * ((q - .45) / .55)];
    };
    o.fr = foot(t, 3); o.fl = foot(t + .5, -3);
    const bob = -cos(TAU * 2 * (t - .04)), nod = sin(TAU * 2 * t - .95), lag = cos(TAU * t - .5);
    o.root = [.32 * sin(TAU * 2 * t), .7 * s, -1.05 + .68 * bob];
    o.pel = [-.24 * c, .08, -.06 * s];
    o.tor = [.3 + .15 * c, .16 + .03 * sin(TAU * 2 * t + .55), .05 * s];
    o.hd = [.02 * c, .02 - .025 * bob, 0];
    // Carried at port: both hands on the stock, swaying a beat behind the shoulders
    o.b = [4.8 - .5 * lag, 3.8 + .5 * lag, 15.8 + .42 * nod]; o.h = [.74, -.62 + .07 * lag, .16 + .05 * nod]; o.v = [-.1, .1, .98];
    o.hem = [.3 + .1 * nod, .14 * sin(TAU * t - 1.1)];
    return o;
  }

  // Skirt hem, charms and hat ribbons trail behind the body
  function pose(act, t = 0, n = 0) {
    if (act === 'blow' || act === 'fall') {
      const M = (act === 'blow' ? MOVES : FALLS)[n], o = M.at(t), w = M.at(Math.max(0, t - .05)), d = sub(o.root, w.root), amp = act === 'blow' ? .7 : 1 - clamp((t - .55) / .35, 0, 1);
      o.hem = [clamp(o.hem[0] + d[0] * .12, -.5, .9), clamp(o.hem[1] + (o.tor[0] - w.tor[0]) * .5 - d[1] * .06, -.5, .5)];
      o.rib = [.2 + d[0] * .2 + (o.hd[1] - w.hd[1]) * .8, (o.hd[0] - w.hd[0]) * .9 - d[1] * .1]; o.wave = [t * 2, amp];
      return act === 'blow' ? mechanism(o, t, M.hand) : { ...o, draw: t < .3 ? 1 : 0, bolt: t < .3 ? 1 : 0, pinch: 0 };
    }
    const walk = act === 'walk', o = walk ? march(t) : idle(t);
    o.rib = walk ? [.6 + .16 * sin(TAU * 2 * t - .8), .2 * sin(TAU * t - .9)] : [.16 + .08 * sin(TAU * t - .7), .1 * sin(TAU * t - 1)];
    o.wave = [walk ? t * 2 : t, walk ? 1 : .6]; o.draw = o.bolt = 1; o.pinch = 0; return o;
  }

  // ---------- skeleton. The head is about a sixth of his height, as on the concept sheet
  const HIP = 14.2, THIGH = 7.3, SHIN = 6.8, ARM = 5.7, FORE = 5.8, HOLD = 3.9;
  const stringX = k => 6.7 - 5.4 * k;
  // The siege crew use the same clothes and joints, with world-space grips on their tools.
  function solve(o, grips) {
    const S = {}, free = clamp(o.free || 0, 0, 1);
    S.pR = euler(...o.pel); S.p = [o.root[0], o.root[1], HIP + o.root[2]];
    S.cR = euler(...o.tor); S.c = add(S.p, mul(S.pR, [0, 0, 1.6]));
    S.hR = euler(...o.hd); S.n = add(S.c, mul(S.cR, [.6, 0, 9.3]));
    S.legs = [[o.fr, 1], [o.fl, -1]].map(([f, y]) => {
      const hip = add(S.p, mul(S.pR, [0, 2.5 * y, -.6])), turn = (f[4] || 0) + .2 * y, R = euler(turn, f[3]), px = f[3] > 0 ? 2.8 : -1.3;
      const piv = [f[0] + px * cos(turn), f[1] + px * sin(turn), f[2]];
      const [knee, ankle] = reach(hip, add(piv, mul(R, [-px, 0, 2.3])), THIGH, SHIN, add(axis(S.pR, 0), [0, .24 * y, 0])); knee[2] = Math.max(1.9, knee[2]);
      return { hip, knee, ankle, R, y };
    });
    if (grips) {
      S.arms = grips.map((to, i) => {
        const y = i ? -1 : 1, sh = add(S.c, mul(S.cR, [0, 5.35 * y, 7.5]));
        const [elbow, hand] = reach(sh, to, ARM, FORE, mul(S.cR, [-.48, .78 * y, -.85]));
        elbow[2] = Math.max(1.5, elbow[2]); return { sh, elbow, hand, y, held: 1 };
      });
      return S;
    }
    const org = [o.root[0], o.root[1], o.root[2] + 1].map(k => k * (1 - free));
    let h = norm(o.h), v = o.v, p = add(org, o.b);
    if (free) { h = norm(mix(h, o.ah, free)); v = mix(v, o.av, free); p = mix(p, o.ap, free); }
    v = norm(add(v, h, -dot(v, h)));
    S.bow = { p, R: cols(h, cross(v, h), v) };
    const on = q => add(p, mul(S.bow.R, q));
    S.arms = [[1, o.r, o.gr, o.sr, [0, .1, -1]], [-1, o.l, o.gl, o.sl, [HOLD, -.1, -1.1]]].map(([y, at, g, s, q]) => {
      const sh = add(S.c, mul(S.cR, [0, 5.35 * y, 7.5])), to = mix(mix(add(org, at), on(q), clamp(g, 0, 1)), on([stringX(o.draw || 0), 1.3 * y, 1.6]), clamp(s, 0, 1));
      const [elbow, hand] = reach(sh, to, ARM, FORE, add(mul(S.cR, y > 0 ? [-.6, .8, -.35] : [-.35, -.6, -.55]), [0, 0, -.35]));
      elbow[2] = Math.max(1.5, elbow[2]); return { sh, elbow, hand, y, to, held: Math.max(g, s) };
    });
    return S;
  }
  // Tip of the bolt at the moment it leaves, in model space
  const muzzle = n => { const S = solve(pose('blow', .499, n)); return add(S.bow.p, mul(S.bow.R, [12, 0, 1.3])); };

  // ---------- palette
  const C = {
    straw: '#dcb865', straw2: '#b98f42', wheat: '#e6c673', under: '#7d5c2a',
    reed: '#ab8148', reed2: '#94693a', rim: '#7d5024', rope: '#b48d55', linen: '#b8a883', linen2: '#9b8b69',
    hide: '#a37d4c', bind: '#5b3b21', trews: '#625040', leather: '#80522d', leather2: '#5f3a20', glove: '#8a5a32', boot: '#6a4327', sole: '#2b1d16',
    skin: '#cf9870', skin2: '#b97e5a', hair: '#5a4431', beard: '#6d523a', wood: '#8a5a30', wood2: '#6d4424', iron: '#6b747a', steel: '#b4bec4',
    cord: '#e2d3ae', bone: '#e6dcc0', yellow: '#e9b83a', stitch: '#33271f',
  };
  const chain = (m, pts, r0, r1, c, tx) => { for (let i = 0; i < pts.length - 1; i++) { const a = r0 + (r1 - r0) * i / (pts.length - 1), b = r0 + (r1 - r0) * (i + 1) / (pts.length - 1); m.limb(...pts[i], ...pts[i + 1], a, b, c, tx); } };
  const wob = i => R3.hash3(i, 7, 3); // fixed per straw, so frayed edges do not shimmer between frames

  function bolt(m, x = 0, z = 0) {
    m.cyl(x, 0, z, x + 9.2, 0, z, .36, .36, C.straw2);
    m.cyl(x + 8.8, 0, z, x + 9.5, 0, z, .5, .85, C.steel, 'm'); m.cyl(x + 9.5, 0, z, x + 11.5, 0, z, .85, .05, C.steel, 'm');
    m.box(x + 1.3, 0, z + .35, 1.2, .12, .75, C.cord); m.box(x + 1.3, 0, z, 1.2, .95, .12, C.cord);
  }

  function crossbow(m, o, { R, p }) {
    m.frame(R, p); const k = o.draw;
    // Shaped oak tiller: shoulder butt, narrow wrist at the trigger, deep fore-end
    plateXZ(m, [[-6, -1.9], [-6, .85], [-2.4, .95], [-.8, .5], [-1, -.75], [-3, -1.15]], .82, C.wood, 'o');
    m.box(-6.1, 0, -.52, .3, .92, 1.42, C.iron, 'm');
    plateXZ(m, [[-1.4, -.7], [-1.4, .55], [.4, .95], [9.3, .95], [9.3, -.75], [5.6, -1.05], [1.4, -.85]], .92, C.wood, 'o');
    m.box(5, 0, .98, 4.3, .5, .1, C.wood2);
    // Lock: rolling nut, pin plate and the long trigger lever
    m.cyl(1.3, -.62, .98, 1.3, .62, .98, .66, .66, C.bone); m.box(1.1, 0, .1, 1.05, 1, .42, C.iron, 'm');
    m.limb(.9, 0, -.8, -.6, 0, -1.65, .3, .28, C.iron, 'm'); m.limb(-.6, 0, -1.65, -2.6, 0, -1.7, .28, .24, C.iron, 'm');
    for (const x of [3.1, 6.4]) m.box(x, 0, 0, .42, 1.12, 1.12, C.rope, 't');
    // Prod: stout wood that bends as the string is drawn, bound with wicker where it meets the stock
    const tip = 6.6 - 1.9 * k, reachY = 7.9 - .35 * k;
    for (const y of [1, -1]) {
      const P = [[8.5, 0, .1], [8.55 - .1 * k, 2.6 * y, .1], [7.8 - .7 * k, 5.3 * y, .1], [tip, reachY * y, .1], [tip + .5, (reachY + .75) * y, .1]];
      chain(m, P, 1.02, .5, C.wood2, 'n');
      for (let i = 0; i < 4; i++) { const a = mix(P[0], P[1], .36 + i * .2), b = mix(P[0], P[1], .47 + i * .2); m.cyl(...a, ...b, 1.2, 1.18, i & 1 ? C.rope : C.straw2); }
      for (const f of [.1, .42]) m.cyl(...mix(P[2], P[3], f), ...mix(P[2], P[3], f + .16), .92, .88, C.rope);
      m.cyl(...mix(P[2], P[3], .82), ...P[3], .78, .74, C.cord);
      m.cyl(tip, reachY * y, .45, stringX(k), .3 * y, 1.05, .25, .25, C.cord);
    }
    m.limb(stringX(k), -.5, 1.05, stringX(k), .5, 1.05, .34, .34, C.cord);
    m.limb(8.4, .8, .9, 7.4, -.8, -.9, .3, .3, C.rope); m.limb(8.4, -.8, .9, 7.4, .8, -.9, .3, .3, C.rope);
    // Iron foot stirrup
    for (const y of [1, -1]) { m.limb(9, .7 * y, -.2, 11.4, 1.75 * y, -.3, .4, .4, C.iron, 'm'); m.limb(11.4, 1.75 * y, -.3, 12.7, .9 * y, -.3, .4, .44, C.iron, 'm'); }
    m.limb(12.7, -.9, -.3, 12.7, .9, -.3, .46, .46, C.iron, 'm');
    if (o.bolt) bolt(m, 1.7, 1.42);
  }

  // Torn linen skirt: a ring of flat panels shaded as one cloth, pushed out by the thighs
  function skirt(m, o, S) {
    const N = 14, ROWS = 3, G = [], [turn, amp] = o.wave, still = o.flat || 0;
    for (let i = 0; i <= ROWS; i++) {
      const g = i / ROWS, row = [];
      for (let j = 0; j < N; j++) {
        const a = j / N * TAU, pl = (j & 1 ? .42 : -.1) * g + amp * .22 * g * sin(TAU * turn - g * 1.6 + j * 1.3);
        let v = add(S.p, mul(S.pR, [(3.95 + 1.7 * g + pl) * cos(a) - o.hem[0] * 2.6 * g * g, (4.25 + 1.75 * g + pl) * sin(a) + o.hem[1] * 2.6 * g * g, 1.2 - 6.5 * g]));
        if (g) for (const L of S.legs) {
          const ax = sub(L.knee, L.hip), q = add(L.hip, ax, clamp(dot(sub(v, L.hip), ax) / dot(ax, ax), 0, 1)), d = sub(v, q), D = len(d), r = 2.95 + .3 * g;
          if (D < r && D > .01 && (a - PI) * L.y < .3) v = add(q, d, r / D); // a leg only lifts the cloth on its own side
        }
        if (still && v[2] < .6) v[2] = .6; row.push(v);
      }
      G.push(row);
    }
    const at = (i, j) => G[clamp(i, 0, ROWS)][(j + N) % N], nn = (i, j) => norm(cross(sub(at(i, j + 1), at(i, j - 1)), sub(at(i + 1, j), at(i - 1, j)))), tn = (i, j) => (j & 1 ? 1.1 : .86) - .05 * i;
    const soft = (...k) => Object.assign(m.p[m.p.length - 1], { sn: k.map(q => nn(...q)), tone: k.map(q => tn(...q)) });
    for (let i = 0; i < ROWS; i++) for (let j = 0; j < N; j++) {
      const a = at(i, j), b = at(i, j + 1), c = at(i + 1, j), e = at(i + 1, j + 1); m.frame(); m.cyl(...a, ...c, .34, .34, C.linen); soft([i, j], [i, j], [i + 1, j], [i + 1, j]);
      const l = mix(a, c, .5), r = mix(b, e, .5), t = mix(a, b, .5), u = mix(c, e, .5), dn = norm(sub(u, t)), ac = sub(r, l), y = norm(add(ac, dn, -dot(ac, dn))), x = cross(dn, y), hw = len(ac) / 2, hh = len(sub(u, t)) / 2;
      const R = cols(x, y, dn.map(q => -q)); m.frame(R, mix(t, u, .5)); m.box(0, 0, 0, .32, hw + .08, hh + .15, C.linen, 'n'); Object.assign(soft([i, j], [i, j + 1], [i + 1, j], [i + 1, j + 1]), { hw, hh });
      const out = dot(x, sub(l, S.p)) > 0 ? 1 : -1;
      if (i === 1 && (j === 0 || j === 9)) { m.box(.3 * out, 0, -.5, .2, 1.05, 1.15, 'T', 'n'); for (const s of [-1, 1]) m.box(.42 * out, 1.05 * s, -.5, .16, .14, .9, C.stitch); }
      if (i === ROWS - 1) for (const s of [-1, 1]) { // ragged hem
        const w = hw * .52, L = .7 + 1.5 * wob(j * 2 + s + 20); m.frame(cols(y, x, dn.map(q => -q)), add(u, y, s * hw * .5)); plateXZ(m, [[-w, .3], [w, .3], [w * .5, -L * .5], [w * (wob(j + 60) - .5), -L], [-w * .6, -L * .45]], .26, j & 1 ? C.linen : C.linen2, 'n');
      }
    }
  }

  function hat(m, o, S) {
    // The hat has its own frame; when it comes off, that frame tumbles free of the head
    let up = mul(S.hR, norm([-.3, .03, 1])), fw = axis(S.hR, 0), p = add(S.n, mul(S.hR, [-.1, 0, 4.7])); const off = clamp(o.off || 0, 0, 1);
    if (off) { up = norm(mix(up, o.hu, off)); fw = mix(fw, [.8, .5, .1], off); p = mix(p, o.hp, off); }
    fw = norm(add(fw, up, -dot(fw, up))); const R = cols(fw, cross(up, fw), up); m.frame(R, p);
    m.cyl(-.15, 0, -.75, -.05, 0, .35, 5.5, 2.9, C.straw, 'h'); m.cyl(-.15, 0, -.95, -.15, 0, -.72, 5.2, 5.5, C.under, 'h'); m.cyl(0, 0, -.99, 0, 0, -.9, 2.5, 2.5, '#33230f');
    m.cyl(0, 0, .1, 0, 0, 2.5, 2.95, 2.5, C.straw, 'h'); m.el(0, 0, 2.45, 2.5, 2.5, .85, C.straw, 'h');
    for (let i = 0; i < 40; i++) { // frayed brim
      const a = (i + .8 * wob(i)) / 40 * TAU, r = 5.1, q = 5.6 + 1.2 * wob(i + 40), b = a + .5 * (wob(i + 80) - .5); m.cyl(-.15 + r * cos(a), r * sin(a), -.68, -.15 + q * cos(b), q * sin(b), -1 + .8 * (wob(i + 9) - .4), .27, .12, i % 3 ? C.straw : C.straw2);
    }
    for (let i = 0; i < 5; i++) { const a = i * 1.35 + .5; m.cyl(1.7 * cos(a), 1.7 * sin(a), 2.9, 2.5 * cos(a), 2.5 * sin(a), 3.7 + .5 * wob(i), .16, .08, C.straw2); }
    // Hat band knotted on the right, with wheat ears tucked behind it
    m.cyl(0, 0, .3, 0, 0, 1.35, 3.1, 2.92, 'T'); m.cyl(0, 0, .72, 0, 0, .86, 3.12, 3.1, 'D'); const kn = [-1.2, 2.95, .85]; m.el(...kn, .85, .7, .75, 'T');
    for (const [dx, dy, dz] of [[-1.9, 1.5, 3.7], [-3.1, 1.6, 2.6], [-.5, 1.4, 3.3]]) {
      const e = add(kn, [dx, dy, dz]), d = norm([dx, dy, dz]), s = norm(cross(d, [1, 0, .3])); m.cyl(...kn, ...e, .2, .16, C.straw2);
      for (let i = 0; i < 4; i++) { const q = add(e, d, i * .62 - .7); for (const y of [1, -1]) m.cyl(...q, ...add(add(q, d, .9), s, .5 * y), .36, .12, C.wheat); }
      m.cyl(...e, ...add(e, d, 3), .2, .05, C.wheat);
    }
    // Ribbons hang by gravity, so they are built in the world and trail the head
    const root = add(p, mul(R, kn)), back = norm([-fw[0], -fw[1], 0]), side = [-back[1], back[0], 0], [turn, amp] = o.wave; m.frame();
    for (const [c, L, ph, sp] of [['T', 6.4, 0, .25], [C.yellow, 5.6, 1.2, -.3], ['T', 4.4, 2.1, .7]]) {
      let q = root; for (let i = 1; i <= 5; i++) { const g = i / 5, w = amp * .3 * sin(TAU * turn - ph - g * 2.4), d = norm(add(add([0, 0, -1], back, clamp(o.rib[0], -.6, 1.3) * (.5 + .7 * g) + w), side, clamp(o.rib[1], -.7, .7) + sp * .5 + w * .6)), e = add(q, d, L / 5); if (e[2] < .5) e[2] = .5; m.limb(...q, ...e, .62 - .06 * i, .56 - .06 * i, c); q = e; }
    }
  }

  function head(m, o, S) {
    m.frame(S.hR, S.n);
    m.cyl(-.1, 0, -1.8, .2, 0, 1.6, 1.75, 1.6, C.skin2);
    m.el(.35, 0, 3.5, 2.6, 2.3, 2.75, C.skin); m.el(1.15, 0, 2, 1.95, 1.8, 1.9, C.skin);   // skull, jaw
    m.limb(2.85, 0, 3.4, 3.3, 0, 2.55, .34, .46, C.skin);                                      // nose
    for (const y of [1, -1]) {
      m.el(1.75, 1.12 * y, 2.62, 1.05, .85, .72, C.skin);                                         // cheekbone
      m.el(2.5, .95 * y, 3.36, .34, .44, .24, '#e4d6bf'); m.el(2.72, .92 * y, 3.36, .19, .22, .22, '#241a16');
      m.limb(2.9, .4 * y, 3.76, 2.3, 1.65 * y, 3.98, .34, .26, C.hair);
      m.limb(3.02, .12 * y, 1.85, 2.45, 1.3 * y, 1.25, .4, .34, C.beard, 'n');                      // moustache
      m.limb(.6, 2 * y, 2.7, 1.55, 1.3 * y, .95, .5, .95, C.beard, 'n');
      m.el(.1, 2.3 * y, 3.1, .5, .35, .75, C.skin2);
      chain(m, [[-.4, 2.15 * y, 4.2], [-.7, 2.6 * y, 2], [-.5, 2.7 * y, -.2]], .85, .4, C.hair, 'f'); // locks
      chain(m, [[-1.6, 1.4 * y, 4], [-2.4, 1.6 * y, 1.4], [-2.3, 1.9 * y, -1]], 1.2, .5, C.hair, 'f');
    }
    m.el(1.6, 0, .72, 1.75, 1.6, 1.15, C.beard, 'n'); m.el(2.3, 0, .6, .95, 1.05, .95, C.beard, 'n'); m.limb(3, -.45, 1.4, 3, .45, 1.4, .17, .17, '#6f3f30');
    m.el(-.25, 0, 4.5, 2.75, 2.5, 2.35, C.hair, 'f'); m.limb(-1.6, 0, 3.6, -2.4, 0, -.6, 1.9, 1.3, C.hair, 'f');
    hat(m, o, S);
  }

  function legs(m, S) {
    for (const L of S.legs) {
      const at = f => mix(L.knee, L.ankle, f), dn = norm(sub(L.ankle, L.knee)), fwd = norm(add(sub(L.knee, mix(L.hip, L.ankle, .5)), axis(L.R, 0), .4)), sd = norm(cross(dn, fwd)), fr = norm(cross(sd, dn));
      m.frame(); m.limb(...L.hip, ...L.knee, 2.45, 1.95, C.trews, 'n'); m.el(...add(L.knee, dn, -1), 2.2, 2.15, 2.1, C.trews, 'n');
      m.cyl(...at(.05), ...at(.98), 1.85, 1.35, C.hide, 'n');
      // Stitched knee patch
      m.frame(cols(fr, sd, dn.map(k => -k)), add(L.knee, fr, 1.5)); m.box(0, .2 * L.y, .5, .7, 1.15, 1.2, '#75604a', 'n'); for (const s of [-1, 1]) m.box(.3, .2 * L.y, .5 + 1.15 * s, .5, .95, .13, C.stitch);
      // Criss-cross bindings, and torn hide cuffs above and below them
      m.frame(cols(fr, sd, dn.map(k => -k)), L.knee);
      for (let i = 0; i < 6; i++) { const z = -1.5 - i * .68, a = (i & 1 ? 1 : -1) * .42, r = 2 - i * .07; m.cyl(-.12 * sin(a), 0, z - .17, .12 * sin(a), a * .3, z + .17, r, r, i % 3 === 2 ? C.rope : C.bind); }
      m.cyl(0, 0, -1.35, 0, 0, -.55, 2.4, 2.2, C.hide, 'f'); m.cyl(0, 0, -.72, 0, 0, -.42, 2.35, 2.3, C.bind);
      for (const [z, r, n, l] of [[-1.1, 2.15, 11, 1.5], [-5.2, 1.5, 9, 1.2]]) for (let i = 0; i < n; i++) { const a = (i + .4 * wob(i)) / n * TAU, q = l * (.7 + .6 * wob(i + n)); m.cyl(r * cos(a), r * sin(a), z, (r + .3) * cos(a), (r + .3) * sin(a), z - q, .6, .22, i & 1 ? C.hide : '#8c6a3e'); }
      // Boots
      m.frame(L.R, L.ankle); m.cyl(0, 0, -1.3, -.1, 0, .7, 1.75, 1.6, C.boot, 'n');
      m.el(.4, 0, -1.05, 2.2, 1.6, 1.35, C.boot); m.el(2, 0, -1.25, 2.15, 1.55, 1.12, C.boot); m.cyl(1.15, -1.35, -.45, 1.15, 1.35, -.45, .3, .3, C.leather2); m.box(1.1, 0, -2.05, 2.75, 1.45, .28, C.sole);
    }
  }

  function belt(m, o, S, quiver) {
    m.frame(S.pR, S.p); const [sb, ss] = o.hem;
    m.cyl(0, 0, .3, 0, 0, 1.15, 4.65, 4.6, C.rope, 't'); m.cyl(0, 0, 1.2, 0, 0, 2, 4.6, 4.5, C.rope, 't'); m.el(4.45, .4, 1.1, .95, 1.2, 1, C.rope, 'y');
    const hang = (x, y, l) => [x - sb * l * .35 + .35, y + ss * l * .4, .7 - l];
    // Straw doll
    const D = l => hang(4.7, 2.1, l); m.cyl(...D(0), ...D(1), .18, .18, C.cord); m.el(...D(1.6), .72, .72, .78, C.wheat, 'y'); m.cyl(...D(2.2), ...D(3.7), .55, .8, C.wheat, 'y'); const am = D(2.7); m.cyl(am[0], am[1] - 1.35, am[2] - .2, am[0], am[1] + 1.35, am[2] - .2, .34, .34, C.straw2); for (const y of [-.65, 0, .65]) m.cyl(...D(3.5), D(5)[0] + .1, D(5)[1] + y, D(5)[2], .4, .3, C.wheat); m.cyl(...D(2.1), ...D(2.35), .64, .64, C.bind);
    // Rope tassel and a pair of knuckle bones
    const K = l => hang(4.9, .1, l); m.limb(...K(0), ...K(3.4), .34, .34, C.rope); m.el(...K(3.5), .58, .58, .5, C.rope); m.cyl(...K(3.6), ...K(5), .4, .72, C.straw2, 'f');
    for (const [y, l] of [[-1.9, 2.9], [-2.7, 2.4]]) { const B = q => hang(4.4, y, q); m.cyl(...B(0), ...B(l - 1.4), .16, .16, C.cord); m.limb(...B(l - 1.2), ...B(l + .5), .42, .5, C.bone); }
    // Belt pouches
    for (const [x, y, s] of [[2.9, 4.6, 1], [2.3, -4.7, .82]]) { const a = Math.atan2(y, x); m.box(x, y, -1.2, .95 * s, 1.55 * s, 1.55 * s, C.leather, 'n', 0, a); m.el(x, y, -2.4 * s, 1.05 * s, 1.2 * s, .75 * s, C.leather); m.box(x + .22 * cos(a), y + .22 * sin(a), -.35, .98 * s, 1.68 * s, .75 * s, C.leather2, '', 0, a); m.el(x + 1.15 * s * cos(a), y + 1.15 * s * sin(a), -.95, .3, .3, .3, C.straw2, 'm'); }
    // Reed quiver of bolts slung behind the right hip
    if (!quiver) return;
    const base = add(S.p, mul(S.pR, [-1.6, 4.9, -4.8])), ax = norm(mul(S.pR, [-.5 - sb * .3, .42 + ss * .3, .8])), sx = norm(cross([0, 1, 0], ax)); m.frame(); m.limb(...add(S.p, mul(S.pR, [-1, 4.2, 1.2])), ...add(base, ax, 4.8), .36, .36, C.leather2);
    m.frame(cols(sx, cross(ax, sx), ax), base); m.cyl(0, 0, 0, 0, 0, 6, 1.45, 2, C.reed, 'r'); m.el(0, 0, 0, 1.45, 1.45, .6, C.reed2, 'r'); for (const z of [.9, 5.9]) m.cyl(0, 0, z - .3, 0, 0, z + .3, z > 2 ? 2.2 : 1.75, z > 2 ? 2.2 : 1.8, C.rim, 't'); m.cyl(0, 0, 6.1, 0, 0, 6.25, 1.7, 1.7, '#2b1d14');
    for (let i = 0; i < 7; i++) { const a = i * 2.4, r = i ? 1.05 : 0, x = r * cos(a), y = r * sin(a), z = 8.4 + 1.5 * wob(i + 5), X = x * 1.5, Y = y * 1.5; m.cyl(x, y, 5.6, X, Y, z, .27, .27, C.straw2); m.box(X, Y, z - .9, .62, .13, .95, C.cord, '', 0, a); m.box(X, Y, z - .9, .13, .62, .95, '#cdbb92', '', 0, a); }
  }

  function torso(m, S) {
    m.frame(S.cR, S.c);
    // Split-reed cuirass: waist, ribs and a full chest, with corded edges
    m.cyl(-.1, 0, -.7, .1, 0, 3.6, 4.15, 4.35, C.reed, 'r'); m.el(.55, 0, 4.6, 3.75, 4.75, 4.1, C.reed, 'r'); m.el(-.75, 0, 4.7, 3.35, 4.6, 4, C.reed2, 'r');
    m.cyl(-.1, 0, -.95, -.1, 0, -.25, 4.4, 4.36, C.rim, 't');
    // Linen shirt collar, open at the throat
    m.cyl(-.2, 0, 7.2, .1, 0, 9.1, 3.5, 2.05, C.linen, 'n'); m.cyl(-.25, 0, 7, -.2, 0, 7.5, 3.75, 3.6, C.rim, 't');
    for (const y of [1, -1]) { m.limb(.9, 1.9 * y, 9, 3.2, .7 * y, 7.2, .75, .5, C.linen, 'n'); m.limb(-1.4, 1.5 * y, 9, .9, 1.95 * y, 9.1, .75, .75, C.linen2, 'n'); m.box(3, 2.9 * y, 7, .4, .55, 1.1, C.leather2, '', .5); }
    m.el(1.75, 0, 8, 1.1, .95, 1.2, C.skin2);
    // Bandolier from the right shoulder to the left hip, front and back
    const F = [[.4, 3.9, 8.3], [3.1, 2.7, 7], [4.5, .5, 4.9], [4.4, -1.6, 2.7], [3.1, -3.6, .6]], B = [[.4, 3.9, 8.3], [-3, 2.4, 7.2], [-4.4, 0, 4.7], [-4, -2.2, 2.4], [-2.2, -4, .6], [3.1, -3.6, .6]];
    for (const L of [F, B]) for (let i = 0; i < L.length - 1; i++) m.limb(...L[i], ...L[i + 1], .62, .62, C.leather);
    m.box(4.72, .1, 4.5, .45, .85, .85, C.straw2, 'm'); m.box(4.9, .1, 4.5, .4, .45, .45, C.leather2);
  }

  function arms(m, o, S) {
    for (const A of S.arms) {
      const u = norm(sub(A.elbow, A.sh)), f = norm(sub(A.hand, A.elbow)), al = (a, b, t) => mix(a, b, t);
      m.frame(); m.limb(...A.sh, ...A.elbow, 1.8, 1.8, C.linen, 'n'); m.el(...al(A.sh, A.elbow, .74), 2.05, 2.05, 2.05, C.linen, 'n');
      m.cyl(...al(A.elbow, A.hand, -.02), ...al(A.elbow, A.hand, .2), 1.95, 1.8, C.linen2, 'n');                        // rolled cuff
      m.cyl(...A.elbow, ...al(A.elbow, A.hand, .6), 1.4, 1.2, C.skin);
      const side = norm(cross(f, Math.abs(f[2]) > .9 ? [1, 0, 0] : [0, 0, 1])), rise = cross(side, f), fr = cols(side, rise, f);
      m.frame(fr, al(A.elbow, A.hand, .2)); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; m.cyl(1.75 * cos(a), 1.75 * sin(a), -.1, 1.7 * cos(a), 1.7 * sin(a), .5 + .7 * wob(i + 30), .5, .1, C.linen); }
      m.frame(); m.cyl(...al(A.elbow, A.hand, .4), ...al(A.elbow, A.hand, .92), 1.85, 1.25, C.glove, 'n'); m.cyl(...al(A.elbow, A.hand, .39), ...al(A.elbow, A.hand, .46), 1.95, 1.9, C.leather2); m.cyl(...al(A.elbow, A.hand, .78), ...al(A.elbow, A.hand, .84), 1.5, 1.45, C.leather2);
      m.frame(cols(f, side, rise), A.hand); m.el(.15, 0, 0, 1.4, 1.25, 1.05, C.glove);
      const curl = A.held > .5 ? 1 : .3; for (const y of [-.85, -.3, .3, .85]) { m.limb(.9, y, .1, 1.85 - .3 * curl, y, .1 + .35 * curl, .42, .38, C.glove); m.limb(1.85 - .3 * curl, y, .1 + .35 * curl, 2.3 - 1.1 * curl, y, .3 + 1 * curl, .38, .34, C.leather); } m.limb(.2, -1.1 * A.y, .2, 1.3, -1.35 * A.y, .8, .46, .38, C.glove);
      if (A.y > 0) { // darned sleeve, in the owner's colour
        const n = norm(add(mul(S.cR, [.2, 1, .1]), u, -dot(mul(S.cR, [.2, 1, .1]), u))); m.frame(cols(n, cross(u.map(k => -k), n), u.map(k => -k)), add(al(A.sh, A.elbow, .84), n, 1.85)); m.box(0, 0, 0, .3, .85, .8, 'T', 'n');
        if (o.pinch) { const d = norm(mul(S.bow.R, [1, 0, .15])), vv = norm(add([0, 0, 1], d, -d[2])); m.frame(cols(d, cross(vv, d), vv), add(A.hand, d, -1.4)); bolt(m, -.4, .5); }
      }
      // Layered reed shoulder plates that ride on the upper arm
      const out = norm(add(mul(S.cR, [.05, .8 * A.y, .75]), u, -.35)), y = norm(cross(out, axis(S.cR, 0))), x = cross(y, out); m.frame(cols(x, y, out), A.sh);
      const low = al(A.sh, A.elbow, .5), z2 = norm(add(out, u, -.9)), y2 = norm(cross(z2, axis(S.cR, 0))), F2 = cols(cross(y2, z2), y2, z2);
      m.frame(F2, add(low, z2, -.7)); m.el(0, 0, 0, 2.6, 2.55, 1.55, C.reed2, 'd'); m.cyl(0, 0, -.45, 0, 0, 0, 2.72, 2.7, C.rim, 't');
      m.frame(F2, add(al(A.sh, A.elbow, .26), z2, -.35)); m.el(0, 0, 0, 2.85, 2.7, 1.5, C.reed, 'd'); m.cyl(0, 0, -.4, 0, 0, .05, 2.96, 2.93, C.rim, 't');
      m.frame(cols(x, y, out), add(A.sh, out, .25)); m.el(0, 0, 0, 3.15, 2.8, 1.5, C.reed, 'd'); m.cyl(0, 0, -.4, 0, 0, .05, 3.26, 3.22, C.rim, 't');
    }
  }

  function wear(m, o, S) {
    legs(m, S); skirt(m, o, S); belt(m, o, S, !!S.bow); torso(m, S); arms(m, o, S); head(m, o, S); m.frame();
  }
  function draw(m, p) {
    const o = pose(p.act || 'idle', p.t, p.n), S = solve(o);
    wear(m, o, S); crossbow(m, o, S.bow); m.frame();
  }
  M.crossbowman = draw;
  return { MOVES, FALLS, STRIDE, FRAMES, COMBO, COMBO_B, COMBO_A, pose, solve, muzzle, wear };
})();
