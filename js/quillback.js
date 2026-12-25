// The Gloamroot Quillback: a stout hedgehog hunter in a tattered mustard cowl, burlap and bog-green, with moss and
// toadstools growing through its spines. It throws crystal-tipped darts, plucks fresh quills off its own back and can
// whirl round to loose a whole spray of them. Everything violet in the concept art takes the owner's colour.
// x = forward, y = right (throwing) side, z = up.
const Quillback = (() => {
  const { add, sub, dot, len, norm, cross, mix, clamp, mul, cols, axis, euler, reach, track, copy, bump, plateXZ } = Swordsman.kit;
  const { sin, cos, PI, max, min, abs } = Math, TAU = PI * 2;
  const smooth = (t, a, b) => { const u = clamp((t - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
  const wob = i => R3.hash3(i, 11, 5); // fixed per quill or rag, so nothing shimmers between frames

  const FRAMES = { i: 36, w: 16, k: 30, pre: 11, d: 26 }, IDLE_T = 5.4, STRIDE = 5.4, FALL_T = [1.75, 1.8];
  const COMBO = [0, 1, 0, 2, 1], COMBO_B = [0, 2, 1], COMBO_A = [3];

  // ---------- poses
  // root: pelvis offset; pel/tor/hd: [yaw, pitch, roll]; fr/fl: feet [x, y, z, toe-down pitch]; turn: yaw of the whole body
  // r/l: hands, turned with the chest; h: where the dart points, likewise
  // bris: quills laid flat (-1), at ease (0) or raised (1); eye: 1 open; ear: twitch; toss: a dart spinning above the hand
  const REST = {
    root: [0, 0, -.7], pel: [.1, .04, 0], tor: [.16, .08, 0], hd: [-.04, 0, 0], turn: 0,
    fr: [-2.8, 4.3, 0, 0], fl: [2.9, -4.3, 0, 0],
    r: [4.6, 11.2, 18.4], h: [.82, .1, -.5], l: [6.6, -7.6, 11.4],
    bris: 0, eye: 1, ear: 0,
  };

  // ---------- throws. The dart leaves at .5; `re` is when the hand closes on the next one
  const MOVES = [
    { name: 'overhand cast', re: .75, keys: [[0, {}],
      [.14, { root: [-1.2, .5, -1.7], pel: [.36, .04, 0], tor: [.72, -.02, .05], hd: [.02, .04, 0], r: [-1, 9.8, 21.4], h: [.72, -.66, .1], l: [9.4, -5, 15.6], bris: .2 }],
      [.32, { root: [-2, .7, -1], pel: [.5, -.06, 0], tor: [1.02, -.24, .1], hd: [.02, .02, .06], fl: [5.4, -4.4, 2.7, -.25], r: [-4.4, 10.8, 23.6], h: [.54, -.84, .16], l: [10, -3.4, 17], bris: .5, ear: .6 }],
      [.42, { root: [1, .2, -1.1], pel: [.2, .02, 0], tor: [.56, -.12, .02], fl: [7.6, -4.4, 1.1, -.2], r: [-1.4, 11, 26], h: [.84, -.52, .1], l: [6, -8, 15], bris: .7, ear: .8 }],
      [.5, { root: [4, -.4, -2], pel: [-.22, .14, 0], tor: [-.36, .32, -.05], hd: [.02, .08, 0], fl: [8.2, -4.4, 0, 0], fr: [-3, 4.3, 0, .6], r: [11.4, 10.4, 20.6], h: [.93, .34, -.1], l: [-1, -9.6, 13], bris: 1, ear: 1 }, true],
      [.6, { root: [4.5, -.8, -2.7], pel: [-.36, .2, 0], tor: [-.72, .5, -.08], hd: [.02, .14, 0], fl: [8.2, -4.4, 0, 0], fr: [-2.8, 4.3, 0, .75], r: [11, 5.6, 10], h: [.7, -.4, -.6], l: [-3, -9.4, 14.8], bris: .5, ear: .4 }],
      [.75, { root: [2.6, -.1, -1.7], pel: [-.1, .1, 0], tor: [-.3, .24, 0], hd: [-.22, .3, 0], fl: [6.8, -4.4, .5, 0], fr: [-2.8, 4.3, 0, .3], r: [6.6, -4.4, 11], h: [-.2, -.6, -.78], l: [4.4, -9.6, 13] }],
      [.87, { root: [.9, 0, -1], tor: [.1, .06, 0], hd: [.02, .1, .05], fl: [4, -4.3, 1.1, 0], r: [6.4, 8.6, 15.4], h: [.7, -.1, .7] }], [1, {}]] },
    // Both feet leave the ground; the next dart is a quill pulled from behind the shoulder
    { name: 'pouncing cast', re: .73, pluck: true, keys: [[0, {}],
      [.15, { root: [-1.4, .2, -3.1], pel: [.2, .2, 0], tor: [.44, .36, 0], hd: [0, .02, 0], fr: [-3, 4.4, 0, .15], r: [-1, 10.6, 14.6], h: [.8, -.3, .4], l: [2, -10, 11], bris: -.4 }],
      [.32, { root: [.6, .2, 2.2], pel: [.3, -.12, 0], tor: [.7, -.34, .06], hd: [0, .1, 0], fr: [-3.4, 4.2, 3.2, .8], fl: [4.4, -4.4, 4.6, -.1], r: [-4, 10, 25], h: [.6, -.6, .5], l: [8.6, -7, 20], bris: .8, ear: .8 }],
      [.42, { root: [3, 0, 1.6], pel: [.1, -.02, 0], tor: [.34, -.2, 0], hd: [0, .12, 0], fr: [-1, 4.3, 3, .5], fl: [7.4, -4.4, 2.6, -.3], r: [-.6, 10.6, 27], h: [.84, -.4, .3], l: [6, -9.6, 17], bris: 1, ear: 1 }],
      [.5, { root: [5, -.2, -2.4], pel: [-.14, .24, 0], tor: [-.24, .52, -.04], hd: [0, .12, 0], fr: [.2, 4.6, 0, .35], fl: [8.6, -4.8, 0, 0], r: [12, 10, 18], h: [.94, .2, -.24], l: [-2.4, -9.4, 15], bris: 1.1, ear: 1 }, true],
      [.59, { root: [5, -.4, -3.3], pel: [-.2, .3, 0], tor: [-.46, .66, -.06], hd: [0, .14, 0], fr: [.2, 4.6, 0, .3], fl: [8.6, -4.8, 0, 0], r: [10.6, 6.4, 8.6], h: [.7, -.4, -.6], l: [-4, -9, 15.6], bris: .3 }],
      [.73, { root: [3, .4, -1.2], pel: [.2, 0, 0], tor: [.5, -.06, .1], hd: [.42, .06, .12], fr: [-.8, 4.4, .9, 0], fl: [6.6, -4.6, 0, 0], r: [-4.6, 7, 21.6], h: [-.7, .2, .66], l: [6, -8.6, 13], bris: .9, eye: .2, ear: -.4 }],
      [.85, { root: [1.4, .1, -.8], tor: [.3, 0, .02], hd: [.1, .02, 0], fr: [-2.8, 4.3, 0, 0], fl: [4.4, -4.4, .9, 0], r: [3.4, 11.8, 21], h: [.5, .5, .7], bris: .2 }], [1, {}]] },
    // Spins on its heels, back to the enemy as the quills fly, and carries the turn on round to face them again
    { name: 'whirling spray', spray: true, keys: [[0, {}],
      [.14, { turn: -.42, root: [-.6, 0, -2.8], pel: [0, .16, 0], tor: [-.2, .3, 0], hd: [.4, .04, 0], r: [7, 4.6, 14], h: [.3, -.9, .2], l: [2, -10, 12], bris: -.7 }],
      [.33, { turn: 1.15, root: [.4, 0, .4], pel: [.1, .1, 0], tor: [.3, .16, 0], hd: [-.5, .06, 0], fr: [-2.4, 4.6, 1.8, .3], fl: [2.4, -4.6, 1, .3], r: [1, 11.6, 15.6], h: [.2, .9, 0], l: [2, -11, 15.4], bris: -.3, ear: .6 }],
      [.5, { turn: PI, root: [1.8, 0, -2.6], pel: [0, .34, 0], tor: [0, .74, 0], hd: [-.5, .16, .1], fr: [-1.6, 5.2, 0, .1], fl: [1.8, -5.2, 0, 0], r: [2, 11.4, 11], h: [.3, .8, -.3], l: [2, -11.4, 11], bris: 1.6, ear: 1 }, true],
      [.6, { turn: PI + .22, root: [-.2, 0, -3.1], pel: [0, .3, 0], tor: [.06, .6, 0], hd: [-.4, .16, .1], fr: [-1.6, 5.2, 0, .1], fl: [1.8, -5.2, 0, 0], r: [2.6, 11, 10.6], h: [.3, .8, -.3], l: [2.6, -11, 10.6], bris: .9, ear: .6 }],
      [.76, { turn: 5.1, root: [0, 0, -.4], pel: [.06, .1, 0], tor: [.2, .16, 0], hd: [.3, .06, 0], fr: [-2.6, 4.6, 1.7, .3], fl: [2.6, -4.6, .7, .2], r: [2, 11.8, 16], h: [.4, .8, .1], l: [3, -10.6, 14] }],
      [.9, { turn: TAU + .08, root: [0, 0, -1.6], tor: [.16, .16, 0], hd: [0, .06, 0], r: [5.4, 9.6, 16.4], h: [.8, .1, .2], bris: .5 }], [1, { turn: TAU }]] },
    // Leaning right back to lead a flyer
    { name: 'skyward cast', re: .75, keys: [[0, {}],
      [.15, { root: [-.8, .4, -2], pel: [.36, 0, 0], tor: [.7, .06, .04], hd: [0, -.24, 0], r: [-1.4, 10, 18], h: [.6, -.5, .6], l: [8.6, -5.4, 19], bris: .2 }],
      [.33, { root: [-1.8, .6, -1.4], pel: [.5, -.2, 0], tor: [1, -.46, .1], hd: [.04, -.52, .06], fl: [4.8, -4.4, 1.6, -.3], r: [-6, 8.4, 20.4], h: [.44, -.56, .7], l: [7.6, -4, 24], bris: .6, ear: .6 }],
      [.42, { root: [-.4, .3, -.8], pel: [.24, -.18, 0], tor: [.56, -.36, .04], hd: [.02, -.46, 0], fl: [5.6, -4.4, 0, 0], r: [-2.4, 10.8, 26], h: [.6, -.36, .72], l: [4.6, -9, 19], bris: .8, ear: 1 }],
      [.5, { root: [1.4, 0, -.2], pel: [-.1, -.1, 0], tor: [-.2, -.14, 0], hd: [0, -.42, 0], fl: [5.6, -4.4, 0, 0], fr: [-3, 4.3, .4, .7], r: [7.6, 9.6, 27], h: [.62, .1, .78], l: [-1, -10, 14], bris: 1, ear: 1 }, true],
      [.61, { root: [2.4, -.4, -1.4], pel: [-.26, .06, 0], tor: [-.6, .2, -.04], hd: [0, -.2, 0], fl: [5.6, -4.4, 0, 0], fr: [-2.8, 4.3, 0, .6], r: [11.4, 6, 14], h: [.7, -.4, 0], l: [-3, -9.6, 14], bris: .4 }],
      [.75, { root: [1.6, 0, -1.6], tor: [-.24, .22, 0], hd: [-.2, .28, 0], fl: [5.2, -4.4, .4, 0], r: [6.6, -4.4, 11], h: [-.2, -.6, -.78], l: [4.4, -9.6, 13] }],
      [.87, { root: [.6, 0, -1], tor: [.1, .06, 0], hd: [.02, .08, .05], fl: [3.4, -4.3, .9, 0], r: [6.4, 8.6, 15.4], h: [.7, -.1, .7] }], [1, {}]] },
  ].map(q => ({ ...q, at: track(REST, q.keys) }));

  // ---------- deaths. free: hands and dart leave the body's frame; ap/ah: where the loose dart lies and points
  const LOOSE = { ...REST, free: 0, ap: [4.6, 11.2, 18.4], ah: [.82, .1, -.5], sprout: 0 };
  const FALLS = [
    { // Every quill stands up in shock; the knees fold, it sways upright a moment and drops onto its snout
      thud: .62, clang: .4, soft: true, drop: [11, 14], pool: [9, 2], at: track(LOOSE, [[0, {}],
        [.09, { root: [1.4, 0, -.9], tor: [.1, -.26, .06], hd: [.12, -.46, .05], r: [4, 12.4, 22], l: [3, -12, 19], bris: 1.3, ear: 1, ap: [5, 12.6, 22] }],
        [.27, { root: [.4, .3, -5], pel: [0, .1, 0], tor: [0, .38, .04], hd: [0, .5, 0], fr: [-5.6, 4.4, .4, 1.15], fl: [-4.8, -4.4, .4, 1.15], r: [6.6, 7.6, 8.6], l: [6.4, -7.6, 8], free: 1, bris: .3, eye: .7, ear: -.3, ap: [9.4, 13, 9], ah: [.3, .5, -.8] }],
        [.4, { root: [-.5, .3, -4.8], pel: [0, -.04, 0], tor: [-.1, .02, .1], hd: [.16, -.34, .14], r: [2.6, 9.4, 7.6], l: [3, -9.6, 8], eye: .5, bris: .1, ap: [11, 14, .9], ah: [.72, .68, .06] }],
        [.5, { root: [.4, .1, -5], pel: [0, .4, 0], tor: [-.04, .56, .04], hd: [.1, .3, .06], r: [7, 9.4, 7], l: [6, -10, 7], ap: [11.4, 14.2, 1.7], ah: [.8, .58, .16] }],
        [.62, { root: [3.4, 0, -4.6], pel: [0, 1.3, 0], tor: [0, 1.42, 0], hd: [.24, 1.02, 0], fr: [-6.6, 4.8, .6, 1.35], fl: [-5.8, -4.8, .6, 1.35], r: [15.4, 9.6, 1.6], l: [12, -10.8, 1.6], eye: .3, bris: 1, ap: [11.6, 14.3, .7], ah: [.82, .57, 0] }, true],
        [.7, { root: [3.5, 0, -3.8], tor: [0, 1.34, 0], hd: [.34, .96, 0], fr: [-6.6, 5, 1.5, 1.3], r: [15.8, 10, 2.4], l: [12.2, -11.2, 2], eye: 0, bris: .5 }],
        [.8, { root: [3.5, 0, -4.7], pel: [0, 1.42, 0], tor: [0, 1.46, 0], hd: [.5, 1.14, .05], fr: [-6.8, 5.2, .4, 1.4], fl: [-6, -5.2, .4, 1.4], r: [15.8, 10.2, 1.3], l: [12.2, -11.4, 1.3], bris: -.3, ear: -.8 }],
        [.9, { bris: -.8, sprout: .4 }], [1, { bris: -.9, sprout: 1 }]], true) },
    { // Bowled over backwards, it lands on its own quills and rocks there like an upturned bowl until it is still
      thud: .5, clang: .62, soft: true, drop: [-6, 17], pool: [-12, -2], at: track(LOOSE, [[0, {}],
        [.09, { root: [-1.8, 0, -1], pel: [.1, -.08, 0], tor: [.24, -.3, .08], hd: [.1, .16, .06], r: [3, 12.4, 21], l: [4, -11.8, 19.6], bris: 1.2, ear: 1, ap: [3, 13, 21.4], ah: [.5, .4, .7] }],
        [.24, { root: [-4.2, .2, -1.7], pel: [.08, -.1, 0], tor: [.1, -.26, 0], hd: [.05, -.1, 0], fr: [-6.4, 4.5, 0, 0], fl: [1.4, -4.4, 1.9, -.4], r: [1, 13, 21], l: [2, -12.8, 21.6], bris: .6, eye: .8, ap: [-1, 14.4, 23], ah: [-.3, .5, .8] }],
        [.38, { root: [-6.2, .1, -1.2], pel: [0, -.72, 0], tor: [0, -.86, 0], hd: [0, -.7, 0], fr: [-2.6, 4.6, 2.4, -.8], fl: [1.6, -4.6, 5, -.9], r: [-8, 12.6, 20], l: [-7, -12.6, 20], free: 1, bris: .9, eye: .5, ap: [-4, 16, 16], ah: [-.8, .4, -.4] }],
        [.5, { root: [-7.4, 0, -2.4], pel: [0, -1.4, 0], tor: [0, -1.56, 0], hd: [0, -1.24, 0], fr: [1.6, 4.8, 6.4, -1.4], fl: [2, -4.8, 8, -1.4], r: [-17.6, 11.6, 4], l: [-16.6, -12, 3.6], bris: .2, eye: .3, ap: [-5.4, 16.8, 6], ah: [-.5, .7, -.5] }, true],
        [.6, { root: [-7.8, 0, -1.2], pel: [0, -1.74, 0], tor: [0, -1.84, 0], hd: [0, -1.5, 0], fr: [-2, 5, 11.4, -1.9], fl: [-1.4, -5, 12.4, -1.9], r: [-18, 12, 2], l: [-17, -12.4, 2], ap: [-6, 17, 1], ah: [-.4, .9, .1] }],
        [.71, { root: [-7, 0, -3], pel: [0, -1.26, 0], tor: [0, -1.4, 0], hd: [.14, -1.1, 0], fr: [2.4, 5.2, 2, -1], fl: [3, -5.2, 2.8, -1], r: [-15.4, 12.6, 2.4], l: [-14.6, -13, 2.4], eye: 0, bris: 0, ap: [-6, 17.2, 1.5], ah: [-.36, .93, .1] }],
        [.81, { root: [-7.4, 0, -2.4], pel: [0, -1.54, 0], tor: [0, -1.62, 0], hd: [.3, -1.38, .04], fr: [1.4, 5.8, 1.6, -1.1], fl: [2, -5.8, 1.6, -1.1], r: [-16, 13, 1.3], l: [-15, -13.2, 1.3], ear: -.8, ap: [-6, 17.2, .7], ah: [-.36, .93, 0] }],
        [.9, { root: [-7.2, 0, -2.7], pel: [0, -1.44, 0], tor: [0, -1.52, 0], hd: [.42, -1.32, .06], fr: [2, 6, .4, -1.2], fl: [2.4, -6, .4, -1.2], sprout: .4, bris: -.3 }], [1, { sprout: 1, bris: -.4 }]], true) },
  ];

  // ---------- idle: tests the wind, spins the dart up out of its paw and catches it, then shivers its quills straight
  const vignette = track(REST, [[0, {}],
    [.08, { root: [.4, .3, -.4], tor: [.2, -.02, 0], hd: [.3, -.24, .06], ear: .5 }],
    [.15, { root: [.5, .3, -.4], tor: [.2, -.02, 0], hd: [.4, -.2, .1], ear: .8 }],
    [.24, { root: [.2, -.7, -.6], tor: [.02, .04, 0], hd: [-.5, -.1, -.06], ear: -.3 }],
    [.33, { root: [.1, -.6, -.7], tor: [.04, .06, 0], hd: [-.44, 0, -.05] }],
    [.4, { root: [0, .3, -1.3], tor: [.18, .14, 0], hd: [.24, .1, .04], r: [6.4, 12.6, 14], h: [.9, .1, .3] }],
    [.45, { root: [0, .4, -.3], tor: [.2, .02, 0], hd: [.26, -.22, .06], r: [7, 13, 19.6], h: [.6, .1, .8], ear: .6 }],
    [.53, { root: [0, .4, -.6], tor: [.2, .02, 0], hd: [.26, -.34, .08], r: [7, 13, 16.6], h: [.6, .1, .8], ear: .6 }],
    [.6, { root: [0, .3, -1.2], tor: [.18, .12, 0], hd: [.18, .06, .04], r: [6.8, 12.8, 14.4], h: [.86, .1, .1] }],
    [.68, { root: [0, 0, -.6] }],
    [.75, { root: [-.2, 0, -1.6], tor: [.16, .24, 0], hd: [-.04, .2, 0], bris: -.5, eye: .1, l: [6.4, -7.8, 10.6] }],
    [.8, { root: [0, .2, -.6], tor: [.36, .06, .07], hd: [-.2, .02, -.1], bris: 1, eye: 0, ear: 1 }],
    [.835, { root: [0, -.2, -.5], tor: [-.04, .06, -.07], hd: [.16, .02, .1], bris: .7, eye: 0, ear: -1 }],
    [.87, { root: [0, .1, -.5], tor: [.3, .05, .05], hd: [-.14, 0, -.06], bris: 1, eye: .2, ear: .8 }],
    [.93, { root: [0, 0, -.5], bris: .3 }], [1, {}]]);
  function idle(t) {
    const o = vignette(t), br = sin(TAU * 3 * t);
    o.root[2] += .16 * br; o.tor[1] -= .025 * br; o.r[2] += .2 * sin(TAU * 3 * t - .6); o.l[2] += .18 * sin(TAU * 3 * t - .8);
    o.toss = clamp((t - .445) / .15, 0, 1); if (o.toss >= 1) o.toss = 0;
    o.sniff = bump(t, .05, .2) * sin(t * 200); if (abs(t - .3) < .016) o.eye = 0;
    return o;
  }

  // A quick rolling trot. STRIDE is how far the planted foot travels under the body, so the claws grip the ground
  function trot(t) {
    const o = copy(REST), c = cos(TAU * t), s = sin(TAU * t), two = sin(TAU * 2 * t - 1);
    const foot = (p, y) => {
      p = (p + 1) % 1; if (p < .5) return [STRIDE * (1 - 4 * p), y, 0, p < .1 ? -.3 * (1 - p / .1) : p > .32 ? .8 * ((p - .32) / .18) ** 1.5 : 0];
      const q = (p - .5) * 2, e = q * q * (3 - 2 * q); return [-STRIDE + 2 * STRIDE * (.35 * q + .65 * e), y, 3.1 * sin(PI * q) ** .9, q < .45 ? .8 - 1.7 * q : .035 - .335 * ((q - .45) / .55)];
    };
    o.fr = foot(t, 3.9); o.fl = foot(t + .5, -3.9);
    const bob = -cos(TAU * 2 * (t - .06)), lag = cos(TAU * t - .5);
    o.root = [.3 * sin(TAU * 2 * t), .9 * s, -1.1 + .75 * bob]; o.pel = [-.24 * c, .1, -.09 * s]; o.tor = [.06 + .24 * c, .24 + .03 * two, .1 * s]; o.hd = [-.05 * c, .02 - .05 * bob, -.05 * s];
    o.r = [4.4 - 3.2 * lag, 10.8, 15.8 + .5 * bob + .8 * lag * lag]; o.h = [.92, -.06, -.16 + .14 * lag]; o.l = [5.4 + 3 * lag, -8.6, 11.6 + .8 * lag * lag + .4 * bob];
    o.bris = .12 + .2 * two; o.ear = .5 * sin(TAU * 2 * t - 2); return o;
  }

  // act: 'idle' | 'walk' | 'blow' | 'fall'; t runs 0..1; n picks the throw or the way of falling
  // sway: how far cape and rags trail the body [backward, sideways]
  function pose(act, t = 0, n = 0) {
    if (act === 'walk') return { ...trot(t), dart: 1, sway: [.62 + .16 * sin(TAU * 2 * t - 1.6), .24 * sin(TAU * t - 1.2)] };
    if (act !== 'blow' && act !== 'fall') return { ...idle(t), dart: 1, sway: [.12 + .07 * sin(TAU * 2 * t - .8), .1 * sin(TAU * t - 1.4)] };
    const Q = (act === 'blow' ? MOVES : FALLS)[n], o = Q.at(t), w = Q.at(max(0, t - .06)), d = sub(o.root, w.root);
    o.sway = [clamp(.12 + d[0] * .16 - (o.tor[1] - w.tor[1]) * .5 + abs(o.turn - w.turn) * .5, -.7, 1.1), clamp((o.tor[0] + o.turn - w.tor[0] - w.turn) * .8 - d[1] * .1, -.9, .9)];
    o.dart = act === 'fall' || Q.spray || t < .5 || t >= Q.re ? 1 : 0;
    o.gone = Q.spray && t >= .5 ? 1 - smooth(t, .62, .98) : 0; // quills that flew are regrown before the next attack
    return o;
  }

  // ---------- skeleton
  const HIP = 9.4, THIGH = 4.7, SHIN = 4.6, ARM = 6.5, FORE = 6.4;
  function solve(o) {
    const S = {}, free = o.free || 0, T = o.turn, e = a => euler(a[0] + T, a[1], a[2]);
    S.pR = e(o.pel); S.p = [o.root[0], o.root[1], HIP + o.root[2]]; S.cR = e(o.tor); S.c = add(S.p, mul(S.pR, [0, 0, 1.7]));
    S.hR = e([o.hd[0], o.hd[1] - .24 * cos(o.tor[1]) ** 2, o.hd[2]]);   // chin up, so the face shows from above
    S.n = add(add(S.c, mul(S.cR, [1, 0, 7.6])), mul(S.hR, [1.1, 0, 4.5]));
    S.legs = [[o.fr, 1], [o.fl, -1]].map(([f, y]) => {
      const yaw = T + .24 * y, R = euler(yaw, f[3]), px = f[3] > 0 ? 2.6 : -1.3, q = mul(euler(T), [f[0], f[1], 0]), piv = [q[0] + px * cos(yaw), q[1] + px * sin(yaw), f[2]];
      const hip = add(S.p, mul(S.pR, [0, 2.9 * y, -.6])), [knee, ankle] = reach(hip, add(piv, mul(R, [-px, 0, 1.9])), THIGH, SHIN, add(axis(S.pR, 0), mul(S.pR, [0, .35 * y, 0])));
      knee[2] = max(2, knee[2]); return { hip, knee, ankle, R, y };
    });
    // Hands are set in a frame that turns with the chest; the dying ones ease into plain model space
    const Rz = euler((o.tor[0] + T) * (1 - free)), org = o.root.map(k => k * (1 - free)), place = q => add(org, mul(Rz, q));
    S.arms = [[o.r, 1], [o.l, -1]].map(([q, y]) => {
      const to = place(q); to[2] = max(1.2, to[2]); const sh = add(S.c, mul(S.cR, [.6, 5.7 * y, 5.9]));
      const [elbow, hand] = reach(sh, to, ARM, FORE, add(mul(S.cR, [-.5, .7 * y, -.5]), [0, 0, -.3])); elbow[2] = max(1.6, elbow[2]); return { sh, elbow, hand, y };
    });
    let h = norm(mul(Rz, o.h)), p = S.arms[0].hand; if (free) { h = norm(mix(h, o.ah, free)); p = mix(p, o.ap, free); }
    if (o.toss) { const a = TAU * o.toss, up = norm(add([0, 0, 1], h, -h[2])); p = add(p, [0, 0, 1 + 9.5 * sin(PI * o.toss)]); h = add(mul3(h, cos(a)), up, sin(a)); }
    S.dart = { p, h }; return S;
  }
  const mul3 = (v, k) => v.map(q => q * k);
  // Where the missile appears, in model space: the dart's point, or the middle of the raised quills
  const muzzle = n => { const S = solve(pose('blow', .5, n)); return MOVES[n].spray ? add(S.c, mul(S.cR, [-8, 0, 7])) : add(S.dart.p, S.dart.h, 5); };

  // ---------- materials and small building blocks
  const C = {
    quill: ['#8d6c47', '#6f5236', '#a58457'], pale: '#cbb384', pelt: '#735438', fur: '#b3946b', cream: '#cfb68c', cream2: '#b99a6c', skin: '#b58c78', claw: '#ddcfb4', pink: '#c98f86', nose: '#2b1c22',
    cowl: '#c59a35', cowl2: '#9b7526', cape: '#a9822d', burlap: '#7c5d3d', burlap2: '#664a30', green: '#4a6440', green2: '#3a5136', trews: '#5b5d42', wrap: '#7b5a3c', wrap2: '#553b27',
    hide: '#8c5831', hide2: '#5f3920', brass: '#cdb57c', bark: '#7d5a3c', bark2: '#5c412c', moss: '#7c9034', moss2: '#5d7328', stalk: '#eadfc2', gill: '#c3a5b8', wood: '#a8814f', feather: '#e6d8b6', sash: '#8a4d6e',
  };
  // Frame whose z runs along `z`, with x as near `front` as it can be
  const stand = (z, front = [1, 0, 0]) => { z = norm(z); if (abs(dot(z, front)) > .95) front = [0, 1, 0]; const x = norm(add(front, z, -dot(front, z))); return cols(x, cross(z, x), z); };
  function toadstool(m, R, p, up, s) {
    if (s < .12) return; m.frame(mm(R, stand(up)), p);
    m.cyl(0, 0, -.6, 0, 0, 2.4 * s, .62 * s, .46 * s, C.stalk); m.cyl(0, 0, 2 * s, 0, 0, 2.55 * s, .7 * s, 1.95 * s, C.gill, 'i');
    m.cyl(0, 0, 2.5 * s, 0, 0, 3.2 * s, 2.1 * s, 1.75 * s, 'T'); m.el(0, 0, 3.1 * s, 1.8 * s, 1.8 * s, 1 * s, 'T');
    if (s > .7) for (let i = 0; i < 5; i++) { const a = i * 1.26 + s * 7, r = i ? 1.3 * s : 0; m.el(r * cos(a), r * sin(a), (i ? 3.75 : 4.05) * s, .34 * s, .34 * s, .22 * s, C.stalk); }
  }
  const mm = (A, B) => cols(...[0, 1, 2].map(i => mul(A, axis(B, i))));
  // One quill in the current frame: dark root, lighter shaft and a pale or violet point
  function quill(m, p, d, L, r, c, tip) { const a = add(p, d, L * .6), b = add(p, d, L); m.cyl(...p, ...a, r, r * .68, c); m.cyl(...a, ...b, r * .7, .07, tip); }

  // ---------- quills. Fixed scatter over the back and the crown: [azimuth from straight back, elevation, length, thickness, tip, flies]
  const COAT = [], CROWN = [];
  [[-.45, 6, 1.45], [-.05, 8, 1.65], [.35, 9, 1.65], [.75, 8, 1.4], [1.15, 4, .9]].forEach(([e, n, w], r) => { for (let i = 0; i < n; i++) {
    const k = r * 11 + i, a = ((i + .5) / n * 2 - 1) * w + .16 * (wob(k) - .5), great = (k * 7) % 4 === 0;
    COAT.push([a, e + .16 * (wob(k + 50) - .5), great ? 7.6 + 2 * wob(k + 90) : 4.6 + 2 * wob(k + 90), great ? .84 : .6, great ? 'T' : C.pale, k % 2]);
  } });
  [[.2, 7, 1.7], [.62, 8, 1.9], [1.02, 7, 2.3], [1.4, 5, 2.7]].forEach(([e, n, w], r) => { for (let i = 0; i < n; i++) {
    const k = 60 + r * 9 + i, a = ((i + .5) / n * 2 - 1) * w + .2 * (wob(k) - .5), great = (k * 5) % 6 === 0;
    CROWN.push([a, e + .14 * (wob(k + 50) - .5), great ? 6 : 3.3 + 1.5 * wob(k + 90), great ? .72 : .52, great ? 'T' : C.pale]);
  } });
  function coat(m, L, [x, y, z], [rx, ry, rz], o, lay) {
    const b = o.bris;
    L.forEach(([a, e, l, r, tip, flies], i) => {
      const n = [-cos(a) * cos(e), sin(a) * cos(e), sin(e)], q = [x + n[0] * rx * .9, y + n[1] * ry * .9, z + n[2] * rz * .9];
      const d = norm(add(add(n, lay, .62 - .55 * b), [0, 0, 0])), g = flies && o.gone ? 1 - .82 * o.gone : 1;
      quill(m, q, d, l * (1 + .13 * b) * g, r, C.quill[i % 3], g < .6 ? C.quill[1] : tip);
    });
  }

  // ---------- body
  function leg(m, S, L) {
    const at = f => mix(L.knee, L.ankle, f), y = L.y; m.frame();
    m.limb(...L.hip, ...L.knee, 2.9, 2.5, C.trews, 'n'); m.el(...add(mix(L.hip, L.knee, .8), [0, 0, -.3]), 3, 3, 2.7, C.trews, 'n');
    m.cyl(...at(.1), ...at(.34), 2.5, 1.75, C.burlap2, 'n'); m.cyl(...at(.2), ...at(1), 1.6, 1.4, C.wrap, 'n');
    m.frame(stand(sub(L.knee, L.ankle), axis(L.R, 0)), L.ankle); for (let i = 0; i < 3; i++) m.cyl(0, 0, .2 + i * 1.05, .18, .2 * (i & 1 ? 1 : -1), .68 + i * 1.05, 1.72, 1.72, i & 1 ? C.wrap2 : C.wrap);
    // Bare paw with splayed toes and long digging claws
    m.frame(L.R, L.ankle); m.el(.5, 0, -.7, 2.3, 1.75, 1.2, C.skin, 'n'); m.cyl(-.2, 0, -.5, .1, 0, .5, 1.8, 1.6, C.wrap2);
    for (const [a, l] of [[-.5, 3], [0, 3.5], [.5, 3]]) { const u = cos(a), v = sin(a); m.limb(1.1 * u, 1.5 * v, -.9, l * u, l * v, -1.2, .85, .72, C.skin); m.cyl(l * u, l * v, -1, (l + 1.5) * u, (l + 1.5) * v, -1.7, .42, .06, C.claw); }
  }

  // Ragged strips of burlap over a green undertunic, pushed out by the thighs
  function skirt(m, o, S) {
    m.frame(S.pR, S.p); m.el(0, 0, 0, 5, 5.5, 3.4, C.burlap2, 'n'); m.cyl(0, 0, -2.6, 0, 0, 1.4, 5.5, 5.1, C.burlap2, 'n');
    const I = [S.pR[0], S.pR[3], S.pR[6], S.pR[1], S.pR[4], S.pR[7], S.pR[2], S.pR[5], S.pR[8]], N = 13, up = S.pR[8];
    const knees = S.legs.map(L => [mul(I, sub(L.knee, L.hip))[0], L.y]);
    for (let i = 0; i < N; i++) {
      const a = i / N * TAU, ca = cos(a), sa = sin(a), n = [ca, sa, 0]; let k = .2; for (const [x, y] of knees) if (sa * y > -.25) k = max(k, .2 + x * ca * .13);
      const dn = norm([ca * k - o.sway[0] * .3 * up, sa * k - o.sway[1] * .25, -1]), tn = [sa, -ca, 0], z = mul3(dn, -1), out = norm(add(n, z, -dot(n, z))), L = 3.9 + 1.9 * wob(i + 20), w = 1.75, front = i === 0;
      m.frame(mm(S.pR, cols(cross(out, z), out, z)), add(S.p, mul(S.pR, [ca * 5, sa * 5.4, .6])));
      plateXZ(m, [[-w, .4], [w, .4], [w * 1.12, -L * .66], [w * (.9 * wob(i + 40) - .3), -L], [-w * 1.1, -L * .7]], .34, front || i === 5 ? C.green : i & 1 ? C.burlap : C.burlap2, 'n');
    }
    // Belts: a plum sash under brown leather with a buckle, and all that hangs from them
    m.frame(S.pR, S.p); m.cyl(0, 0, .6, 0, 0, 1.5, 5.75, 5.7, C.sash, 't'); m.cyl(0, 0, 1.3, 0, 0, 2.6, 5.8, 5.6, C.hide); m.box(5.8, .4, 1.9, .3, 1.15, .95, C.brass, 'm'); m.box(6, .4, 1.9, .25, .6, .45, C.hide2);
    const s = o.sway, hang = (x, y, l) => [x - s[0] * l * .3 + .2, y - s[1] * l * .3, .8 - l];
    m.box(4.2, -4.3, -.7, 1.3, 2, 1.8, C.hide, 'n', 0, -.75); m.box(4.7, -4.75, .5, 1.1, 2.2, .85, C.hide2, '', 0, -.75); m.el(5.6, -5.6, -.2, .45, .45, .45, C.brass, 'm'); // dart pouch
    m.box(3.7, 4.8, -.2, 1, 1.5, 1.4, C.hide, 'n', 0, .9); m.el(...hang(5.7, 2.9, 1.6), 1.2, 1.25, 1.45, C.brass, 'n'); m.el(...hang(5.7, 2.9, .2), .7, .75, .4, C.hide2);
    m.cyl(...hang(6, -1.7, 0), ...hang(6, -1.7, 1.6), .2, .2, C.hide2); m.el(...hang(6, -1.7, 2.7), .8, .85, 1.25, '#c7a052', 'k');       // seed-cone charm
    for (const [a, z, r] of [[.98, -2.1, 2.3], [1.35, -3.2, 1.9], [-1.15, -2.4, 2.7], [-1.45, -3.6, 2.2], [-.85, -3.7, 1.9]]) { const x = cos(a) * 5.6, y = sin(a) * 6.3; m.cyl(x, y, z - .5, x, y, z, r * .6, r, C.gill, 'i'); m.cyl(x, y, z, x, y, z + .55, r, r * .72, 'T'); }
  }

  function trunk(m, o, S) {
    m.frame(S.cR, S.c);
    m.el(.5, 0, 1.6, 5.2, 5.6, 4.4, C.burlap, 'n'); m.el(.4, 0, 5, 4.6, 5.7, 4, C.burlap, 'n'); m.el(2.2, .3, 2.6, 3.8, 2.4, 4.4, C.green, 'n');
    const B = [[1.4, 4.4, 7.4], [4.7, 2.4, 5.4], [6, -.4, 2.8], [5.1, -3.2, .5]]; for (let i = 0; i < 3; i++) m.limb(...B[i], ...B[i + 1], .72, .72, C.hide); m.box(5.7, .9, 4.1, .35, .9, .9, C.brass, 'm');
    // Pelt of the back and its quills, with moss and toadstools rooted between them
    m.el(-2.6, 0, 4.4, 4.9, 6, 6.4, C.pelt, 'f'); coat(m, COAT, [-2.6, 0, 4.4], [4.9, 6, 6.4], o, [-.5, 0, -.15 - .5 * max(0, -o.bris)]);
    for (const [x, y, z, r] of [[-1.2, -5.2, 8.6, 2.3], [-3.4, -4, 9.4, 2.2], [1.6, -5.4, 7.6, 1.6], [-4.4, 1.6, 9.8, 1.8]]) m.el(x, y, z, r, r, r * .75, r > 2 ? C.moss : C.moss2, 'f');
    const on = q => add(S.c, mul(S.cR, q)); toadstool(m, S.cR, on([-1.6, -5.4, 9.8]), [-.1, -.32, 1], 1.35); toadstool(m, S.cR, on([.8, -6.6, 8.8]), [.1, -.6, 1], .85); toadstool(m, S.cR, on([-4.6, -5.4, 8.6]), [-.5, -.5, 1], .72);
    // Mustard cowl, its torn front, and a carved spiral brooch
    m.frame(S.cR, S.c); m.el(.9, 0, 7.2, 5.5, 6.3, 2.3, C.cowl, 'n'); m.el(1.1, 0, 8.5, 4.9, 5.4, 1.8, C.cowl2, 'n'); m.limb(4.6, 3.8, 7, 5.7, -.6, 6, 1.5, 1.5, C.cowl, 'n'); m.limb(5.7, -.6, 6, 4, -4.4, 7, 1.5, 1.6, C.cowl, 'n');
    for (const [x, y, l] of [[4.7, 3.4, 2.8], [5.5, 1.8, 3.6], [5.9, .2, 3], [5.2, -2.4, 2.2], [2.6, 5.6, 2.6], [-.2, 6.2, 2.2], [2.4, -5.6, 2]]) m.cyl(x, y, 6.6, x + .3, y * 1.05, 6.6 - l, 1.5, .15, y > 3 || y < -2 ? C.cowl2 : C.cowl, 'n');
    m.cyl(6.6, -.7, 6.2, 7.4, -.7, 6.3, 1.5, 1.4, C.stalk); m.cyl(7.35, -.7, 6.3, 7.5, -.7, 6.3, .95, .95, C.hide2); m.cyl(7.45, -.7, 6.3, 7.62, -.7, 6.3, .55, .5, C.stalk);
    if (o.sprout) for (const [q, s] of [[[-7.4, 2, 6], 1.1], [[-7.6, -1.6, 3], .85], [[5.4, 3, 3.4], 1], [[6, -2, 1], .75]]) toadstool(m, S.cR, on(q), [q[0] > 0 ? 1 : -1, 0, .1], s * o.sprout);
  }

  // Cape: a torn sheet hung from the right of the cowl, laid row by row from the lagging sway and lifted off the pelt
  function cape(m, o, S) {
    const N = 6, ROWS = 5, G = [], lie = 1 - max(0, S.cR[8]), back = mul(euler(o.tor[0] + o.turn), [-1, 0, 0]), side = mul(euler(o.tor[0] + o.turn), [0, 1, 0]), mid = add(S.c, mul(S.cR, [-1.4, 0, 3.4])), low = mul(S.cR, [0, 0, -1]);
    for (let j = 0; j < N; j++) {
      const g = j / (N - 1), a = .1 + 1.5 * g; let v = add(S.c, mul(S.cR, [.8 - 6 * cos(a), 6.6 * sin(a), 7])); const col = [v];
      for (let i = 1; i <= ROWS; i++) {
        const k = i / ROWS, d = norm(add(add(mix([0, 0, -1], low, lie), back, clamp(o.sway[0], -.3, 1.2) * (.5 + .7 * k) + .16), side, .2 * g - clamp(o.sway[1], -.8, .8) * (.4 + .6 * k) + .14 * sin(j * 2.1 + k * 3)));
        v = add(v, d, 2.65 - .28 * (j & 1)); const q = sub(v, mid), D = len(q), r = 7.2 + .4 * (j & 1); if (D < r) v = add(mid, q, r / (D || 1)); if (v[2] < .5) v[2] = .5; col.push(v);
      }
      G.push(col);
    }
    const at = (i, j) => G[clamp(j, 0, N - 1)][clamp(i, 0, ROWS)], nn = (i, j) => norm(cross(sub(at(i, j + 1), at(i, j - 1)), sub(at(i + 1, j), at(i - 1, j)))), tn = (i, j) => (j & 1 ? 1.1 : .82) - .03 * i;
    for (let i = 0; i < ROWS; i++) for (let j = 0; j < N - 1; j++) {
      const a = at(i, j), b = at(i, j + 1), c = at(i + 1, j), e = at(i + 1, j + 1), l = mix(a, c, .5), r = mix(b, e, .5), t = mix(a, b, .5), u = mix(c, e, .5), dv = sub(u, t), dn = norm(dv), ac = sub(r, l), y = norm(add(ac, dn, -dot(ac, dn))), x = cross(dn, y), hw = len(ac) / 2, hh = len(dv) / 2;
      if (hw < .2 || hh < .2) continue; const K = [[i, j], [i, j + 1], [i + 1, j], [i + 1, j + 1]];
      m.frame(cols(x, y, mul3(dn, -1)), mix(t, u, .5)); m.box(0, 0, 0, .3, hw + .1, hh + .16, C.cape, 'n'); Object.assign(m.p[m.p.length - 1], { sn: K.map(q => nn(...q)), tone: K.map(q => tn(...q)), hw, hh });
      if (i === ROWS - 1) { const L = 1.2 + 2.4 * wob(j + 70); m.frame(cols(y, mul3(x, -1), mul3(dn, -1)), u); plateXZ(m, [[-hw, .3], [hw, .3], [hw * .5, -L * .5], [hw * (wob(j + 60) - .5), -L], [-hw * .7, -L * .4]], .28, j & 1 ? C.cape : C.cowl2, 'n'); }
    }
  }

  function arm(m, S, A, o) {
    const at = f => mix(A.elbow, A.hand, f), f = norm(sub(A.hand, A.elbow)), y = A.y; m.frame();
    m.limb(...A.sh, ...A.elbow, 2.5, 2.05, C.green, 'n'); m.cyl(...mix(A.sh, A.elbow, .55), ...mix(A.sh, A.elbow, .98), 2.3, 2.6, C.green2, 'n');
    m.cyl(...at(0), ...at(.9), 1.75, 1.4, C.fur, 'f');
    // Bracer of split bark bound with root cord
    const R = stand(mul3(f, -1), axis(S.cR, 0)); m.frame(R, A.elbow); m.cyl(0, 0, -1.3, 0, 0, -4.4, 2.05, 1.85, C.bark2, 'e');
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + .3, l = .5 * wob(i + 30); m.box(1.95 * cos(a), 1.95 * sin(a), -2.8 + l, .42, .92, 1.75, i & 1 ? C.bark : C.bark2, 'e', 0, a); }
    for (const z of [-2, -3.7]) m.cyl(0, 0, z - .2, 0, 0, z + .2, 2.42, 2.42, C.brass, 't');
    if (y < 0) { m.el(0, -2.2, -1.6, 1, .8, 1.1, C.moss, 'f'); m.frame(); }
    // Paw, fingers curled round a dart, or open just after the throw
    const grip = y < 0 || o.dart > .5 && !o.toss && !(o.free > .4), side = norm(cross(f, abs(f[2]) > .9 ? [1, 0, 0] : [0, 0, 1])), P = cols(f, side, cross(f, side)); m.frame(P, A.hand); m.el(.1, 0, 0, 1.6, 1.4, 1.2, C.skin);
    for (const q of [-.9, 0, .9]) { const k = grip ? [1.7, q, -.9] : [2.5, q * 1.35, -.1]; m.limb(.9, q, .1, ...k, .6, .5, C.skin); m.cyl(...k, k[0] + (grip ? -.3 : 1), k[1], k[2] - .6, .36, .05, C.claw); }
    m.limb(.2, -1 * y, -.2, 1.3, -1.5 * y, -.8, .58, .46, C.skin);
    if (y < 0 && !(o.free > .4)) for (const [a, d] of [[-.12, 0], [.2, .5]]) dart(m, add(A.hand, mul(S.cR, [.4 + d, 0, -.3 * d])), mul(S.cR, [.45 + a, -.62, -.62 + a]), .86); // spares
  }

  function dart(m, p, h, s = 1) {
    m.frame(stand(h, [0, 0, 1]), p); m.cyl(0, 0, -5 * s, 0, 0, 3.6 * s, .42, .42, C.wood); m.cyl(0, 0, 2.6 * s, 0, 0, 3.7 * s, .66, .62, C.hide2);
    m.cyl(0, 0, 3.4 * s, 0, 0, 4.6 * s, .5, 1.05, 'D'); m.cyl(0, 0, 4.6 * s, 0, 0, 7.4 * s, 1.05, .06, 'T', 'm');
    for (const a of [0, PI / 2]) m.box(0, 0, -4.4 * s, .14, 1.15, 1.35 * s, C.feather, '', 0, a);
  }

  function head(m, o, S) {
    m.frame(S.hR, S.n); const R = S.hR, sn = .16 * (o.sniff || 0);
    m.el(-1.1, 0, .5, 5.2, 5.8, 5.3, C.pelt, 'f'); m.el(1.6, 0, -.6, 4.5, 5.3, 4.3, C.cream, 'y'); m.el(2.2, 0, 2.2, 3.1, 3.3, 2.1, C.cream2, 'y');
    for (const y of [1, -1]) { m.el(3.1, 2.8 * y, -2, 2.4, 2.4, 2, C.cream, 'y'); for (const [q, l] of [[-.6, 6.9], [-2.4, 6.6], [-4, 5.6]]) m.cyl(1.4, 4 * y, q, .2, l * y, q - 1, 1.4, .1, C.cream, 'y'); }
    m.cyl(3.4, 0, -.9, 8.2, 0, -1.1 + sn, 3.2, 1.35, C.cream, 'y'); m.el(8, 0, -1.1 + sn, 1.4, 1.4, 1.3, C.cream2, 'y'); m.el(9, 0, -.5 + sn, 1.1, 1.3, 1, C.nose, 'm'); m.limb(4.6, 0, 1.2, 7.4, 0, .1 + sn, 1.3, .9, C.cream2, 'y');
    for (const y of [1, -1]) {
      m.limb(7.9, 0, -2.4, 6.7, 1.7 * y, -2.2, .28, .26, C.hide2); m.limb(6.7, 1.7 * y, -2.2, 5.5, 3.4 * y, -.95, .26, .22, C.hide2);   // smile
      if (o.eye > .45) { m.el(4.9, 2.7 * y, .7, 1.05, 1.1, 1.25 * min(1, o.eye), C.nose); m.el(5.75, 2.7 * y - .1, 1.3, .36, .4, .42, '#fffaf0', 'g'); m.limb(4.75, 1.8 * y, 2.95, 3.8, 3.7 * y, 2.6, .34, .28, C.quill[1]); }
      else m.limb(5.7, 1.9 * y, .4, 5, 3.6 * y, .5, .34, .28, C.nose);
      const t = o.ear * .5; m.frame(mm(R, euler(-.35 * y, -.1 - t * .5, -.4 * y - t * .3 * y)), add(S.n, mul(R, [.5, 4.9 * y, 3])));   // round ears
      m.el(0, 0, .8, .95, 1.9, 2.1, C.pelt, 'n'); m.el(.55, 0, .8, .7, 1.35, 1.5, C.pink); m.frame(R, S.n);
    }
    coat(m, CROWN, [-1.1, 0, .5], [5.2, 5.8, 5.3], o, [-.75, 0, .1 - .4 * max(0, -o.bris)]);
    for (const [x, y, z, r] of [[-.4, 3, 5, 1.7], [-1.8, 4.2, 4, 1.5], [.6, -1.6, 5.3, 1.3], [-2.4, -2.6, 5, 1.4]]) m.el(x, y, z, r, r, r * .7, y > 0 ? C.moss : C.moss2, 'f');
    const on = q => add(S.n, mul(R, q)); toadstool(m, R, on([-.4, 3.9, 5.3]), [0, .35, 1], .95); toadstool(m, R, on([-1.8, 5, 4.2]), [-.2, .8, 1], .62); toadstool(m, R, on([.9, 2.3, 5.4]), [.3, .1, 1], .5);
  }

  function draw(m, p) {
    const o = pose(p.act || 'idle', p.t, p.n), S = solve(o);
    for (const L of S.legs) leg(m, S, L); skirt(m, o, S); cape(m, o, S); trunk(m, o, S); for (const A of S.arms) arm(m, S, A, o); head(m, o, S);
    if (o.dart > .5) dart(m, S.dart.p, S.dart.h); m.frame();
  }
  M.quillback = draw;
  return { FRAMES, IDLE_T, STRIDE, COMBO, COMBO_B, COMBO_A, FALL_T, MOVES, FALLS, pose, solve, muzzle };
})();
