// The Concord Warrior: a small skeleton (pelvis, spine, head, jointed arms and legs), its
// animations, and the armour hung on it. x = forward, y = the axe side, z = up.
const Warrior = (() => {
  // ---------- small vector and matrix kit (matrices are row-major 3x3)
  const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => add(a, b, -1);
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => Math.hypot(...a);
  const norm = a => { const n = len(a) || 1; return [a[0] / n, a[1] / n, a[2] / n]; };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const mix = (a, b, t) => add(a, sub(b, a), t), clamp = (x, a, b) => x < a ? a : x > b ? b : x;
  const mul = (R, v) => [R[0] * v[0] + R[1] * v[1] + R[2] * v[2], R[3] * v[0] + R[4] * v[1] + R[5] * v[2], R[6] * v[0] + R[7] * v[1] + R[8] * v[2]];
  const cols = (x, y, z) => [x[0], y[0], z[0], x[1], y[1], z[1], x[2], y[2], z[2]];
  const axis = (R, i) => [R[i], R[i + 3], R[i + 6]];
  // yaw about z, then pitch (positive bows forward), then roll (positive drops the shield side)
  function euler(yaw, pitch = 0, roll = 0) {
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), cr = Math.cos(roll), sr = Math.sin(roll);
    return [cy * cp, cy * sp * sr - sy * cr, cy * sp * cr + sy * sr, sy * cp, sy * sp * sr + cy * cr, sy * sp * cr - cy * sr, -sp, cp * sr, cp * cr];
  }
  // Two-bone reach from a to b, bending toward pole. Returns the joint and where the end really gets to.
  function reach(a, b, l1, l2, pole) {
    const d = sub(b, a), D = clamp(len(d), Math.abs(l1 - l2) + .3, (l1 + l2) * .995), u = norm(d), k = (l1 * l1 - l2 * l2 + D * D) / (2 * D);
    return [add(add(a, u, k), norm(add(pole, u, -dot(pole, u))), Math.sqrt(Math.max(0, l1 * l1 - k * k))), add(a, u, D)];
  }

  // ---------- pose: everything the skeleton needs, as plain numbers so key poses can be blended
  // root: pelvis offset; pel/tor/hd: [yaw, pitch, roll]; fr/fl: feet [x, y, z, toe-down pitch]
  // r: axe hand, h: haft direction, v: where the blade faces, l: shield hand, sn: shield facing (all turn with the chest)
  // cape: [backward, sideways] swing. free 0..1 lets go of the axe (ap/ah/av) and shield (sp/sf), used when falling
  const REST = {
    root: [0, 0, -.5], pel: [.1, .02, 0], tor: [.16, .1, 0], hd: [0, .04, 0], fr: [-3, 4.7, 0, 0], fl: [2.8, -4.5, 0, 0],
    r: [5.6, 9, 14.6], h: [.8, .16, .56], v: [.56, 0, -.8], l: [5.8, -8.2, 15.4], sn: [.88, -.4, .26], cape: [.2, 0],
  };
  const { sin, cos, PI } = Math, TAU = PI * 2;
  const copy = o => { const q = {}; for (const k in o) q[k] = o[k].slice ? o[k].slice() : o[k]; return q; };

  // Key poses are joined by smooth curves, so the body flows through them instead of stopping at each one.
  // At a key marked hit the motion arrives at full speed and then brakes.
  function track(base, keys, chain) {
    const K = []; let prev = base; for (const [t, o, hit] of keys) { const pose = { ...(chain ? prev : base), ...o }; K.push({ t, hit, o: pose }); prev = pose; }
    return t => {
      let i = 0; while (i < K.length - 2 && t >= K[i + 1].t) i++; const A = K[i], B = K[i + 1], P = K[i - 1], N = K[i + 2], T = B.t - A.t, f = clamp((t - A.t) / T, 0, 1), f2 = f * f, f3 = f2 * f;
      const go = (a, b, p, n) => {
        const s = (b - a) / T, tan = (s0, s1) => s0 * s1 <= 0 ? 0 : 2 * s0 * s1 / (s0 + s1);
        const m0 = A.hit ? s * 2.2 : P ? tan((a - p) / (A.t - P.t), s) : 0, m1 = B.hit ? s * 1.9 : N ? tan(s, (n - b) / (N.t - B.t)) : 0;
        return (2 * f3 - 3 * f2 + 1) * a + (f3 - 2 * f2 + f) * T * m0 + (3 * f2 - 2 * f3) * b + (f3 - f2) * T * m1;
      };
      const out = {}; for (const k in A.o) { const a = A.o[k], b = B.o[k], p = P && P.o[k], n = N && N.o[k]; out[k] = a.slice ? a.map((q, j) => go(q, b[j], p && p[j], n && n[j])) : go(a, b, p, n); } return out;
    };
  }

  // ---------- blows. Wind up from the hips, step in, land at .5, let the weight carry through, recover
  const MOVES = [
    { name: 'overhead chop', keys: [[0, {}],
      [.13, { root: [-.8, .5, -1.5], pel: [.25, .08, 0], tor: [.4, .2, 0], r: [3.2, 9.8, 13.6], h: [.62, .2, .76], v: [.76, 0, -.62], l: [6.6, -7.6, 16] }],
      [.29, { root: [-1.4, .8, .3], pel: [.35, -.06, 0], tor: [.55, -.2, .08], hd: [.05, .02, 0], fl: [5, -4.5, 2.2, -.2], r: [-1, 8.4, 26.4], h: [-.3, .05, .95], v: [.95, 0, .3], l: [7, -6.4, 18.4] }],
      [.39, { root: [.2, .4, .6], pel: [.3, -.08, 0], tor: [.55, -.28, .1], hd: [.02, .08, 0], fl: [8.6, -4.5, 2, -.35], r: [-2.4, 7.4, 28.6], h: [-.86, .04, .5], v: [.5, 0, .86], l: [7.2, -6, 18] }],
      [.5, { root: [4.6, -.6, -2.2], pel: [-.2, .2, 0], tor: [-.3, .46, -.06], hd: [0, .3, 0], fl: [9.4, -4.6, 0, 0], fr: [-3, 4.7, 0, .45], r: [9.6, 4.8, 13.6], h: [.97, -.06, -.2], v: [-.2, 0, -.97], l: [1.4, -9.8, 15.6] }, true],
      [.6, { root: [5.2, -.8, -3], pel: [-.28, .26, 0], tor: [-.46, .6, -.08], hd: [.02, .4, 0], fl: [9.4, -4.6, 0, 0], fr: [-3, 4.7, 0, .6], r: [8.4, 3, 10], h: [.8, -.14, -.58], v: [-.58, 0, -.8], l: [-.4, -10, 16] }],
      [.74, { root: [4, -.5, -2.2], pel: [-.16, .16, 0], tor: [-.26, .38, -.04], hd: [0, .22, 0], fl: [9.2, -4.6, 0, 0], fr: [-2, 4.7, 0, .35], r: [7.4, 5, 12], h: [.88, -.04, -.3], v: [-.3, 0, -.88], l: [2.4, -9.4, 15.4] }],
      [.87, { root: [1.4, 0, -1], fl: [5.4, -4.5, 1.2, 0], r: [6, 8, 14], h: [.84, .1, .36], v: [.36, 0, -.84] }], [1, {}]] },
    { name: 'forehand sweep', keys: [[0, {}],
      [.15, { root: [-.6, .8, -1.1], pel: [.4, .04, 0], tor: [.62, .1, 0], hd: [-.05, .04, 0], r: [1.6, 10.6, 16.6], h: [.3, .8, .4], v: [.8, -.3, 0], l: [6.8, -6.8, 17] }],
      [.32, { root: [-1.4, 1.2, -1.4], pel: [.62, 0, 0], tor: [1.08, -.04, .1], hd: [-.08, .02, 0], fl: [4.4, -4.6, 1.6, 0], r: [-1.6, 11.4, 19.4], h: [-.42, .86, .28], v: [.88, .44, 0], l: [7.4, -5.6, 17.8] }],
      [.4, { root: [-.2, .9, -1.4], pel: [.4, .04, 0], tor: [1.1, .02, .1], hd: [-.08, .06, 0], fl: [7.4, -4.8, 1.2, -.2], r: [-1.2, 11.6, 19], h: [-.62, .76, .2], v: [.76, .62, 0], l: [6.8, -6, 17.4] }],
      [.5, { root: [3.8, -.6, -2], pel: [-.3, .14, 0], tor: [.02, .28, -.04], hd: [.05, .16, 0], fl: [8.2, -4.8, 0, 0], fr: [-3, 4.7, 0, .3], r: [9.4, 6.4, 16], h: [.98, .16, .02], v: [.16, -.98, 0], l: [.4, -10, 16.4] }, true],
      [.62, { root: [4.6, -1.4, -2.3], pel: [-.62, .14, 0], tor: [-.98, .26, -.12], hd: [.1, .14, 0], fl: [8.2, -4.8, 0, 0], fr: [-2.4, 4.4, 0, .65], r: [7.6, -.6, 17], h: [.3, -.94, .1], v: [-.94, -.3, 0], l: [-3.4, -9.4, 16.6] }],
      [.75, { root: [3.8, -1, -1.8], pel: [-.4, .1, 0], tor: [-.76, .2, -.08], hd: [.06, .1, 0], fl: [8, -4.8, 0, 0], fr: [-2, 4.4, 0, .45], r: [7.4, 1.6, 16.6], h: [.52, -.8, .26], v: [-.6, -.4, -.5], l: [-1, -9.4, 16.4] }],
      [.88, { root: [1.2, 0, -.9], tor: [-.1, .12, 0], fl: [5, -4.6, 1, 0], r: [6.4, 7, 15.4], h: [.84, -.1, .48], v: [.3, -.1, -.8] }], [1, {}]] },
    { name: 'rising backhand', keys: [[0, {}],
      [.15, { root: [.2, -.8, -1.6], pel: [-.3, .1, 0], tor: [-.5, .24, -.06], hd: [.05, .06, 0], r: [7.4, 3, 13.6], h: [.6, -.66, .1], v: [.66, .6, -.3], l: [.4, -9.8, 16] }],
      [.32, { root: [.4, -1.4, -2.8], pel: [-.6, .16, 0], tor: [-1.02, .36, -.1], hd: [.1, .06, 0], fr: [-1, 4.8, 1.2, 0], r: [6.6, -1.6, 11.4], h: [.12, -.96, -.26], v: [.97, .12, 0], l: [-3.6, -9, 16] }],
      [.4, { root: [1.2, -1, -2.8], pel: [-.4, .16, 0], tor: [-1.02, .36, -.1], hd: [.1, .08, 0], fr: [2.6, 5, 1.6, -.2], r: [6.8, -2, 11], h: [.08, -.95, -.3], v: [.97, .1, 0], l: [-3.8, -8.8, 16] }],
      [.5, { root: [3.8, .4, -1], pel: [.2, .06, 0], tor: [.12, .12, .04], hd: [-.02, .04, 0], fr: [6.6, 5, 0, 0], fl: [.2, -4.5, 0, .4], r: [9.4, 5.8, 18.4], h: [.96, -.02, .28], v: [.1, .95, .3], l: [3, -9.4, 16] }, true],
      [.62, { root: [4, 1.2, .3], pel: [.55, -.06, 0], tor: [.96, -.16, .16], hd: [-.12, -.08, 0], fr: [6.6, 5, 0, 0], fl: [.6, -4.2, 0, .7], r: [3, 9.8, 26], h: [-.1, .56, .82], v: [-.9, .1, .3], l: [6.6, -7, 17] }],
      [.75, { root: [3.2, .8, -.2], pel: [.4, 0, 0], tor: [.74, -.08, .1], hd: [-.06, -.02, 0], fr: [6.4, 5, 0, 0], fl: [.8, -4.3, 0, .45], r: [3.4, 10, 23], h: [.24, .5, .82], v: [-.5, .4, -.3], l: [6.4, -7.4, 16.6] }],
      [.88, { root: [1, .2, -.8], tor: [.3, .06, 0], fr: [1.4, 4.8, 1.2, 0], r: [5, 9.4, 17], h: [.68, .24, .7], v: [.5, .1, -.7] }], [1, {}]] },
    { name: 'shield bash', bash: true, keys: [[0, {}],
      [.16, { root: [-1.2, .4, -1.8], pel: [-.2, .1, 0], tor: [-.4, .24, 0], r: [6, 8.4, 14], l: [4, -8, 16.4], sn: [.94, -.2, .26] }],
      [.33, { root: [-2.6, .6, -3], pel: [-.5, .16, 0], tor: [-.78, .34, -.04], hd: [.05, .02, 0], fl: [3.6, -4.6, 1.4, 0], r: [6.6, 7.4, 13.6], l: [2.2, -7.8, 17], sn: [.99, .1, .14] }],
      [.4, { root: [-1.2, .4, -2.8], pel: [-.3, .2, 0], tor: [-.76, .36, -.04], hd: [.05, .04, 0], fl: [7.4, -4.4, 1.4, -.2], r: [6, 8, 13.6], l: [2.4, -7.8, 17], sn: [.99, .1, .14] }],
      [.5, { root: [6, -.6, -.9], pel: [.45, .12, 0], tor: [.62, .28, .04], hd: [-.05, .14, 0], fl: [10, -4.2, 0, 0], fr: [-2, 4.7, 0, .6], r: [-1, 10.4, 15], h: [.42, .5, .76], v: [.76, 0, -.42], l: [10, -3.4, 19.4], sn: [.86, -.46, .2] }, true],
      [.61, { root: [6.8, -.8, -1.1], pel: [.55, .14, 0], tor: [.74, .32, .06], hd: [-.05, .16, 0], fl: [10, -4.2, 0, 0], fr: [-1.6, 4.7, 0, .7], r: [-2, 10.4, 14.4], h: [.3, .56, .78], v: [.78, 0, -.3], l: [9.8, -3.4, 19], sn: [.84, -.5, .16] }],
      [.76, { root: [5, -.4, -1.2], pel: [.3, .08, 0], tor: [.44, .2, .02], fl: [9.6, -4.3, 0, 0], fr: [-1, 4.7, 0, .4], r: [2, 10, 14.6], h: [.6, .36, .7], v: [.7, 0, -.6], l: [8.4, -6, 17.6], sn: [.86, -.44, .2] }],
      [.89, { root: [1.6, 0, -.9], fl: [5.6, -4.4, 1.1, 0], r: [5, 9.4, 14.6] }], [1, {}]] },
  ].map(q => ({ ...q, at: track(REST, q.keys) }));

  // ---------- deaths. Knees give way first, then the weight follows; axe and shield fall on their own
  const LOOSE = { ...REST, free: 0, ap: [6, 9, 14], ah: [.8, .16, .56], av: [.56, 0, -.8], sp: [7, -9, 15], sf: [.88, -.4, .26], hang: 0 };
  const FALLS = [
    // Sinks to the knees, sways, then pitches onto the chest
    { thud: .7, clang: .44, pool: [11, 1], at: track(LOOSE, [[0, {}],
      [.08, { root: [-1.8, .4, -.6], pel: [.05, -.12, 0], tor: [.4, -.36, .12], hd: [.1, -.42, .1], r: [4, 11.4, 17], l: [4.4, -10.4, 18], ap: [4.4, 12, 17.4], cape: [-.1, .1] }],
      [.2, { root: [-1.6, .6, -2.4], pel: [.05, .02, .04], tor: [.24, .1, .1], hd: [.05, .34, .1], r: [4, 9.6, 12.6], l: [4.6, -9.6, 14], free: 1, ap: [6, 12.6, 13], ah: [.86, .3, .2], av: [.2, .1, -.96], sp: [6.4, -10, 13], cape: [.3, 0] }],
      [.34, { root: [-.6, .4, -5.8], pel: [0, .06, .02], tor: [.06, .32, -.02], hd: [0, .62, 0], fr: [-6, 4.4, .4, 1.2], fl: [-5.2, -4.2, .4, 1.2], r: [4, 8.4, 7.4], l: [4.2, -8.6, 8.4], ap: [6.6, 13.4, 3.4], ah: [.86, .48, -.16], av: [-.2, .1, -.9], sp: [6.6, -11, 7], sf: [.8, -.56, .3], cape: [.55, 0] }],
      [.44, { root: [-.4, .2, -5.6], tor: [-.04, .2, -.06], hd: [-.06, .5, -.08], r: [3.4, 8.4, 6.4], l: [3.6, -8.6, 7], ap: [7, 14, 1.1], ah: [.84, .54, .02], av: [.5, -.8, .1], sp: [7, -11.4, 4.6], sf: [.6, -.5, .6], cape: [.2, 0] }],
      [.54, { root: [0, 0, -5.8], pel: [0, .2, -.02], tor: [-.08, .44, -.1], hd: [-.1, .72, -.12], r: [5.4, 8.2, 6], l: [5.6, -8.6, 6.4], ap: [7, 14.2, 1.6], ah: [.86, .5, .06], av: [.5, -.86, .04], sp: [7.6, -12, 2.6], sf: [.2, -.2, .96], cape: [.2, .02] }],
      [.7, { root: [2.6, 0, -7.4], pel: [0, 1.36, -.02], tor: [-.1, 1.56, -.08], hd: [-.3, 1.3, -.1], fr: [-7.4, 4.8, .6, 1.35], fl: [-6.6, -4.4, .6, 1.35], r: [13, 9.6, 2], l: [11, -10.4, 2], ap: [7, 14.4, .9], ah: [.88, .47, 0], av: [.47, -.88, 0], sp: [7.6, -13, 1.2], sf: [.02, -.04, 1], hang: 1, cape: [.5, .04] }, true],
      [.78, { root: [2.8, 0, -6.9], pel: [0, 1.42, 0], tor: [-.12, 1.48, -.04], hd: [-.5, 1.3, -.1], fr: [-7.6, 5, 1.5, 1.3], fl: [-6.8, -4.6, 1.1, 1.3], r: [14, 10.4, 2.6], l: [11.6, -11, 2.2], cape: [.32, .05] }],
      [.88, { root: [3, 0, -7.6], pel: [0, 1.52, 0], tor: [-.12, 1.6, -.04], hd: [-.7, 1.42, -.1], fr: [-7.8, 5.2, .5, 1.4], fl: [-6.8, -4.8, .5, 1.4], r: [14.4, 10.8, 1.6], l: [11.8, -11.4, 1.6], cape: [.02, .06] }], [1, {}]], true) },
    // Knocked off the feet: a stumble back, the axe flies loose, lands flat on the back with one knee up
    { thud: .52, clang: .62, pool: [-14, 1], at: track(LOOSE, [[0, {}],
      [.09, { root: [-2.6, .4, -.8], pel: [.1, -.2, 0], tor: [.44, -.5, .14], hd: [.1, .1, 0], r: [3, 12, 21], l: [4.4, -11, 20], ap: [3, 13, 21.4], ah: [.4, .4, .82], cape: [-.12, .1] }],
      [.22, { root: [-6.2, .4, -1.8], pel: [.1, -.34, .04], tor: [.3, -.66, .1], hd: [.1, -.2, 0], fr: [-8.6, 5, 0, 0], fl: [1.6, -4.6, 1.4, -.5], r: [-1, 13, 24], l: [3, -12.6, 22], free: 1, ap: [-3, 15, 25], ah: [-.5, .5, .7], av: [.7, 0, .5], sp: [4, -13, 21], sf: [.7, -.6, .4], cape: [.1, .05] }],
      [.38, { root: [-8, .2, -5], pel: [.05, -.94, .04], tor: [.14, -1.12, .06], hd: [.08, -.6, 0], fr: [-3.6, 5, 1.2, -.7], fl: [3.4, -4.8, 4.4, -.9], r: [-8, 14, 19], l: [-6, -13.4, 18], ap: [-9, 18, 20], ah: [-.9, .1, -.4], av: [-.4, .1, .9], sp: [-1, -16, 14], sf: [.3, -.7, .64], hang: .6, cape: [.4, 0] }],
      [.52, { root: [-6.4, 0, -7.2], pel: [0, -1.5, 0], tor: [.06, -1.55, .02], hd: [.05, -1.6, 0], fr: [2.4, 5, 3.6, -1.2], fl: [3.6, -4.8, 5, -1.2], r: [-17, 11.6, 3], l: [-14, -12, 3], ap: [-13, 20, 8], ah: [-.2, .3, -.9], av: [-.9, .2, .2], sp: [-3, -17.6, 5], sf: [.1, -.5, .86], hang: 1, cape: [.1, 0] }, true],
      [.62, { root: [-6, 0, -6.4], pel: [0, -1.42, 0], tor: [.06, -1.4, .02], hd: [.1, -1.24, .04], fr: [3.4, 5.4, 1.6, -1.2], fl: [1.2, -4.8, 1.4, -.5], r: [-17, 12.4, 4], l: [-14, -13, 3.4], ap: [-15, 20.6, 1.4], ah: [.5, .86, -.1], av: [-.8, .5, .1], sp: [-3.6, -18, 1.4], sf: [.04, .1, 1] }],
      [.74, { root: [-5.8, 0, -7.4], pel: [0, -1.52, 0], tor: [.06, -1.57, .02], hd: [.3, -1.52, .1], fr: [4, 5.8, .4, -1.2], fl: [.4, -4.8, 0, -.05], r: [-17, 13, 1.6], l: [-14, -13.4, 1.6], ap: [-15.4, 20.8, 1.8], ah: [.56, .82, .05], av: [-.82, .56, .05], sp: [-3.8, -18.2, 1.6], sf: [-.08, -.05, 1] }],
      [.88, { hd: [.6, -1.5, .16], fr: [4.4, 6.4, .2, -1.25], fl: [.6, -5.6, 0, 0], ap: [-15.4, 20.8, .9], ah: [.56, .83, 0], av: [-.83, .56, 0], sp: [-3.8, -18.2, 1.2], sf: [0, 0, 1] }], [1, {}]], true) },
  ];

  // ---------- idle and march
  const bump = (t, a, b) => { const q = (t - a) / (b - a); return q <= 0 || q >= 1 ? 0 : Math.pow(sin(q * PI), 1.4); };
  // Breathing twice per loop while the weight rolls from leg to leg; he glances round and re-grips the axe
  function idle(t) {
    const o = copy(REST), s = sin(TAU * t), br = sin(TAU * 2 * t), late = sin(TAU * 2 * t - .9), look = bump(t, .08, .42), heft = bump(t, .55, .92);
    o.root = [.15 * br, .95 * s, -.6 + .24 * br - .25 * s * s]; o.pel[2] = -.05 * s; o.pel[0] += .05 * s; o.tor = [.16 + .05 * s - .06 * look, .1 - .045 * br, .05 * s];
    o.hd = [-.55 * look + .3 * heft, .05 + .03 * late + .1 * heft, -.05 * look];
    o.r[2] += .45 * late + 1.5 * heft; o.r[0] += .5 * heft; o.h = [.8 - .34 * heft, .16 - .1 * heft, .56 + .4 * heft + .03 * late]; o.v = [.56, .5 * heft, -.8];
    o.l[2] += .45 * late - .8 * look; o.l[1] -= .3 * look; o.sn[1] -= .12 * look; o.cape = [.2 + .05 * sin(TAU * t - 1), .07 * sin(TAU * t - 1.2)]; return o;
  }
  // STRIDE is how far the planted foot travels under the body, so the boots grip the ground
  const STRIDE = 6.4;
  function march(t) {
    const o = copy(REST), c = cos(TAU * t), s = sin(TAU * t);
    const foot = (p, y) => { p = (p + 1) % 1; if (p < .5) return [STRIDE * (1 - 4 * p), y, 0, p < .1 ? -.42 * (1 - p / .1) : p > .32 ? .95 * Math.pow((p - .32) / .18, 1.5) : 0]; const q = (p - .5) * 2, e = q * q * (3 - 2 * q); return [-STRIDE + 2 * STRIDE * (.35 * q + .65 * e), y, 3 * Math.pow(sin(PI * Math.min(1, q * 1.02)), .9), q < .45 ? .95 - 2 * q : .05 - .47 * ((q - .45) / .55)]; };
    o.fr = foot(t, 3.6); o.fl = foot(t + .5, -3.6);
    const bob = -cos(TAU * 2 * (t - .04)); o.root = [.35 * sin(TAU * 2 * t), .85 * s, -.95 + .75 * bob]; o.pel = [-.26 * c, .1, -.07 * s]; o.tor = [.05 + .22 * c, .2 + .035 * sin(TAU * 2 * t + .6), .06 * s];
    o.hd = [.02 * c, .1 - .03 * bob, 0]; const lag = cos(TAU * t - .5), nod = sin(TAU * 2 * t - 1);
    o.r = [4.6 - 3 * lag, 9.2, 14 + .9 * lag * lag + .4 * nod]; o.h = [.78, .12, .52 + .2 * lag + .06 * nod]; o.v = [.55, .1, -.8]; o.l = [5.4 + 1.7 * lag, -8, 15.8 + .5 * nod]; o.sn = [.88, -.4 - .1 * lag, .24];
    o.cape = [.5 + .1 * nod, .13 * sin(TAU * t - 1.3)]; return o;
  }

  // ---------- cloth drive. Every row of the cloak answers the body a little later than the row above it:
  // flow holds [backward, sideways] swing per row, wave the ripple running down the cloth (turns done, strength)
  const ROWS = 6, LAG = .035;
  function flow(o, was, k) {
    o.flow = Array.from({ length: ROWS }, (_, i) => { const w = was(i), d = sub(o.root, w.root); return [clamp(o.cape[0] + (d[0] * .11 - (o.tor[1] - w.tor[1]) * .45) * k, -.1, 1.25), clamp(o.cape[1] + (o.tor[0] - w.tor[0]) * .7 * k, -.95, .95)]; }); return o;
  }
  // act: 'idle' | 'walk' | 'blow' | 'fall'; t runs 0..1; n picks the move or the way of falling
  function pose(act, t = 0, n = 0) {
    if (act === 'walk') { const o = march(t); o.flow = Array.from({ length: ROWS }, (_, i) => [.52 + .13 * sin(TAU * 2 * t - .8 - i * .45), .2 * sin(TAU * t - 1 - i * .5)]); o.wave = [t, 1]; return o; }
    if (act === 'blow' || act === 'fall') { const at = (act === 'blow' ? MOVES : FALLS)[n].at, o = flow(at(t), i => at(Math.max(0, t - .03 - LAG * i)), act === 'blow' ? 1 : .8); o.wave = act === 'blow' ? [2 * t, .55 + .55 * sin(PI * t)] : [1.6 * t, .55 * (1 - clamp((t - .5) / .4, 0, 1)) + .3 * sin(PI * t)]; return o; }
    const o = idle(t); o.flow = Array.from({ length: ROWS }, (_, i) => [.27 + .09 * sin(TAU * t - .6 - i * .3), .13 * sin(TAU * t - 1.1 - i * .4)]); o.wave = [2 * t, .62]; return o;
  }

  // ---------- skeleton: turns a pose into joint positions
  const HIP = 11.6, THIGH = 5.9, SHIN = 5.7, ARM = 5.1, FORE = 5.3;
  function solve(o) {
    const S = {}, free = o.free || 0; S.pR = euler(...o.pel); S.p = [o.root[0], o.root[1], HIP + o.root[2]]; S.cR = euler(...o.tor); S.c = add(S.p, mul(S.pR, [0, 0, 1.7])); S.hR = euler(...o.hd); S.n = add(S.c, mul(S.cR, [.7, 0, 9.4]));
    S.legs = [[o.fr, 1], [o.fl, -1]].map(([f, y]) => {
      const hip = add(S.p, mul(S.pR, [0, 2.9 * y, -.6])), R = euler(.16 * y, f[3]), px = f[3] > 0 ? 3 : -1.4, piv = [f[0] + px * cos(.16 * y), f[1] + px * sin(.16 * y), f[2]];
      const [knee, ankle] = reach(hip, add(piv, mul(R, [-px, 0, 2.4])), THIGH, SHIN, add(axis(S.pR, 0), [0, .22 * y, 0])); return { hip, knee, ankle, R, y };
    });
    // Hands are set in a frame that turns with the chest; when falling they live in plain model space
    const Rz = euler(o.tor[0] * (1 - free)), org = [o.root[0] * (1 - free), o.root[1] * (1 - free), o.root[2] * (1 - free)], place = q => add(org, mul(Rz, q));
    S.arms = [[o.r, 1], [o.l, -1]].map(([h, y]) => { const sh = add(S.c, mul(S.cR, [0, 6.7 * y, 7.7])), pole = add(mul(S.cR, [-.75, .75 * y, -.5]), [0, 0, -.25]), [elbow, hand] = reach(sh, place(h), ARM, FORE, pole); elbow[2] = Math.max(1.6, elbow[2]); return { sh, elbow, hand, y }; });
    let h = norm(mul(Rz, o.h)), v = mul(Rz, o.v), g = S.arms[0].hand, sn = norm(mul(Rz, o.sn)), sp = add(S.arms[1].hand, sn, 1.3);
    if (free) { const f = Math.min(1, free); h = norm(mix(h, o.ah, f)); v = mix(v, o.av, f); g = mix(g, o.ap, f); sn = norm(mix(sn, o.sf, f)); sp = mix(sp, o.sp, f); }
    v = norm(add(v, h, -dot(v, h))); S.axe = { p: g, R: cols(h, v, cross(h, v)) };
    const sy = norm(cross(Math.abs(sn[2]) > .9 ? [-1, 0, 0] : [0, 0, 1], sn)); S.shield = { p: sp, R: cols(sn, sy, cross(sn, sy)) }; return S;
  }
  // A point on the axe in model space: u along the haft from the grip, v toward the cutting edge
  const axeAt = (S, u, v) => add(S.axe.p, mul(S.axe.R, [u, v, 0]));

  // ---------- armour
  const C = { hair: '#a8451f', hair2: '#7d2f16', plate: '#8d99a1', plate2: '#6f7c85', mail: '#717e87', fur: '#a08a6c', wood: '#7a4c2c', wrap: '#4a2c1e', ring: '#dfe2dc', edge: '#eef4f4', skin: PAL.skin, brass: PAL.brass, dull: PAL.bras2, leather: PAL.leather, wick: '#c99455', glow: PAL.lamp };
  // Convex plate cut from the x-y plane; pts run anticlockwise, t is half its thickness
  function plate(m, pts, t, c, tx = 'm', z = 0) {
    let cx = 0, cy = 0; for (const p of pts) { cx += p[0] / pts.length; cy += p[1] / pts.length; } let br = 0;
    const pl = [[0, 0, 1, t], [0, 0, -1, t]]; pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length], nx = q[1] - p[1], ny = p[0] - q[0], n = Math.hypot(nx, ny); pl.push([nx / n, ny / n, 0, ((p[0] - cx) * nx + (p[1] - cy) * ny) / n]); br = Math.max(br, Math.hypot(p[0] - cx, p[1] - cy)); });
    m.hull(cx, cy, z, Math.hypot(br, t), pl, c, tx);
  }
  function axe(m, { R, p }) {
    m.frame(R, p);
    // haft: oiled ash, leather grip with raised turns, brass butt
    m.cyl(-6.2, 0, 0, 13.4, 0, 0, .95, .85, C.wood, 'n'); m.cyl(-3.4, 0, 0, 3.4, 0, 0, 1.12, 1.12, C.wrap); for (let i = 0; i < 5; i++) m.cyl(-3.1 + i * 1.5, 0, 0, -2.5 + i * 1.5, 0, 0, 1.32, 1.32, C.leather);
    m.cyl(-7, 0, 0, -5.4, 0, 0, 1.5, 1.2, C.brass, 'm'); m.el(-7.2, 0, 0, 1.25, 1.25, 1.25, C.dull, 'm'); m.cyl(5.2, 0, 0, 5.9, 0, 0, 1.3, 1.3, C.brass, 'm');
    // socket and top spike
    m.cyl(7, 0, 0, 12.6, 0, 0, 1.45, 1.45, C.plate2, 'm'); m.cyl(7, 0, 0, 7.8, 0, 0, 1.75, 1.75, C.brass, 'm'); m.cyl(11.8, 0, 0, 12.6, 0, 0, 1.75, 1.75, C.brass, 'm'); m.cyl(12.6, 0, 0, 15.6, 0, 0, 1.1, .1, C.plate, 'm');
    // bearded main blade: narrow neck flaring to a long crescent, the lower horn hooking back toward the hand
    plate(m, [[8.1, .6], [11.5, .6], [11.9, 3], [7.6, 3]], .95, C.plate2); plate(m, [[7.6, 2.9], [11.9, 2.9], [13.3, 5.2], [5.4, 5.2]], .75, C.plate); plate(m, [[5.4, 5.1], [13.3, 5.1], [14.9, 6.9], [3.3, 6.9]], .58, C.plate);
    plate(m, [[3, 6.8], [15.1, 6.8], [13.6, 8.2], [11, 9], [8.4, 9.1], [5.6, 8.5], [3.9, 7.7]], .36, C.edge);
    // glowing lamp-rune let into both faces
    plate(m, [[8.4, 4.9], [9.6, 3.5], [10.8, 4.9], [9.6, 6.3]], .98, C.brass); plate(m, [[9, 4.9], [9.6, 4.2], [10.2, 4.9], [9.6, 5.6]], 1.14, C.glow, 'g');
    // counter blade
    plate(m, [[11.4, -.6], [8.2, -.6], [7.9, -2.6], [11.7, -2.6]], .85, C.plate2); plate(m, [[11.7, -2.5], [7.9, -2.5], [6.5, -4.4], [12.9, -4.4]], .6, C.plate); plate(m, [[13, -4.3], [6.4, -4.3], [8, -5.4], [9.8, -5.7], [11.6, -5.4]], .34, C.edge);
  }
  function shield(m, { R, p }) {
    m.frame(R, p); // woven face in a brass-bound rim, battens crossed behind a lamp boss
    m.cyl(-.7, 0, 0, .5, 0, 0, 6.9, 6.9, C.wood, 'p'); m.cyl(-.5, 0, 0, .9, 0, 0, 7.1, 7, C.brass, 'm'); m.cyl(.4, 0, 0, 1.15, 0, 0, 6, 5.9, C.wick, 'v'); m.cyl(.5, 0, 0, 1.45, 0, 0, 3.9, 3.8, 'T');
    for (let i = 0; i < 8; i++) { const a = i * PI / 4 + .39; m.el(.9, cos(a) * 6.5, sin(a) * 6.5, .55, .55, .55, C.dull, 'm'); }
    m.box(1.3, 0, 0, .35, 5.8, .65, C.dull, 'm'); m.box(1.3, 0, 0, .35, .65, 5.8, C.dull, 'm'); m.cyl(1.2, 0, 0, 2.2, 0, 0, 2.5, 2, C.brass, 'm'); m.el(2.2, 0, 0, 1.1, 1.5, 1.5, C.glow, 'g');
  }
  function draw(m, p) {
    const o = pose(p.act, p.t, p.n), S = solve(o), along = (a, b, t) => mix(a, b, t);
    // legs: mail breeches, knee cops, greaves and capped boots
    for (const L of S.legs) {
      m.frame(); m.limb(...L.hip, ...L.knee, 2.7, 2.1, '#55412f', 'n'); m.cyl(...along(L.hip, L.knee, .25), ...along(L.hip, L.knee, .82), 2.95, 2.5, C.mail, 'k'); m.cyl(...along(L.knee, L.ankle, .08), ...along(L.knee, L.ankle, .92), 2.15, 1.75, C.plate2, 'm'); m.cyl(...along(L.knee, L.ankle, .14), ...along(L.knee, L.ankle, .26), 2.45, 2.4, C.brass, 'm');
      m.cyl(...along(L.knee, L.ankle, .72), ...along(L.knee, L.ankle, .96), 2.2, 2.5, C.fur, 'f'); const f = norm(sub(L.knee, along(L.hip, L.ankle, .5))); m.el(...add(L.knee, f, .5), 2.2, 2.2, 2.2, C.plate, 'm'); m.el(...add(L.knee, f, 1.7), 1.05, 1.05, 1.05, C.brass, 'm');
      m.frame(L.R, L.ankle); m.el(.9, 0, -1.1, 3.2, 2.05, 1.6, C.leather, 'n'); m.el(2.5, 0, -1.25, 2.1, 2, 1.45, C.plate, 'm'); m.box(.9, 0, -2.1, 3, 1.7, .35, '#2b211f');
    }
    // hips: short scale skirt, team tabard and tassets that swing with the thighs
    m.frame(S.pR, S.p); m.cyl(0, 0, -4, 0, 0, 1, 6.3, 5.1, C.mail, 'k'); m.cyl(0, 0, -4.3, 0, 0, -3.5, 6.5, 6.35, C.dull, 'm'); m.cyl(0, 0, .3, 0, 0, 2.3, 5.55, 5.4, C.leather); m.cyl(0, 0, .1, 0, 0, .5, 5.75, 5.75, C.wrap);
    m.hull(5.4, 0, 1.3, 2.6, [...[0, 1, 2, 3, 4, 5].map(i => [0, cos(i * PI / 3), sin(i * PI / 3), 1.9]), [1, 0, 0, .8], [-1, 0, 0, .8]], C.brass, 'm'); m.el(6.2, 0, 1.3, .5, .8, .8, C.glow, 'g'); m.el(1.2, 5.6, -.9, 1.7, 1.2, 1.8, C.leather, 'n'); m.limb(-1.6, -5.4, 1.6, -3, -6.3, -3.8, .8, .6, C.wrap); m.el(-1.5, -5.4, 2.3, .8, .8, .8, C.brass, 'm');
    for (const L of S.legs) { const q = add(mul(S.pR, [3.6, 3.1 * L.y, .2]), S.p), d = norm(add(norm(sub(L.knee, L.hip)), [.12, 0, 0])), w = norm(cross(d, axis(S.pR, 0))), sw = len(w) > .1 ? w : axis(S.pR, 1), n = norm(cross(sw, d)); m.frame(cols(n, sw, d.map(k => -k)), add(q, n, dot(n, axis(S.pR, 0)) > 0 ? .7 : -.7)); m.box(0, 0, -2.5, .55, 1.9, 2.9, 'T'); m.box(0, 0, -5, .7, 2, .45, C.brass, 'm'); }
    // trunk: mail under a shaped breastplate, baldric, gorget
    m.frame(S.cR, S.c); m.cyl(0, 0, -1, 0, 0, 5, 4.9, 5.7, C.mail, 'k'); m.el(-.2, 0, 5.4, 4.7, 6.5, 4.4, C.mail, 'k'); m.el(1.3, 0, 5.4, 4.4, 5.3, 3.9, C.plate, 'm'); m.el(1.7, 0, 2.3, 3.9, 4.5, 2.1, C.plate2, 'm'); m.hull(3, 0, 4.6, 6, [[1, 0, 0, 2.9], [-1, 0, 0, 1], [0, 1, 0, .5], [0, -1, 0, .5], [0, 0, 1, 3], [0, 0, -1, 3.4]], C.brass, 'm');
    if (p.act === 'fall') { // blood wells from under the breastplate and runs down it, as it soaks a Harvester's vest
      const wet = clamp((p.t - .03) / .5, 0, 1); if (wet > 0) { m.el(4.6, 1.9, 5.2, 1.5, .9 + 1.6 * wet, 1 + 1.8 * wet, '#8f1219'); m.el(4.5, 2.4, 3.3 - .8 * wet, 1.4, .8 + .2 * wet, .6 + 1.7 * wet, '#7a0d14'); }
    }
    m.limb(4, -4.4, 7.6, 5, 3.9, 1.6, .7, .7, C.leather); m.cyl(.3, 0, 8.2, .5, 0, 10, 4.1, 3, C.plate2, 'm'); m.cyl(.3, 0, 8, .3, 0, 8.6, 4.4, 4.3, C.brass, 'm');
    m.el(-2, 0, 8.1, 3.5, 6.6, 1.9, C.fur, 'f'); for (const y of [-6, -4, -2, 0, 2, 4, 6]) m.cyl(-3, y * .95, 8.3, -5.4 + Math.abs(y) * .16, y * 1.08, 5.6 - (y & 2) * .4, 1.7, .25, C.fur, 'f');
    // arms: layered pauldron riding the upper arm, bare bicep, fur-cuffed bracer, gloved fist
    for (const A of S.arms) {
      const u = norm(sub(A.elbow, A.sh)), out = mul(S.cR, [0, A.y, .55]);
      m.frame(); m.limb(...A.sh, ...A.elbow, 2.2, 1.8, C.skin); m.cyl(...along(A.sh, A.elbow, .3), ...along(A.sh, A.elbow, .62), 2.6, 2.75, C.mail, 'k'); m.limb(...A.elbow, ...A.hand, 1.7, 1.4, C.leather); m.cyl(...along(A.elbow, A.hand, .22), ...along(A.elbow, A.hand, .82), 2.35, 1.85, C.plate, 'm'); m.cyl(...along(A.elbow, A.hand, .2), ...along(A.elbow, A.hand, .32), 2.6, 2.5, C.brass, 'm'); m.cyl(...along(A.elbow, A.hand, .04), ...along(A.elbow, A.hand, .2), 2.2, 2.7, C.fur, 'f'); m.el(...A.hand, 1.85, 1.85, 1.75, C.leather, 'n');
      const z = norm(add(out, u, -.75)), y = norm(cross(z, axis(S.cR, 0))), x = cross(y, z); m.frame(cols(x, y, z), add(A.sh, out, .35)); m.el(0, 0, -.9, 3.6, 3.4, 2, C.plate2, 'm'); m.el(0, 0, -.2, 3.5, 3.3, 2.1, C.brass, 'm'); m.el(0, 0, .3, 3.25, 3.05, 2, C.plate, 'm'); m.el(0, 0, 2.2, .75, .75, .5, C.brass, 'm');
    }
    cloak(m, o, S); head(m, o, S); shield(m, S.shield); axe(m, S.axe); m.frame();
  }
  // Cloak: a sheet of small panels hung from the shoulders. The spine of the sheet is laid row by row from the
  // swing and the travelling ripple, kept outside the armour, then pleated across its width.
  const FOLDS = 4;
  function cloak(m, o, S) {
    const up = axis(S.cR, 2), back = axis(S.cR, 0).map(k => -k), side = axis(S.cR, 1), flat = o.hang || 0, [turn, amp] = o.wave, ph = TAU * turn, L = 2.85, G = [];
    let q = add(S.c, mul(S.cR, [-5.2 - 1.4 * flat, 0, 7.8])), d = norm(add(up.map(k => -k), back, .2)); const TN = []; // tone: valleys dark, ridges bright
    for (let i = 0; i <= ROWS; i++) {
      const g = i / ROWS;
      if (i) {
        const [fb, fs] = o.flow[i - 1], a = fb * (.5 + .9 * g) + amp * .42 * g * sin(ph - i * .95), b = fs * (.35 + 1.1 * g) + amp * .16 * g * sin(ph - i * .8 - 1.2);
        d = norm(add(add(mix([0, 0, -1], up.map(k => -k), .3 + .7 * flat), flat > .5 ? [0, 0, 1] : back, flat > .5 ? a * .4 : a), side, b)); let e = add(q, d, L);
        if (flat < .5) for (const [R, p, r, lo, hi] of [[S.cR, S.c, 6.5, -2, 9], [S.pR, S.p, 7.8, -7, 3]]) { // cloth lies on the armour, never inside it
          const v = sub(e, p), z = dot(v, axis(R, 2)), gap = dot(v, axis(R, 0)) + r; if (z > lo && z < hi && gap > 0) { e = add(e, axis(R, 0), -gap); d = norm(sub(e, q)); }
        }
        if (e[2] < .7) e[2] = .7; q = e;
      }
      const y = norm(add(side, d, -dot(side, d))), n = norm(cross(y, d)), out = dot(n, back) < 0 ? n.map(k => -k) : n, w = 4.7 + 2.3 * g + amp * .35 * g * sin(ph - i * .7), row = [], tn = [];
      for (let j = 0; j <= FOLDS; j++) { // pleats deepen toward the hem and drift sideways; the loose edges flutter most
        const f = j / FOLDS * 2 - 1, pleat = (j & 1 ? 1 : 0) * (.7 + 1.5 * g) * (1 - .55 * flat) + amp * g * .75 * sin(ph - i * .9 + j * 1.5) * (.55 + .6 * Math.abs(f));
        const v = add(add(q, y, f * w), out, Math.max(-.2, pleat)); if (v[2] < .6) v[2] = .6; row.push(v); tn.push((j & 1 ? 1.12 : j % FOLDS ? .95 - .4 * g : .98 - .16 * g) + amp * .16 * g * sin(ph - i * .9 + j * 1.5));
      }
      G.push(row); TN.push(tn);
    }
    const at = (i, j) => G[clamp(i, 0, ROWS)][clamp(j, 0, FOLDS)], NN = G.map((r, i) => r.map((_, j) => norm(cross(sub(at(i, j + 1), at(i, j - 1)), sub(at(i + 1, j), at(i - 1, j)))))), soft = (...k) => Object.assign(m.p[m.p.length - 1], { sn: k.map(([i, j]) => NN[i][j]), tone: k.map(([i, j]) => TN[i][j]) });
    for (let i = 0; i < ROWS; i++) for (let j = 0; j <= FOLDS; j++) {
      const a = G[i][j], c = G[i + 1][j]; m.frame(); m.cyl(...a, ...c, .42, .42, 'T'); soft([i, j], [i, j], [i + 1, j], [i + 1, j]); if (j === FOLDS) continue; const b = G[i][j + 1], e = G[i + 1][j + 1];
      const l = mix(a, c, .5), r = mix(b, e, .5), t = mix(a, b, .5), u = mix(c, e, .5), dn = norm(sub(u, t)), ac = sub(r, l), y = norm(add(ac, dn, -dot(ac, dn)));
      m.frame(cols(cross(dn, y), y, dn.map(k => -k)), mix(t, u, .5)); m.box(0, 0, 0, .4, len(ac) / 2 + .1, len(sub(u, t)) / 2 + .2, 'T'); Object.assign(soft([i, j], [i, j + 1], [i + 1, j], [i + 1, j + 1]), { hw: len(ac) / 2, hh: len(sub(u, t)) / 2 }); if (i === ROWS - 1) { m.frame(); m.limb(...c, ...e, .62, .62, C.brass, 'm'); }
    }
  }
  function head(m, o, S) {
    const P = S.n; m.frame(S.hR, P); m.cyl(0, 0, -1.4, .4, 0, 2, 2.3, 2.2, C.skin); m.el(.9, 0, 3.3, 3.5, 3.3, 3.7, C.skin); m.el(4.4, 0, 3, 1.05, .9, 1, '#c98a66');
    for (const y of [1, -1]) { m.el(3.9, 1.35 * y, 3.8, .5, .52, .5, '#251a1a'); m.limb(3.9, .7 * y, 4.7, 3.6, 2.3 * y, 4.9, .5, .42, C.hair2, 'n'); m.limb(4.1, .5 * y, 1.9, 3.4, 3.1 * y, .8, 1, .55, C.hair, 'n'); }
    m.el(1.9, 0, 1, 3.2, 3.6, 2.5, C.hair, 'n');
    // helm: riveted cap, brass brow and crest, nose guard, hinged cheek plates
    m.el(.5, 0, 4.4, 4.1, 3.95, 4, C.plate, 'm'); m.cyl(.6, 0, 4.4, .55, 0, 5.8, 4.4, 4.2, C.brass, 'm'); m.hull(.5, 0, 4.6, 6, [[1, 0, 0, 4.5], [-1, 0, 0, 4.3], [0, 1, 0, .75], [0, -1, 0, .75], [0, 0, 1, 4.5], [0, 0, -1, 0], [.707, 0, .707, 5.1], [-.707, 0, .707, 5]], C.brass, 'm'); m.box(4.7, 0, 4, .45, .55, 1.7, C.brass, 'm');
    for (const y of [1, -1]) { m.box(1, 3.7 * y, 2.6, 1.7, .5, 2.3, C.brass, 'm'); m.box(1, 3.95 * y, 2.6, 1.1, .5, 1.7, C.plate, 'm'); m.cyl(.4, 3.8 * y, 5.1, .4, 4.9 * y, 5.1, 1.2, .8, C.dull, 'm'); }
    // braided beard: hangs between the head's own down and true down, trailing the turn
    const f = axis(S.hR, 0), side = axis(S.hR, 1), down = norm(add(add(mix(axis(S.hR, 2).map(k => -k), [0, 0, -1], .45), f, .16), side, -o.cape[1] * .35)), root = add(P, mul(S.hR, [3.9, 0, .4])); m.frame();
    const on = (t, y) => { const q = add(add(root, down, t), side, y); q[2] = Math.max(1, q[2]); return q; }; m.cyl(...on(-.6, 0), ...on(4.6, 0), 2.7, 1.35, C.hair, 'n'); for (const [t, r, c] of [[1.6, 1.9, C.hair2], [3.2, 1.6, C.hair], [6.8, 1.25, C.hair2]]) m.el(...on(t, 0), r, r, r, c, 'n'); m.cyl(...on(4.7, 0), ...on(5.9, 0), 1.55, 1.5, C.ring, 'm');
    for (const y of [1, -1]) { m.limb(...on(-.4, 2.3 * y), ...on(3.6, 3 * y), 1.15, .85, C.hair2, 'n'); m.cyl(...on(3.4, 3 * y), ...on(4.2, 3.05 * y), 1.15, 1.1, C.ring, 'm'); m.el(...on(5, 3.1 * y), .9, .9, 1, C.hair, 'n'); }
  }
  M.warrior = (m, p) => draw(m, p);
  return { MOVES, FALLS, STRIDE, pose, solve, axeAt };
})();
