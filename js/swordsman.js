// The Concord Armored Swordsman: ornate gilded morion with multi-layered plume, baroque gold-trimmed
// cuirass, fur-bordered Hussar pelisse with gold braiding, waist sash, scabbard and saber-longsword.
// Full jointed skeleton, delayed cloth/plume/sash secondary motion, and 5 modern fencing moves.
// x = forward, y = right (saber) side, z = up.
const Swordsman = (() => {
  // ---------- small vector and 3x3 row-major matrix kit
  const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => add(a, b, -1);
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => Math.hypot(...a);
  const norm = a => { const n = len(a) || 1; return [a[0] / n, a[1] / n, a[2] / n]; };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const mix = (a, b, t) => add(a, sub(b, a), t), clamp = (x, a, b) => x < a ? a : x > b ? b : x;
  const mul = (R, v) => [R[0] * v[0] + R[1] * v[1] + R[2] * v[2], R[3] * v[0] + R[4] * v[1] + R[5] * v[2], R[6] * v[0] + R[7] * v[1] + R[8] * v[2]];
  const cols = (x, y, z) => [x[0], y[0], z[0], x[1], y[1], z[1], x[2], y[2], z[2]];
  const axis = (R, i) => [R[i], R[i + 3], R[i + 6]];
  const { sin, cos, PI } = Math, TAU = PI * 2;

  // yaw about z (+ coils right shoulder back), pitch (+ bows forward), roll (+ drops right shoulder)
  function euler(yaw, pitch = 0, roll = 0) {
    const cy = cos(yaw), sy = sin(yaw), cp = cos(pitch), sp = sin(pitch), cr = cos(roll), sr = sin(roll);
    return [cy * cp, cy * sp * sr - sy * cr, cy * sp * cr + sy * sr, sy * cp, sy * sp * sr + cy * cr, sy * sp * cr - cy * sr, -sp, cp * sr, cp * cr];
  }
  function reach(a, b, l1, l2, pole) {
    const d = sub(b, a), D = clamp(len(d), Math.abs(l1 - l2) + .25, (l1 + l2) * .996), u = norm(d), k = (l1 * l1 - l2 * l2 + D * D) / (2 * D);
    return [add(add(a, u, k), norm(add(pole, u, -dot(pole, u))), Math.sqrt(Math.max(0, l1 * l1 - k * k))), add(a, u, D)];
  }

  // ---------- frame counts and combo choreography
  const FRAMES = { i: 32, w: 16, k: 20, d: 18 };
  const COMBO = [0, 2, 1, 3, 4, 0, 1, 2, 3, 4], COMBO_B = [0, 4, 2, 4, 0];

  // ---------- poised duelist guard (saber held slightly outward so chest filigree & face stay proud and clear)
  // grip: 0 = single-handed saber + poised left gauntlet, 1 = two-handed grip on the long hilt
  const REST = {
    root: [0, 0, -.42], pel: [.15, .02, 0], tor: [.2, .06, -.03], hd: [-.04, 0, 0],
    fr: [-2.8, 4.5, 0, 0], fl: [3.0, -4.4, 0, 0],
    r: [5.8, 9.4, 14.5], h: [.72, .26, .64], v: [.62, -.12, -.77],
    l: [3.8, -8.5, 13.5], grip: 0, cape: [.24, -.1],
  };
  const copy = o => { const q = {}; for (const k in o) q[k] = o[k].slice ? o[k].slice() : o[k]; return q; };

  // Monotone-safe cubic Hermite curve; keys flagged `hit` arrive at peak blade speed and brake cleanly
  function track(base, keys, chain) {
    const K = []; let prev = base;
    for (const [t, o, hit] of keys) { const pose = { ...(chain ? prev : base), ...o }; K.push({ t, hit, o: pose }); prev = pose; }
    return t => {
      let i = 0; while (i < K.length - 2 && t >= K[i + 1].t) i++;
      const A = K[i], B = K[i + 1], P = K[i - 1], N = K[i + 2], T = B.t - A.t, f = clamp((t - A.t) / T, 0, 1), f2 = f * f, f3 = f2 * f;
      const go = (a, b, p, n) => {
        const s = (b - a) / T, tan = (s0, s1) => s0 * s1 <= 0 ? 0 : 2 * s0 * s1 / (s0 + s1);
        const m0 = A.hit ? s * 2.25 : P ? tan((a - p) / (A.t - P.t), s) : 0;
        const m1 = B.hit ? s * 1.95 : N ? tan(s, (n - b) / (N.t - B.t)) : 0;
        return (2 * f3 - 3 * f2 + 1) * a + (f3 - 2 * f2 + f) * T * m0 + (3 * f2 - 2 * f3) * b + (f3 - f2) * T * m1;
      };
      const out = {};
      for (const k in A.o) {
        const a = A.o[k], b = B.o[k], p = P && P.o[k], n = N && N.o[k];
        out[k] = a.slice ? a.map((q, j) => go(q, b[j], p && p[j], n && n[j])) : go(a, b, p, n);
      }
      return out;
    };
  }

  // ---------- 5 polished modern sword-fighting moves (all land squarely at t = .5)
  const MOVES = [
    // 0: High Moulinet Diagonal Cleave (coils into the exact iconic overhead guard of swordman.jpeg)
    { name: 'high moulinet cleave', keys: [[0, {}],
      [.14, { root: [-1.1, .8, -1.3], pel: [.34, .06, 0], tor: [.5, .1, -.08], hd: [-.04, .02, 0], fr: [-4.2, 4.9, 0, .15], r: [3.4, 11.0, 20.2], h: [.3, .38, .87], v: [.87, -.1, -.3], l: [4.6, -9.0, 13.2], cape: [.2, -.16] }],
      [.3, { root: [-1.6, 1.1, .2], pel: [.48, -.06, 0], tor: [.72, -.16, -.15], hd: [-.04, -.02, -.04], fr: [-4.6, 5.0, 0, .22], fl: [6.4, -4.7, 2.2, -.24], r: [-1.2, 10.6, 27.6], h: [.36, -.66, .66], v: [.74, .54, -.14], l: [4.4, -9.6, 12.4], cape: [.38, -.26] }],
      [.39, { root: [.4, .5, .5], pel: [.38, -.08, 0], tor: [.64, -.22, -.12], hd: [-.02, .05, 0], fr: [-4.2, 4.9, 0, .28], fl: [9.6, -4.7, 1.6, -.34], r: [-2.2, 9.2, 28.4], h: [-.56, .26, .79], v: [.79, .16, .56], l: [4.4, -9.0, 13.8], cape: [.5, -.18] }],
      [.5, { root: [5.0, -.6, -2.2], pel: [-.32, .18, 0], tor: [-.46, .38, .08], hd: [.03, .2, .02], fl: [10.4, -4.6, 0, 0], fr: [-3.4, 4.7, 0, .58], r: [10.6, 3.8, 14.2], h: [.94, -.26, -.22], v: [-.2, -.16, -.97], l: [-2.6, -10.0, 16.8], cape: [.68, .28] }, true],
      [.62, { root: [5.6, -1.0, -2.8], pel: [-.46, .24, 0], tor: [-.82, .46, .12], hd: [.06, .28, .03], fl: [10.4, -4.6, 0, 0], fr: [-3.2, 4.7, 0, .7], r: [7.4, -2.2, 10.2], h: [.52, -.72, -.46], v: [-.48, -.6, -.64], l: [-4.6, -9.8, 17.6], cape: [.8, .46] }],
      [.77, { root: [3.5, -.4, -1.8], pel: [-.22, .14, 0], tor: [-.3, .24, .04], hd: [.02, .14, 0], fl: [9.0, -4.5, .4, 0], fr: [-2.6, 4.6, 0, .38], r: [7.4, 4.4, 13.0], h: [.84, -.18, .16], v: [.16, -.1, -.98], l: [.8, -9.2, 15.0], cape: [.48, .16] }],
      [.9, { root: [1.2, 0, -.8], fl: [5.2, -4.4, 1.1, 0], r: [6.2, 8.2, 14.3], h: [.76, .08, .54], v: [.54, 0, -.76], l: [3.2, -8.7, 14.0] }],
      [1, {}]] },

    // 1: Destreza Piercing Lunge (profiles torso, chambers hilt at ribs, explodes forward in a level fencing lunge)
    { name: 'destreza piercing lunge', thrust: true, keys: [[0, {}],
      [.16, { root: [-2.0, 1.0, -2.1], pel: [.6, .04, 0], tor: [.88, .02, .06], hd: [-.06, .01, 0], fr: [-4.0, 4.8, 0, .18], r: [1.2, 8.8, 15.2], h: [.63, -.77, .08], v: [.05, -.04, -1], l: [1.4, -9.0, 19.2], cape: [.2, -.28] }],
      [.33, { root: [-3.0, 1.3, -2.8], pel: [.76, .06, 0], tor: [1.02, .02, .08], hd: [-.07, 0, -.02], fr: [-4.4, 4.9, 0, .28], fl: [5.0, -4.2, 2.0, -.24], r: [.1, 8.5, 15.5], h: [.52, -.85, .09], v: [.05, -.03, -1], l: [-.4, -9.6, 21.4], cape: [.26, -.38] }],
      [.41, { root: [-.2, .7, -2.6], pel: [.44, .08, 0], tor: [.62, .08, .04], fr: [-4.6, 4.8, 0, .4], fl: [9.2, -4.0, 1.3, -.28], r: [3.6, 7.6, 16.4], h: [.81, -.58, .1], v: [.05, -.03, -1], l: [-2.6, -9.6, 21.2] }],
      [.5, { root: [7.4, -.5, -2.5], pel: [-.36, .12, 0], tor: [-.54, .18, -.1], hd: [.02, .06, 0], fl: [12.4, -3.8, 0, 0], fr: [-5.2, 4.7, 0, .8], r: [12.8, 2.8, 18.2], h: [.86, .5, .12], v: [-.1, .06, -.99], l: [-8.2, -9.2, 21.8], cape: [.88, .36] }, true],
      [.61, { root: [7.8, -.6, -2.7], pel: [-.42, .14, 0], tor: [-.6, .2, -.12], hd: [.03, .08, 0], fl: [12.4, -3.8, 0, 0], fr: [-5.4, 4.7, 0, .84], r: [13.1, 2.5, 18.3], h: [.83, .55, .1], v: [-.22, .3, -.93], l: [-9.0, -9.0, 22.2], cape: [.82, .42] }],
      [.77, { root: [3.2, 0, -1.5], pel: [-.06, .08, 0], tor: [-.04, .12, 0], hd: [0, .04, 0], fl: [8.0, -4.1, 1.5, -.15], fr: [-3.2, 4.5, 0, .3], r: [7.4, 7.6, 17.8], h: [.74, .14, .65], v: [.65, 0, -.74], l: [1.2, -8.8, 15.2], cape: [.44, .06] }],
      [.9, { root: [1.0, 0, -.8], fl: [4.6, -4.3, .8, 0], r: [6.2, 8.8, 15.2] }],
      [1, {}]] },

    // 2: Whirling Reverse Horizontal Slash (cross-steps right, unleashes centrifugal backhand saber sweep)
    { name: 'whirling reverse slash', keys: [[0, {}],
      [.16, { root: [-.4, -.9, -1.6], pel: [-.38, .1, 0], tor: [-.68, .2, -.06], hd: [.05, .06, 0], r: [6.8, 1.8, 12.8], h: [.42, -.88, -.18], v: [.88, .42, 0], l: [2.2, -9.2, 17.8], cape: [.26, .24] }],
      [.33, { root: [.4, -1.4, -2.5], pel: [-.64, .14, 0], tor: [-1.08, .26, -.1], hd: [.08, .06, 0], fr: [2.4, 4.8, 1.8, -.2], r: [5.8, -2.2, 12.4], h: [.04, -.97, -.22], v: [.97, .04, 0], l: [-2.8, -8.6, 18.4], cape: [.34, .42] }],
      [.41, { root: [1.6, -1.0, -2.3], pel: [-.42, .14, 0], tor: [-.88, .24, -.08], fr: [5.8, 4.9, 1.3, -.25], r: [6.8, -1.4, 13.4], h: [.28, -.94, -.14], v: [.94, .28, 0], l: [-2.4, -8.8, 18.0] }],
      [.5, { root: [4.2, .6, -1.4], pel: [.32, .08, 0], tor: [.28, .14, .06], hd: [-.03, .05, 0], fr: [7.6, 4.8, 0, 0], fl: [.2, -4.4, 0, .48], r: [10.2, 6.8, 16.4], h: [.95, .28, .12], v: [-.28, .95, 0], l: [3.6, -8.6, 15.6], cape: [.66, -.36] }, true],
      [.63, { root: [4.6, 1.3, -1.1], pel: [.62, 0, 0], tor: [1.04, -.06, .14], hd: [-.08, -.02, 0], fr: [7.6, 4.8, 0, 0], fl: [.5, -4.2, 0, .68], r: [3.6, 11.4, 18.2], h: [-.18, .96, .2], v: [-.96, -.18, 0], l: [6.8, -6.4, 15.8], cape: [.78, -.58] }],
      [.78, { root: [2.8, .7, -1.0], pel: [.4, .02, 0], tor: [.62, .02, .08], fr: [4.8, 4.7, 1.2, 0], fl: [1.2, -4.3, 0, .35], r: [5.4, 10.2, 17.2], h: [.48, .58, .65], v: [.54, .2, -.82], l: [5.6, -7.2, 15.0], cape: [.48, -.28] }],
      [.9, { root: [.8, .2, -.6], fr: [-.4, 4.5, .8, 0], r: [6.0, 9.1, 15.2] }],
      [1, {}]] },

    // 3: Rising Crescent Riposte (drops low, carves an explosive upward diagonal arc into a high hanging guard)
    { name: 'rising crescent riposte', keys: [[0, {}],
      [.17, { root: [-.8, .8, -2.6], pel: [.44, .18, 0], tor: [.74, .32, .08], hd: [-.04, .08, 0], r: [2.4, 10.4, 9.8], h: [.3, .82, -.48], v: [.78, -.48, -.4], l: [7.0, -5.8, 15.4], cape: [.2, -.18] }],
      [.34, { root: [-.4, 1.0, -3.2], pel: [.56, .22, 0], tor: [.94, .38, .1], hd: [-.05, .1, 0], fl: [6.6, -4.5, 1.5, -.2], r: [.4, 10.8, 8.8], h: [-.22, .84, -.5], v: [.86, .02, -.5], l: [7.6, -5.2, 15.8], cape: [.28, -.26] }],
      [.41, { root: [1.2, .5, -2.4], pel: [.28, .16, 0], tor: [.52, .24, .04], fl: [8.4, -4.5, .9, -.25], r: [4.6, 9.6, 11.4], h: [.46, .74, -.48], v: [.74, -.2, -.64], l: [5.4, -6.8, 15.0] }],
      [.5, { root: [4.2, -.4, -.6], pel: [-.24, .04, 0], tor: [-.18, -.04, -.06], hd: [.02, -.04, 0], fl: [9.2, -4.5, 0, 0], fr: [-2.6, 4.5, 0, .55], r: [10.2, 5.2, 18.8], h: [.92, -.12, .37], v: [-.36, -.2, .91], l: [-1.8, -9.6, 13.4], cape: [.64, .22] }, true],
      [.63, { root: [4.6, -.8, .2], pel: [-.44, -.06, 0], tor: [-.68, -.18, -.12], hd: [.05, -.1, 0], fl: [9.2, -4.5, 0, 0], fr: [-2.4, 4.4, 0, .7], r: [6.0, 1.2, 25.4], h: [.24, -.52, .82], v: [-.78, -.48, -.4], l: [-3.8, -9.2, 12.8], cape: [.72, .38] }],
      [.78, { root: [2.8, -.3, -.8], pel: [-.18, .02, 0], tor: [-.2, .02, -.04], fl: [7.2, -4.4, 1.0, 0], fr: [-2.4, 4.4, 0, .34], r: [6.8, 5.8, 19.6], h: [.68, -.1, .72], v: [.72, 0, -.68], l: [1.4, -8.8, 13.6], cape: [.44, .14] }],
      [.9, { root: [1.0, 0, -.6], fl: [4.6, -4.3, .6, 0], r: [6.2, 8.4, 15.6] }],
      [1, {}]] },

    // 4: Two-Handed Executioner Cleave (left gauntlet clasps the gilded pommel for a crushing overhead finisher)
    { name: 'two-handed executioner cleave', heavy: true, keys: [[0, {}],
      [.16, { root: [-1.2, .2, -1.4], pel: [.18, .04, 0], tor: [.28, -.06, 0], r: [4.4, 3.8, 18.6], h: [.42, -.12, .9], v: [.9, 0, -.42], l: [3.2, -2.0, 16.4], grip: .85, cape: [.2, -.08] }],
      [.33, { root: [-1.8, .3, .6], pel: [.22, -.12, 0], tor: [.36, -.3, 0], hd: [0, -.1, 0], fl: [6.4, -4.4, 2.5, -.28], r: [-1.0, 2.0, 28.0], h: [-.5, -.06, .86], v: [.86, 0, .5], grip: 1, cape: [.4, -.14] }],
      [.41, { root: [.6, .1, .7], pel: [.16, -.12, 0], tor: [.26, -.32, 0], hd: [0, -.05, 0], fl: [9.8, -4.4, 1.8, -.35], r: [-1.8, 1.6, 28.8], h: [-.8, -.04, .6], v: [.6, 0, .8], grip: 1 }],
      [.5, { root: [5.4, -.2, -2.6], pel: [-.16, .24, 0], tor: [-.22, .54, 0], hd: [0, .26, 0], fl: [10.6, -4.4, 0, 0], fr: [-3.2, 4.5, 0, .6], r: [10.4, 1.5, 13.0], h: [.97, -.04, -.22], v: [-.22, 0, -.97], grip: 1, cape: [.78, .18] }, true],
      [.62, { root: [6.0, -.3, -3.4], pel: [-.22, .3, 0], tor: [-.32, .66, 0], hd: [0, .34, 0], fl: [10.6, -4.4, 0, 0], fr: [-3.2, 4.5, 0, .7], r: [9.2, .9, 9.2], h: [.82, -.08, -.56], v: [-.56, 0, -.82], grip: 1, cape: [.88, .24] }],
      [.77, { root: [3.8, -.2, -2.0], pel: [-.1, .16, 0], tor: [-.1, .3, 0], hd: [0, .16, 0], fl: [8.8, -4.4, .4, 0], fr: [-2.6, 4.5, 0, .36], r: [7.6, 4.8, 12.6], h: [.88, .02, -.16], v: [-.16, 0, -.88], l: [3.2, -6.8, 13.4], grip: .3, cape: [.5, .08] }],
      [.9, { root: [1.4, 0, -.9], fl: [5.2, -4.3, 1.0, 0], r: [6.3, 8.2, 14.2], grip: 0 }],
      [1, {}]] },
  ].map(q => ({ ...q, at: track(REST, q.keys) }));

  // ---------- deaths: saber flies loose and spins onto the earth while knees buckle and pelisse settles
  const LOOSE = { ...REST, free: 0, ap: [5.8, 9.4, 14.5], ah: [.72, .26, .64], av: [.62, -.12, -.77], hang: 0 };
  const FALLS = [
    // 0: Duelist's collapse — chest jolted back, saber slips from gauntlet and clangs flat, sinks to knees then pitches forward
    { thud: .7, clang: .45, at: track(LOOSE, [[0, {}],
      [.08, { root: [-2.0, .4, -.6], pel: [.06, -.14, 0], tor: [.42, -.38, .12], hd: [.1, -.44, .1], r: [4.2, 11.4, 17.4], l: [4.2, -10.4, 17.8], ap: [4.6, 12.0, 17.8], cape: [-.12, .12] }],
      [.2, { root: [-1.6, .6, -2.5], pel: [.05, .02, .04], tor: [.24, .1, .1], hd: [.05, .36, .1], r: [4.2, 9.8, 12.6], l: [4.4, -9.6, 13.8], free: 1, ap: [6.6, 13.0, 13.4], ah: [.84, .34, .22], av: [.22, .1, -.96], cape: [.34, -.04] }],
      [.34, { root: [-.6, .4, -5.9], pel: [0, .08, .02], tor: [.06, .34, -.02], hd: [0, .64, 0], fr: [-6.0, 4.4, .4, 1.2], fl: [-5.2, -4.2, .4, 1.2], r: [4.0, 8.4, 7.2], l: [4.0, -8.6, 8.0], ap: [7.6, 13.6, 3.6], ah: [.84, .5, -.18], av: [-.18, .1, -.92], cape: [.58, 0] }],
      [.45, { root: [-.4, .2, -5.7], tor: [-.04, .22, -.06], hd: [-.06, .52, -.08], r: [3.4, 8.4, 6.4], l: [3.6, -8.6, 6.8], ap: [8.0, 14.2, .9], ah: [.82, .57, .02], av: [.56, -.82, .06], cape: [.22, 0] }],
      [.55, { root: [.2, 0, -5.9], pel: [0, .24, -.02], tor: [-.08, .48, -.1], hd: [-.1, .74, -.12], r: [5.6, 8.2, 5.8], l: [5.4, -8.6, 6.2], ap: [8.2, 14.4, 1.4], ah: [.85, .52, .05], av: [.52, -.85, .04], cape: [.24, .04] }],
      [.7, { root: [2.8, 0, -7.5], pel: [0, 1.38, -.02], tor: [-.1, 1.56, -.08], hd: [-.32, 1.32, -.1], fr: [-7.4, 4.8, .6, 1.35], fl: [-6.6, -4.4, .6, 1.35], r: [13.2, 9.6, 1.8], l: [11.2, -10.4, 1.8], ap: [8.2, 14.6, .8], ah: [.87, .49, 0], av: [.49, -.87, 0], hang: 1, cape: [.52, .06] }, true],
      [.79, { root: [3.0, 0, -7.0], pel: [0, 1.44, 0], tor: [-.12, 1.48, -.04], hd: [-.52, 1.32, -.1], fr: [-7.6, 5.0, 1.4, 1.3], fl: [-6.8, -4.6, 1.0, 1.3], r: [14.0, 10.4, 2.4], l: [11.6, -11.0, 2.2], cape: [.32, .06] }],
      [.89, { root: [3.1, 0, -7.7], pel: [0, 1.53, 0], tor: [-.12, 1.6, -.04], hd: [-.72, 1.44, -.1], fr: [-7.8, 5.2, .5, 1.4], fl: [-6.8, -4.8, .5, 1.4], r: [14.4, 10.8, 1.5], l: [11.8, -11.4, 1.5], cape: [.04, .06] }],
      [1, {}]], true) },
    // 1: Heavy backward knockdown — stumbles back, saber flips high through the air and lands clattering beside him
    { thud: .52, clang: .63, at: track(LOOSE, [[0, {}],
      [.09, { root: [-2.6, .4, -.8], pel: [.1, -.2, 0], tor: [.44, -.52, .14], hd: [.1, .08, 0], r: [3.2, 12.0, 21.0], l: [4.2, -11.0, 19.6], ap: [3.2, 13.0, 21.4], ah: [.38, .42, .82], cape: [-.14, .1] }],
      [.22, { root: [-6.2, .4, -1.8], pel: [.1, -.36, .04], tor: [.3, -.68, .1], hd: [.1, -.22, 0], fr: [-8.6, 5.0, 0, 0], fl: [1.6, -4.6, 1.4, -.5], r: [-1.0, 13.0, 24.0], l: [2.8, -12.6, 21.6], free: 1, ap: [-3.2, 15.0, 25.0], ah: [-.5, .5, .7], av: [.7, 0, .5], cape: [.12, .05] }],
      [.38, { root: [-8.0, .2, -5.1], pel: [.05, -.96, .04], tor: [.14, -1.14, .06], hd: [.08, -.62, 0], fr: [-3.6, 5.0, 1.2, -.7], fl: [3.4, -4.8, 4.4, -.9], r: [-8.0, 14.0, 18.8], l: [-6.0, -13.4, 17.8], ap: [-9.2, 17.4, 19.2], ah: [-.9, .1, -.4], av: [-.4, .1, .9], hang: .6, cape: [.42, 0] }],
      [.52, { root: [-6.4, 0, -7.3], pel: [0, -1.5, 0], tor: [.06, -1.55, .02], hd: [.05, -1.6, 0], fr: [2.4, 5.0, 3.6, -1.2], fl: [3.6, -4.8, 5.0, -1.2], r: [-17.0, 11.6, 2.8], l: [-14.0, -12.0, 2.8], ap: [-12.6, 18.8, 7.6], ah: [-.2, .3, -.9], av: [-.9, .2, .2], hang: 1, cape: [.12, 0] }, true],
      [.63, { root: [-6.0, 0, -6.5], pel: [0, -1.42, 0], tor: [.06, -1.4, .02], hd: [.1, -1.24, .04], fr: [3.4, 5.4, 1.6, -1.2], fl: [1.2, -4.8, 1.4, -.5], r: [-17.0, 12.4, 3.8], l: [-14.0, -13.0, 3.2], ap: [-14.2, 19.4, 1.1], ah: [.5, .86, -.08], av: [-.84, .5, .08] }],
      [.75, { root: [-5.8, 0, -7.5], pel: [0, -1.52, 0], tor: [.06, -1.57, .02], hd: [.32, -1.52, .1], fr: [4.0, 5.8, .4, -1.2], fl: [.4, -4.8, 0, -.05], r: [-17.0, 13.0, 1.5], l: [-14.0, -13.4, 1.5], ap: [-14.6, 19.6, 1.5], ah: [.56, .83, .04], av: [-.83, .56, .04] }],
      [.89, { hd: [.6, -1.5, .16], fr: [4.4, 6.4, .2, -1.25], fl: [.6, -5.6, 0, 0], ap: [-14.6, 19.6, .8], ah: [.56, .83, 0], av: [-.83, .56, 0] }],
      [1, {}]], true) },
  ];

  // ---------- rich modern idle & disciplined heavy-infantry march
  const bump = (t, a, b) => { const q = (t - a) / (b - a); return q <= 0 || q >= 1 ? 0 : Math.pow(sin(q * PI), 1.45); };
  function idle(t) {
    const o = copy(REST), s = sin(TAU * t), c = cos(TAU * t), br = sin(TAU * 2 * t), late = sin(TAU * 2 * t - .85);
    const scan = bump(t, .07, .41), flourish = bump(t, .54, .91), wrist = sin(clamp((t - .54) / .37, 0, 1) * TAU);
    // Contrapposto weight shift across the hips + double breath cycle
    o.root = [.16 * br, .82 * s, -.48 + .24 * br - .2 * s * s];
    o.pel = [.15 + .04 * s, .02, -.045 * s];
    o.tor = [.2 + .045 * s - .07 * scan + .06 * flourish, .06 - .04 * br, -.03 + .045 * s];
    // Vigilant flank scan, then subtle nod as he rolls the saber wrist to catch the sunlight
    o.hd = [-.04 - .48 * scan + .22 * flourish, .025 * late + .06 * flourish, -.04 * scan + .025 * c];
    o.r = [5.8 + .5 * flourish, 9.4 + .25 * s, 14.5 + .42 * late + 1.4 * flourish];
    o.h = [.72 - .2 * flourish, .26 + .24 * wrist * flourish, .64 + .28 * flourish + .03 * late];
    o.v = [.62, -.12 + .5 * wrist * flourish, -.77];
    // Left gauntlet rests poised near the scabbard throat and shifts naturally for balance
    o.l = [3.8 - .4 * scan + .3 * flourish, -8.5 - .25 * s, 13.5 + .35 * late - .45 * scan];
    o.cape = [.24 + .06 * sin(TAU * t - .9), -.1 + .08 * sin(TAU * t - 1.25)];
    return o;
  }

  const STRIDE = 6.6;
  function march(t) {
    const o = copy(REST), c = cos(TAU * t), s = sin(TAU * t);
    const foot = (p, y) => {
      p = (p + 1) % 1;
      if (p < .5) return [STRIDE * (1 - 4 * p), y, 0, p < .11 ? -.45 * (1 - p / .11) : p > .31 ? .98 * Math.pow((p - .31) / .19, 1.45) : 0];
      const q = (p - .5) * 2, e = q * q * (3 - 2 * q);
      return [-STRIDE + 2 * STRIDE * (.34 * q + .66 * e), y, 3.15 * Math.pow(sin(PI * Math.min(1, q * 1.02)), .88), q < .45 ? .98 - 2.05 * q : .06 - .51 * ((q - .45) / .55)];
    };
    o.fr = foot(t, 3.55); o.fl = foot(t + .5, -3.55);
    const bob = -cos(TAU * 2 * (t - .04));
    o.root = [.36 * sin(TAU * 2 * t), .78 * s, -.88 + .74 * bob];
    o.pel = [-.25 * c, .09, -.065 * s];
    o.tor = [.08 + .22 * c, .16 + .035 * sin(TAU * 2 * t + .55), -.02 + .055 * s];
    o.hd = [.02 * c, .05 - .028 * bob, 0];
    const lag = cos(TAU * t - .48), nod = sin(TAU * 2 * t - .95);
    // Disciplined officer carry: saber angled up-forward, left hand steadying near the scabbard
    o.r = [5.2 - 2.6 * lag, 9.1, 14.5 + .85 * lag * lag + .42 * nod];
    o.h = [.68, .16, .71 + .16 * lag + .05 * nod];
    o.v = [.71, -.08, -.68];
    o.l = [3.8 + 1.8 * lag, -8.0, 13.6 + .45 * nod];
    o.cape = [.54 + .12 * nod, -.08 + .15 * sin(TAU * t - 1.3)];
    return o;
  }

  // ---------- delayed cloth, morion plume & waist sash secondary motion
  const ROWS = 7, LAG = .034;
  function secondary(o, was, k, ph, amp) {
    o.flow = Array.from({ length: ROWS }, (_, i) => {
      const w = was(i), d = sub(o.root, w.root);
      return [
        clamp(o.cape[0] + (d[0] * .12 - (o.tor[1] - w.tor[1]) * .48) * k, -.08, 1.3),
        clamp(o.cape[1] + (o.tor[0] - w.tor[0]) * .72 * k, -.95, .95),
      ];
    });
    const wh = was(2), dh = sub(o.root, wh.root);
    o.plume = [
      clamp((dh[0] * .09 + (o.hd[1] - wh.hd[1]) * .9 + (o.tor[1] - wh.tor[1]) * .5) * k + .12 * amp * sin(ph - .7), -.65, .95),
      clamp(((o.hd[0] - wh.hd[0]) * .85 + (o.tor[0] - wh.tor[0]) * .45 - dh[1] * .08) * k + .1 * amp * sin(ph - 1.4), -.75, .75),
      amp,
    ];
    o.sash = [
      clamp(.16 + dh[0] * .09 * k + .14 * amp * sin(ph - .5), -.25, .85),
      clamp((o.pel[0] - wh.pel[0]) * .65 * k + .12 * amp * sin(ph - 1.1), -.55, .55),
    ];
    return o;
  }

  function pose(act, t = 0, n = 0) {
    if (act === 'walk') {
      const o = march(t), ph = TAU * 2 * t;
      o.flow = Array.from({ length: ROWS }, (_, i) => [.56 + .14 * sin(ph - .75 - i * .42), -.08 + .21 * sin(TAU * t - .95 - i * .46)]);
      o.wave = [t, 1];
      o.plume = [.22 + .14 * sin(ph - .6), .16 * sin(TAU * t - .9), .9];
      o.sash = [.28 + .15 * sin(ph - .5), .18 * sin(TAU * t - .8)];
      return o;
    }
    if (act === 'blow' || act === 'fall') {
      const at = (act === 'blow' ? MOVES : FALLS)[n].at;
      const amp = act === 'blow' ? .55 + .55 * sin(PI * t) : .55 * (1 - clamp((t - .5) / .4, 0, 1)) + .3 * sin(PI * t);
      const turn = act === 'blow' ? 2 * t : 1.6 * t;
      const o = secondary(at(t), i => at(Math.max(0, t - .028 - LAG * i)), act === 'blow' ? 1.05 : .82, TAU * turn, amp);
      o.wave = [turn, amp];
      return o;
    }
    const o = idle(t), ph = TAU * t;
    o.flow = Array.from({ length: ROWS }, (_, i) => [.26 + .08 * sin(ph - .6 - i * .28), -.09 + .11 * sin(ph - 1.1 - i * .36)]);
    o.wave = [2 * t, .56];
    o.plume = [.08 + .07 * sin(TAU * 2 * t - .7), .09 * sin(ph - .9), .48];
    o.sash = [.12 + .06 * sin(TAU * 2 * t - .5), .08 * sin(ph - 1.0)];
    return o;
  }

  // ---------- skeleton solver
  const HIP = 12.0, THIGH = 6.1, SHIN = 5.9, ARM = 5.25, FORE = 5.45;
  function solve(o) {
    const S = {}, free = o.free || 0, grip = (o.grip || 0) * (1 - free);
    S.pR = euler(...o.pel); S.p = [o.root[0], o.root[1], HIP + o.root[2]];
    S.cR = euler(...o.tor); S.c = add(S.p, mul(S.pR, [0, 0, 1.8]));
    S.hR = euler(...o.hd); S.n = add(S.c, mul(S.cR, [.65, 0, 9.6]));
    S.legs = [[o.fr, 1], [o.fl, -1]].map(([f, y]) => {
      const hip = add(S.p, mul(S.pR, [0, 2.95 * y, -.6])), R = euler(.15 * y, f[3]), px = f[3] > 0 ? 3 : -1.4;
      const piv = [f[0] + px * cos(.15 * y), f[1] + px * sin(.15 * y), f[2]];
      const [knee, ankle] = reach(hip, add(piv, mul(R, [-px, 0, 2.45])), THIGH, SHIN, add(axis(S.pR, 0), [0, .22 * y, 0]));
      return { hip, knee, ankle, R, y };
    });
    const Rz = euler(o.tor[0] * (1 - free)), org = [o.root[0] * (1 - free), o.root[1] * (1 - free), o.root[2] * (1 - free)];
    const place = q => add(org, mul(Rz, q));

    // Solve right (saber) arm first so two-handed moves can lock the left gauntlet onto the pommel
    const shR = add(S.c, mul(S.cR, [0, 6.65, 7.8])), poleR = add(mul(S.cR, [-.75, .78, -.45]), [0, 0, -.25]);
    const [elR, hdR] = reach(shR, place(o.r), ARM, FORE, poleR); elR[2] = Math.max(1.6, elR[2]);

    let h = norm(mul(Rz, o.h)), v = mul(Rz, o.v), g = hdR;
    if (free) { const f = Math.min(1, free); h = norm(mix(h, o.ah, f)); v = mix(v, o.av, f); g = mix(g, o.ap, f); }
    v = norm(add(v, h, -dot(v, h)));
    S.sword = { p: g, R: cols(h, v, cross(h, v)) };

    const lTarget = grip > 0 ? mix(place(o.l), add(g, h, -2.85), grip) : place(o.l);
    const shL = add(S.c, mul(S.cR, [0, -6.65, 7.8])), poleL = add(mul(S.cR, [-.75, -.78, -.45]), [0, 0, -.25]);
    const [elL, hdL] = reach(shL, lTarget, ARM, FORE, poleL); elL[2] = Math.max(1.6, elL[2]);
    S.arms = [{ sh: shR, elbow: elR, hand: hdR, y: 1 }, { sh: shL, elbow: elL, hand: hdL, y: -1, grip }];
    return S;
  }
  // A point on the saber in model space: u along blade from grip, v toward the cutting edge
  const bladeAt = (S, u, v = 0, w = 0) => add(S.sword.p, mul(S.sword.R, [u, v, w]));

  // ---------- palette & convex plate helpers
  const C = {
    steel: '#9fabb4', steel2: '#788690', darkSteel: '#58646d', edge: '#f0f7f9',
    mail: '#6e7c85', gold: '#d8a63e', goldHi: '#f2cd72', goldDark: '#946922',
    fur: '#533b2a', fur2: '#3d2a1d', breeches: '#5c4735', quilt: '#bca173',
    sash: '#dfae46', sash2: '#b88528', leather: '#6c4327', wrap: '#472a1b',
    beard: '#483123', beard2: '#332117', skin: PAL.skin,
    plumeIvory: '#f3ebd8', plumeGold: '#e3b146', plumeCrimson: '#c6332c',
  };

  // Extruded convex polygon in the bone's x-y plane (auto-orients normals outward so winding never inverts)
  function plate(m, pts, t, c, tx = 'm', z = 0) {
    let cx = 0, cy = 0; for (const p of pts) { cx += p[0] / pts.length; cy += p[1] / pts.length; } let br = 0;
    const pl = [[0, 0, 1, t], [0, 0, -1, t]];
    pts.forEach((p, i) => {
      const q = pts[(i + 1) % pts.length]; let nx = q[1] - p[1], ny = p[0] - q[0]; const n = Math.hypot(nx, ny) || 1;
      nx /= n; ny /= n; let d = (p[0] - cx) * nx + (p[1] - cy) * ny; if (d < 0) { nx = -nx; ny = -ny; d = -d; }
      pl.push([nx, ny, 0, d]); br = Math.max(br, Math.hypot(p[0] - cx, p[1] - cy));
    });
    m.hull(cx, cy, z, Math.hypot(br, t), pl, c, tx);
  }
  function plateXZ(m, pts, t, c, tx = 'm', y = 0) {
    let cx = 0, cz = 0; for (const p of pts) { cx += p[0] / pts.length; cz += p[1] / pts.length; } let br = 0;
    const pl = [[0, 1, 0, t], [0, -1, 0, t]];
    pts.forEach((p, i) => {
      const q = pts[(i + 1) % pts.length]; let nx = q[1] - p[1], nz = p[0] - q[0]; const n = Math.hypot(nx, nz) || 1;
      nx /= n; nz /= n; let d = (p[0] - cx) * nx + (p[1] - cz) * nz; if (d < 0) { nx = -nx; nz = -nz; d = -d; }
      pl.push([nx, 0, nz, d]); br = Math.max(br, Math.hypot(p[0] - cx, p[1] - cz));
    });
    m.hull(cx, y, cz, Math.hypot(br, t), pl, c, tx);
  }

  // ---------- Refined Saber-Style Long Sword (seamless vertex-matched curved saber blade + gilded swept hilt)
  function saber(m, { R, p }) {
    m.frame(R, p);
    // Wire-wrapped leather grip & fluted gilded pear pommel
    m.cyl(-2.9, 0, 0, 1.8, 0, 0, .82, .88, C.wrap);
    for (let i = 0; i < 4; i++) m.cyl(-2.2 + i * 1.05, 0, 0, -1.9 + i * 1.05, 0, 0, .96, .96, C.gold, 'm');
    m.cyl(-3.55, 0, 0, -2.75, 0, 0, .68, 1.02, C.gold, 'm');
    m.el(-3.95, 0, 0, 1.25, 1.12, 1.12, C.gold, 'm');
    m.el(-4.85, 0, 0, .48, .48, .48, C.goldDark, 'm');
    m.cyl(1.5, 0, 0, 2.05, 0, 0, 1.05, 1.12, C.gold, 'm');
    // Central cross-block & S-curved quillons
    m.box(2.05, 0, 0, .46, 1.45, .92, C.gold, 'm');
    m.limb(2.05, 1.2, 0, 2.55, 3.15, 0, .5, .44, C.gold, 'm');
    m.limb(2.55, 3.15, 0, 3.45, 4.0, 0, .44, .36, C.gold, 'm');
    m.el(3.55, 4.1, 0, .52, .52, .52, C.goldHi, 'm');
    m.limb(2.05, -1.2, 0, 1.5, -3.05, 0, .5, .44, C.gold, 'm');
    m.limb(1.5, -3.05, 0, .55, -3.85, 0, .44, .36, C.gold, 'm');
    m.el(.45, -3.95, 0, .52, .52, .52, C.goldHi, 'm');
    // Sweeping golden knuckle-bow & complex Renaissance side-guard ring
    const bow = [[2.25, 2.55, 0], [1.1, 3.35, 0], [-.55, 3.35, 0], [-2.15, 2.65, 0], [-3.45, .85, 0]];
    for (let i = 0; i < bow.length - 1; i++) m.limb(...bow[i], ...bow[i + 1], .4, .38, C.gold, 'm');
    const ring = [[2.05, 1.55, .35], [1.85, .35, 1.75], [1.55, -1.35, .95]];
    for (let i = 0; i < ring.length - 1; i++) m.limb(...ring[i], ...ring[i + 1], .38, .36, C.gold, 'm');
    m.limb(1.85, .35, 1.75, -.45, 2.45, 1.25, .34, .32, C.gold, 'm');

    // Engraved gilded forte collar at the base of the blade
    plate(m, [[2.15, -.76], [4.9, -.76], [4.9, .94], [2.15, .94]], .48, C.gold, 'm');
    plate(m, [[2.6, -.38], [4.4, -.38], [4.4, .46], [2.6, .46]], .54, C.goldHi, 'm');

    // Seamless vertex-matched saber blade curve: spine S[], mid-ridge M[], cutting edge E[]
    const S0 = [4.9, -.74], S1 = [11.8, -.74], S2 = [18.4, -.9], S3 = [24.2, -.88];
    const M0 = [4.9, .24], M1 = [11.8, .28], M2 = [18.4, .06], M3 = [21.6, -.36];
    const E0 = [4.9, .94], E1 = [11.8, 1.1], E2 = [18.4, .86], E3 = [21.6, .28];
    // Darker steel fuller/spine band
    plate(m, [S0, S1, M1, M0], .36, C.steel2, 'm');
    plate(m, [S1, S2, M2, M1], .34, C.steel2, 'm');
    plate(m, [S2, S3, M3, M2], .28, C.steel, 'm');
    // Bright polished bevel + razor edge (uniform .20 thickness across joints so zero step notch occurs!)
    plate(m, [M0, M1, E1, E0], .22, C.edge, 'm');
    plate(m, [M1, M2, E2, E1], .22, C.edge, 'm');
    plate(m, [M2, M3, E3, E2], .2, C.edge, 'm');
    plate(m, [M3, S3, E3], .18, C.edge, 'm');
  }

  // ---------- Asymmetric Fur-Trimmed Hussar Pelisse with Gold Braiding (draped visibly over left shoulder & back)
  const FOLDS = 4;
  function pelisse(m, o, S) {
    const up = axis(S.cR, 2), back = axis(S.cR, 0).map(k => -k), side = axis(S.cR, 1);
    const flat = o.hang || 0, [turn, amp] = o.wave, ph = TAU * turn, L = 2.68, G = [], TN = [];

    // Thick fur mantle collar wrapping from the left chest lion-clasp over the left shoulder and upper back
    m.frame(S.cR, S.c);
    const furPts = [[3.5, -3.9, 7.6], [2.2, -6.9, 8.5], [-.5, -8.3, 8.9], [-3.4, -6.8, 8.8], [-4.9, -3.2, 8.5], [-4.8, .8, 8.3], [-3.7, 3.8, 8.0]];
    for (let i = 0; i < furPts.length - 1; i++) m.limb(...furPts[i], ...furPts[i + 1], 1.82 - i * .06, 1.76 - i * .06, C.fur, 'f');

    // Pelisse spine biased toward left shoulder (-2.35) so its fur & gold-braided left edge frames the silhouette even from front-3/4!
    let q = add(S.c, mul(S.cR, [-4.95, -2.35 * (1 - .45 * flat), 8.15]));
    let d = norm(add(up.map(k => -k), back, .22));
    for (let i = 0; i <= ROWS; i++) {
      const g = i / ROWS;
      if (i) {
        const [fb, fs] = o.flow[i - 1];
        const a = fb * (.48 + .92 * g) + amp * .4 * g * sin(ph - i * .9);
        const b = fs * (.35 + 1.08 * g) - .08 * g + amp * .16 * g * sin(ph - i * .78 - 1.1);
        d = norm(add(add(mix([0, 0, -1], up.map(k => -k), .28 + .72 * flat), flat > .5 ? [0, 0, -1] : back, flat > .5 ? .22 * g : a), side, b));
        let e = add(q, d, L);
        for (const [R, p, r, lo, hi] of [[S.cR, S.c, 6.4 - .8 * flat, -2, 9.2], [S.pR, S.p, 7.4 - .9 * flat, -7.5, 3.2]]) {
          const v = sub(e, p), z = dot(v, axis(R, 2)), gap = dot(v, axis(R, 0)) + r;
          if (z > lo && z < hi && gap > 0) { e = add(e, axis(R, 0), -gap); d = norm(sub(e, q)); }
        }
        const low = o.floor ? o.floor(e) : .75; if (e[2] < low) e[2] = low;
        q = e;
      }
      const y = norm(add(side, d, -dot(side, d))), n = norm(cross(y, d));
      const out = dot(n, back) < 0 ? n.map(k => -k) : n;
      const w = 5.1 + 2.55 * g + amp * .34 * g * sin(ph - i * .68), row = [], tn = [];
      for (let j = 0; j <= FOLDS; j++) {
        // j = 0 is right-back edge; j = FOLDS wraps forward around the outside of the left shoulder/arm
        const f = j / FOLDS * 2 - 1;
        const wrap = j === FOLDS ? -2.9 * (1 - .38 * g) * (1 - flat) : j === FOLDS - 1 ? -1.15 * (1 - .42 * g) * (1 - flat) : 0;
        const pleat = (j & 1 ? 1 : 0) * (.68 + 1.45 * g) * (1 - .55 * flat) + amp * g * .72 * sin(ph - i * .88 + j * 1.45) * (.55 + .6 * Math.abs(f));
        let v = add(add(q, y, f * w), out, Math.max(-.3, pleat) + wrap);
        // Keep left-wrapped edge clear outside the left upper arm
        if (flat < .5 && j >= FOLDS - 1) {
          const armMid = mix(S.arms[1].sh, S.arms[1].elbow, .55), av = sub(v, armMid), ad = len(av);
          if (ad < 3.4 && ad > .01) v = add(armMid, av, 3.4 / ad);
        }
        const low = o.floor ? o.floor(v) - .1 : .65; if (v[2] < low) v[2] = low;
        row.push(v);
        tn.push((j & 1 ? 1.13 : j % FOLDS ? .94 - .38 * g : .98 - .15 * g) + amp * .15 * g * sin(ph - i * .88 + j * 1.45));
      }
      G.push(row); TN.push(tn);
    }

    const at = (i, j) => G[clamp(i, 0, ROWS)][clamp(j, 0, FOLDS)];
    const NN = G.map((r, i) => r.map((_, j) => norm(cross(sub(at(i, j + 1), at(i, j - 1)), sub(at(i + 1, j), at(i - 1, j))))));
    const soft = (...k) => Object.assign(m.p[m.p.length - 1], { sn: k.map(([i, j]) => NN[i][j]), tone: k.map(([i, j]) => TN[i][j]) });

    for (let i = 0; i < ROWS; i++) {
      for (let j = 0; j <= FOLDS; j++) {
        const a = G[i][j], c = G[i + 1][j];
        m.frame();
        if (j === 0 || j === FOLDS) {
          m.limb(...a, ...c, .9, .96, C.fur, 'f');
        } else {
          m.cyl(...a, ...c, .42, .42, 'T');
          soft([i, j], [i, j], [i + 1, j], [i + 1, j]);
        }
        if (j === FOLDS) continue;
        const b = G[i][j + 1], e = G[i + 1][j + 1];
        const l = mix(a, c, .5), r = mix(b, e, .5), t = mix(a, b, .5), u = mix(c, e, .5);
        const dn = norm(sub(u, t)), ac = sub(r, l), y = norm(add(ac, dn, -dot(ac, dn))), nrm = cross(dn, y);
        m.frame(cols(nrm, y, dn.map(k => -k)), mix(t, u, .5));
        m.box(0, 0, 0, .4, len(ac) / 2 + .1, len(sub(u, t)) / 2 + .2, 'T');
        Object.assign(soft([i, j], [i, j + 1], [i + 1, j], [i + 1, j + 1]), { hw: len(ac) / 2, hh: len(sub(u, t)) / 2 });

        // Gold Hussar braiding (frogging cords & toggle loops) along the left-front border!
        if (j === FOLDS - 1 && i < ROWS - 1) {
          const outN = dot(nrm, side) > 0 ? nrm.map(k => -k) : nrm;
          m.frame();
          const p0 = add(mix(b, e, .45), outN, .52), p1 = add(mix(mix(a, c, .45), mix(b, e, .45), .28), outN, .52);
          m.limb(...p0, ...p1, .36, .32, C.gold, 'm');
          m.el(...p1, .55, .55, .55, C.goldHi, 'm');
        }
        // Gold brocade border band + thick dark fur bottom hem
        if (i === ROWS - 1) {
          m.frame();
          const g0 = mix(a, c, .76), g1 = mix(b, e, .76);
          m.limb(...add(g0, nrm, .4), ...add(g1, nrm, .4), .38, .38, C.gold, 'm');
          m.limb(...c, ...e, 1.04, 1.04, C.fur, 'f');
        }
      }
    }
  }

  // ---------- Ornate Gilded Morion, Silky Multi-Layered Feather Plume & Veteran Bearded Head
  function head(m, o, S) {
    const P = S.n;
    m.frame(S.hR, P);
    // Neck & strong veteran face (eyes & stern brows clearly visible beneath the swept morion peak)
    m.cyl(0, 0, -1.3, .35, 0, 1.9, 2.2, 2.1, C.skin);
    m.el(.95, 0, 3.25, 3.45, 3.2, 3.6, C.skin);
    m.limb(3.95, 0, 3.65, 4.6, 0, 2.75, .55, .7, '#c98a66');
    for (const y of [1, -1]) {
      m.el(3.95, 1.32 * y, 3.72, .5, .54, .48, '#201515');
      m.limb(4.05, .55 * y, 4.48, 3.55, 2.25 * y, 4.68, .44, .36, C.beard2, 'n');
      m.limb(4.25, .35 * y, 2.12, 3.45, 2.15 * y, 1.38, .66, .46, C.beard, 'n');
      m.limb(1.8, 2.8 * y, 2.75, 2.85, 2.15 * y, .85, .95, .75, C.beard2, 'n');
    }
    m.el(2.4, 0, 1.0, 2.8, 3.1, 1.98, C.beard, 'n');
    m.el(3.55, 0, .48, 1.6, 1.65, 1.38, C.beard2, 'n');

    // Hinged steel & gilded cheek-guards
    for (const y of [1, -1]) {
      m.box(.9, 3.45 * y, 2.45, 1.5, .46, 2.0, C.gold, 'm');
      m.box(.9, 3.68 * y, 2.45, 1.0, .44, 1.5, C.steel, 'm');
    }

    // Spanish Morion high-domed steel skull bowl (tilted back ~4 deg so the swept front peak crowns the brow proudly)
    m.el(.2, 0, 5.1, 4.15, 3.85, 4.0, C.steel, 'm');
    m.el(.05, 0, 6.45, 3.4, 3.05, 3.2, C.steel, 'm');
    m.cyl(.22, 0, 4.55, .18, 0, 5.15, 4.28, 4.18, C.gold, 'm');
    for (const y of [1, -1]) {
      m.limb(2.35, 2.85 * y, 5.95, .45, 3.72 * y, 6.95, .4, .36, C.gold, 'm');
      m.limb(.45, 3.72 * y, 6.95, -1.95, 3.2 * y, 5.85, .38, .34, C.gold, 'm');
      m.el(.4, 3.8 * y, 5.85, .6, .42, .6, C.goldHi, 'm');
    }

    // Swept Boat-Shaped Morion Brim (sweeps high at front peak so face is open, dips at sides, sweeps up at rear!)
    const brimRim = [[5.55, 0, 6.35], [3.35, 3.55, 5.05], [.2, 4.9, 4.2], [-2.9, 3.65, 4.65], [-5.25, 0, 5.65]];
    const brimIn = [[4.05, 0, 5.3], [2.45, 2.75, 4.8], [.2, 3.8, 4.45], [-2.2, 2.8, 4.7], [-4.0, 0, 5.05]];
    for (const y of [1, -1]) {
      for (let i = 0; i < brimRim.length - 1; i++) {
        const a = [brimRim[i][0], brimRim[i][1] * y, brimRim[i][2]], b = [brimRim[i + 1][0], brimRim[i + 1][1] * y, brimRim[i + 1][2]];
        const c = [brimIn[i][0], brimIn[i][1] * y, brimIn[i][2]], d = [brimIn[i + 1][0], brimIn[i + 1][1] * y, brimIn[i + 1][2]];
        m.limb(...mix(a, c, .48), ...mix(b, d, .48), .66, .66, C.steel2, 'm');
        m.limb(...a, ...b, .46, .46, C.gold, 'm');
      }
    }

    // High Arched Gilded Morion Comb / Crest
    plateXZ(m, [[-4.0, 6.0], [3.85, 6.0], [2.45, 9.7], [-.05, 10.65], [-2.55, 9.6]], .64, C.steel, 'm');
    plateXZ(m, [[-4.3, 5.9], [4.15, 5.9], [2.7, 10.05], [-.05, 11.1], [-2.8, 9.95]], .46, C.gold, 'm');

    // Gilded plume holder + Continuous Silky Tapered Multi-Layered Feather Plumes (zero bead seams!)
    m.cyl(-3.6, -.15, 6.0, -4.65, -.25, 7.0, .72, .92, C.gold, 'm');
    const [pPitch, pSide, pAmp] = o.plume || [.1, 0, .5];
    const plumes = [
      // Upper sweeping team/crimson crest plume
      { col: 'T', y0: -.05, lift: 5.1, back: 8.1, drop: 2.0, spread: .35, r0: .95, rPeak: 1.55, ph: 0 },
      // Inner scarlet feather tuft
      { col: C.plumeCrimson, y0: .45, lift: 4.4, back: 7.4, drop: 2.3, spread: .9, r0: .8, rPeak: 1.28, ph: .55 },
      // Middle graceful ivory-white plume
      { col: C.plumeIvory, y0: -.55, lift: 3.4, back: 8.5, drop: 3.7, spread: -.95, r0: .88, rPeak: 1.48, ph: 1.1 },
      // Lower curling golden-ochre plume
      { col: C.plumeGold, y0: .2, lift: 2.0, back: 8.2, drop: 5.1, spread: .6, r0: .85, rPeak: 1.42, ph: 1.8 },
    ];
    const base = [-4.5, -.2, 7.0];
    for (const pl of plumes) {
      let prev = base, prevR = pl.r0;
      const SEGS = 8; // dense overlapping capsule chain eliminates internal depth-step ink seams!
      for (let i = 1; i <= SEGS; i++) {
        const u = i / SEGS, arc = sin(u * PI * .76), droop = u * u;
        const fl = .26 * pAmp * u * sin(TAU * o.wave[0] - pl.ph - u * 1.5);
        const cur = [
          base[0] - pl.back * Math.pow(u, .9) - pPitch * 2.0 * droop,
          base[1] + pl.y0 + pl.spread * u + pSide * 2.4 * droop + fl,
          base[2] + pl.lift * arc - (pl.drop + pPitch * 2.2) * droop,
        ];
        const curR = u < .45 ? mix([pl.r0], [pl.rPeak], u / .45)[0] : Math.max(.26, pl.rPeak * (1 - Math.pow((u - .45) / .55, 1.15)));
        m.limb(...prev, ...cur, prevR, curR, pl.col, 'f');
        prev = cur; prevR = curR;
      }
    }
  }

  // ---------- Full Armored Swordsman Assembly
  function draw(m, p) {
    const o = pose(p.act, p.t, p.n); wear(m, o, solve(o));
  }
  // Hangs the whole armour on a solved skeleton. The Mounted Knight wears it too.
  function wear(m, o, S) {
    const along = (a, b, t) => mix(a, b, t);

    // 1. LEGS: Tailored breeches, winged steel poleyns (knee cops), articulated greaves & lamed sabatons
    for (const L of S.legs) {
      m.frame();
      m.limb(...L.hip, ...L.knee, 2.75, 2.15, C.breeches, 'n');
      m.cyl(...along(L.hip, L.knee, .18), ...along(L.hip, L.knee, .55), 2.95, 2.55, C.mail, 'k');
      // Articulated steel greaves with gilded brass trim rings & calf straps
      m.cyl(...along(L.knee, L.ankle, .06), ...along(L.knee, L.ankle, .94), 2.3, 1.82, C.steel, 'm');
      m.cyl(...along(L.knee, L.ankle, .08), ...along(L.knee, L.ankle, .19), 2.52, 2.46, C.gold, 'm');
      m.cyl(...along(L.knee, L.ankle, .82), ...along(L.knee, L.ankle, .93), 2.02, 1.98, C.gold, 'm');
      m.cyl(...along(L.knee, L.ankle, .44), ...along(L.knee, L.ankle, .53), 2.22, 2.16, C.wrap);
      // Sculpted Poleyn (Knee Cop) with gilded center ridge & lateral side-wing fin
      const fwd = norm(sub(L.knee, along(L.hip, L.ankle, .5))), sideV = norm(cross([0, 0, 1], fwd));
      m.el(...add(L.knee, fwd, .65), 2.3, 2.25, 2.35, C.steel, 'm');
      m.el(...add(L.knee, fwd, 1.8), 1.05, .95, 1.2, C.gold, 'm');
      m.el(...add(add(L.knee, sideV, -1.95 * L.y), fwd, -.2), 1.45, .55, 1.85, C.steel, 'm');
      // Articulated Lamed Steel Sabatons
      m.frame(L.R, L.ankle);
      m.el(.6, 0, -1.05, 2.7, 2.05, 1.65, C.steel2, 'm');
      m.el(1.9, 0, -1.2, 2.4, 1.98, 1.5, C.steel, 'm');
      m.cyl(1.4, -1.9, -1.1, 1.4, 1.9, -1.1, .36, .36, C.gold, 'm');
      m.el(3.15, 0, -1.35, 1.75, 1.65, 1.28, C.steel, 'm');
      m.box(1.2, 0, -2.12, 3.25, 1.75, .34, '#261d1b');
    }

    // 2. PELVIS: Chainmail skirt, quilted gambeson panels, 3-lame steel tassets, double belt, gold sash & scabbard
    m.frame(S.pR, S.p);
    m.cyl(0, 0, -4.4, 0, 0, .9, 6.05, 5.05, C.mail, 'k');
    // Double crossed leather sword-belt + gilded buckle + right-hip leather pouch
    m.cyl(0, 0, .4, 0, 0, 2.4, 5.65, 5.45, C.leather, 'n');
    m.cyl(0, 0, -.1, 0, 0, .7, 5.85, 5.8, C.wrap);
    m.box(5.7, 0, 1.35, .55, 1.35, 1.15, C.gold, 'm');
    m.box(5.85, 0, 1.35, .45, .75, .65, C.wrap);
    m.el(1.5, 5.75, -.75, 1.85, 1.35, 2.05, C.leather, 'n');
    m.el(1.8, 6.65, -.35, .55, .45, .55, C.gold, 'm');

    // Golden-ochre pleated waist sash knotted at left-front hip with two dynamic fringed ends
    const [sb, ss] = o.sash || [.15, 0];
    m.el(4.2, -3.5, .4, 1.85, 1.85, 1.4, C.sash);
    for (const [ox, oy, lenS] of [[4.5, -2.7, 5.2], [3.5, -4.2, 5.9]]) {
      const tip = [ox - sb * 2.3, oy + ss * 1.9 - .35, .1 - lenS];
      m.limb(ox, oy, .2, ...tip, .98, 1.18, C.sash);
      m.cyl(tip[0], tip[1], tip[2] + .35, tip[0], tip[1], tip[2] - .65, 1.2, 1.28, C.sash2);
    }

    // Ornate Leather & Gilded Scabbard suspended on the left hip (mouth empty while saber is drawn!)
    const scTop = [2.6, -5.85, .6], scTip = [-8.6 - sb * 2.2, -8.0 + ss * 1.8, -8.9];
    const scMid = mix(scTop, scTip, .42), scChape = mix(scTop, scTip, .82);
    m.limb(3.2, -5.3, 1.4, ...scTop, .45, .45, C.wrap);
    m.limb(-1.0, -5.3, 1.1, ...scMid, .42, .42, C.wrap);
    m.cyl(...scTop, ...scTip, 1.02, .6, C.leather, 'n');
    m.cyl(...scTop, ...mix(scTop, scTip, .16), 1.2, 1.12, C.gold, 'm');
    m.cyl(...add(scTop, norm(sub(scTop, scTip)), .15), ...scTop, .8, .8, '#1f1514');
    m.cyl(...mix(scTop, scTip, .39), ...mix(scTop, scTip, .46), 1.08, 1.04, C.gold, 'm');
    m.cyl(...scChape, ...scTip, .86, .4, C.gold, 'm');
    m.el(...scTip, .48, .48, .48, C.goldHi, 'm');

    // Tailored Quilted Gambeson Skirt ('v' diamond quilt) + 3-Lame Articulated Steel Tassets riding the thighs
    for (const L of S.legs) {
      const q = add(mul(S.pR, [3.35, 3.15 * L.y, .25]), S.p);
      const d = norm(add(norm(sub(L.knee, L.hip)), [.12, .05 * L.y, 0]));
      const w = norm(cross(d, axis(S.pR, 0))), sw = len(w) > .1 ? w : axis(S.pR, 1), n = norm(cross(sw, d));
      m.frame(cols(n, sw, d.map(k => -k)), add(q, n, dot(n, axis(S.pR, 0)) > 0 ? .68 : -.68));
      // Sleek quilted buff gambeson panel with gilded border (keeps winged knee cops crisp and uncovered!)
      m.box(-.12, .12 * L.y, -2.6, .48, 2.05, 2.45, C.quilt, 'v');
      m.box(-.08, .12 * L.y, -5.05, .54, 2.12, .32, C.gold, 'm');
      for (let k = 0; k < 3; k++) {
        m.box(.28 + k * .05, .08 * L.y, -.95 - k * 1.2, .44, 1.85 - k * .1, .7, k & 1 ? C.steel2 : C.steel, 'm');
      }
      m.box(.42, .08 * L.y, -3.9, .5, 1.72, .28, C.gold, 'm');
    }

    // 3. TORSO: Gleaming Peascod Cuirass with Refined Baroque Gold Fleur-de-Lis Filigree, Gorget & Lion Clasp
    m.frame(S.cR, S.c);
    m.cyl(-.3, 0, -1.0, -.2, 0, 5.4, 4.45, 5.05, C.mail, 'k');
    m.el(.95, 0, 1.9, 4.45, 5.2, 2.25, C.steel2, 'm');
    m.cyl(.45, 0, .4, .6, 0, 1.05, 5.35, 5.25, C.gold, 'm');
    m.el(1.35, 0, 5.15, 4.6, 5.45, 4.2, C.steel, 'm');
    m.el(-.75, 0, 5.1, 3.8, 5.3, 3.9, C.steel2, 'm');
    // Delicate baroque gold fleur-de-lis & acanthus scroll relief hugging the curved steel breastplate
    m.limb(5.55, 0, 2.0, 5.88, 0, 5.1, .34, .36, C.gold, 'm');
    m.limb(5.88, 0, 5.1, 5.35, 0, 6.9, .36, .24, C.goldHi, 'm');
    for (const y of [1, -1]) {
      m.limb(5.65, .25 * y, 3.15, 4.75, 2.35 * y, 5.2, .32, .28, C.gold, 'm');
      m.limb(4.75, 2.35 * y, 5.2, 3.6, 3.45 * y, 4.15, .28, .22, C.gold, 'm');
      m.limb(5.45, .35 * y, 5.4, 4.3, 2.25 * y, 6.8, .3, .24, C.goldHi, 'm');
      m.limb(5.25, .25 * y, 1.75, 2.95, 4.35 * y, 2.85, .38, .34, C.gold, 'm');
    }
    // High steel gorget with gilded rims
    m.cyl(.35, 0, 8.1, .55, 0, 10.1, 4.2, 3.05, C.steel2, 'm');
    m.cyl(.35, 0, 7.95, .38, 0, 8.5, 4.48, 4.38, C.gold, 'm');
    m.cyl(.52, 0, 9.75, .56, 0, 10.2, 3.25, 3.15, C.gold, 'm');

    // Right-shoulder gilded Lion Besagew (shield-shaped armpit guard)
    m.box(3.85, 4.65, 6.8, .52, 1.55, 1.75, C.gold, 'm', .15, -.35);
    m.el(4.3, 4.85, 6.85, .55, .95, 1.05, C.goldHi, 'm');

    // Braided Gold Aiguillette cord across chest -> Round Gilded Lion-Head Clasp & Tassels on left chest
    const cord = [[3.3, 4.1, 7.25], [5.15, 1.6, 6.55], [5.2, -1.1, 6.7], [3.95, -3.55, 7.55]];
    for (let i = 0; i < cord.length - 1; i++) m.limb(...cord[i], ...cord[i + 1], .38, .38, C.gold, 'm');
    m.el(4.05, -3.65, 7.6, .75, 1.35, 1.35, C.gold, 'm');
    m.el(4.5, -3.75, 7.6, .45, .85, .85, C.goldHi, 'm');
    m.limb(4.15, -3.4, 6.6, 4.4, -3.0, 4.5, .3, .44, C.gold, 'm');
    m.limb(3.95, -3.9, 6.5, 4.1, -3.8, 4.2, .3, .44, C.gold, 'm');

    // 4. ARMS: Chainmail sleeves, articulated rerebraces, winged couters, vambraces & fingered steel gauntlets
    for (const A of S.arms) {
      const u = norm(sub(A.elbow, A.sh)), out = mul(S.cR, [0, A.y, .55]);
      m.frame();
      m.limb(...A.sh, ...A.elbow, 2.25, 1.88, C.mail, 'k');
      m.cyl(...along(A.sh, A.elbow, .24), ...along(A.sh, A.elbow, .72), 2.52, 2.32, C.steel2, 'm');
      m.cyl(...along(A.sh, A.elbow, .44), ...along(A.sh, A.elbow, .54), 2.62, 2.58, C.gold, 'm');
      const ef = norm(sub(A.elbow, along(A.sh, A.hand, .5)));
      m.el(...add(A.elbow, ef, .45), 2.05, 2.05, 2.05, C.steel, 'm');
      m.el(...add(A.elbow, ef, 1.35), .85, .85, .85, C.gold, 'm');
      m.limb(...A.elbow, ...A.hand, 1.75, 1.42, C.leather);
      m.cyl(...along(A.elbow, A.hand, .16), ...along(A.elbow, A.hand, .82), 2.28, 1.78, C.steel, 'm');
      m.cyl(...along(A.elbow, A.hand, .16), ...along(A.elbow, A.hand, .26), 2.42, 2.38, C.gold, 'm');
      m.cyl(...along(A.elbow, A.hand, .74), ...along(A.elbow, A.hand, .85), 1.96, 2.06, C.gold, 'm');

      const fDir = norm(sub(A.hand, A.elbow));
      if (A.y > 0 || (A.grip || 0) > .5) {
        m.el(...A.hand, 1.88, 1.85, 1.75, C.steel, 'm');
        m.el(...add(A.hand, fDir, .7), 1.35, 1.45, 1.35, C.steel2, 'm');
      } else {
        const sideG = norm(cross(fDir, [0, 0, 1])), palmOut = cross(sideG, fDir);
        m.frame(cols(fDir, sideG, palmOut), A.hand);
        m.el(.2, 0, 0, 1.65, 1.65, 1.25, C.steel, 'm');
        m.limb(.5, 1.1, .3, 1.6, 1.65, .75, .52, .38, C.steel, 'm');
        for (const fy of [-.95, -.32, .32, .95]) {
          m.limb(1.2, fy, .05, 2.55, fy * 1.08, -.35, .44, .32, C.steel2, 'm');
        }
      }

      const z = norm(add(out, u, -.75)), y = norm(cross(z, axis(S.cR, 0))), x = cross(y, z);
      m.frame(cols(x, y, z), add(A.sh, out, A.y > 0 ? .4 : .15));
      if (A.y > 0) {
        m.el(0, 0, -1.05, 3.7, 3.45, 1.95, C.steel2, 'm');
        m.el(0, 0, -.35, 3.6, 3.35, 2.0, C.gold, 'm');
        m.el(0, 0, .25, 3.4, 3.15, 2.05, C.steel, 'm');
        m.el(0, 0, 1.45, 2.2, 2.0, 1.1, C.gold, 'm');
      } else {
        m.el(0, 0, -.85, 3.25, 3.05, 1.75, C.steel2, 'm');
        m.el(0, 0, -.25, 3.15, 2.95, 1.7, C.gold, 'm');
      }
    }

    // 5. PELISSE, HEAD/MORION/PLUME & SABER-LONGSWORD
    pelisse(m, o, S);
    head(m, o, S);
    saber(m, S.sword);
    m.frame();
  }

  M.swordsman = (m, p) => draw(m, p);
  // The vector, posing and plate helpers are shared with crossbowman.js
  const kit = { add, sub, dot, len, norm, cross, mix, clamp, mul, cols, axis, euler, reach, track, copy, bump, plate, plateXZ };
  return { MOVES, FALLS, STRIDE, FRAMES, COMBO, COMBO_B, pose, solve, bladeAt, wear, kit };
})();
