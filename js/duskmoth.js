// The Gloamroot Duskmoth: a moth witch in lichen-spotted black robes, pale mask and white ruff, carrying a gnarled staff
// of glowing toadstools with a lantern swinging from it. Its four wings are painted sheets that bend in panels along the
// span. Everything violet in the concept art (wing bands, eyespot rings, lantern) takes the owner's colour.
// x = forward, y = right (staff) side, z = up. The pelvis hovers PEL above the anchor; the game adds the altitude.
const Duskmoth = (() => {
  const { add, sub, dot, len, norm, cross, mix, clamp, mul, cols, axis, euler, reach, track, copy, bump, plateXZ } = Swordsman.kit;
  const { sin, cos, PI, max, min, abs, floor, ceil, hypot } = Math, TAU = PI * 2;
  const smooth = (t, a, b) => { const u = clamp((t - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
  const wob = i => R3.hash3(i, 17, 9), times = (v, k) => v.map(q => q * k), mm = (A, B) => cols(...[0, 1, 2].map(i => mul(A, axis(B, i))));

  const FRAMES = { i: 36, w: 24, k: 30, pre: 13, d: 36 }, IDLE_T = 2.5, STRIDE = 36, FALL_T = [1.9, 2];
  const COMBO = [0, 1, 0, 2, 1], COMBO_B = [0, 2, 1], PEL = 16;

  // ---------- wings. Each is drawn once as a picture over (distance along the span, chord), with an outline, and then laid
  // on bending panels. RES is picture cells per unit
  const RES = 7;
  function outline(P) { // rounded closed curve through the points
    const out = [], n = P.length; for (let i = 0; i < n; i++) { const [a, b, c, d] = [P[(i + n - 1) % n], P[i], P[(i + 1) % n], P[(i + 2) % n]]; for (let k = 0; k < 5; k++) { const t = k / 5, t2 = t * t, t3 = t2 * t; out.push([0, 1].map(j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3))); } } return out;
  }
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  function picture(points, shade) {
    const O = outline(points), us = O.map(p => p[0]), vs = O.map(p => p[1]), u0 = min(...us) - .2, v0 = min(...vs) - .2, w = ceil((max(...us) + .2 - u0) * RES), h = ceil((max(...vs) + .2 - v0) * RES);
    const data = new Uint8Array(w * h * 3), kind = new Uint8Array(w * h); // kind: 0 nothing, 1 plain colour, 2 owner's colour, 3 owner's dark (shaded by the red byte)
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const u = u0 + (i + .5) / RES, v = v0 + (j + .5) / RES; let inside = false, d = 1e9;
      for (let k = 0, q = O.length - 1; k < O.length; q = k++) {
        const a = O[q], b = O[k]; if ((a[1] > v) !== (b[1] > v) && u < (b[0] - a[0]) * (v - a[1]) / (b[1] - a[1]) + a[0]) inside = !inside;
        const x = b[0] - a[0], y = b[1] - a[1], t = clamp(((u - a[0]) * x + (v - a[1]) * y) / (x * x + y * y || 1), 0, 1); d = min(d, hypot(a[0] + x * t - u, a[1] + y * t - v));
      }
      if (!inside) continue; const [c, k = 1] = shade(u, v, d), at = j * w + i; kind[at] = k; for (let q = 0; q < 3; q++) data[at * 3 + q] = clamp(c[q], 0, 255);
    }
    const at = (u, v) => { const i = floor((u - u0) * RES), j = floor((v - v0) * RES); return i < 0 || j < 0 || i >= w || j >= h ? 0 : kind[j * w + i]; };
    return { at, v0, v1: v0 + h / RES,
      color(u, v, team) { const k = (clamp(floor((v - v0) * RES), 0, h - 1) * w + clamp(floor((u - u0) * RES), 0, w - 1)); return kind[k] > 1 ? team[kind[k] - 2].map(q => q * data[k * 3] / 200) : [data[k * 3], data[k * 3 + 1], data[k * 3 + 2]]; } };
  }
  const OCHRE = rgb('#c29c50'), CREAM = rgb('#d8c284'), UMBER = rgb('#8d6636'), VEIN = rgb('#765329'), EDGE = rgb('#3f2b22'), RUST = rgb('#98502b'), INK = rgb('#17121b'), PALE = rgb('#e6d9b8');
  const speck = (u, v) => .74 + .34 * R3.noise3(u * .55 + 30, v * .55 + 30, 2) + .16 * R3.noise3(u * 2.2 + 9, v * 2.2 + 9, 5) + .1 * R3.hash3(floor(u * 4), floor(v * 4), 6);
  const toned = (c, k) => c.map(q => q * k);
  // Owl eye: dark rim, owner's ring, cream and rust, a black pupil with star glints
  function eyespot(u, v, x, y, r) {
    const du = u - x, dv = (v - y) * 1.08, q = hypot(du, dv) / r; if (q > 1) return null;
    if (q > .88) return [INK]; if (q > .72) return [PALE]; if (q > .54) return [[185, 0, 0], 2];
    return hypot(du + r * .16, dv - r * .2) < r * .13 || hypot(du - r * .2, dv + r * .12) < r * .08 ? [PALE] : [INK];
  }
  const oval = (u, v, x, y, r) => { const q = hypot(u - x, (v - y) * .8) / r; return q > 1 ? null : q > .66 ? [EDGE] : [PALE]; };
  const veins = (u, v, L) => L.some(([x, y, bend]) => { const t = u / x; if (t < 0 || t > 1.05) return false; return abs(v - (y * t + bend * sin(PI * t))) < .2 - .05 * t; });
  const FORE = { x: .2, z: 0, cuts: [0, 6, 11.5, 17, 22, 28], map: picture(
    [[-.6, 2], [4, 4.2], [10, 6.8], [16, 9], [21.4, 10], [25.6, 9.2], [27.5, 6.4], [27, 3], [24.8, 2.2], [25.6, .2], [24.6, -2.6], [22, -3.4], [22, -5.4], [18.6, -7.6], [13, -8], [7, -6.6], [2, -4], [-.6, -2.4]],
    (u, v, d) => {
      if (d < .5) return [EDGE]; const k = speck(u, v), band = u - (18.7 + .22 * v + .7 * sin(v * .9)), hot = eyespot(u, v, 13, 1.1, 3.5) || oval(u, v, 23.6, 5.6, 1.15) || oval(u, v, 7.4, -3.2, 1); if (hot) return hot;
      if (abs(band) < 1.9) return abs(band) > 1.35 ? [[150 * k, 0, 0], 3] : [[(168 + 26 * band) * k, 0, 0], 2];
      if (abs(u - 7.2 - .16 * v - .4 * sin(v * 1.4)) < .55) return [[185 * k, 0, 0], 3];
      if (veins(u, v, [[26, 7.6, 1.6], [26, 3.6, 1.4], [25, -1.4, .3], [21, -5.4, -.7], [13, -7, -.8]])) return [VEIN];
      if (v > 1.6 + .36 * u && d < 1.3) return [toned(UMBER, .8 * k)];
      return [toned(mix(mix(UMBER, OCHRE, smooth(u, 0, 7)), CREAM, .55 * smooth(u, 14, 26) + .3 * bump(v, -7, 2)), k)];
    }) };
  const HIND = { x: -2.6, z: -.7, cuts: [0, 5.5, 11, 18.4], map: picture(
    [[-.6, 2.4], [5, 3.8], [10.4, 3.4], [14.8, 1], [16.6, -3], [16, -6.4], [14.4, -9], [15, -12.4], [17, -16.4], [18, -20.4], [16.8, -22.2], [15, -20.4], [13.2, -16.4], [11.4, -13.4], [9.4, -14.4], [7.6, -12.6], [5, -13], [3, -9.6], [-.6, -4]],
    (u, v, d) => {
      const k = speck(u, v), tail = v < -14; if (d < .45) return [EDGE]; const hot = eyespot(u, v, 9.6, -4.6, 2.7) || oval(u, v, 5, -1.4, .9); if (hot) return hot;
      if (tail) return v < -17.4 ? hypot(u - 16.6, v + 20) < .9 ? [PALE] : [toned(EDGE, 1.5 * k)] : [toned(RUST, k)];
      if (d < 1.3) return [toned(RUST, 1.05 * k)]; if (d > 2 && d < 2.9) return [[195 * k, 0, 0], d > 2.6 ? 3 : 2];
      if (veins(u, v, [[15, -2, .8], [14, -8, 0], [10, -12, -.6], [5, -11, -.6]])) return [VEIN];
      return [toned(mix(mix(UMBER, OCHRE, smooth(u - v * .5, 0, 7)), CREAM, .4 * smooth(u - v, 9, 18)), k)];
    }) };

  // ---------- poses
  // root: pelvis offset; pel/tor/hd: [yaw, pitch, roll]; turn: yaw of the whole body
  // wc: how the four wings are carried [yaw, pitch, roll]; wr/wl: each side [fore lift, curl per panel, fore sweep, hind lift, hind sweep]
  // r/l: hands, turned with the chest; h: where the staff points; flow: how the robe hangs off the body [backward, sideways, flare]
  // glow: 1 lantern lit; ant: antennae laid back; limp: arms and staff leave the body's frame (sp, sh: loose staff)
  const W0 = [.4, .02, .1, .24, -.12];
  const REST = {
    root: [0, 0, 0], pel: [.06, .16, 0], tor: [.1, .05, 0], hd: [-.06, .02, 0], turn: 0, wc: [0, -.14, 0], wr: W0, wl: W0,
    r: [6.6, 8.4, 20.2], h: [.42, .42, .8], l: [6.4, -5.6, 20.6], flow: [.42, 0, 0], glow: .55, ant: 0,
  };
  const both = (...w) => ({ wr: w, wl: w });

  // ---------- blows. The dust leaves the lantern at .5
  const MOVES = [
    // Climbs with wings thrown high, then stoops: the wings clap down and the staff is hurled forward to drive the dust out
    { name: 'dust clap', keys: [[0, {}],
      [.16, { root: [-1.2, 0, -1], pel: [.2, .1, 0], tor: [.34, -.02, 0], wc: [0, -.1, 0], ...both(-.12, -.05, .06, -.1, -.1), r: [3, 9.4, 21], h: [0, .3, .95], l: [7, -4.6, 23], glow: .8 }],
      [.36, { root: [-3, 0, 4.6], pel: [.34, -.24, 0], tor: [.6, -.3, .04], hd: [-.1, .16, 0], wc: [0, -.36, 0], ...both(1.12, .05, -.06, .98, -.2), r: [-2, 8.6, 27.4], h: [-.56, .2, .8], l: [8.6, -3.6, 23.4], flow: [-.1, .1, .3], glow: 1.25, ant: .3 }],
      [.5, { root: [4, 0, -.6], pel: [-.1, .62, 0], tor: [-.3, .46, 0], hd: [.02, -.2, 0], wc: [0, .16, 0], ...both(-.36, -.02, .5, -.3, .12), r: [12, 5.6, 21.4], h: [.93, .06, .32], l: [-1.6, -8.4, 20], flow: [1, 0, .5], glow: 1.7, ant: .8 }, true],
      [.62, { root: [3.4, 0, -2.4], pel: [-.16, .5, 0], tor: [-.42, .42, 0], hd: [.04, -.16, 0], wc: [0, .14, 0], ...both(-.62, -.13, .42, -.6, .1), r: [11.2, 3.6, 18.6], h: [.94, -.12, .1], l: [-3, -8.8, 19.4], flow: [.9, 0, .4], glow: .9, ant: .5 }],
      [.78, { root: [1.2, 0, .8], pel: [0, .26, 0], tor: [-.1, .16, 0], ...both(.66, -.1, .12, .3, -.1), r: [8.6, 6.4, 18.4], h: [.7, .2, .62], l: [3.4, -7.4, 19.6], glow: .5 }],
      [.9, { root: [.3, 0, .5], ...both(.1, .08, .1, .06, -.1), r: [7, 8, 19.6], h: [.5, .36, .76] }], [1, {}]] },
    // Banks onto one wing and rakes the staff backhand across its front, dust fanning off the far wing
    { name: 'banking rake', keys: [[0, {}],
      [.18, { root: [-.8, -1.6, .6], pel: [-.4, .16, -.2], tor: [-.86, .1, -.18], hd: [.62, 0, .05], wc: [-.3, -.14, -.34], wr: [.86, .04, .3, .6, 0], wl: [.12, .02, -.1, .1, -.2], r: [8.6, -2.4, 23], h: [.2, -.8, .56], l: [2.4, -7.6, 18], flow: [.4, .4, .2], glow: .9 }],
      [.37, { root: [-1.4, -2.6, 2.4], pel: [-.62, .1, -.34], tor: [-1.24, .04, -.26], hd: [.98, .02, .1], wc: [-.46, -.18, -.52], wr: [1.06, .03, .4, .84, .1], wl: [-.06, .02, -.16, -.02, -.24], r: [7.8, -4.6, 25], h: [-.24, -.84, .48], l: [.4, -8, 17.6], flow: [.3, .7, .4], glow: 1.3, ant: .3 }],
      [.5, { root: [2.8, .8, -.2], pel: [.16, .34, .22], tor: [.34, .28, .2], hd: [-.3, -.06, -.06], wc: [.18, 0, .34], wr: [-.4, -.06, .3, -.3, 0], wl: [.7, .06, .36, .5, .06], r: [11.4, 5.6, 20.6], h: [.88, .36, .3], l: [1, -9.6, 21], flow: [.7, -.6, .5], glow: 1.7, ant: .7 }, true],
      [.63, { root: [2, 2, -1.4], pel: [.44, .28, .32], tor: [.92, .24, .26], hd: [-.8, -.04, -.08], wc: [.36, -.04, .44], wr: [-.56, -.1, .1, -.5, -.1], wl: [.84, -.03, .3, .74, 0], r: [5, 12, 20.4], h: [.16, .9, .4], l: [3.4, -9, 22.4], flow: [.5, -.9, .4], glow: .9, ant: .4 }],
      [.8, { root: [.6, .8, .6], pel: [.2, .18, .1], tor: [.4, .08, .08], hd: [-.3, 0, 0], wc: [.1, -.12, .12], wr: [.5, -.08, .1, .3, -.12], wl: [.3, .06, .1, .2, -.12], r: [5.8, 10, 19.8], h: [.3, .6, .74], l: [5.4, -7, 21], flow: [.4, -.2, .1] }], [1, {}]] },
    // A full pirouette in the air, robes and wings flung wide, staff whipping round on the end of the turn
    { name: 'dusk pirouette', keys: [[0, {}],
      [.13, { turn: .5, root: [-.6, .4, -1.6], pel: [.1, .2, 0], tor: [.3, .16, 0], hd: [-.5, 0, 0], ...both(-.1, -.03, -.1, 0, -.2), r: [4, 7.6, 18.6], h: [.3, .5, .8], l: [5, -5, 18.6], flow: [.1, .2, 0], glow: .8 }],
      [.32, { turn: -2.7, root: [-.6, 0, 3.6], pel: [0, .02, 0], tor: [.1, -.06, 0], hd: [-.3, .04, 0], wc: [0, -.06, 0], ...both(.26, .05, -.34, .2, -.3), r: [2, 11.4, 23], h: [-.3, .86, .4], l: [1, -11, 22.6], flow: [.1, .9, .9], glow: 1.25, ant: .4 }],
      [.5, { turn: -TAU + .12, root: [2.6, 0, .4], pel: [-.06, .36, 0], tor: [-.2, .3, 0], hd: [.06, -.1, 0], wc: [0, .02, 0], wr: [.1, -.05, .4, .02, 0], wl: [.1, -.05, -.1, .02, 0], r: [12, 6, 21], h: [.94, .2, .28], l: [-2, -10, 22], flow: [.6, 1, 1], glow: 1.7, ant: .8 }, true],
      [.63, { turn: -TAU - .24, root: [2.2, 0, -1.2], pel: [-.1, .34, 0], tor: [-.3, .28, 0], hd: [.4, -.04, 0], ...both(-.4, -.1, .2, -.3, 0), r: [10.6, 3, 19], h: [.9, -.3, .16], l: [-1.6, -10, 20], flow: [.6, .6, .6], glow: .9, ant: .4 }],
      [.82, { turn: -TAU, root: [.6, 0, .8], ...both(.66, -.07, .1, .4, -.12), r: [7.6, 7, 19], h: [.6, .3, .74], l: [4, -7, 20], flow: [.45, .1, .1] }], [1, { turn: -TAU }]] },
  ].map(q => ({ ...q, at: track(REST, q.keys) }));

  // ---------- deaths. lift: how much of the flying height is left. The loose staff ends lying on the ground
  const LOOSE = { ...REST, lift: 1, limp: 0, sp: [6.6, 8.4, 20.2], sh: [.42, .42, .8] }, dead = -PEL;
  const FALLS = [
    { // A wing gives way: it winds down in a spiral like a sycamore key and folds onto its side, wings settling over it as a shroud
      thud: .62, clang: .72, soft: true, drop: [15, 9], pool: [3, 0], at: track(LOOSE, [[0, {}],
        [.08, { root: [-1.6, 0, 1.4], pel: [0, -.12, .1], tor: [.2, -.4, .14], hd: [.2, -.5, .1], wr: [1.1, .1, -.2, .9, -.3], wl: [.8, .06, 0, .7, -.2], r: [3, 11, 24], l: [2, -10.6, 25], flow: [-.2, .1, .5], glow: 1.4, ant: -.5 }],
        [.22, { turn: 1.3, lift: .92, root: [0, 0, 0], pel: [0, .3, .3], tor: [.1, .36, .34], hd: [.2, .4, .1], wc: [0, -.05, .42], wr: [-.3, -.16, -.5, -.2, -.6], wl: [.74, .1, .1, .5, 0], r: [6, 9, 17], l: [3, -9, 25], flow: [.1, -.6, .5], glow: .9, ant: .2, sp: [8, 9, 20], sh: [.5, .6, .5] }],
        [.4, { turn: 3.9, lift: .52, pel: [0, .5, .5], tor: [0, .7, .5], hd: [.1, .7, .2], wc: [0, .1, .56], wr: [.86, .18, -.7, .7, -.7], wl: [.9, .12, 0, .8, -.1], r: [5, 9, 25], l: [2, -8, 27], flow: [-.5, -.7, .7], glow: .7, limp: .6, sp: [11, 8, 17], sh: [.8, .5, -.3] }],
        [.52, { turn: 5.5, lift: .2, pel: [0, .7, .62], tor: [0, .9, .6], hd: [.1, .8, .2], wc: [0, .16, .4], wr: [1.06, .1, -.8, .9, -.7], wl: [1.06, .06, -.2, .9, -.2], r: [7, 9, 24], l: [4, -8, 26], flow: [-.8, -.4, .7], limp: 1, sp: [13, 8.4, 12], sh: [.86, .4, -.32] }],
        [.62, { turn: TAU + .2, lift: 0, root: [-1, 0, dead + 4], pel: [0, 1.2, .5], tor: [0, 1.36, .4], hd: [.3, 1.3, .1], wc: [0, .04, .06], wr: [.62, -.02, -.5, .5, -.4], wl: [.56, 0, -.3, .5, -.3], r: [12, 7, 4], l: [11, -7, 4], flow: [.2, -.1, .8], glow: .8, sp: [15, 8.6, 4.6], sh: [.86, .45, -.08] }, true],
        [.72, { root: [-1, 0, dead + 4.8], wr: [.1, -.06, -.4, .06, -.2], wl: [.2, -.04, -.2, .1, -.2], tor: [0, 1.24, .4], hd: [.4, 1.1, .1], r: [12.4, 8, 1.8], l: [11, -7.6, 2], glow: .5, sp: [15.4, 8.8, 1], sh: [.86, .5, .02] }],
        [.81, { root: [-1, 0, dead + 3.6], pel: [0, 1.34, .4], tor: [0, 1.42, .34], hd: [.5, 1.36, .1], wc: [0, 0, 0], wr: [.42, -.09, -.6, .24, -.4], wl: [.34, -.08, -.4, .2, -.36], glow: .22, ant: .6, sp: [15.6, 9, .9], sh: [.86, .5, 0] }],
        [.9, { wr: [.16, -.05, -.62, .1, -.42], wl: [.14, -.04, -.44, .08, -.38], glow: .3, ant: .8 }],
        [1, { wr: [.2, -.07, -.66, .1, -.44], wl: [.16, -.06, -.48, .08, -.4], glow: 0, ant: 1, flow: [.1, 0, .5] }]], true) },
    { // Struck from the front it swoons backward, wings streaming up past it, and comes to rest spread like a pinned specimen
      thud: .6, clang: .74, soft: true, drop: [2, 15], pool: [-8, 0], at: track(LOOSE, [[0, {}],
        [.1, { root: [-2.4, 0, .8], pel: [0, -.1, 0], tor: [.1, -.5, -.05], hd: [.1, .3, -.06], wc: [0, -.3, 0], ...both(-.2, -.12, .3, -.2, .1), r: [6, 11, 24], l: [6, -11, 24], flow: [-.7, 0, .4], glow: 1.4, ant: -.6 }],
        [.24, { root: [-4, 0, 2], lift: .96, pel: [0, -.5, .04], tor: [0, -.8, 0], hd: [0, -.7, 0], wc: [0, -.5, .04], ...both(.7, .06, -.1, .6, -.1), r: [2, 12, 27], l: [2, -12, 27], flow: [-.5, .1, .5], glow: .9, limp: .3, sp: [4, 12, 25], sh: [.2, .5, .8] }],
        [.42, { root: [-5.4, 0, 0], lift: .58, pel: [0, -.96, .05], tor: [0, -1.2, 0], hd: [0, -1.3, .1], wc: [0, -.36, 0], ...both(1.24, .03, .1, 1.1, 0), r: [-4, 10, 26], l: [-4, -10, 26], flow: [-.5, -.1, .7], limp: .8, glow: .7, sp: [3, 13.4, 22], sh: [-.3, .5, .7] }],
        [.54, { root: [-6, 0, -4], lift: .18, pel: [0, -1.2, 0], tor: [0, -1.36, 0], hd: [0, -1.4, .1], wc: [0, -.2, 0], ...both(1.28, .02, .16, 1.12, 0), r: [-7, 9, 25], l: [-7, -9, 25], limp: 1, sp: [2.6, 14.4, 13], sh: [-.7, .5, .2] }],
        [.6, { root: [-6.4, 0, dead + 3.6], lift: 0, pel: [0, -1.42, 0], tor: [0, -1.5, 0], hd: [0, -1.24, .1], wc: [0, -.04, 0], ...both(.9, -.04, .2, .8, 0), r: [-13, 9, 7], l: [-13, -9, 7], flow: [-.1, 0, .8], glow: .7, sp: [2.4, 15, 6], sh: [-.8, .5, -.1] }, true],
        [.7, { root: [-6.4, 0, dead + 4.6], tor: [0, -1.36, 0], hd: [.1, -1.1, .1], wc: [0, 0, 0], ...both(.06, -.02, .24, .06, 0), r: [-14, 11, 2], l: [-14, -11, 2], glow: .5, sp: [2.4, 15.4, 1.4], sh: [-.84, .54, .08] }],
        [.79, { root: [-6.4, 0, dead + 3.3], pel: [0, -1.5, 0], tor: [0, -1.56, 0], hd: [.3, -1.44, .1], ...both(.3, -.09, .22, .2, 0), r: [-14, 11.6, 1.4], l: [-14, -11.6, 1.4], glow: .24, ant: .4, sp: [2.4, 15.6, .9], sh: [-.84, .54, 0] }],
        [.89, { ...both(.05, -.01, .22, .05, 0), hd: [.5, -1.48, .1], glow: .32, ant: .7 }],
        [1, { ...both(.08, -.02, .22, .06, 0), hd: [.55, -1.48, .1], glow: 0, ant: 1 }]], true) },
  ];

  // Hovering on slow beats. The body rides up on each downstroke; tips and hind wings trail the stroke
  function beat(o, a, amp, lift, curl) {
    const s = sin(a + .28 * cos(a)), c = cos(a), w = [lift + amp * s, .02 - curl * c, .1 + .1 * c, lift - .12 + amp * .84 * sin(a - .55), -.12 + .07 * sin(a - .9)]; o.wr = w; o.wl = w.slice(); return c;
  }
  function idle(t) {
    const o = copy(REST), a = TAU * 2 * t, s = sin(TAU * t), c = cos(TAU * t), k = beat(o, a, .5, .3, .1);
    o.root = [.4 * c, .7 * s, 1.1 * k]; o.pel[1] += .04 * sin(a - .6); o.pel[2] = .05 * s; o.tor[0] += .06 * s; o.tor[1] -= .04 * k; o.hd = [-.06 + .24 * sin(TAU * t - .5), .02 + .05 * sin(a - .5), .05 * c];
    o.wc = [.04 * s, -.14 - .03 * k, .06 * s]; o.r[2] += .7 * sin(a - .8) + .3 * s; o.h[0] += .06 * c; o.l = [6.4 + .8 * c, -5.6 - .9 * s, 20.6 + .9 * sin(a - 1.2)];
    o.flow = [.42 + .1 * sin(a - 1.4), .16 * sin(TAU * t - 1.2), .12 * sin(a - .7)]; o.glow = .55 + .12 * sin(a); o.ant = .12 * sin(a - 1) + .25 * bump(t, .56, .7); return o;
  }
  // In flight it leans into the wind and swings from side to side, two deep beats to a swing
  function flight(t) {
    const o = copy(REST), a = TAU * 2 * t, s = sin(TAU * t), c = cos(TAU * t), k = beat(o, a, .72, .26, .15);
    o.root = [1.2 + .7 * sin(a), 1.5 * s, 1.2 + 1.5 * k]; o.pel = [.05 * c, .8 + .06 * sin(a - .4), .16 * c]; o.tor = [.06 + .06 * c, .56 - .06 * k, .16 * c]; o.hd = [-.04 * c, -.02 + .05 * k, -.1 * c];
    o.wc = [.05 * c, .02 - .05 * k, .2 * c]; o.wr[2] = o.wl[2] = .02 + .16 * cos(a); o.wr[0] -= .06 * c; o.wl[0] += .06 * c;
    o.r = [10.4, 6.4, 17.6 + .6 * sin(a - .8)]; o.h = [.84, .26, .42 + .05 * sin(a - 1)]; o.l = [-1.4 + .8 * sin(a - .6), -7.4, 15.4 + .5 * k];
    o.flow = [.94 + .12 * sin(a - 1.4), -.3 * cos(TAU * t - .7), .1 + .16 * sin(a - .9)]; o.glow = .6 + .1 * sin(a); o.ant = .75 + .15 * sin(a - .8); return o;
  }

  // act: 'idle' | 'walk' | 'blow' | 'fall'; t runs 0..1; n picks the blow or the way of falling
  function pose(act, t = 0, n = 0) {
    const cyc = act !== 'blow' && act !== 'fall'; let o;
    if (cyc) { o = act === 'walk' ? flight(t) : idle(t); const q = act === 'walk' ? .55 : .2; o.swing = [q * (1 + .4 * sin(TAU * 2 * t - 2)), .35 * sin(TAU * t - 1.6)]; o.wave = TAU * (act === 'walk' ? 2 : 1) * t; }
    else {
      const Q = (act === 'blow' ? MOVES : FALLS)[n]; o = Q.at(t); const w = Q.at(max(0, t - .06)), d = sub(o.root, w.root), e = o.turn - w.turn, down = act === 'fall' ? smooth(t, .6, .8) : 0;
      o.swing = [clamp(.2 + d[0] * .2, -.8, 1.2) * (1 - down), clamp(e * 1.1 - d[1] * .2, -1.3, 1.3) * (1 - down)]; o.wave = TAU * 2 * t * (1 - down * .5); o.down = down;
    }
    if (act === 'fall') o.root[2] += 44 * o.lift; o.phase = TAU * t; return o;
  }

  // ---------- skeleton
  const ARM = 6, FORE_ = 6.2, HEAD = 12.6; // HEAD: from the hand to where the lantern's hook leaves the staff
  function solve(o) {
    const S = {}, T = o.turn, limp = o.limp || 0, e = a => euler(a[0] + T, a[1], a[2]);
    S.pR = e(o.pel); S.p = [o.root[0], o.root[1], PEL + o.root[2]]; S.cR = e(o.tor); S.c = add(S.p, mul(S.pR, [0, 0, 2])); S.hR = e([o.hd[0], o.hd[1] + o.tor[1] * .35 - .12, o.hd[2]]);
    S.n = add(add(S.c, mul(S.cR, [.5, 0, 9.6])), mul(S.hR, [.5, 0, 3.4])); S.wR = e(o.wc); S.w = add(S.c, mul(S.cR, [-2.4, 0, 6.6]));
    const Rz = euler(o.tor[0] + T), place = q => add([o.root[0], o.root[1], o.root[2] * (o.lift === 0 ? 0 : 1)], mul(Rz, q));
    S.arms = [[o.r, 1], [o.l, -1]].map(([q, y]) => { const sh = add(S.c, mul(S.cR, [.2, 4.1 * y, 6.6])), [elbow, hand] = reach(sh, place(q), ARM, FORE_, add(mul(S.cR, [-.4, .8 * y, 0]), [0, 0, -.7])); if (o.lift !== undefined) { elbow[2] = max(1.2, elbow[2]); hand[2] = max(1, hand[2]); } return { sh, elbow, hand, y }; });
    let h = norm(mul(Rz, o.h)), p = S.arms[0].hand; if (limp) { h = norm(mix(h, mul(euler(T), o.sh), limp)); p = mix(p, place(o.sp), limp); } S.staff = { p, h };
    const f = stand(h, mul(Rz, [1, 0, 0])); S.sR = f; S.hook = add(p, mul(f, [2.7, 0, HEAD]));
    const sw = o.swing, d = norm(mul(euler(T), [-sw[0] * .6, -sw[1] * .6, -1])); S.lampZ = o.down ? norm(mix(times(d, -1), mul(euler(T), [.95, .3, .1]), o.down)) : times(d, -1);
    S.lamp = add(S.hook, S.lampZ, -4.4); if (o.lift !== undefined) S.lamp[2] = max(2, S.lamp[2]); return S;
  }
  const muzzle = n => solve(pose('blow', .5, n)).lamp;
  // Frame whose z runs along `z`, with x as near `front` as it can be
  function stand(z, front = [1, 0, 0]) { z = norm(z); if (abs(dot(z, front)) > .96) front = [0, 0, 1]; const x = norm(add(front, z, -dot(front, z))); return cols(x, cross(z, x), z); }

  // ---------- materials and drawing
  const C = {
    robe: '#3a3442', robe2: '#2b2631', trim: '#8d8471', bark: '#8a6a3e', bark2: '#6b4e2e', gold: '#b08a48', mask: '#ddd4cb', cap: '#9a93a6', cap2: '#77708a', fur: '#dcd3c2', fur2: '#c2b69f', ant: '#d9742c', ant2: '#a94f1e',
    eye: '#2f9a58', rim: '#a8322a', lip: '#93323a', sash: '#a83a26', rope: '#c39a62', glass: '#ffd46a', glass2: '#c5e064', belly: '#a9683a', belly2: '#6d3f26', wood: '#6f4a31', wood2: '#573722', foot: '#4a3730', amber: '#ffb45a', stalk: '#f6dcae', gill: '#ffe0a0',
  };
  function wing(m, o, S, W, y, lift, curl, sweep) {
    const sw = clamp(sweep, -1.2, .8), out = mul(S.wR, [sin(sw), y * cos(sw), 0]), chord = mul(S.wR, [cos(sw), -y * sin(sw), 0]), up = mul(S.wR, [0, 0, 1]), H = W.cuts, n = H.length - 1, L = [];
    for (let i = 0; i < n; i++) { const e = lift + curl * i * (i + 1) * .5; L.push({ s: add(times(out, cos(e)), up, sin(e)), n: add(times(up, cos(e)), out, -sin(e)) }); }
    let p = add(S.w, mul(S.wR, [W.x, 1.3 * y, W.z])); const { v0, v1 } = W.map, hh = (v1 - v0) / 2, vc = (v0 + v1) / 2;
    const seam = i => norm(add(L[max(0, i - 1)].n, L[min(n - 1, i)].n));
    for (let i = 0; i < n; i++) {
      const w = H[i + 1] - H[i], q = L[i], hw = w / 2 + .12, a = seam(i), b = seam(i + 1), end = add(p, q.s, w), low = o.lift === undefined ? 0 : max(0, .5 - min(p[2], end[2]));
      m.frame(cols(cross(q.s, chord), q.s, chord), add(add(add(p, q.s, w / 2), chord, vc), [0, 0, low])); m.box(0, 0, 0, .27, hw, hh, C.gold);
      Object.assign(m.p[m.p.length - 1], { map: W.map, mu: H[i] + w / 2, mv: vc, sn: [a, b, a, b], tone: [1, 1, 1, 1], hw, hh }); p = add(end, [0, 0, low]);
    }
  }
  function toadstool(m, R, p, up, s) {
    m.frame(mm(R, stand(up)), p); m.cyl(0, 0, -.6, .2 * s, 0, 2.6 * s, .62 * s, .42 * s, C.stalk, 'g'); m.cyl(.2 * s, 0, 2.1 * s, .2 * s, 0, 2.8 * s, .5 * s, 2 * s, C.gill, 'g');
    m.cyl(.2 * s, 0, 2.7 * s, .2 * s, 0, 3.3 * s, 2.25 * s, 2 * s, C.amber, 'g'); m.el(.2 * s, 0, 3.2 * s, 2 * s, 2 * s, 1.35 * s, '#c9713a', 'n'); if (s > .7) for (let i = 0; i < 5; i++) { const a = i * 1.3 + 1; m.el(.2 * s + 1.35 * s * cos(a), 1.35 * s * sin(a), 4.05 * s, .3 * s, .3 * s, .22 * s, C.stalk, 'g'); }
  }

  // Robe: rings of cloth hung along a spine that lags behind the body, open at the front over a panel of bark scales
  function robe(m, o, S) {
    const N = 11, ROWS = 5, STEP = 3.1, [fb, fs, flare] = o.flow, T = euler(o.pel[0] + o.turn), back = mul(T, [-1, 0, 0]), side = mul(T, [0, 1, 0]), down = times(axis(S.pR, 2), -1), G = [], D = o.lift !== undefined, spine = [];
    let v = add(S.p, down, -1.6), fx = axis(S.pR, 0);
    for (let i = 0; i <= ROWS; i++) {
      const k = i / ROWS, d = norm(add(add(down, back, fb * (.1 + .8 * k) - .1), side, -fs * k * .9 + .1 * k * sin(o.wave - 3 * k))); if (i) v = add(v, d, STEP); if (D) v = [v[0], v[1], max(1.2, v[2])];
      const x = norm(add(fx, d, -dot(fx, d))), y = cross(times(d, -1), x), r = 3.5 + 3.1 * k + .5 * sin(PI * k) + flare * 2.6 * k * k; spine.push({ v, d, x, y, r });
      G.push(Array.from({ length: N + 1 }, (_, j) => { const a = .42 + j / N * (TAU - .84), w = 1 + (.05 + .12 * k) * sin(a * 4 + o.wave * 1 - k * 3); const q = add(add(v, x, cos(a) * r * w * .92), y, sin(a) * r * w); if (D) q[2] = max(.4, q[2]); return q; }));
    }
    const at = (i, j) => G[clamp(i, 0, ROWS)][clamp(j, 0, N)], nn = (i, j) => norm(cross(sub(at(i, j + 1), at(i, j - 1)), sub(at(i + 1, j), at(i - 1, j)))), tn = (i, j) => (j & 1 ? 1.14 : .84);
    const cloth = (a, b, c, e, K, col, tx, thick = .28) => {
      const l = mix(a, c, .5), r = mix(b, e, .5), t = mix(a, b, .5), u = mix(c, e, .5), dv = sub(u, t), dn = norm(dv), ac = sub(r, l), y = norm(add(ac, dn, -dot(ac, dn))), x = cross(dn, y), hw = len(ac) / 2, hh = len(dv) / 2; if (hw < .15 || hh < .15) return;
      m.frame(cols(x, y, times(dn, -1)), mix(t, u, .5)); m.box(0, 0, 0, thick, hw + .14, hh + .16, col, tx); if (K) Object.assign(m.p[m.p.length - 1], { sn: K.map(q => nn(...q)), tone: K.map(q => tn(...q)), hw, hh }); return { y, x, dn, u, hw };
    };
    for (let i = 0; i < ROWS; i++) for (let j = 0; j < N; j++) {
      const q = cloth(at(i, j), at(i, j + 1), at(i + 1, j), at(i + 1, j + 1), [[i, j], [i, j + 1], [i + 1, j], [i + 1, j + 1]], C.robe, 'n'); if (q) for (let e = 0; e < 2; e++) { const z = i * 40 + j * 2 + e, r = .3 + .5 * wob(z + 200) ** 2; if (wob(z + 90) < .62) m.el(0, (wob(z) - .5) * 1.7 * q.hw, (wob(z + 60) - .5) * 2.4, .42, r, r * 1.25, wob(z + 300) < .3 ? C.gold : C.trim); } // lichen
      if (i < ROWS - 1 || !q) continue;
      const long = (j % 3 === 1 ? 5.4 : 2.4) + 1.6 * wob(j), z = norm(add(times(q.dn, -1), add(times(back, -.35 * fb), side, .3 * fs + .14 * sin(o.wave - 3 + j)))), y = norm(add(q.y, z, -dot(q.y, z))); // torn tails, streaming behind
      m.frame(cols(y, cross(z, y), z), q.u); plateXZ(m, [[-q.hw, .4], [q.hw, .4], [q.hw * .7, -long * .55], [q.hw * (wob(j + 40) - .5), -long], [-q.hw * .8, -long * .4]], .22, j & 1 ? C.robe2 : C.robe, 'n');
    }
    for (let i = 0; i < ROWS; i++) { const A = spine[i], B = spine[i + 1], e = (Q, s) => { const q = add(add(Q.v, Q.x, Q.r * .84), Q.y, s * Q.r * .5); if (D) q[2] = max(.3, q[2]); return q; }; cloth(e(A, -1), e(A, 1), e(B, -1), e(B, 1), null, i === ROWS - 1 ? C.bark2 : i & 1 ? C.gold : C.bark, i & 1 ? 's' : 'n', .4); }
    const E = spine[ROWS]; m.frame(); // slim dark feet, toes pointed
    for (const y of [1, -1]) { const a = add(add(E.v, E.y, 1.3 * y), E.d, -1.5), b = add(add(a, E.d, 4.2), E.x, .4 - .5 * y), c = add(add(b, E.d, 2.1), E.x, 1.1); if (D) for (const q of [a, b, c]) q[2] = max(.7, q[2]); m.limb(...a, ...b, 1.1, .8, C.foot); m.cyl(...b, ...c, .85, .15, C.foot); }
    // The moth's own body, banded amber, showing behind the robe
    m.frame(S.pR, S.p); for (let i = 0; i < 5; i++) { const k = i / 4; m.el(-3.2 - 1.9 * i * (.55 + .3 * k), 0, -.6 - 1.5 * i - .3 * i * k, 2.5 - 1.2 * k, 2.6 - 1.3 * k, 2 - .6 * k, i & 1 ? C.belly2 : C.belly, 'f'); }
  }

  function trunk(m, o, S) {
    m.frame(S.pR, S.p); m.cyl(0, 0, .2, 0, 0, 3, 3.7, 3.3, 'T', 'n'); for (const z of [.4, 2.7]) m.cyl(0, 0, z - .3, 0, 0, z + .3, 3.95 - z * .1, 3.95 - z * .1, C.sash, 't'); m.cyl(0, 0, 1.4, 0, 0, 1.9, 3.85, 3.8, C.rope, 't');
    const [sb, ss] = o.swing, hang = (x, y, l) => [x - sb * l * .3, y - ss * l * .3, .6 - l]; m.el(3.8, .5, 1.6, .7, .9, .9, C.rope);
    for (const [x, y, l, r, c] of [[3.2, -2.9, 3.6, 1.15, C.glass], [2.4, -4, 2.2, .95, C.glass2]]) { m.cyl(...hang(x, y, 0), ...hang(x, y, l - 1), .16, .16, C.rope); m.cyl(...hang(x, y, l - 1.5), ...hang(x, y, l - .7), .42, .5, C.wood); m.el(...hang(x, y, l), r, r, r, c, 'g'); }
    m.el(2.6, 3.5, -.4, 1.2, 1.2, 1.5, C.bark, 'n');
    m.frame(S.cR, S.c); m.cyl(0, 0, -.2, 0, 0, 5, 3.2, 4, C.robe, 'c'); m.el(0, 0, 5.4, 3.5, 4.5, 3.4, C.robe, 'c'); m.limb(3.1, 1.6, 4.6, 3, -.8, .6, .5, .5, C.trim); m.limb(3.1, -1.6, 4.6, 3.1, .5, .8, .5, .5, C.trim);
    // Pauldrons of layered bark leaves
    for (const y of [1, -1]) for (let i = 0; i < 7; i++) { const row = i > 3, a = row ? (i - 5) * .75 : (i - 1.5) * .62, d = norm([sin(a), y * cos(a) * (row ? .8 : 1), row ? -.35 : -.75]); m.frame(mm(S.cR, stand(times(d, -1), [0, 0, 1])), add(S.c, mul(S.cR, [sin(a) * 1.7, y * (3.3 + (row ? 0 : .7)), 8 + (row ? .4 : -.4)]))); m.box(0, 0, -1.4, .3, 1, 1.6, i & 1 ? C.gold : C.bark, 'n'); m.cyl(0, 0, -2.6, 0, 0, -4.4, .95, .1, i & 1 ? C.gold : C.bark, 'n'); }
    // Ruff: deep white fur round the neck, falling in a point down the breast
    m.frame(S.cR, S.c); m.el(.3, 0, 9, 3.9, 4.6, 2.2, C.fur, 'y');
    for (let i = 0; i < 30; i++) { const low = i % 2, a = (i + .3 * wob(i)) / 30 * TAU, f = cos(a), q = sin(a), l = 2.2 + 1.3 * wob(i + 9), z = low ? 8.3 : 9.9; m.cyl(.3 + 2.9 * f, 3.5 * q, z, .3 + (3.4 + l) * f, (4.1 + l) * q, z - (low ? 1.9 : .3) - .7 * f, 1.25, .08, (i >> 1) & 1 ? C.fur : C.fur2, 'y'); }
    for (const [x, y, z, r] of [[3.3, 1.2, 6.8, 1.7], [3.3, -1.2, 6.8, 1.7], [3.5, 0, 5.2, 1.5]]) m.el(x, y, z, r, r, r * 1.1, C.fur, 'y'); for (const [y, z] of [[1.5, 3.8], [-1.5, 3.8], [.6, 2.6], [-.7, 2.9], [0, 1.6]]) m.cyl(3.4, y, z + 2.6, 3.9, y * 1.1, z, 1.1, .06, y > 0 ? C.fur : C.fur2, 'y');
  }

  function arm(m, o, S, A) {
    const y = A.y, f = norm(sub(A.hand, A.elbow)), wrist = add(A.hand, f, -1.1); m.frame(); m.limb(...A.sh, ...A.elbow, 2, 1.7, C.robe, 'c');
    // Bell sleeve with a long torn point that swings from the wrist
    m.cyl(...A.elbow, ...add(A.elbow, f, 4.6), 1.65, 2.7, C.robe, 'c'); m.cyl(...add(A.elbow, f, 4.4), ...add(A.elbow, f, 4.9), 2.8, 2.85, C.trim, 'n'); m.cyl(...add(A.elbow, f, 4.8), ...add(A.elbow, f, 4.95), 2.45, 2.45, C.robe2);
    const T = euler(o.turn), drift = mul(T, [-.55 * o.swing[0], -.5 * o.swing[1] - .1 * y, 0]), low = o.lift === undefined ? 1 : 1 - (o.down || 0), z = times(norm(add([-.3 * f[0], -.3 * f[1], -low - .12], drift)), -1), x = norm(add(f, z, -dot(f, z)));
    m.frame(cols(x, cross(z, x), z), add(A.elbow, f, 2.6)); plateXZ(m, [[-2.8, .4], [2.4, .4], [2.2, -3.4], [.4, -5.4], [-1.8, -2.8]], .5, C.robe, 'c'); plateXZ(m, [[2.2, -3.2], [.4, -5.2], [1.6, -9]], .3, C.robe2, 'c');
    m.frame(); m.limb(...add(A.elbow, f, 3.6), ...wrist, .95, .8, C.mask); const s = norm(cross(f, abs(f[2]) > .9 ? [1, 0, 0] : [0, 0, 1])); m.frame(cols(f, s, cross(f, s)), A.hand); m.el(-.1, 0, 0, 1.15, 1, .8, C.mask);
    const grip = y > 0 && !(o.limp > .4); for (const q of [-.75, 0, .75]) { const k = grip ? [1.4, q, -.6] : [1.9, q * 1.5, -.1 - .3 * abs(q)]; m.limb(.5, q * .8, 0, ...k, .38, .32, C.mask); if (!grip) m.limb(...k, k[0] + .9, k[1] * 1.15, k[2] - .5, .3, .15, C.mask); } m.limb(.1, .8 * y, 0, 1.1, 1.3 * y, -.5, .36, .26, C.mask);
  }

  function head(m, o, S) {
    m.frame(S.hR, S.n); m.el(-.4, 0, .5, 3.35, 3.25, 3.7, C.mask); m.el(1.1, 0, -1.7, 2.1, 1.75, 2, C.mask); m.el(-1.1, 0, 1.3, 3.2, 3.4, 3.4, C.cap, 'n'); for (const y of [1, -1]) { m.el(-.9, 3 * y, .2, 1.7, .9, 2, C.cap2, 'n'); m.limb(1.9, .7 * y, 2.9, -1.6, 1 * y, 4.3, .55, .5, C.mask); }
    for (const y of [1, -1]) { m.el(1.72, 1.66 * y, .1, 1.27, 1.42, 1.5, C.rim); m.el(2.05, 1.72 * y, .12, 1.3, 1.24, 1.32, C.eye, 'm'); m.el(3, 1.45 * y + .25, .75, .34, .36, .38, '#efffe8', 'g'); }
    m.cyl(2.7, 0, -.4, 3.05, 0, -1.5, .3, .42, C.mask); m.el(2.75, 0, -2.5, .45, .75, .34, C.lip);
    // Feathered antennae sweeping up and out; `ant` lays them back
    for (const y of [1, -1]) {
      const P = Array.from({ length: 7 }, (_, i) => { const k = i / 6, a = .3 + .62 * k + (o.ant || 0) * (.35 + .5 * k); return [.9 - (o.ant || 0) * 5.5 * k * k + .5 * k, y * (1.1 + 6.6 * k * k * .6 + 3 * k * sin(a)), 3.2 + 8.6 * k * cos(a * .75) + 1 * k]; });
      for (let i = 0; i < 6; i++) {
        m.limb(...P[i], ...P[i + 1], .46 - .04 * i, .42 - .04 * i, C.ant2); if (!i) continue; const d = norm(sub(P[i + 1], P[i])), s = norm(cross(d, [1, 0, .2])), l = 2.3 * sin(PI * (.18 + .72 * i / 6));
        for (const q of [0, .5]) for (const e of [1, -1]) { const a = mix(P[i], P[i + 1], q), b = add(add(a, s, e * l), d, l * .75); m.cyl(...a, ...b, .34, .16, C.ant); }
      }
    }
  }

  function staff(m, o, S) {
    const { p, h } = S.staff, R = S.sR, P = [[0, .3, -11], [.5, 0, -6], [-.3, -.2, -1], [.3, .2, 4], [-.3, 0, 8.4], [.4, 0, 11]]; m.frame(R, p);
    for (let i = 0; i < 5; i++) m.limb(...P[i], ...P[i + 1], .42 + .1 * i, .52 + .1 * i, i & 1 ? C.wood : C.wood2, 'o');
    for (const L of [[[.4, 0, 10.4], [2, .2, 11.6], [2.7, 0, HEAD]], [[.3, 0, 10], [-1.2, 1, 12], [-.4, 1.8, 14]], [[.2, 0, 10.6], [-.6, -1.6, 12.2], [.6, -2.2, 13.6]], [[0, .2, 6.6], [-1.6, .3, 8], [-2, -.2, 9.8]]]) { m.limb(...L[0], ...L[1], .75, .55, C.wood, 'o'); m.limb(...L[1], ...L[2], .55, .25, C.wood2, 'o'); }
    const on = q => add(p, mul(R, q)); toadstool(m, R, on([-.3, 0, 11.4]), [-.1, .1, 1], 1.35); toadstool(m, R, on([-.8, -1.3, 10.8]), [-.3, -.9, .7], .8); toadstool(m, R, on([-1.4, .7, 9]), [-.9, .6, .6], .68);
    // The lantern hangs true whatever the staff is doing
    const L = stand(S.lampZ, mul(euler(o.turn), [1, 0, 0])), g = o.glow; m.frame(); m.cyl(...S.hook, ...add(S.lamp, S.lampZ, 2.7), .2, .2, C.rope); m.frame(L, S.lamp);
    m.el(0, 0, 0, 1.95, 1.95, 2.3, g < .12 ? 'D' : 'T', g < .12 ? 'n' : 'g'); if (g >= .12) m.el(0, 0, -.7, 2, 2, 1.35, C.glass, 'g');
    for (let i = 0; i < 5; i++) { const a = i / 5 * TAU, c = cos(a), s = sin(a); m.limb(1.1 * c, 1.1 * s, 2, 2.15 * c, 2.15 * s, 0, .26, .28, C.wood2); m.limb(2.15 * c, 2.15 * s, 0, 1.1 * c, 1.1 * s, -2, .28, .26, C.wood2); }
    m.cyl(0, 0, 1.8, 0, 0, 2.8, 1.45, .5, C.wood, 'n'); m.cyl(0, 0, -1.8, 0, 0, -2.6, 1.3, .5, C.wood, 'n'); m.cyl(0, 0, -2.5, 0, 0, -4.4, .22, .06, C.rope);
  }

  M.moth = (m, p) => {
    const o = pose(p.act || 'idle', p.t, p.n);
    if (!p.act) { o.wc[1] = -1.2; for (const w of [o.wr, o.wl]) { w[0] = .12 + .5 * w[0]; w[3] = .1 + .5 * w[3]; w[2] += .1; } } // portraits: wings spread upright to face a low camera
    const S = solve(o); for (const [w, y] of [[o.wr, 1], [o.wl, -1]]) { wing(m, o, S, HIND, y, w[3], w[1] * 1.2, w[4]); wing(m, o, S, FORE, y, w[0], w[1], w[2]); }
    robe(m, o, S); trunk(m, o, S); for (const A of S.arms) arm(m, o, S, A); head(m, o, S); staff(m, o, S); m.frame();
    return { lamp: S.lamp, glow: o.glow, phase: o.phase, height: S.p[2] };
  };
  return { art: { picture, eyespot, rgb, toned, speck }, FRAMES, IDLE_T, STRIDE, COMBO, COMBO_B, FALL_T, MOVES, FALLS, pose, solve, muzzle };
})();
