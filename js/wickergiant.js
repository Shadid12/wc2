// The Concord Wicker Giant: a colossal horned effigy of woven willow over an iron-banded timber frame.
// A hearth smoulders behind the bars in its chest, ropes and gears drive the joints, and it fights with
// a smouldering siege mallet. x = forward, y = right (mallet) side, z = up.
const WickerGiant = (() => {
  const { add, sub, dot, len, norm, cross, mix, clamp, mul, cols, axis, euler, reach, track, copy, bump } = Swordsman.kit;
  const { sin, cos, PI } = Math, TAU = PI * 2;
  const smooth = (t, a, b) => { const k = clamp((t - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };

  const FRAMES = { i: 30, w: 20, k: 26, pre: 12, d: 28 }, IDLE_T = 4.8, STRIDE = 10.5;
  const COMBO = [0, 1, 2], COMBO_B = [2, 0, 2, 1], FALL_T = [2.1, 1.95];

  // ---------- poses
  // root: pelvis offset; pel/tor/hd: [yaw, pitch, roll]; fr/fl: feet [x, y, z, toe-down pitch]
  // r/l: hands, turned with the chest; h: where the mallet points; grip: 1 puts the left hand on the haft
  // fire: strength of the hearth, 0 is dead coals
  const REST = {
    root: [0, 0, -1.6], pel: [.12, .04, 0], tor: [.2, .1, 0], hd: [0, .1, 0],
    fr: [-4.5, 9.6, 0, 0], fl: [5.5, -9.2, 0, 0],
    r: [10, 17, 23], h: [.66, -.3, -.6], l: [8, -19, 22], grip: 0, fire: 1,
  };

  const MOVES = [
    // Mallet hauled up behind the right shoulder, then a long step into a falling diagonal sweep
    { name: 'siege sweep', keys: [[0, {}],
      [.15, { root: [-1.6, 1.6, -3.4], pel: [.3, .08, .03], tor: [.6, .24, .08], hd: [.04, .12, 0], r: [9, 15, 26], h: [.5, .5, .1], l: [14, -6, 27], grip: .8, fire: 1.1 }],
      [.33, { root: [-4.6, 2.8, -1.8], pel: [.55, -.04, 0], tor: [1.05, -.02, -.1], hd: [.2, .04, -.04], fr: [-7, 10, 0, .06], fl: [9, -9.4, 4.6, -.2], r: [4, 12, 39], h: [-.5, .42, .76], grip: 1, fire: 1.35 }],
      [.41, { root: [-.6, 1.4, -.8], pel: [.4, 0, 0], tor: [.86, .04, -.1], hd: [.1, .1, 0], fr: [-7, 10, 0, .22], fl: [14.6, -9.4, 4, -.3], r: [6, 13, 39], h: [-.2, .82, .54], grip: 1, fire: 1.4 }],
      [.5, { root: [8, -1.4, -4.8], pel: [-.2, .16, 0], tor: [-.3, .42, .1], hd: [0, .24, .02], fl: [17, -9.2, 0, 0], fr: [-6, 9.8, 0, .5], r: [18, 6, 24], h: [.95, .06, -.3], grip: 1, fire: 1.7 }, true],
      [.6, { root: [9.2, -2.6, -5.6], pel: [-.4, .2, 0], tor: [-.88, .46, .16], hd: [-.14, .28, .04], fl: [17, -9.2, 0, 0], fr: [-5.6, 9.8, 0, .62], r: [15, 1, 21], h: [.66, -.7, -.28], grip: 1, fire: 1.3 }],
      [.76, { root: [6.4, -1, -4], pel: [-.16, .14, 0], tor: [-.5, .34, .08], hd: [-.04, .2, 0], fl: [16, -9.2, 0, 0], fr: [-5, 9.7, 0, .36], r: [14, 7, 21], h: [.78, -.4, -.46], grip: .9, fire: 1 }],
      [.9, { root: [2, .2, -2.4], tor: [-.02, .22, .02], fl: [9.4, -9.2, 2.6, -.12], fr: [-4.6, 9.6, 0, .06], r: [11, 14.6, 22], h: [.7, -.34, -.54], l: [11, -13, 24], grip: .25 }],
      [1, {}]] },
    // Wound up across the body to the left, the right foot swings through and the mallet comes back level
    { name: 'returning backhand', keys: [[0, {}],
      [.15, { root: [-1, -1.6, -3.2], pel: [-.2, .08, 0], tor: [-.45, .24, -.05], hd: [0, .12, 0], r: [14, 8, 26], h: [.6, -.74, -.1], l: [15, -8, 28], grip: .9, fire: 1.1 }],
      [.33, { root: [-3.4, -3, -2.4], pel: [-.5, .02, 0], tor: [-1, .08, .1], hd: [-.18, .08, .04], fl: [4, -9.8, 0, .04], fr: [-1, 9.8, 3.4, .1], r: [13, 3, 32], h: [-.1, -.94, .34], grip: 1, fire: 1.35 }],
      [.41, { root: [.6, -2.2, -2], pel: [-.36, .06, 0], tor: [-.86, .14, .08], hd: [-.08, .12, 0], fl: [4, -9.8, 0, .12], fr: [8, 10, 4.2, -.24], r: [15, 2, 31], h: [.24, -.95, .2], grip: 1, fire: 1.4 }],
      [.5, { root: [7.4, .8, -4], pel: [.24, .12, 0], tor: [.16, .3, -.04], hd: [0, .2, 0], fr: [15.6, 9.8, 0, 0], fl: [-2, -9.4, 0, .46], r: [18, 8, 26], h: [.97, -.08, -.2], grip: 1, fire: 1.7 }, true],
      [.61, { root: [8, 2.4, -4.2], pel: [.46, .08, 0], tor: [.84, .2, -.12], hd: [.16, .16, -.04], fr: [15.6, 9.8, 0, 0], fl: [-2, -9.4, 0, .6], r: [14, 12, 27], h: [.62, .78, .06], l: [16, -6, 28], grip: .85, fire: 1.3 }],
      [.76, { root: [5.4, 1.2, -3.2], pel: [.3, .08, 0], tor: [.56, .2, -.04], hd: [.08, .14, 0], fr: [15, 9.7, 0, 0], fl: [-1, -9.3, 0, .3], r: [12, 15, 24], h: [.8, .42, -.36], l: [14, -12, 26], grip: .3, fire: 1 }],
      [.9, { root: [1.8, .2, -2.2], fr: [2.6, 9.6, 2.6, .1], fl: [2.6, -9.2, 0, 0], tor: [.32, .18, 0], r: [10.6, 16.4, 23], h: [.72, -.08, -.54], grip: 0 }],
      [1, {}]] },
    // The wall-breaker: heaved right overhead, held for a breath, and dropped with all of its weight
    { name: 'wall-breaker', slam: true, keys: [[0, {}],
      [.14, { root: [-1.4, .4, -5], pel: [.1, .16, 0], tor: [.16, .38, 0], hd: [0, .12, 0], r: [15, 8, 22], h: [.8, -.16, -.3], l: [16, -5, 24], grip: .9, fire: 1.1 }],
      [.32, { root: [-4.4, .4, .2], pel: [.12, -.14, 0], tor: [.18, -.3, 0], hd: [0, -.12, 0], fr: [-7, 9.8, 0, .16], fl: [8.4, -9.2, 4.6, -.2], r: [3, 5, 56], h: [-.62, -.08, .78], grip: 1, fire: 1.5 }],
      [.41, { root: [-1, .2, 1], pel: [.08, -.12, 0], tor: [.12, -.26, 0], hd: [0, .02, 0], fr: [-7, 9.8, 0, .4], fl: [14, -9.2, 5.2, -.34], r: [5, 4.6, 58], h: [-.72, -.06, .69], grip: 1, fire: 1.6 }],
      [.455, { root: [3, .1, -1], pel: [0, .02, 0], tor: [.02, .1, 0], hd: [0, .14, 0], fr: [-6.8, 9.7, 0, .5], fl: [15.8, -9.2, 2.6, -.2], r: [15, 4.6, 48], h: [.3, -.06, .95], grip: 1, fire: 1.8 }],
      [.5, { root: [8, 0, -6], pel: [-.08, .26, 0], tor: [-.1, .62, 0], hd: [0, .34, 0], fl: [16.6, -9.2, 0, 0], fr: [-6.4, 9.6, 0, .56], r: [20, 4.4, 20], h: [.94, -.05, -.34], grip: 1, fire: 1.9 }, true],
      [.56, { root: [8.6, 0, -7.6], pel: [-.1, .32, 0], tor: [-.12, .74, 0], hd: [0, .46, 0], fl: [16.6, -9.2, 0, 0], fr: [-6.4, 9.6, 0, .66], r: [19, 4.4, 16.4], h: [.95, -.05, -.32], grip: 1, fire: 1.5 }],
      [.64, { root: [8.2, 0, -6.6], pel: [-.08, .28, 0], tor: [-.1, .66, 0], hd: [0, .34, 0], fl: [16.6, -9.2, 0, 0], fr: [-6.2, 9.6, 0, .58], r: [18.6, 4.8, 18.4], h: [.94, -.06, -.34], grip: 1, fire: 1.2 }],
      [.79, { root: [5, .4, -4], pel: [.02, .16, 0], tor: [.06, .36, 0], hd: [0, .18, 0], fl: [14, -9.2, 1.4, -.1], fr: [-5, 9.6, 0, .26], r: [15, 9, 21], h: [.86, -.16, -.46], l: [15, -8, 24], grip: .8, fire: 1 }],
      [.91, { root: [1.6, .2, -2.4], fl: [7.6, -9.2, 1.8, 0], tor: [.16, .22, 0], r: [11.4, 15, 22.6], h: [.72, -.28, -.56], l: [10, -16, 23], grip: .15 }],
      [1, {}]] },
  ].map(q => ({ ...q, at: track(REST, q.keys) }));

  // ---------- deaths. free: the mallet has left the hand and lies at ap pointing along ah
  const LOOSE = { ...REST, free: 0, ap: [10, 17, 23], ah: [.66, -.3, -.6] };
  const FALLS = [
    // The hearth flares and gutters, the knees give, it kneels swaying, then goes down on its face
    { big: true, wreck: [4, 16, 28, 40, 50], thud: .72, clang: .37, drop: [30, 24], at: track(LOOSE, [[0, {}],
      [.07, { root: [-3.4, .6, -1.4], pel: [.1, -.12, 0], tor: [.36, -.26, .12], hd: [.24, -.42, .1], fr: [-6, 9.8, 0, 0], r: [10, 21, 31], h: [.7, .2, -.3], l: [9, -22, 35], fire: 2, ap: [8, 22, 30], ah: [.8, .3, -.2] }],
      [.19, { root: [-2, 1.2, -4.6], pel: [.08, .06, .04], tor: [.2, .22, .12], hd: [.02, .5, .1], r: [9, 19, 22], l: [9, -19, 24], free: 1, fire: .9, ap: [14, 23, 20], ah: [.86, .24, -.4] }],
      [.31, { root: [-1.6, .6, -11.6], pel: [.02, .14, 0], tor: [.08, .36, -.02], hd: [0, .66, 0], fr: [-13, 9.4, 1, 1.15], fl: [-9, -9.2, 1, 1.15], r: [9, 17, 15], l: [9, -17.6, 16], fire: .6, ap: [17, 24, 8], ah: [.9, .3, -.2] }],
      [.37, { root: [-1.2, .4, -12.8], tor: [.02, .44, -.06], hd: [-.04, .8, -.06], r: [9, 16.6, 10.6], l: [9, -17, 11.4], fire: .7, ap: [18, 24.4, 5], ah: [.95, .3, .01] }],
      [.47, { root: [-2, -.6, -12], pel: [0, .04, -.03], tor: [-.06, .14, -.14], hd: [-.12, .2, -.16], r: [8, 17.4, 13], l: [7, -18, 12], fire: .5, ap: [18.4, 24.8, 5], ah: [.95, .31, 0] }],
      [.58, { root: [0, .2, -12.6], pel: [0, .34, .02], tor: [-.08, .6, -.04], hd: [-.12, .8, -.12], r: [14, 17, 14], l: [13, -18, 14], fire: .4 }],
      [.72, { root: [7, 0, -16], pel: [0, 1.36, -.02], tor: [-.1, 1.5, -.06], hd: [-.3, 1.2, -.1], fr: [-13, 9.8, 1.6, 1.3], fl: [-10, -9.4, 1.6, 1.3], r: [31, 21, 4], l: [29, -23, 4], fire: 1.1 }, true],
      [.8, { root: [7.4, 0, -14.6], pel: [0, 1.4, 0], tor: [-.12, 1.44, -.02], hd: [-.44, 1.18, -.1], fr: [-13.4, 10.2, 3, 1.25], fl: [-10.4, -9.6, 2.4, 1.25], r: [32, 22, 5.6], l: [30, -24, 5], fire: .5 }],
      [.89, { root: [7.6, 0, -16.2], pel: [0, 1.5, 0], tor: [-.12, 1.56, -.02], hd: [-.6, 1.34, -.08], fr: [-13.8, 10.6, 1.2, 1.4], fl: [-10.4, -10, 1.2, 1.4], r: [32.6, 22.6, 3.4], l: [30.4, -24.6, 3.4], fire: .22 }],
      [1, { fire: 0 }]], true) },
    // Rocked onto its heels, arms wheeling, it teeters and crashes flat on its back
    { big: true, wreck: [-8, -20, -32, -44, -52], thud: .56, clang: .66, drop: [-10, 36], at: track(LOOSE, [[0, {}],
      [.09, { root: [-4, .6, -1.6], pel: [.08, -.16, 0], tor: [.4, -.38, .14], hd: [.1, .1, .04], fr: [-6.4, 9.8, 0, 0], r: [8, 22, 38], h: [.5, .4, .7], l: [8, -23, 38], fire: 2.1, ap: [6, 24, 37], ah: [.5, .5, .7] }],
      [.24, { root: [-10, .6, -3], pel: [.06, -.24, .03], tor: [.26, -.46, .08], hd: [.06, -.12, 0], fr: [-15.4, 10, 0, 0], fl: [3, -9.6, 1.6, -.4], r: [2, 25, 46], l: [6, -26, 42], free: 1, fire: 1.2, ap: [-4, 29, 44], ah: [-.4, .5, .77] }],
      [.36, { root: [-13.4, .4, -5.6], pel: [.04, -.5, .03], tor: [.18, -.72, .05], hd: [.06, -.34, 0], fr: [-14.6, 10, 0, -.3], fl: [6, -9.8, 5.6, -.7], r: [-3, 27, 46], l: [4, -27, 45], fire: .9, ap: [-10, 33, 38], ah: [-.86, .36, .2] }],
      [.56, { root: [-13, 0, -16], pel: [0, -1.46, 0], tor: [.06, -1.52, .02], hd: [.05, -1.5, 0], fr: [4.6, 10.4, 5.6, -1.1], fl: [7, -9.8, 9, -1.2], r: [-33, 24, 5], l: [-29, -25, 5], fire: 1.2, ap: [-18, 36, 13], ah: [-.2, .4, -.8] }, true],
      [.66, { root: [-12.4, 0, -14.4], pel: [0, -1.4, 0], tor: [.06, -1.42, .02], hd: [.12, -1.2, .04], fr: [6, 11, 3, -1.1], fl: [4, -9.8, 3.4, -.6], r: [-33, 25, 7], l: [-29, -26, 6], fire: .6, ap: [-20, 37, 5.4], ah: [.5, .86, -.06] }],
      [.77, { root: [-12, 0, -16.2], pel: [0, -1.5, 0], tor: [.06, -1.56, .02], hd: [.34, -1.46, .1], fr: [7, 11.6, .8, -1.2], fl: [2, -10, 0, -.05], r: [-33, 26, 3.6], l: [-29, -26.6, 3.6], fire: .3, ap: [-20.4, 37.4, 5], ah: [.56, .83, 0] }],
      [.89, { hd: [.56, -1.46, .14], fr: [7.6, 12.4, .4, -1.25], fl: [2.4, -10.8, 0, 0], fire: .12 }],
      [1, { fire: 0 }]], true) },
  ];

  // The chest works like a bellows: it swells slowly and the hearth brightens as it draws
  function idle(t) {
    const o = copy(REST), s = sin(TAU * t), br = sin(TAU * 2 * t), late = sin(TAU * 2 * t - .9);
    const scan = bump(t, .06, .46), heft = bump(t, .56, .94);
    o.root = [.3 * br, 1.3 * s, -1.7 + .5 * br - .35 * s * s];
    o.pel = [.12 + .03 * s, .04, -.035 * s];
    o.tor = [.2 + .05 * s - .1 * scan, .11 - .05 * br, .03 * s];
    o.hd = [-.42 * scan + .2 * heft, .1 + .04 * late + .1 * heft, -.06 * scan];
    o.r = [10 + .5 * heft, 17 + .3 * s, 23 + .5 * late + 2.4 * heft];
    o.h = [.66, -.3 + .1 * heft, -.6 + .12 * heft + .015 * late];
    o.l = [8 + 1.4 * scan, -19 - .4 * s, 22 + .6 * late + 1.2 * scan];
    o.curl = .5 + .4 * sin(TAU * 2 * t - 1.6);
    o.fire = 1 + .22 * br;
    return o;
  }

  // Ponderous tread: it leans over the planted leg, hauls the other through and lets it drop
  function march(t) {
    const o = copy(REST), c = cos(TAU * t), s = sin(TAU * t);
    const foot = (p, y) => {
      p = (p + 1) % 1;
      if (p < .5) return [STRIDE * (1 - 4 * p), y, 0, p < .07 ? -.24 * (1 - p / .07) : p > .34 ? .62 * Math.pow((p - .34) / .16, 1.5) : 0];
      const q = (p - .5) * 2, e = q * q * (3 - 2 * q);
      return [-STRIDE + 2 * STRIDE * (.25 * q + .75 * e), y + Math.sign(y) * 1.2 * sin(PI * q), 5.4 * Math.pow(sin(PI * Math.pow(q, 1.25)), .85), q < .4 ? .62 - 1.8 * q : -.1 - .14 * (q - .4) / .6];
    };
    o.fr = foot(t, 8.2); o.fl = foot(t + .5, -8.2);
    // Lowest just after each footfall, highest as the free leg passes
    const bob = -cos(TAU * 2 * (t - .06)), jolt = Math.pow(Math.max(0, cos(TAU * 2 * (t - .05))), 6);
    o.root = [.7 * sin(TAU * 2 * t), 2.3 * sin(TAU * (t - .02)), -3 + 1.15 * bob];
    o.pel = [-.2 * c, .1, -.07 * s];
    o.tor = [.06 + .2 * cos(TAU * t - .25), .25 + .05 * jolt, .07 * s];
    o.hd = [.03 * c, .16 + .08 * jolt, -.03 * s];
    const lag = cos(TAU * t - .4), nod = sin(TAU * 2 * t - 1.1);
    o.r = [9 - 5.6 * lag, 18.4, 23.4 + 1.2 * lag * lag + .5 * nod];
    o.h = [.84, .1, -.44 - .12 * lag + .05 * nod];
    o.l = [5 + 8 * lag, -19, 22.6 + 1.8 * lag * lag + .5 * nod];
    o.curl = .5; o.fire = 1.05 + .2 * jolt;
    return o;
  }

  // Beard, loincloth, ties and flames trail behind the body: [back, side] measured against a moment ago
  function drag(o, was, ph, amp) {
    const d = sub(o.root, was.root);
    o.sway = [clamp(d[0] * .07 - (o.tor[1] - was.tor[1]) * .5 + .08 * amp * sin(ph), -.7, .9), clamp(-d[1] * .06 + (o.tor[0] - was.tor[0]) * .6 + .08 * amp * sin(ph - 1.1), -.8, .8)];
    return o;
  }
  function pose(act, t = 0, n = 0) {
    let o;
    if (act === 'blow' || act === 'fall') {
      const at = (act === 'blow' ? MOVES : FALLS)[n].at; o = at(t); const w = at(Math.max(0, t - .06));
      drag(o, w, TAU * 2 * t, act === 'blow' ? 1 : 1 - smooth(t, .5, .9)); o.lie = act === 'fall' ? smooth(t, n ? .3 : .56, n ? .56 : .74) : 0;
      if (act === 'blow') { const a = headAt(solve(o)), b = headAt(solve(at(Math.max(0, t - .035)))); o.trail = sub(b, a); }
      o.flick = t * (act === 'blow' ? 5 : 6);
    } else if (act === 'walk') { o = march(t); o.sway = [.2 + .16 * sin(TAU * 2 * t - .7), .22 * sin(TAU * t - 1)]; o.flick = 2 * t; o.trail = [-3, 0, 0]; }
    else { o = idle(t); o.sway = [.05 + .06 * sin(TAU * 2 * t - .8), .1 * sin(TAU * t - .9)]; o.flick = 5 * t; }
    o.trail = o.trail || [0, 0, 0]; o.lie = o.lie || 0; o.curl = o.curl ?? .6;
    return o;
  }

  // ---------- skeleton
  const HIP = 25, THIGH = 11.6, SHIN = 11.2, ARM = 12.6, FORE = 12.4, ANKLE = 4, FACE = 30;
  function solve(o) {
    const S = {}, free = clamp(o.free || 0, 0, 1), grip = clamp(o.grip || 0, 0, 1) * (1 - free);
    S.pR = euler(...o.pel); S.p = [o.root[0], o.root[1], HIP + o.root[2]];
    S.cR = euler(...o.tor); S.c = add(S.p, mul(S.pR, [0, 0, 3.4]));
    S.hR = euler(o.hd[0], o.hd[1] - .28 * (1 - (o.lie || 0)), o.hd[2]); // chin up, so the mask shows from above
    S.n = add(S.c, mul(S.cR, [5, 0, 19.6]));
    S.legs = [[o.fr, 1], [o.fl, -1]].map(([f, y]) => {
      const hip = add(S.p, mul(S.pR, [0, 6.4 * y, -1.2])), yaw = .16 * y, R = euler(yaw, f[3]), px = f[3] > 0 ? 6 : -3;
      const piv = [f[0] + px * cos(yaw), f[1] + px * sin(yaw), f[2]];
      const [knee, ankle] = reach(hip, add(piv, mul(R, [-px, 0, ANKLE])), THIGH, SHIN, add(axis(S.pR, 0), [0, .24 * y, 0]));
      return { hip, knee, ankle, R, y };
    });
    const Rz = euler(o.tor[0] * (1 - free)), place = q => add(o.root.map(k => k * (1 - free)), mul(Rz, q));
    const arm = (y, target) => {
      const sh = add(S.c, mul(S.cR, [.6, 13.2 * y, 15.6]));
      const [elbow, hand] = reach(sh, target, ARM, FORE, add(mul(S.cR, [-.8, .7 * y, -.4]), [0, 0, -.2]));
      elbow[2] = Math.max(4, elbow[2]); return { sh, elbow, hand, y };
    };
    let h = norm(mul(Rz, o.h)), aimR = place(o.r), right, left;
    // Neither end of the barrel head may sink into the earth: tip the haft up until it clears
    const clear = p => { for (let i = 0; i < 3; i++) for (const u of [18, FACE - 1]) { const low = p[2] + h[2] * u - 5.6 * Math.hypot(h[0], h[1]); if (low < 0) h = norm(add(h, [0, 0, 1], -low / u)); } };
    if (free) h = norm(mix(h, o.ah, free));
    // The left hand slides along the haft to wherever it reaches most easily; if the haft is still too far
    // away, the right hand draws it in
    const shL = add(S.c, mul(S.cR, [.6, -13.2, 15.6]));
    for (let i = 0; i < 6; i++) {
      right = arm(1, aimR); clear(right.hand); const on = add(right.hand, h, clamp(dot(sub(shL, right.hand), h), 6.5, 13));
      const to = mix(place(o.l), on, grip); left = arm(-1, to);
      const miss = sub(left.hand, to); if (!grip || len(miss) < .15) break; aimR = add(right.hand, miss, grip);
    }
    const g = free ? mix(right.hand, o.ap, free) : right.hand; clear(g);
    left.grip = grip; right.grip = 1 - free;
    let v = Math.abs(h[2]) > .98 ? [1, 0, 0] : norm(cross([0, 0, 1], h));
    S.mallet = { p: g, h, R: cols(cross(v, h), v, h) }; S.arms = [right, left];
    return S;
  }
  // A point u along the mallet from the grip; the striking face is at FACE
  const headAt = (S, u = FACE - 5) => add(S.mallet.p, S.mallet.h, u);

  // ---------- materials and small parts
  const C = { reed: '#b38a52', reed2: '#8d683a', oak: '#83603f', oak2: '#654630', dark: '#3a2619', iron: '#59616a', iron2: '#3f464e', stud: '#a4acb0', rope: '#c8a467', straw: '#dcb95f', straw2: '#b98f3f', linen: '#c9b48a', char: '#2b211f', bone: '#a87c4e' };
  const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
  const blend = (a, b, t) => '#' + mix(hex(a), hex(b), clamp(t, 0, 1)).map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
  // Frame with z running from a to b, so that weave, planks and lashings follow the limb
  function along(m, a, b, side) {
    const z = norm(sub(b, a)), x = norm(cross(side, z)); m.frame(cols(x, cross(z, x), z), a); return len(sub(b, a));
  }
  const band = (m, z, r, h = 1.3, c = C.iron) => m.post(0, 0, z, h, r, r, c, 'm');
  const cord = (m, z, r, tilt = 0) => m.cyl(-tilt * .35, 0, z - tilt * .3, tilt * .35, 0, z + .8 + tilt * .3, r, r, C.rope, 't');
  // Convex plate facing x
  function shield(m, pts, x, t, c, tx) {
    let cy = 0, cz = 0, br = 0; for (const p of pts) { cy += p[0] / pts.length; cz += p[1] / pts.length; } const pl = [[1, 0, 0, t], [-1, 0, 0, t]];
    pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; let a = q[1] - p[1], b = p[0] - q[0]; const n = Math.hypot(a, b) || 1; a /= n; b /= n; let d = (p[0] - cy) * a + (p[1] - cz) * b; if (d < 0) { a = -a; b = -b; d = -d; } pl.push([0, a, b, d]); br = Math.max(br, Math.hypot(p[0] - cy, p[1] - cz)); });
    m.hull(x, cy, cz, Math.hypot(br, t), pl, c, tx);
  }
  // Toothed wheel in the x-z plane of the current frame
  function gear(m, x, y, z, r, w, turn, teeth = 8) {
    m.cyl(x, y - w, z, x, y + w, z, r, r, C.iron, 'm');
    for (let i = 0; i < teeth; i++) { const a = turn + i * TAU / teeth; m.box(x + cos(a) * (r + .35), y, z + sin(a) * (r + .35), .75, w * .85, .62, C.iron, 'm', a); }
    m.cyl(x, y - w - .35, z, x, y + w + .35, z, r * .5, r * .5, C.iron2, 'm'); m.cyl(x, y - w - .6, z, x, y + w + .6, z, r * .24, r * .24, C.stud, 'm');
  }
  const flame = (m, p, up, w, h) => { m.el(...p, w, w, w * .8, '#ff6a16', 'g'); m.cyl(...p, ...add(p, up, h), w * .9, .12, '#ff9a26', 'g'); m.cyl(...add(p, up, -.1), ...add(p, up, h * .6), w * .55, .1, '#ffe07a', 'g'); };

  // ---------- body parts
  function leg(m, L, S) {
    const side = axis(S.pR, 1), k = along(m, L.hip, L.knee, side);
    m.el(0, 0, 0, 5.6, 5.4, 5.4, C.oak2, 'n'); m.post(0, 0, 0, k - 1, 5.5, 4.7, C.oak, 'p');
    band(m, k * .3, 5.75, 1.5); band(m, k * .68, 5.3, 1.3);
    m.el(5.6, 0, k * .3 + .75, .5, .55, .55, C.stud, 'm');
    const s = along(m, L.knee, L.ankle, side);
    m.cyl(0, -4.9, 0, 0, 4.9, 0, 3.3, 3.3, C.iron, 'm'); m.cyl(0, -5.4, 0, 0, 5.4, 0, 1.4, 1.4, C.stud, 'm');
    m.el(2.9, 0, .1, 2.9, 3.9, 3.9, C.oak2, 'n'); m.cyl(3.4, 0, -2.6, 3.4, 0, -1.9, 3.3, 3.5, C.iron, 'm');
    m.post(0, 0, 1.4, s - 1.4, 4.7, 5.6, C.oak, 'p');
    cord(m, s * .34, 5.25, 1.6); cord(m, s * .5, 5.4, -1.4); band(m, s * .74, 5.8, 1.5);
    // Split ends of the greave boards
    for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + .3; m.box(cos(a) * 4.5, sin(a) * 4.5, 1.6 + (i % 3) * .4, .75, .95, 1.7, i & 1 ? C.oak2 : C.oak, 'o', 0, a); }
    m.frame(L.R, L.ankle);
    m.el(1.4, 0, -1.2, 6.8, 5.2, 3, C.oak, 'n'); m.box(1.4, 0, -3.3, 6, 4.4, .6, C.oak2); m.cyl(3, 0, -4.4, 3.6, 0, 1.4, 5.1, 3.9, C.iron, 'm');
    for (let i = 0; i < 4; i++) { const y = (i - 1.5) * 2.45, x = 8.4 - Math.abs(i - 1.5) * .9; m.limb(4.6, y * .92, -1.4, x, y, -2.3, 1.6, 1.35, C.oak, 'n'); m.cyl(x, y, -2.2, x + 2.7, y * 1.05, -3.3, 1.2, .2, C.bone); }
  }

  function ringOf(m, z, rx, ry, r, c, tx, dip = 0) { // a rope or strap round the oval waist
    const at = i => { const a = i * TAU / 14; return [cos(a) * rx, sin(a) * ry, z + dip * cos(a)]; };
    for (let i = 0; i < 14; i++) m.cyl(...at(i), ...at(i + 1.08), r, r, c, tx);
  }
  function doll(m, x, y, z, side) { m.cyl(x, y, z, x + .1, y + side * .4, z - 2, .22, .22, C.rope); m.el(x + .1, y + side * .4, z - 2.8, .85, .85, .9, C.straw); m.cyl(x, y + side * .4, z - 3.4, x, y + side * .6, z - 6.2, .55, .95, C.straw2, 'y'); m.cyl(x, y + side * .4 - 1.7, z - 4.4, x, y + side * .4 + 1.7, z - 4.4, .36, .36, C.straw2); }

  function hips(m, o, S) {
    m.frame(S.pR, S.p); const [b, s] = o.sway;
    m.el(0, 0, .6, 9.2, 10.6, 6.6, C.reed2, 'w');
    ringOf(m, 3.6, 9.7, 11.2, 1.15, C.rope, 't'); ringOf(m, 1.8, 10, 11.5, 1.2, C.rope, 't', -.5); ringOf(m, 0, 9.9, 11.4, .8, C.dark, '', -.4);
    m.el(10.4, 1.4, 2.4, 1.6, 2.2, 2, C.rope, 't');
    // Loincloth: linen with the owner's stripe, three hinged pieces that lag behind each other
    let p = [9.6, 0, 0], a = .02;
    for (let i = 0; i < 3; i++) {
      a += (i ? .32 : .1) - b * (.4 + .25 * i) * (1 - o.lie); const d = [sin(a), s * (.2 + .2 * i), -cos(a)], q = add(p, norm(d), 4.6), z = norm(sub(p, q)), y = norm(cross(z, [1, 0, 0]));
      const R = cols(cross(y, z), y, z), w = 4.5 - i * .5, M0 = mix(p, q, .5), R2 = cols(mul(S.pR, axis(R, 0)), mul(S.pR, axis(R, 1)), mul(S.pR, axis(R, 2)));
      m.frame(R2, add(S.p, mul(S.pR, M0)));
      m.box(0, 0, 0, .35, w, 2.5, C.linen, 'n'); m.box(.14, 0, 0, .35, 1.9, 2.52, 'T');
      if (i === 2) for (const [y0, h] of [[-2.6, 1.6], [0, 2.6], [2.4, 1.3]]) m.cyl(0, y0, -2, 0, y0 * 1.05, -2.4 - h, 1, .3, y0 ? C.linen : 'T');
      m.frame(S.pR, S.p); p = q;
    }
    for (const y of [2.4, -2.2]) { m.cyl(10.6, y, 1.4, 10.9 - b * 2, y * 1.2 + s * 2, -4.4, .5, .5, C.rope); m.cyl(10.9 - b * 2, y * 1.2 + s * 2, -4.2, 10.9 - b * 2.6, y * 1.2 + s * 2.4, -6.4, .75, 1.15, C.straw, 'y'); }
    m.el(5.4, 10.8, -2.2, 3, 2.3, 3.2, '#7b4e2d', 'n'); m.box(6.2, 11.6, -.8, 2.6, 1.7, 1.4, '#64401f'); m.el(8.5, 12.2, -1.8, .5, .6, .6, C.stud, 'm');
    doll(m, 4.8, -12, 1, -1);
    // Wicker tassets hang from the belt and ride on the thighs
    for (const L of S.legs) for (const [fx, fy, w] of [[5.6, 7, 3.7], [-2.4, 9, 3.9]]) {
      const top = add(S.p, mul(S.pR, [fx, fy * L.y, .8])), d = norm(add(norm(sub(L.knee, L.hip)), mul(S.pR, [fx * .035, .32 * L.y, 0]))), out = mul(S.pR, norm([fx * .8, fy * L.y * (fx > 0 ? .55 : 1), 0]));
      const y = norm(cross(d, out)), x = norm(cross(y, d)); m.frame(cols(dot(x, out) < 0 ? x.map(k => -k) : x, dot(x, out) < 0 ? y : y.map(k => -k), d.map(k => -k)), add(top, out, .8));
      m.box(0, 0, -4, .7, w, 4.4, C.reed, 'v'); m.box(.12, 0, -8, .85, w + .3, .75, C.iron, 'm'); for (const k of [-1, 1]) m.box(.1, k * w, -4, .8, .5, 4.4, C.iron, 'm');
    }
  }

  const ARCH = [[-5.2, 0], [5.2, 0], [5.2, 6], [3.8, 9], [0, 10.4], [-3.8, 9], [-5.2, 6]];
  function chest(m, o, S) {
    m.frame(S.cR, S.c); const f = o.fire, live = f > .06, puff = .25 * (f - 1);
    m.el(.6, 0, 3.4, 9.8 + puff, 11.2, 7.2, C.reed, 'w'); m.el(.8, 0, 11.6, 10.6 + puff, 13.6, 8.8, C.reed, 'w'); m.el(-1.4, 0, 15.2, 8.6, 13, 5.6, C.reed2, 'w');
    ringOf(m, 1.4, 9.9, 11.3, .8, C.iron, 'm');
    m.el(2, 0, 18.4, 6.4, 7, 3, C.straw2, 'y');
    // The hearth: a barred, arched door with coals and moving flames behind it
    const hot = (c, k = 1) => blend('#2a1b18', c, live ? .25 + .75 * Math.min(1, f * k) : 0), tx = live ? 'g' : '', z0 = 3.4, x0 = 11.2, pts = ARCH.map(([y, z]) => [y, z + z0]);
    shield(m, pts, x0 - 1.5, 2, C.iron2, 'm'); shield(m, pts.map(([y, z]) => [y * .84, (z - z0 - 4.6) * .86 + z0 + 4.6]), x0 + .1, .75, hot('#d8460f'), tx);
    for (let i = 0; i < 5; i++) {
      const y = (i - 2) * 1.75, w = .5 + .5 * sin(TAU * (o.flick + i * .37)), h = (2.4 + 3 * w - Math.abs(i - 2) * .5) * Math.min(1.3, f);
      m.el(x0 + .7, y, z0 + 1.7, .6, 1.25, 1, hot(i & 1 ? '#ff7a1e' : '#ffae3c'), tx);
      if (f > .2) { m.cyl(x0 + .7, y, z0 + 1.8, x0 + .8, y + .5 * sin(TAU * (o.flick + i * .21)), z0 + 2 + h, .95, .12, '#ff9c2c', 'g'); m.cyl(x0 + 1, y, z0 + 1.6, x0 + 1, y, z0 + 1.4 + h * .6, .55, .1, '#ffe48a', 'g'); }
    }
    for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; m.limb(x0 + .6, ...a, x0 + .6, ...b, .85, .85, C.iron, 'm'); m.el(x0 + 1.5, ...a, .4, .45, .45, C.stud, 'm'); }
    for (const [y, h] of [[-3.1, 8.1], [-1.05, 9.5], [1.05, 9.5], [3.1, 8.1]]) m.cyl(x0 + 1.5, y, z0, x0 + 1.4, y, z0 + h, .38, .38, C.iron2, 'm');
    m.box(x0 + .8, 0, z0 + 10.8, .9, 1.4, 1.1, C.iron, 'm');
    for (const y of [-1, 1]) { // iron straps over the shoulders, a cord to the door, a willow charm
      m.limb(9.4, 7 * y, 15.2, 4.6, 7.6 * y, 19, .85, .85, C.iron, 'm'); m.limb(4.6, 7.6 * y, 19, -5.6, 7.8 * y, 18.4, .85, .85, C.iron, 'm'); m.limb(-5.6, 7.8 * y, 18.4, -9.6, 6.8 * y, 11, .85, .85, C.iron, 'm');
      m.el(9.9, 7 * y, 15, .8, 1.5, 1.5, C.iron, 'm'); m.el(10.5, 7 * y, 15, .5, .7, .7, C.stud, 'm');
      m.limb(x0 - .4, 5.6 * y, 6.4, 7, 10.4 * y, 4.6, .42, .42, C.rope, 't');
    }
    doll(m, 10, 7.6, 12.6, 1);
    // Flue on the back
    m.cyl(-8, -3, 11, -11.2, -3.4, 18, 1.9, 1.5, C.iron2, 'm'); m.cyl(-11, -3.4, 17.4, -11.4, -3.4, 18.4, 1.9, 1.9, C.iron, 'm'); m.el(-11.45, -3.4, 18.4, 1.3, 1.3, .4, C.char);
  }

  function arm(m, A, o, S) {
    const side = norm(add(mul(S.cR, [0, 1, 0]), [0, 0, .001])), out = mul(S.cR, [0, A.y, .5]);
    const turn = Math.acos(clamp(dot(norm(sub(A.elbow, A.sh)), norm(sub(A.hand, A.elbow))), -1, 1)); // gears turn as the elbow bends
    const pole = norm(cross(norm(sub(A.elbow, A.sh)), norm(sub(A.hand, A.elbow)))), hinge = len(pole) > .5 ? pole : side;
    const k = along(m, A.sh, A.elbow, hinge);
    m.el(0, 0, 0, 4.4, 4.4, 4.4, C.iron2, 'm'); m.post(0, 0, 0, k, 4, 3.4, C.oak2, 'p'); m.post(0, 0, k * .42, k * .34, 4.5, 4.2, C.reed, 'r'); band(m, k * .4, 4.7, .9); band(m, k * .74, 4.35, .9);
    const f = along(m, A.elbow, A.hand, hinge);
    gear(m, 0, 3.1, 0, 3, .8, turn * 1.5); gear(m, 0, -3.1, 0, 2.6, .7, -turn * 1.9, 7); m.cyl(0, -3, 0, 0, 3, 0, 1.8, 1.8, C.stud, 'm');
    for (const y of [-1.2, 0, 1.2]) m.cyl(-2.4, y, -1.2, -3.8, y * 1.6, f * .36, .4, .4, C.rope); // drive ropes
    m.post(0, 0, f * .2, f * .7, 3.9, 5.25, C.oak, 'p'); band(m, f * .24, 4.3, 1.1); cord(m, f * .46, 4.95, 1.4); cord(m, f * .56, 5.05, -1.2); band(m, f * .72, 5.4, 1.3);
    for (let i = 0; i < 5; i++) { const a = i * TAU / 5; m.box(cos(a) * 4, sin(a) * 4, f * .2 - .4 - (i & 1) * .5, .6, .9, 1.4, C.oak2, 'o', 0, a); }
    // Hands: carved blocks with jointed fingers, closed round the haft or hanging half open
    const g = A.grip || 0, d = norm(sub(A.hand, A.elbow));
    if (g > .5) {
      const R = S.mallet.R; m.frame(R, A.hand); const inn = [dot(d, axis(R, 0)), dot(d, axis(R, 1))], n = Math.hypot(...inn) || 1, a0 = Math.atan2(inn[1] / n, inn[0] / n);
      m.el(-cos(a0) * 1.6, -sin(a0) * 1.6, 0, 3.3, 3.3, 3.4, C.oak2, 'n');
      for (let i = 0; i < 4; i++) { const z = (i - 1.5) * 1.75, P = q => [cos(a0 + q) * 3, sin(a0 + q) * 3, z]; m.limb(...P(-1.7), ...P(-.6), 1.05, 1.05, C.oak, 'n'); m.limb(...P(-.6), ...P(.7), 1.05, .95, C.oak, 'n'); m.el(...P(-.6), 1.15, 1.15, .7, C.iron, 'm'); }
    } else {
      const inward = norm(add(mul(S.cR, [.35, -A.y, 0]), d, -dot(d, mul(S.cR, [.35, -A.y, 0])))), fwd = cross(inward, d); m.frame(cols(fwd, inward, d), A.hand);
      m.el(0, 0, .6, 3.2, 2.2, 3, C.oak2, 'n'); const c = .35 + o.curl * .5;
      for (let i = 0; i < 4; i++) { const x = (i - 1.5) * 1.6, a = [x, 0, 2.8], b = [x * 1.12, sin(c * .6) * 2.8, 2.8 + cos(c * .6) * 2.8], e = add(b, [0, sin(c * 1.7) * 2.6, cos(c * 1.7) * 2.6]); m.limb(...a, ...b, 1, .9, C.oak, 'n'); m.cyl(...b, ...e, .9, .35, C.oak, 'n'); m.el(...b, 1, 1, .8, C.iron, 'm'); }
      const s0 = dot(fwd, axis(S.cR, 0)) > 0 ? 1 : -1; m.limb(2.6 * s0, .6, .6, 3.6 * s0, 2.4, 3.2, 1.05, .8, C.oak, 'n');
    }
    // Pauldron: three woven lames rimmed in iron, stuck with stakes and straw
    const u = norm(sub(A.elbow, A.sh)), z = norm(add(out, u, -.6)), y = norm(cross(z, axis(S.cR, 0))), x = cross(y, z);
    m.frame(cols(x, y, z), add(A.sh, out, .6));
    m.el(0, 0, -2.6, 8, 7.4, 3.6, C.iron, 'm'); m.el(0, 0, -1.9, 7.8, 7.2, 3.8, C.reed2, 'd'); m.el(0, 0, -.5, 7.3, 6.7, 3.7, C.iron, 'm'); m.el(0, 0, .2, 7.1, 6.5, 3.8, C.reed, 'd'); m.el(0, 0, 1.9, 5.6, 5.1, 3, 'T'); m.el(0, 0, 2.5, 5.3, 4.8, 3, C.reed, 'd'); m.el(0, 0, 5, 1.4, 1.4, .9, C.iron, 'm');
    for (const [a, r, h, w] of [[2.6, 3.4, 5.2, .7], [3.7, 4.2, 4.4, .6], [1.5, 4, 3.8, .55]]) m.cyl(cos(a) * r, sin(a) * r, 2.6, cos(a) * (r + 1.6), sin(a) * (r + 1.6), 3.4 + h, w, w * .8, C.oak2);
    for (let i = 0; i < 6; i++) { const a = i * 1.05 + .4; m.cyl(cos(a) * 5, sin(a) * 5, 1, cos(a) * 8.6, sin(a) * 8.2, 2.6 + (i % 3) * .8, .5, .08, C.straw); }
  }

  const HORN = [[-.4, 3.6, 7.4], [-1.2, 8, 8.2], [-2, 11.9, 10.4], [-2.6, 13.6, 14.8], [-2.6, 12.6, 19], [-2, 10, 22]];
  function head(m, o, S) {
    m.frame(S.hR, S.n); const [b, s] = o.sway, f = o.fire, live = f > .06, eye = live ? 'g' : '', lit = (c, k = 1.2) => blend('#2a1b18', c, live ? .3 + .7 * Math.min(1, f * k) : 0);
    m.cyl(-2, 0, -2.4, 0, 0, 3, 4.6, 4, C.reed2, 'r');
    m.el(0, 0, 5.6, 5.2, 4.9, 5.8, C.bone, 'r'); m.el(1.6, 0, 2.2, 4.2, 3.9, 3, C.bone, 'n');
    // Mask: heavy scowling brow, glowing sockets, cheekbones and an open jaw with embers in it
    for (const y of [1, -1]) {
      m.el(4.5, 2 * y, 5.6, 1.1, 1.65, 1.25, C.char); m.el(5.1, 1.95 * y, 5.6, .75, 1.15, .72, lit('#ffb02e'), eye); m.el(5.6, 1.85 * y, 5.6, .4, .55, .4, lit('#fff2a8'), eye);
      m.limb(5.7, .5 * y, 6.5, 4.1, 4 * y, 8.2, 1.15, .95, C.oak, 'n'); m.limb(4.9, 1.8 * y, 3.8, 2.8, 4.2 * y, 4.6, 1, .9, C.bone, 'n');
    }
    m.limb(5.4, 0, 6.2, 6.3, 0, 3.9, .7, 1, C.oak, 'n');
    m.el(4.9, 0, 1.8, 1.4, 2.4, 1.35, C.char); m.el(5.5, 0, 1.6, .9, 1.7, .75, lit('#ff7a1e'), eye);
    for (const y of [-1.4, -.5, .5, 1.4]) { m.cyl(5.9, y, 2.9, 6.2, y, 1.9, .42, .12, C.linen); m.cyl(5.8, y, .4, 6.1, y, 1.2, .4, .12, C.linen); }
    // Straw beard and mane, each lock swinging a little later than the one before
    for (let i = 0; i < 9; i++) {
      const a = (i - 4) / 4, x = 4.6 - 3.8 * a * a, y = 4 * a, L = 9.4 - 3.4 * Math.abs(a) - (i & 1) * 1.6, c = i & 1 ? C.straw2 : C.straw, mid = [x + 1 - b * 1.6, y * 1.12 + s * 1.2, .6 - L * .5], end = [x + .2 - b * 4.4, y * .95 + s * 3.2, .8 - L];
      m.cyl(x, y, 1.2, ...mid, 1.15, 1.35, c, 'y'); m.cyl(...mid, ...end, 1.35, .15, c, 'y');
    }
    for (let i = 0; i < 9; i++) { const a = PI * (.42 + 1.16 * i / 8), x = cos(a) * 4.6, y = sin(a) * 4.7; m.cyl(x, y, 7, x * 1.5 - b * 2, y * 1.25 + s * 1.6, .4 - (i % 3), 1.5, .3, i & 1 ? C.straw : C.straw2, 'y'); }
    for (let i = 0; i < 10; i++) { const a = i * 2.4, r = 1 + (i % 3) * 1.1; m.cyl(cos(a) * r, sin(a) * r, 9.6, cos(a) * (r + 1.8) - b * 1.4, sin(a) * (r + 1.8) + s, 13.6 + (i % 4) * .7, .95, .1, i & 1 ? C.straw : C.straw2, 'y'); }
    m.cyl(-.5, 0, 8.3, .4, 0, 9.5, 5, 4.7, C.rope, 't');
    for (const y of [1, -1]) {
      const r = [2.5, 2.4, 2.05, 1.6, 1.05, .3];
      for (let i = 0; i < 5; i++) { const p = HORN[i], q = HORN[i + 1]; m.limb(p[0], p[1] * y, p[2], q[0], q[1] * y, q[2], r[i], r[i + 1], i & 1 ? '#9a7750' : '#8b6843', 'n'); const e = mix(p, q, .5), d = norm(sub(q, p)); m.cyl(e[0] - d[0] * .3, (e[1] - d[1] * .3) * y, e[2] - d[2] * .3, e[0] + d[0] * .3, (e[1] + d[1] * .3) * y, e[2] + d[2] * .3, (r[i] + r[i + 1]) / 2 + .28, (r[i] + r[i + 1]) / 2 + .2, C.oak2); }
      m.cyl(-.7, 8.4 * y, 8.4, -.7, 9.6 * y, 9.2, 2.5, 2.4, C.rope, 't');
      for (const [k, L] of [[-.6, 5.4], [.7, 4.2]]) m.cyl(-.6 + k, 9.4 * y, 7.2, -.6 + k - b * 3.4, 9.6 * y + s * 2.6, 7.2 - L, .5, .7, k < 0 ? 'T' : C.straw, k < 0 ? '' : 'y');
    }
  }

  function mallet(m, o, S) {
    const { p, h, R } = S.mallet, f = o.fire, live = f > .06, hot = c => blend(C.char, c, live ? .2 + .8 * Math.min(1, f) : 0);
    m.frame(R, p);
    m.post(0, 0, -11, 28, 1.75, 2.1, C.oak, 'n'); m.post(0, 0, -12, 1.6, 2.2, 2.1, C.oak2, 'n'); band(m, -9.8, 2.2, .8);
    for (const z of [-7.4, -6.4, 9.6, 10.6, 14]) m.post(0, 0, z, .9, 2.25, 2.25, C.rope, 't');
    // Barrel head: staves flaring from the haft, bound in iron and rope, its face charred and still alight
    m.post(0, 0, 13.6, 4.4, 2.5, 4.6, C.oak2, 'p'); m.post(0, 0, 18, 9.4, 4.7, 5.9, C.oak, 'p'); m.post(0, 0, 27.2, 2.8, 5.9, 5.5, C.char, 'n');
    band(m, 17.4, 5, 1.3); band(m, 25.4, 6.05, 1.5); cord(m, 20.4, 5.35, 1.4); cord(m, 22.6, 5.6, -1.2);
    for (let i = 0; i < 6; i++) { const a = i * TAU / 6; m.el(cos(a) * 6, sin(a) * 6, 26.1, .5, .5, .5, C.stud, 'm'); }
    m.el(0, 0, 29.9, 4.9, 4.9, .7, C.char, 'n');
    for (let i = 0; i < 7; i++) { const a = i * 2.4, r = i ? 1.4 + (i % 3) * 1.15 : 0; m.el(cos(a) * r, sin(a) * r, 30.4, .95, .75, .35, hot(i & 1 ? '#ff6a16' : '#ffb03a'), live ? 'g' : ''); }
    m.frame();
    for (const [i, k] of [[0, .5], [1, 1]]) m.cyl(...add(p, h, -9.4), ...add(add(p, h, -10.5 - i * 2.2), [-o.sway[0] * 3 - i, o.sway[1] * 3 + (i ? 1.4 : -1.2), -4.4 * k - 2]), .4, .7, i ? 'T' : C.rope);
    if (f > .25) { // flames stand up from the burning end and stream away from its travel
      const up = norm(add([0, 0, 1], o.trail, .13)), lift = Math.max(0, h[2]) * 2 + 1;
      for (let i = 0; i < 4; i++) { const w = .5 + .5 * sin(TAU * (o.flick + i * .29)), a = i * 1.7, q = add(add(p, h, 28.6 - i * .6), mul(R, [cos(a) * 3, sin(a) * 3, 0])); q[2] += lift; flame(m, q, norm(add(up, [.12 * sin(TAU * o.flick + i), .12 * cos(TAU * o.flick + i * 2), 0])), 1.5 + .5 * w, (3.4 + 4 * w) * Math.min(1.4, f)); }
    }
  }

  M.giant = (m, p) => {
    const o = pose(p.act || 'idle', p.t, p.n), S = solve(o);
    for (const L of S.legs) leg(m, L, S);
    hips(m, o, S); chest(m, o, S); for (const A of S.arms) arm(m, A, o, S); head(m, o, S); mallet(m, o, S); m.frame();
  };
  // Where smoke leaves the body: the flue on the back and the burning face of the mallet
  const vents = S => [add(S.c, mul(S.cR, [-11.6, -3.4, 19])), headAt(S, FACE)];
  const hearthAt = S => add(S.c, mul(S.cR, [12.4, 0, 8]));
  return { FRAMES, FALLS, FALL_T, IDLE_T, STRIDE, COMBO, COMBO_B, MOVES, FACE, pose, solve, headAt, hearthAt, vents };
})();
