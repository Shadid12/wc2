// The Concord Barracks and Granary, with the people at work in them. Like the town hall, each is a still
// model plus small looping parts drawn over it: soldiers drilling, a smith, an archer, a winnower, cloth.
// x = right, y = toward the viewer, z = up.
const WickTown = (() => {
  const { C, line, on, ring, thatch, gableTrim, horn, wheel, basket, barrel, reeds, bush, pit, lantern, arch } = WickHall.kit;
  const { track, clamp, bump, mix, norm, sub, add } = Swordsman.kit, { sin, cos, PI, abs } = Math, TAU = PI * 2, rnd = i => R3.hash3(i, 9, 4);
  const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1], STEEL = '#b9c3c9', SKIN = '#d9a07a', LINEN = '#e6d8b4', GRAIN = '#ecbd49', PLASTER = '#e4d6b2', HI = '#f4d27a';
  const smooth = q => { q = clamp(q, 0, 1); return q * q * (3 - 2 * q); };

  // ---------- small folk, about 15 units tall. A pose is given from the figure's own point of view:
  // [forward, right, up], with at = step taken, lean = shoulders pushed forward, rh lh = hands, rf lf = feet
  const STAND = { at: [0, 0], sink: 0, lean: 0, twist: 0, nod: 0, rf: [-1.5, 1.5, 0], lf: [1.6, -1.5, 0], rh: [1.8, 2.7, 7.4], lh: [2.4, -2.5, 7.8], w: [.5, .1, .86] };
  function man(m, x, y, dir, p, o = {}) {
    const c = cos(dir), s = sin(dir), W = ([f, r, z]) => [x + (f + p.at[0]) * c - (r + p.at[1]) * s, y + (f + p.at[0]) * s + (r + p.at[1]) * c, z], V = ([f, r, z]) => [f * c - r * s, f * s + r * c, z];
    const hz = 6.2 - p.sink, sz = 11.2 - p.sink, tw = (r, z) => W([p.lean - r * sin(p.twist), r * cos(p.twist), z]), limb = (a, b, r0, r1, k, tx) => m.limb(...a, ...b, r0, r1, k, tx), tunic = o.tunic || 'T';
    if (o.dress) { m.cyl(...W([p.lean * .4, 0, hz + 1]), ...W([0, 0, .4]), 1.7, 3.1, o.dress, 'n'); m.cyl(...W([p.lean * .4 + .7, 0, hz + .8]), ...W([.9, 0, 1.4]), 1.35, 2.5, LINEN); }
    for (const [ft, r] of [[p.rf, 1], [p.lf, -1]]) { const h = W([p.lean * .2, r, hz]), f = W([ft[0], ft[1], ft[2] + 1]), k = add(mix(h, f, .5), V([.9, 0, .2])); if (!o.dress) { limb(h, k, 1.15, 1, o.legs || '#6b5238'); limb(k, f, 1, .85, o.legs || '#6b5238'); } m.el(...add(f, V([.6, 0, -.2])), 1.15, 1.15, .8, C.dark); }
    m.cyl(...W([p.lean * .2, 0, hz - 1.6]), ...W([p.lean * .5, 0, hz + 1.8]), 2.2, 1.75, tunic); limb(W([p.lean * .3, 0, hz + .6]), W([p.lean * .85, 0, sz - .6]), 1.8, 2.05, tunic); m.cyl(...W([p.lean * .32, 0, hz + .5]), ...W([p.lean * .4, 0, hz + 1.5]), 2, 2, C.wood2);
    if (o.apron) m.el(...W([p.lean * .5 + 1.1, 0, hz + 1.4]), 1.3, 1.5, 3.4, '#8a5a34');
    const hands = [[p.rh, 1], [p.lh, -1]].map(([q, r]) => { const S = tw(2.1 * r, sz), H = W(q), d = Math.hypot(...sub(H, S)), E = add(mix(S, H, .5), add(V([-.35, .75 * r, 0]), [0, 0, -1]).map(v => v * Math.sqrt(Math.max(.2, 9 - d * d / 4)) * .55)); limb(S, E, 1.05, .9, o.sleeve || tunic); limb(E, H, .85, .7, SKIN); m.el(...H, .85, .85, .85, SKIN); return H; });
    const hd = W([p.lean * 1.15 + .35 + p.nod * .7, 0, sz + 2.5 - abs(p.nod) * .4]); limb(W([p.lean * .9, 0, sz]), hd, .9, .9, SKIN); m.el(...hd, 1.65, 1.65, 1.8, SKIN); if (o.beard) m.el(...add(hd, V([.8, 0, -1])), 1.1, 1.2, 1.1, o.beard);
    if (o.head === 'helm') { m.el(...add(hd, [0, 0, .7]), 1.95, 1.95, 1.6, STEEL, 'm'); m.post(hd[0], hd[1], hd[2] + .1, .6, 2.15, 2.1, C.gold, 'm'); m.cyl(...add(hd, [0, 0, 2]), ...add(hd, [0, 0, 3.2]), .5, .1, STEEL, 'm'); }
    else if (o.head === 'straw') { m.post(hd[0], hd[1], hd[2] + .7, .5, 3.3, 3, C.straw, 'y'); m.post(hd[0], hd[1], hd[2] + 1.1, 1.5, 1.7, 1.2, C.straw, 'y'); m.post(hd[0], hd[1], hd[2] + 1.1, .5, 1.8, 1.75, 'T'); }
    else if (o.head === 'scarf') { m.el(...add(hd, V([-.35, 0, .55])), 1.85, 1.85, 1.75, LINEN); m.el(...add(hd, V([-1.7, 0, -.5])), .7, .7, .9, LINEN); }
    else m.el(...add(hd, V([-.4, 0, .6])), 1.75, 1.75, 1.6, o.hair || '#5a3a22', 'n');
    return { r: hands[0], l: hands[1], V, W, w: norm(V(p.w)) };
  }
  const along = (p, d, k) => p.map((v, i) => v + d[i] * k);
  const sword = (m, h, c = STEEL) => { m.cyl(...along(h.r, h.w, -1), ...along(h.r, h.w, 1), .45, .45, C.wood2); m.cyl(...along(h.r, h.w, 1), ...along(h.r, h.w, 1.5), 1.1, 1.1, C.gold, 'm'); m.cyl(...along(h.r, h.w, 1.4), ...along(h.r, h.w, 8), .6, .25, c, c === STEEL ? 'm' : ''); };
  const shield = (m, h) => { const a = add(h.l, h.V([.5, 0, 0])), b = add(h.l, h.V([1.2, 0, 0])); m.cyl(...a, ...b, 3.3, 3.3, C.gold, 'm'); m.cyl(...a, ...add(b, h.V([.2, 0, 0])), 2.8, 2.8, 'T'); m.el(...add(b, h.V([.4, 0, 0])), .9, .9, .9, C.gold, 'm'); };

  // ---------- cloth
  // A hanging banner with a gold sun and a swallow tail; every strip lags the one above it
  function hang(m, x, y, z, w, L, f, s) {
    m.cyl(x - w - 1, y, z, x + w + 1, y, z, .55, .55, C.wood2); for (const q of [-1, 1]) m.el(x + q * (w + 1), y, z, .8, .8, .8, C.gold, 'm');
    const n = Math.max(3, Math.round(w * 2 / 1.5)), at = (u, g) => [x + u * w * (1 - .06 * g) + .8 * g * sin(TAU * f - g * 3 + s), y + .5 + 1.3 * g * sin(TAU * f - g * 4 + u * .8 + s) + .5 * g, z - .3 - g * (L - (1 - abs(u)) * 3.4)];
    for (let j = 0; j < n; j++) { const u = j / (n - 1) * 2 - 1, P = []; for (let k = 0; k <= 6; k++) P.push(at(u, k / 6)); line(m, P, 1, .95, abs(u) > .9 ? C.gold : 'T'); }
    const e = at(0, .42), r = w * .42; e[1] += 1; m.el(...e, r * .55, .5, r * .55, C.gold, 'm'); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; m.cyl(e[0] + r * .6 * cos(a), e[1], e[2] + r * .6 * sin(a), e[0] + r * 1.25 * cos(a), e[1], e[2] + r * 1.25 * sin(a), .35, .15, C.gold, 'm'); }
  }
  // A long pennant streaming from a pole
  function pennant(m, x, y, z, L, H, f) {
    for (let j = 0; j < 5; j++) { const P = [], split = j < 2 ? -1 : j > 2 ? 1 : 0, len = L * (j === 2 ? .62 : 1); for (let k = 0; k <= 9; k++) { const g = k / 9 * len / L, wv = sin(TAU * f - g * 6.5); P.push([x + g * L * (1 - .04 * wv), y + 2 * g * sin(TAU * f - g * 6 + 1), z - j * H / 4 * (1 - .25 * g) - 2.2 * g * g + 1.7 * g * wv + split * -1.3 * Math.max(0, g - .6)]); } line(m, P, 1, .5, j === 0 || j === 4 ? C.gold : 'T'); }
  }

  // ---------- Barracks
  function wattle(m, P) {
    for (let i = 0; i < P.length - 1; i++) {
      const [ax, ay] = P[i], [bx, by] = P[i + 1], L = Math.hypot(bx - ax, by - ay), yaw = Math.atan2(by - ay, bx - ax), n = Math.max(1, Math.round(L / 4.2)), cx = (ax + bx) / 2, cy = (ay + by) / 2;
      m.box(cx, cy, 1.3, L / 2 + .6, 1.7, 1.3, C.stone, 'x', 0, yaw); m.box(cx, cy, 5, L / 2 + .3, .8, 2.9, C.wick, 'w', 0, yaw); m.limb(ax, ay, 8, bx, by, 8, .75, .75, C.rope, 'n');
      for (let k = 0; k <= n; k++) { const x = ax + (bx - ax) * k / n, y = ay + (by - ay) * k / n, h = 9.6 + 1.2 * rnd(k + i * 9); m.post(x, y, 0, h, .85, .8, C.wood); m.post(x, y, h, 2, .8, .1, C.pale); }
    }
    for (const [x, y] of [P[0], P[P.length - 1]]) { m.post(x, y, 0, 12, 1.5, 1.4, C.wood, 'p'); m.post(x, y, 12, 1.6, 1.5, .3, C.pale); }
  }
  function ram(m, x, y, z) { m.limb(x, y, z, x, y + 4.6, z - 3.4, 2.3, 1.25, C.pale, 'n'); m.el(x, y + 5.2, z - 3.9, 1.2, 1, .9, C.wood); for (const s of [-1, 1]) { const P = []; for (let k = 0; k <= 8; k++) { const a = -.3 + k * .72, r = 3.7 - k * .3; P.push([x + s * (2.6 + .28 * k + .5 * r * (1 - cos(a))), y + 1.4 + r * .75 * sin(a) * .5 + 1, z + 1.2 + r * cos(a) - k * .16]); } line(m, P, 1.5, .5, C.rope, 't'); m.el(x + s * 1.3, y + 2.9, z - .6, .45, .45, .45, C.dark); } }
  function dummy(m, x, y, h = 0) { m.post(x, y, 0, 6, .7, .7, C.wood2); m.limb(x, y, 6.4, x, y, 10.4, 2.1, 2.4, C.straw, 'y'); m.limb(x - 5, y, 10.6, x + 5, y, 10.2 + h, .9, .9, C.straw, 'y'); m.el(x, y, 14, 1.8, 1.8, 2, C.straw, 'y'); for (const z of [6.4, 9]) m.post(x, y, z, .7, 2.45, 2.45, C.wood2); m.cyl(x + 1, y + 1, 9, x + 4, y + 5, 11, .3, .3, C.wood); m.el(x + 4, y + 5, 11, .7, .7, .7, LINEN); for (let i = 0; i < 6; i++) { const a = i * 1.05; m.cyl(x + cos(a), y + sin(a), 6, x + 2.8 * cos(a), y + 2.4 * sin(a), 2.8, .8, .3, C.straw); } }
  function target(m, x, y, z, dx = 0) { for (const s of [-1, 1]) m.limb(x + s * 1.2, y - 1, z + 5, x + s * 4.4, y + .6, 0, .7, .7, C.wood); m.limb(x, y - 1, z + 4, x, y - 5, 0, .7, .7, C.wood); [[5.8, C.straw, 'y'], [4.7, C.red], [3.5, '#f0e4c6'], [2.3, C.red], [1.1, C.gold]].forEach(([r, c, tx], i) => m.cyl(x + dx, y - .6, z, x + dx, y + .8 + i * .28, z + .15, r, r, c, tx)); }
  function rack(m, x, y, n) { m.box(x, y, 8, n * 1.3, .6, .6, C.wood); m.box(x, y + 1.6, 2.4, n * 1.3, .6, .6, C.wood); for (const s of [-1, 1]) m.post(x + s * n * 1.3, y, 0, 9, .8, .8, C.wood2); for (let i = 0; i < n; i++) { const q = x + (i - (n - 1) / 2) * 2.4; m.cyl(q, y + 2.2, 0, q + .4, y - .4, 14, .45, .45, C.pale); m.cyl(q + .4, y - .4, 14, q + .5, y - .8, 17, 1, .1, STEEL, 'm'); } }
  const TWX = 34, TWY = -25;
  function tower(m, stage) {
    const x = TWX, y = TWY; m.box(x, y, 2.6, 11.6, 11.6, 2.6, C.stone, 'x');
    if (stage < 2) {
      if (stage === 1) for (const s of [-1, 1]) {
        for (const q of [-1, 1]) m.post(x + s * 10, y + q * 10, 5, 21, 1.3, 1.1, C.wood);
        m.box(x, y + s * 10, 22, 11, 1, 1, C.pale);
        m.box(x + s * 10, y, 22, 1, 11, 1, C.pale);
        m.cyl(x - s * 10, y + 10, 5, x + s * 10, y + 10, 22, .8, .8, C.wood);
      }
      return;
    }
    for (let i = 0; i < 3; i++) m.box(x, y, 10 + i * 10, 10.2 - i * .6, 10.2 - i * .6, 5.2, C.wick, 'w');
    for (const s of [-1, 1]) { for (const q of [-1, 1]) m.limb(x + s * 10.8, y + q * 10.8, 2, x + s * 9, y + q * 9, 37, 1.35, 1.2, C.wood); m.limb(x - s * 9.8, y + 10.6, 15, x + s * 9, y + 9.6, 33, .8, .8, C.wood); }
    for (const z of [15, 35]) m.box(x, y + 10.4 - z * .02, z, 10.4, .8, 1, C.wood, 'l'); m.box(x, y + 10.9, 7.6, 3.6, .7, 5.4, C.wood2, 'p'); m.box(x, y + 11, 13.4, 4.8, 1, 1, C.wood); m.el(x + 2, y + 11.8, 7.4, .6, .5, .6, C.gold, 'm');
    if (stage === 2) {
      // Only the back half of the bell deck has been planked.
      m.box(x, y, 35.3, 9, 9, .2, C.dark);
      for (const dx of [-10, -5, 0, 5, 10]) m.box(x + dx, y, 36.4, .95, 12.6, 1, C.wood);
      for (let i = 0; i < 4; i++) m.box(x, y - 11 + i * 3, 38, 12.6, 1.4, .6, i % 2 ? C.wood : C.pale, 'o');
      return;
    }
    m.box(x, y, 37.6, 12.6, 12.6, 1.2, C.wood, 'l');
    for (const s of [-1, 1]) { m.box(x, y + s * 11.8, 41, 12.2, .7, 2.9, C.wood, 'p'); m.box(x + s * 11.8, y, 41, .7, 12.2, 2.9, C.wood, 'p'); m.box(x, y + s * 11.8, 44.2, 12.8, 1, .6, C.pale); m.box(x + s * 11.8, y, 44.2, 1, 12.8, .6, C.pale); for (const q of [-1, 1]) { m.post(x + s * 11, y + q * 11, 38, 28, 1.2, 1.1, C.wood); m.limb(x + s * 11, y + q * 11, 59, x + s * 6, y + q * 11, 65, .7, .7, C.wood); } }
    if (stage === 3) {
      // The belfry's bare crown waits for thatch and the pennant.
      ring(m, [x, y, 65], X, Y, 15, 8, 1, C.wood);
      for (let i = 0; i < 8; i++) m.cyl(...on([x, y, 65], X, Y, 15, i * PI / 4), x, y, 81, .95, .7, C.pale);
      return;
    }
    m.box(x, y + 9, 63.4, 11.4, .9, .9, C.wood); m.post(x, y, 64, 9, 15, 8.8, C.thatch, 'a'); m.post(x, y, 72, 9.6, 9.8, 1, C.thatch, 'a'); for (const [n, r, z] of [[32, 14.6, 64.4], [21, 9.4, 72.4]]) for (let i = 0; i < n; i++) { const a = i / n * TAU, q = rnd(i + n); m.cyl(x + r * cos(a), y + r * sin(a), z + .6, x + (r + 1.6 + q) * cos(a), y + (r + 1.6 + q) * sin(a), z - 2 - q, 1.4, .3, i % 3 ? C.thatch : C.thatch2, 'a'); }
    m.post(x, y, 80, 2.4, 2, 1.7, C.rope, 'y'); m.post(x, y, 81, 17, .7, .5, C.wood2); m.el(x, y, 98.4, 1, 1, 1.5, C.gold, 'm');
  }
  const fences = [[[-48, -10], [-50.6, 8], [-50.6, 26], [-46, 40], [-41.6, 45]], [[-24.4, 48], [-10, 51], [8, 51], [22, 49], [30, 46]], [[46, 41], [51, 30], [52, 15]]];
  function barracksSite(m, stage) {
    // Survey the drill yard, then weave the fence around it.
    for (const run of fences) {
      if (stage === 3) { wattle(m, run); continue; }
      const h = stage === 2 ? 10 : 5;
      run.forEach(([x, y], i) => {
        m.post(x, y, 0, h, 1, .9, C.wood);
        m.post(x, y, h - 1.5, 1.5, 1, 1, 'T');
        if (i) m.cyl(...run[i - 1], h - 2, x, y, h - 2, .32, .32, C.rope);
      });
    }
    // Stock dwindles as wall frames and roof go up.
    for (let i = 0; i < 4 - stage; i++) {
      for (let j = 0; j < 4; j++) m.box(-6 + rnd(i + j), 29 + j * 3, 1.2 + i * 2.3, 13 - j, 1.4, 1.1, (i + j) % 2 ? C.pale : C.wood, 'o');
      const y = 32 - i * 5;
      m.cyl(26, y, 2.6, 41, y, 2.6, 2.7, 2.2, C.straw, 'y');
      for (const x of [29, 37]) m.cyl(x, y, 2.6, x + 1, y, 2.6, 2.75, 2.7, C.wood2);
    }
    if (stage >= 2) { scaffold(m, stage); return; }
    // Low masonry and the first upright timbers of the hall and porch.
    const h = stage === 0 ? 3 : 10;
    m.box(-14, -28, h / 2, 31, 14.5, h / 2, C.stone, 'x');
    m.box(-26, -9, h / 2, 13.4, 11.4, h / 2, C.stone, 'x');
    for (const y of [-41, -14]) {
      m.box(-14, y, h + 1, 31, 1.1, 1, C.wood, 'o');
      if (stage === 1) for (const x of [-44, -29, -14, 1, 16]) {
        m.post(x, y, h, 10, 1.1, 1, C.wood);
        m.cyl(x, y, 19, x + (x < 0 ? 7 : -7), y, 11, .75, .75, C.pale);
      }
    }
    if (stage === 1) {
      for (const x of [-44, -29, -14, 1, 16]) m.box(x, -27.5, 20, 1, 14.5, 1, C.pale);
      for (const x of [-38, -14]) m.post(x, 2, h, 10, 1.1, 1, C.wood);
    }
  }
  function barracks(m, t, live, stage = 4) {
    // Beaten earth, paving at the doors
    m.el(-2, 21, -.5, 49, 29, 1.2, '#b0966a', 'n'); m.el(20, 28, -.3, 13, 11, 1.2, '#a49a83', 'x'); m.box(-26, 7, .3, 8, 5, .5, '#a49a83', 'x'); m.box(-33, 47, .2, 7, 6, .3, '#a49a83', 'x');
    if (stage < 4) {
      barracksSite(m, stage);
      tower(m, stage);
      if (stage < 2) return;
    }
    // Long hall across the back
    m.box(-14, -28, 5, 31, 14.5, 5, C.stone, 'x'); m.box(-14, -28, 14, 31, 14, 4.4, PLASTER, 'n'); m.box(-14, -13.6, 10.2, 31.4, .8, .8, C.wood); for (let i = 0; i < 9; i++) m.box(-44 + i * 7.5, -13.6, 14, .8, .8, 4.4, C.wood); for (const x of [4.7, 12.2]) { m.box(x, -13.7, 14.4, 2.2, .7, 2.2, C.glow, 'g'); m.box(x, -13.1, 14.4, .4, .5, 2.4, C.wood2); }
    if (stage === 2) {
      // The trusses outline both ridges before the thatchers arrive.
      m.box(-15, -28, 40.5, 32, 1, 1, C.wood, 'o');
      m.box(-26, -9, 9.5, 13.4, 11.4, 9.5, C.stone, 'x');
      m.box(-26, 2.6, 7.5, 4.4, .7, 7.5, C.dark);
      m.box(-26, -11, 43.5, 1, 17, 1, C.wood);
      for (const s of [-1, 1]) {
        for (const x of [-45, -35, -25, -15, -5, 5, 15]) m.cyl(x, -28, 40.5, x, -28 + s * 18, 17.5, 1, 1, C.pale);
        for (const y of [-18, -6, 5]) m.cyl(-26, y, 43.5, -26 + s * 16, y, 17.5, 1, 1, C.pale);
      }
      return;
    }
    thatch(m, -15, -28, 32, 18.5, 17.5, 23, false); for (const s of [-1, 1]) horn(m, [17, -28, 41], [0, s], .5);
    // Smoke vent astride the ridge
    m.box(1, -28, 42, 7, 5, 4, C.dark); for (const z of [40, 42, 44]) m.box(1, -22.6, z, 7, .5, .5, C.pale); for (const s of [-1, 1]) m.box(1 + s * 7, -23, 42, .8, .8, 4, C.wood); thatch(m, 1, -28, 9.5, 7.5, 45, 7, false, 4.5);
    // Gabled front with its stone door arch, wheel and ram
    m.box(-26, -9, 6, 13.4, 11.4, 6, C.stone, 'x'); m.box(-26, -9, 15, 13, 11, 4, PLASTER, 'n'); m.gable(-26, -9, 18.6, 13.4, 11.4, 23, C.wick2, 'w', true);
    for (const s of [-1, 1]) { m.box(-26 + s * 12.4, 2.4, 9.6, 1.1, .8, 9.6, C.wood); m.limb(-26 + s * 5.6, 2.6, 12.4, -26 + s * 12, 2.6, 18, .7, .7, C.wood); m.limb(-26 + s * 12, 2.6, 12.4, -26 + s * 5.6, 2.6, 18, .7, .7, C.wood); m.limb(-26 + s * 11.6, 2.9, 20, -26 + s * 6, 2.9, 30, .7, .7, C.wood); lantern(m, -26 + s * 8, 4.4, 9.6); }
    m.box(-26, 2.5, 19, 13.6, 1, 1, C.wood, 'l'); m.box(-26, 2.6, 6, 4.4, .7, 6, C.wood2, 'p'); m.cyl(-26, 1.8, 11.4, -26, 3.2, 11.4, 4.4, 4.4, C.wood2, 'p'); m.box(-26, 3.4, 6.6, .4, .4, 6.4, C.dark); for (const z of [4, 9]) m.box(-26, 3.3, z, 4, .3, .4, C.dark); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) m.box(-26 + s * 5.4, 3, 1.6 + i * 3.1, 1.3, 1.1, 1.35, i & 1 ? C.stone : C.stone2, 'n'); for (let i = 0; i < 7; i++) { const a = PI * (i + .5) / 7; m.el(-26 + 5.4 * cos(a), 3, 12 + 5 * sin(a), 1.5, 1.2, 1.4, i & 1 ? C.stone : C.stone2, 'n'); }
    wheel(m, [-26, 3.4, 27], 6.4, 10); thatch(m, -26, -10, 15.4, 17, 17.5, 26, true, 5.5); gableTrim(m, -26, 5.6, 17, 17.5, 26, 0); ram(m, -26, 5.6, 45.5);
    // Link and tower
    m.box(20, -27, 7, 6, 9, 7, PLASTER, 'n'); m.box(20, -17.6, 6, 3.4, .7, 6, C.dark); thatch(m, 20, -28, 6.6, 12, 14, 12, false, 5);
    if (stage === 3) return;
    tower(m, stage);
    // Open smithy against the tower
    m.box(39, -9, 7, 10.4, .8, 7, C.wood2, 'p'); for (const [x, y] of [[29.6, 6], [48.6, 6], [48.6, -8]]) m.post(x, y, 0, 14.6, 1.1, 1, C.wood); m.box(39, 6, 14, 10.4, .9, .9, C.wood); m.box(44.4, 1, 4, 4, 4.4, 4, C.stone, 'x'); m.box(44.4, 5.4, 5, 2.4, .5, 1.9, C.glow, 'g'); m.box(44.4, 5.8, 7.4, 3.4, .8, .7, C.stone2); m.box(44.4, 6.4, 2.8, 3.4, 1.4, .5, C.stone2);
    thatch(m, 39, -1, 11.4, 9.5, 14.4, 9, false, 5); m.box(46, -5, 24, 2.4, 2.4, 4.4, C.stone, 'x'); m.box(46, -5, 28.4, 2.9, 2.9, .7, C.stone2); m.box(46, -5, 29, 1.6, 1.6, .3, C.dark);
    m.post(31, 14, 0, 3, 2.6, 2.4, C.wood, 'p'); m.box(31, 14, 3.8, 1.4, 1.1, 1, '#4a5258', 'm'); m.box(31, 14, 5.3, 3, 1.5, .8, '#5c666d', 'm'); m.cyl(28.4, 14, 5.3, 26, 14, 5.6, 1.1, .3, '#5c666d', 'm'); barrel(m, 47, 13, 2.2, 5); m.post(47, 13, 5, .1, 1.8, 1.8, '#5a8ea0', 'g');
    // Drill yard
    dummy(m, -10, 9, .8); dummy(m, 21, 12); target(m, 14, -7, 7.4); rack(m, -7.4, -9.6, 5); rack(m, -45, 4.6, 3); barrel(m, 20, -8, 2.2, 5.4); barrel(m, 25, -8.6, 2.2, 5.4); basket(m, 9, 3.6, 1.8, 4); for (let i = 0; i < 5; i++) m.cyl(8.2 + i * .4, 3.6, 3, 7.8 + i * .7, 3, 8.6, .3, .3, C.pale);
    pit(m, 21, 29); for (const [a, r] of [[.5, 9.4], [2.1, 8.8], [3.7, 9.4], [5.3, 9]]) { const x = 21 + r * cos(a), y = 29 + r * .85 * sin(a), u = -sin(a) * 4, v = cos(a) * 3.6; m.cyl(x - u, y - v, 1.6, x + u, y + v, 1.6, 1.4, 1.4, C.pale, 'n'); }
    reeds(m, 43, 26, -.2, 4, 11); for (const [x, y, z] of [[41, 35, 1.4], [44.4, 34, 1.4], [42.6, 34.4, 4]]) m.cyl(x, y - 3, z, x, y + 3, z, 1.6, 1.6, C.pale, 'n');
    // Wattle round the yard, a thatched gate at the near left and a wide way out at the near right
    for (const run of fences) wattle(m, run);
    for (const s of [-1, 1]) { m.post(-33 + s * 7.4, 46.5, 0, 13, 1.5, 1.4, C.wood, 'j'); m.box(-33 + s * 3.4, 46.6, 5, 3.2, .7, 5, C.wood, 'p'); m.limb(-33 + s * .8, 47.6, 1, -33 + s * 6.2, 47.6, 9, .55, .55, C.pale); } m.box(-33, 46.6, 12.6, 9, 1.2, 1, C.wood); thatch(m, -33, 46.5, 10, 6.4, 13, 7, false, 4.5);
    bush(m, -52, 52, 4.4); bush(m, 37, 53, 3.8); bush(m, -53, -4, 3.6);
    if (!live) for (const p of PARTS.barracks) p.build(m, t, 0);
  }

  // Two shield fighters trade blows: A cuts and B takes it on the shield, then B lunges and A turns it aside
  const GUARD = { ...STAND, rh: [2, 2.8, 8.6], lh: [3.3, -1.6, 9], w: [.6, .1, .8] };
  const cut = track(GUARD, [[0, {}], [.22, { at: [-.8, 0], lean: -.8, twist: .5, rh: [-1.8, 2.8, 14.6], w: [-.55, .1, .83] }], [.32, { at: [-.4, 0], lean: -.6, twist: .5, rh: [-1.6, 2.6, 15], w: [-.7, .1, .7] }], [.42, { at: [3, 0], sink: .7, lean: 1.8, twist: -.4, lf: [2.8, -1.5, 0], rf: [-3, 1.6, 0], rh: [4.8, .6, 10.4], w: [.95, -.1, .1] }, true], [.54, { at: [3, 0], sink: .8, lean: 2, twist: -.5, lf: [2.8, -1.5, 0], rf: [-3, 1.6, 0], rh: [4.4, 0, 8.4], w: [.9, -.2, -.3] }], [.78, { at: [.6, 0], rf: [-1.5, 1.5, .8] }], [1, {}]]);
  const lunge = track(GUARD, [[0, {}], [.2, { at: [-1.2, .6], sink: .8, lean: -.3, twist: .7, rh: [-1.6, 3.2, 8.6], w: [1, 0, .1] }], [.33, { at: [-1.2, .8], sink: 1, lean: -.2, twist: .8, rh: [-2, 3.2, 8.4], w: [1, 0, .08] }], [.42, { at: [3.4, .2], sink: 1.4, lean: 2.2, twist: -.6, lf: [3.6, -1.4, 0], rf: [-3.6, 1.6, 0], rh: [6.2, 1, 9.2], w: [1, -.05, .05] }, true], [.55, { at: [3.2, .4], sink: 1.2, lean: 1.8, twist: -.3, lf: [3.4, -1.4, 0], rf: [-3.4, 1.6, 0], rh: [5, 2.6, 9.6], w: [.8, .6, .2] }], [.78, { at: [.6, 0] }], [1, {}]]);
  const block = track(GUARD, [[0, {}], [.3, { at: [-.4, 0], sink: .5, lh: [3.4, -1, 10.4] }], [.42, { at: [-1.4, 0], sink: 1.5, lean: -.6, rf: [-2.8, 1.6, 0], lh: [3.2, -.3, 12.2] }, true], [.54, { at: [-2, 0], sink: 1.6, lean: -.9, rf: [-2.6, 1.6, 0], lh: [2.8, -.6, 11.4] }], [.8, { at: [-.4, 0], lh: [3.3, -1.4, 9.6] }], [1, {}]]);
  const parry = track(GUARD, [[0, {}], [.3, { twist: .2, lh: [3, -2.4, 9] }], [.42, { at: [-1.2, .8], sink: .6, twist: -.6, lh: [4.2, .6, 9.4] }, true], [.56, { at: [-1.4, 1], sink: .6, twist: -.8, lh: [3.8, 2, 9.4], rh: [.8, 3, 10.6] }], [.8, { at: [-.3, .2] }], [1, {}]]);
  function spar(m, t, f) {
    const first = f < .5, q = first ? f * 2 : f * 2 - 1, a = man(m, -20.6, 27.4, 0, first ? cut(q) : parry(q), { head: 'helm' }), b = man(m, -6.6, 28.6, PI, first ? block(q) : lunge(q), { head: 'helm', tunic: '#8a6a42', sleeve: '#a58457', beard: '#6b3f22' });
    for (const h of [a, b]) { sword(m, h); shield(m, h); }
    const hit = bump(q, .4, .52); if (hit > 0) { const p = first ? add(b.l, b.V([1.6, 0, .4])) : add(a.l, a.V([1.6, 0, 0])); for (let i = 0; i < 6; i++) { const n = i / 6 * TAU, r = 1.6 + 5 * (q - .4) / .12; m.el(p[0] + r * cos(n) * .8, p[1] + 1.5, p[2] + r * sin(n), .9 * hit, .9 * hit, .9 * hit, '#ffe08a', 'g'); } }
  }

  // The archer nocks, draws and looses; the arrow crosses the yard and the target rocks on its legs
  const ARCH = { ...STAND, twist: -1.1, rf: [-2, 1.2, 0], lf: [2, -.6, 0], lh: [4, -.8, 9.6], rh: [1.6, 1.8, 8] };
  const shoot = track(ARCH, [[0, {}], [.14, { sink: .5, nod: .5, lh: [3.4, -1.2, 7.6], rh: [-.8, 3, 6.4] }], [.26, { lh: [3.8, -1, 9], rh: [3, -.4, 9.2] }], [.33, { lh: [4.4, -.8, 11], rh: [3.4, -.4, 11] }], [.5, { lean: -.3, twist: -1.3, lh: [5, -.8, 11.6], rh: [-.8, .8, 11.8] }], [.6, { lean: -.4, twist: -1.35, lh: [5, -.8, 11.7], rh: [-1.1, .9, 11.9] }, true], [.64, { lean: -.4, twist: -1.35, lh: [5.4, -.9, 11.6], rh: [-2.6, 1.9, 11.4] }], [.78, { lean: 0, lh: [4.8, -.9, 10.6], rh: [-1.6, 2.2, 10] }], [1, {}]]);
  function arrow(m, p, d) { m.cyl(...along(p, d, -4), ...along(p, d, 3), .35, .35, C.pale); m.cyl(...along(p, d, 3), ...along(p, d, 4.4), .7, .1, STEEL, 'm'); m.cyl(...along(p, d, -4.4), ...along(p, d, -2.8), .8, .6, LINEN); }
  function archer(m, t, f) {
    const ax = 4, ay = 30, ty = -6, h = man(m, ax, ay, -PI / 2, shoot(f), { head: 'straw', tunic: '#7f8a4e', sleeve: LINEN }), drawn = f > .26 && f < .605, g = h.l, bend = f < .605 ? smooth((f - .33) / .17) : 0, tz = i => i * 6.2, B = [];
    for (let i = -3; i <= 3; i++) { const u = i / 3; B.push([g[0] + u * 5.2 * (1 - .08 * bend), g[1] + (1.4 + 2 * bend) * u * u, g[2] + tz(u) * .68 * (1 - .08 * bend)]); } line(m, B, .65, .65, C.wood, 'n'); const str = drawn ? h.r : mix(B[0], B[6], .5); m.cyl(...B[0], ...str, .22, .22, LINEN); m.cyl(...B[6], ...str, .22, .22, LINEN);
    const hitAt = .69, shake = f > hitAt ? sin((f - hitAt) * 95) * Math.exp(-(f - hitAt) * 17) * 1.5 : 0; target(m, ax, ty, 7.6, shake);
    if (drawn) { const d = norm(sub(g, h.r)); arrow(m, along(h.r, d, 4.2), d); } else if (f >= .605 && f < hitAt) { const q = (f - .605) / (hitAt - .605); arrow(m, [ax + .4, ay - 6 + (ty + 5 - ay + 6) * q, 11.6 - 3.4 * q + 2.4 * sin(PI * q)], norm([0, -1, .22 - .5 * q])); } else if (f >= hitAt && f < .985) arrow(m, [ax + .4 + shake, ty + 3.6, 8.3], norm([0, -1, -.1]));
    m.cyl(ax - 1.6, ay + 2.2, 7, ax - 2.6, ay + 2.6, 12, .9, 1.1, C.wood2); for (let i = 0; i < 3; i++) m.el(ax - 2.9 + i * .5, ay + 2.7, 12.8, .4, .4, .7, LINEN);
  }

  // A recruit at the quintain: his cut sends the straw knight spinning on its post
  const chop = track(GUARD, [[0, { at: [-1, 0] }], [.12, { at: [-1.4, 0], lean: -.8, twist: .9, rh: [-2, 3.4, 12], w: [-.6, .5, .6] }], [.19, { at: [-1.2, 0], lean: -.6, twist: 1, rh: [-1.8, 3.8, 12], w: [-.7, .6, .4] }], [.26, { at: [2.2, 0], sink: .8, lean: 1.6, twist: -.6, lf: [2.8, -1.5, 0], rf: [-2.8, 1.6, 0], rh: [4.4, .8, 9.6], w: [.95, -.2, .1] }, true], [.36, { at: [1.6, 0], sink: .6, lean: 1, twist: -1, rh: [2.6, -2.4, 8.6], w: [.3, -.9, .1] }], [.5, { at: [-1.8, 0], sink: 1.6, lean: .6, rf: [-3, 1.6, 0], rh: [2, 2.6, 7.6] }], [.68, { at: [-2, 0], sink: .8 }], [1, { at: [-1, 0] }]]);
  function quintain(m, t, f) {
    const x = -42, y = 21, q = clamp((f - .25) / .7, 0, 1), a = PI * .5 + PI + TAU * (1 - Math.pow(1 - q, 2.6)), c = cos(a), s = sin(a), tip = .7 * bump(q, 0, .5); m.post(x, y, 0, 11, 1, .8, C.wood2); m.box(x, y, .7, 3.4, .8, .6, C.wood2); m.box(x, y, .7, .8, 3.4, .6, C.wood2);
    m.limb(x, y, 7, x, y, 11, 2, 2.3, C.straw, 'y'); m.post(x, y, 8.6, .8, 2.45, 2.45, 'T'); m.el(x + tip * .4, y, 14.4, 1.7, 1.7, 1.9, C.straw, 'y'); m.post(x, y, 15, 2, 1.9, .4, C.pale, 'w'); m.limb(x - 6 * c, y - 6 * s, 11.4, x + 6 * c, y + 6 * s, 11.4, .8, .8, C.wood);
    m.cyl(x + 5.6 * c, y + 5.6 * s, 10.6, x + 6.6 * c, y + 6.6 * s, 10.6, 2.8, 2.8, 'T'); m.el(x + 6.8 * c, y + 6.8 * s, 10.6, .9, .9, .9, C.gold, 'm'); const sw = 2.4 * bump(q, 0, .75); m.limb(x - 6 * c, y - 6 * s, 11.2, x - (6 + sw) * c, y - (6 + sw) * s, 7.4, .3, .3, C.rope); m.el(x - (6 + sw * 1.2) * c, y - (6 + sw * 1.2) * s, 6.2, 1.5, 1.5, 1.8, C.wick2, 'n');
    const h = man(m, -31.6, 22, PI, chop(f), { tunic: '#9a7a4a', sleeve: LINEN, hair: '#a5622c' }); sword(m, h, C.pale);
  }

  const forge = track({ ...STAND, lean: .7, nod: .4, lh: [4.4, -1.6, 6.8], rh: [3, 2.4, 9], w: [.6, -.1, .8] }, [[0, {}], [.3, { lean: -.3, twist: .5, nod: 0, rh: [-.4, 3, 15], w: [-.4, 0, .9] }], [.4, { lean: -.4, twist: .5, nod: 0, rh: [-.8, 3, 15.4], w: [-.6, 0, .8] }], [.5, { lean: 1.7, twist: -.2, sink: .5, nod: .5, rh: [4, .4, 8], w: [.97, -.15, -.1] }, true], [.6, { lean: 1.2, sink: .3, rh: [3.4, .8, 9.6], w: [.8, -.1, .5] }], [.7, { lean: 1.4, sink: .4, rh: [4, .6, 8], w: [.97, -.15, 0] }, true], [1, {}]]);
  function smith(m, t, f) {
    const h = man(m, 38.4, 14.4, PI, forge(f), { apron: true, tunic: LINEN, sleeve: LINEN, beard: '#4a2c18', hair: '#4a2c18' }), top = along(h.r, h.w, 5.4); m.cyl(...along(h.r, h.w, -1), ...top, .45, .45, C.wood2); const sd = norm([h.w[2], 0, -h.w[0]]); m.cyl(...along(top, sd, -1.6), ...along(top, sd, 1.6), 1.15, 1.15, '#6d777d', 'm');
    m.limb(...h.l, 31.6, 14, 6.6, .4, .4, C.dark); m.box(30.6, 14, 6.5, 2.2, .6, .5, '#ff9a3a', 'g');
    for (const [a, b, n] of [[.5, .68, 9], [.7, .84, 5]]) if (f >= a && f < b) { const q = (f - a) / (b - a); for (let i = 0; i < n; i++) { const an = i / n * TAU + a * 9, r = 1 + 8 * q * (.6 + .5 * rnd(i + n)), z = 6.8 + 9 * q * rnd(i + 40) - 7 * q * q, k = .9 * (1 - q); m.el(30.6 + r * cos(an), 14 + r * .7 * sin(an), Math.max(.4, z), k, k, k, i & 1 ? '#ffd76a' : '#ff9a3a', 'g'); } }
  }
  function bell(m, t, f) { const p = [TWX, TWY + 9.4, 56.5], a = .55 * sin(TAU * f), d = [sin(a), .05, -cos(a)], q = k => along(p, d, k); m.cyl(...q(0), ...q(3), .6, .6, C.wood2); m.cyl(...q(2.6), ...q(7.4), 1.5, 2.7, '#c99a3c', 'm'); m.cyl(...q(7.4), ...q(8.8), 2.7, 3.7, '#e8bd58', 'm'); const c = .9 * sin(TAU * f) - .35 * sin(TAU * 2 * f); m.el(p[0] + sin(c) * 9.6, p[1], p[2] - cos(c) * 9.6, .95, .95, .95, C.dark); }
  function banners(m, t, f) { hang(m, TWX, TWY + 12.4, 34.6, 3.8, 17, f, 0); hang(m, TWX - 16, TWY + 9, 46, 3, 15, f, 1.4); hang(m, TWX + 17, TWY + 9, 46, 3, 15, f, 2.6); for (const s of [-1, 1]) m.cyl(TWX + s * 12, TWY + 9, 46, TWX + s * 14, TWY + 9, 46, .6, .6, C.wood2); }

  // Shared by the Barracks and Granary. The hoist follows construction progress
  // so it stops when the builders leave.
  function scaffold(m, stage) {
    const z = stage === 2 ? 18 : 31;
    for (const x of [-28, -17, -5, 8]) {
      for (const y of [10, 16]) {
        m.post(x, y, 0, z + 5, .83, .67, C.wood);
        for (const h of [z - 1.6, z + 2.6]) m.post(x, y, h, 1.5, 1.08, 1.08, C.rope, 't');
      }
      m.box(x, 13, z - 1, .75, 4.7, .72, C.wood2);
      if (x < 8) m.cyl(x, 16, 2, x + 11, 16, z - 1, .64, .64, C.pale);
    }
    for (const y of [10.6, 13, 15.4]) m.box(-10, y, z, 19.5, 1.12, .52, y === 13 ? C.wood : C.pale, 'o');
    m.cyl(-28, 16, z + 3.3, 8, 16, z + 3.3, .48, .48, C.wood);
    for (const x of [-26, -21]) m.cyl(x, 23, .1, x, 14.4, z + 2, .65, .65, C.pale);
    for (let i = 2; i < z + 2; i += 3) { const y = 23 - 8.6 * i / (z + 2); m.cyl(-26, y, i, -21, y, i, .45, .45, C.wood); }
    m.post(8, 16, z, 13, 1, .9, C.wood); m.box(12, 16, z + 11.3, 6, .97, .82, C.wood, 'o');
    m.cyl(8, 16, z + 5, 14, 16, z + 11, .64, .64, C.pale);
    m.cyl(16, 15, z + 10, 16, 17, z + 10, 1.5, 1.5, C.wood2); m.el(16, 17, z + 10, .52, .4, .52, C.gold, 'm');
    m.post(8, 16, z + 10.5, 2, 1.26, 1.26, C.rope, 't');
    m.box(8, 17, z + 7.7, 1.7, .3, 2.4, 'T');
  }

  // ---------- Granary
  const DX = -9, DY = -8; // middle of the drum
  function farmSite(m, stage) {
    if (stage < 2) {
      // Survey stakes and a cord marking the packing shed.
      for (const x of [10.6, 31]) for (const y of [-14, 2]) {
        m.post(x, y, 0, 5.5, .7, .6, C.pale); m.post(x, y, 4.2, 1, .78, .74, 'T');
        if (x === 31) m.cyl(x, y, 3.8, 10.6, y, 3.8, .23, .23, C.rope);
        if (y === 2) m.cyl(x, y, 3.8, x, -14, 3.8, .23, .23, C.rope);
      }
      for (let i = 0; i < 8; i++) {
        const a = i * 2.4, r = 2.1 * Math.sqrt(i);
        m.el(20 + r * cos(a), -6 + r * sin(a), 1.4, 2.5, 1.9, 1.6, C.stone, 'n');
      }
    } else scaffold(m, stage);
    // Timber and bundled thatch are used up as the roof goes on.
    for (let i = 0; i < 4 - stage; i++) for (let j = 0; j < 3; j++) {
      m.box(-5 + rnd(i + j), 21 + j * 2.6, 1 + i * 1.9, 10 - j, 1.22, .91, (i + j) % 2 ? C.pale : C.wood, 'o');
    }
    for (let i = 0; i < 4 - stage; i++) {
      const y = 9 + i * 4.3;
      m.cyl(21, y, 2.3, 31, y, 2.3, 2.4, 1.8, C.straw, 'y');
      for (const x of [23, 28]) m.cyl(x, y, 2.3, x + .7, y, 2.3, 2.45, 2.4, C.wood2);
    }
  }

  function hoist(m, stage, f) {
    const top = stage === 2 ? 28 : 41, h = 4 + (top - 10) * smooth(f);
    m.post(16, 16, h + 3, top - h - 3, .35, .35, C.rope, 't');
    for (const s of [-1, 1]) m.cyl(16, 16, h + 3, 16 + s * 3, 16, h, .32, .32, C.rope);
    m.cyl(11.4, 16, h, 20.6, 16, h, 2.1, 1.8, stage === 2 ? C.pale : C.straw, stage === 2 ? 'o' : 'y');
    for (const x of [13, 19]) m.cyl(x - .4, 16, h, x + .4, 16, h, 2.2, 2.2, C.wood2);
  }

  function farm(m, t, live, stage = 4) {
    const post = (z, h, a, b, c, tx) => m.post(DX, DY, z, h, a, b, c, tx), round = (n, r, f, off = 0) => { for (let i = 0; i < n; i++) { const a = i / n * TAU + off; f(DX + r * cos(a), DY + r * sin(a), a, i); } };
    m.el(6, 17, -.5, 25, 14, 1.1, '#b89c6c', 'n'); m.el(-8, 10, -.5, 18, 12, 1, '#b0966a', 'n');
    // Staddle stones keep the grain floor off the ground
    if (stage < 4) farmSite(m, stage);
    round(9, 13.6, (x, y) => { m.post(x, y, 0, 4.6, 2.3, 1.7, C.stone, 'n'); m.post(x, y, 4.4, 1.5, 3.3, 2.8, '#b3afa2', 'n'); }, .17);
    if (stage === 0) {
      m.post(DX, DY, 0, 4.9, 3.2, 2.8, C.stone, 'n');
      round(9, 13.6, (x, y, a, i) => { if (i % 2 === 0) m.cyl(DX, DY, 5.4, x, y, 6.2, 1, 1, C.wood); }, .17);
      return;
    }
    post(0, 6, 8, 8, C.dark); post(5.8, 1.8, 17.2, 17.2, C.wood, 'p');
    if (stage === 1) {
      round(8, 15.9, (x, y, a, i) => {
        m.post(x, y, 7.4, i % 3 ? 14 : 19, .9, .85, C.wood);
        m.cyl(x, y, 16, x - 6 * cos(a), y - 6 * sin(a), 8, .67, .67, C.pale);
        m.post(x, y, 12, 1.4, 1.12, 1.12, C.rope, 't');
      });
      ring(m, [DX, DY, 12.8], X, Y, 15.9, 16, .7, C.wood2);
      return;
    }
    // Limewashed drum in its willow belts and oak ribs
    post(7.4, stage === 2 ? 13.4 : 28, 15.4, 15.4, '#eee4cb', 'n');
    for (const [z, h] of [[7.6, 3.4], [18, 2.6], [30.6, 3.2]]) {
      if (stage === 2 && z > 21) continue;
      post(z, h, 16.2, 16.2, C.wick, 'w'); post(z + h - .3, .6, 16.5, 16.5, C.rope);
    }
    if (stage > 2) post(20.8, 1.8, 16.1, 16.1, 'T');
    round(16, 15.9, (x, y) => m.post(x, y, 7.4, 27, .8, .8, C.wood));
    if (stage === 2) {
      // A half-boarded loft leaves the joists visible through the open roof.
      post(20.8, .2, 14.6, 14.6, C.dark);
      for (const x of [-11, -4, 4, 11]) {
        const half = Math.sqrt(15 * 15 - x * x);
        m.box(DX + x, DY, 21.55, .78, half, .64, C.wood, 'o');
      }
      for (let i = 0; i < 5; i++) {
        const y = i * 2.8 - 11.8, half = Math.sqrt(14.5 * 14.5 - y * y);
        m.box(DX, DY + y, 22.6, half, 1.31, .43, i % 2 ? C.wood : C.pale, 'o');
      }
      ring(m, [DX, DY, 34], X, Y, 15.9, 16, 1.1, C.wood);
      round(8, 15.9, (x, y, a) => {
        m.cyl(x, y, 21, DX + 15.9 * cos(a + PI / 4), DY + 15.9 * sin(a + PI / 4), 34, .7, .7, C.pale);
        m.post(x, y, 32.7, 1.5, 1.25, 1.25, C.rope, 't');
      });
      for (const x of [10.6, 31]) for (const y of [-14, 2]) m.post(x, y, 0, 12.6, 1.1, 1, C.wood);
      for (const y of [-14, 2]) m.box(21, y, 12, 11, .9, .9, C.wood);
      for (const x of [10.6, 21, 31]) m.box(x, -6, 12.6, .72, 9, .66, C.pale);
      return;
    }
    post(34, 2.2, 17, 17.2, '#d9a93f', 'm'); round(22, 17.2, (x, y) => m.el(x, y, 35, .5, .5, .5, '#8a641f', 'm'));
    // Thatched cap in three shaggy courses, tied off as a sheaf
    for (const [z, h, a, b, n] of [[36, 7, 18.8, 12.6, 40], [42.2, 6.6, 13.8, 7.4, 30], [48.2, 7.6, 8.4, 2.6, 20]]) {
      if (stage === 3 && z > 48) break;
      post(z, h, a, b, C.thatch, 'a'); round(n, a - .4, (x, y, an, i) => { const q = rnd(i + n); m.cyl(x, y, z + .8, x + (1.5 + q) * cos(an), y + (1.5 + q) * sin(an), z - 2 - q, 1.35, .3, i % 3 ? C.thatch : C.thatch2, 'a'); });
    }
    if (stage === 3) {
      // Leave the crown open and the hatch unshuttered until the last course is tied.
      post(48.8, .15, 7.1, 7.1, C.dark);
      ring(m, [DX, DY, 49], X, Y, 7.8, 16, .67, C.wood2);
      round(10, 8, (x, y) => m.cyl(x, y, 48.6, DX, DY, 57.8, .76, .58, C.pale));
      m.box(-13, 7.6, 24.6, 4.8, 1, 5.4, C.wood); m.box(-13, 8.6, 24.6, 3.8, .3, 4.5, C.dark);
      packingShed(m, false);
      return;
    }
    ring(m, [DX, DY, 49], X, Y, 8.2, 18, .5, C.wood2); round(9, 8.4, (x, y, a) => m.limb(x + 1.5 * cos(a), y + 1.5 * sin(a), 46.8, x - 3 * cos(a), y - 3 * sin(a), 53, .45, .45, C.wood2)); post(55.6, 3.6, 2.7, 2.3, C.straw, 'y'); round(15, 1.2, (x, y, a, i) => m.cyl(x, y, 59, DX + (3 + 1.4 * rnd(i)) * cos(a), DY + (3 + 1.4 * rnd(i)) * sin(a), 65 + 2.4 * rnd(i + 20), .8, .45, i & 1 ? C.straw : C.thatch, 'y')); post(59, 5.6, 1.8, 2.7, C.thatch, 'y'); post(57.4, 1.9, 2.8, 2.8, 'T');
    // Loading hatch with its sun-wheel latch, and the ladder
    m.box(-13, 7.6, 24.6, 4.8, 1, 5.4, C.wood); m.box(-13, 8.3, 24.6, 3.8, .8, 4.5, '#96683e', 'p'); for (const z of [22, 27.2]) m.box(-14.6, 9.2, z, 2.2, .3, .5, C.dark); ring(m, [-11, 9.4, 24.6], X, Z, 1.4, 8, .35, C.gold, 'm'); for (let i = 0; i < 4; i++) { const a = i * PI / 4; m.cyl(-11 - 2 * cos(a), 9.4, 24.6 - 2 * sin(a), -11 + 2 * cos(a), 9.4, 24.6 + 2 * sin(a), .25, .25, C.gold, 'm'); }
    for (const s of [-1, 1]) m.limb(-12.4 + s * 2.6, 17.4, 0, -13 + s * 2, 9.4, 21.4, .65, .6, C.pale); for (let i = 0; i < 7; i++) { const g = (i + .7) / 7.4; m.cyl(-15 - .1 * g, 17.4 - 8 * g, 21.4 * g, -9.8 - 1.2 * g, 17.4 - 8 * g, 21.4 * g, .5, .5, C.pale); }
    packingShed(m, true);
    // Sacks, squash and measuring baskets
    const sack = (x, y, r) => { m.el(x, y, r * .95, r, r * .92, r * 1.1, '#c9a877', 'n'); m.post(x, y, r * 1.75, .8, r * .42, r * .36, C.wood2); m.post(x, y, r * 1.75 + .7, 1.3, r * .34, r * .5, '#c9a877', 'n'); }; sack(-1.2, 15.4, 2.5); sack(3.4, 14.4, 2.6); sack(1.2, 18, 2.4);
    m.box(-22.6, 14, 2, 3, 2.4, 2, C.wood, 'p'); m.el(-23.6, 14, 5.4, 2.2, 2, 1.7, '#e08a2c', 'n'); for (let i = 0; i < 6; i++) { const a = i * 1.05; m.el(-23.6 + 1.3 * cos(a), 14 + 1.2 * sin(a), 5.5, .8, .8, 1.7, '#e8983a'); } m.cyl(-23.6, 14, 6.8, -23.2, 14, 8, .4, .3, C.leaf); m.el(-20.4, 14.8, 4.9, 1.3, 1, 1, '#f3b04a'); m.el(-20.2, 15.6, 5, .8, .4, .6, '#f7d57e');
    for (let i = 0; i < 3; i++) basket(m, 29.6, 11, 2.6 - i * .1, 3, i * 2.1); basket(m, 25.4, 13.4, 2, 2.6); bush(m, -29, -20, 3.4); if (t > 1) market(m);
    if (!live) for (const p of farmParts(t)) p.build(m, t, 0);
  }

  function packingShed(m, stocked) {
    m.box(21, -14, 6, 10.4, .8, 6, C.wood2, 'p'); m.box(31, -7, 6, .8, 7.6, 6, C.wood2, 'p'); for (const x of [10.6, 31]) m.post(x, 2, 0, 12.6, 1.1, 1, C.wood); m.box(21, 2, 12, 11, .9, .9, C.wood); for (const s of [-1, 1]) m.limb(21 + s * 9.8, 2.2, 8, 21 + s * 6, 2.2, 12, .6, .6, C.wood); m.box(21, -6, .3, 10, 8, .3, C.dirt, 'n');
    if (stocked) for (const x of [14.4, 20.6, 26.8]) { m.box(x, 3, 2.6, 2.7, 2.2, 2.6, C.wood, 'p'); m.box(x, 3, 5.6, 3, 2.5, .5, C.pale, 'p'); m.el(x, 3, 6.4, .7, .5, .5, C.dark); }
    thatch(m, 21, -6.5, 12.6, 9.6, 12.6, 9, false, 5);
  }

  // Upgraded: a striped awning over the shed, gilt bands on the drum and a strongbox for the takings
  function market(m) {
    for (let i = 0; i < 8; i++) { const x = 11.4 + i * 2.75, c = i & 1 ? LINEN : 'T'; m.box(x, 4.6, 12.6, 1.4, 3.6, .45, c); m.limb(x - .9, 8.1, 12.3, x + .9, 8.1, 12.3, .7, .7, c); m.el(x, 8.4, 11.5, 1.3, .5, 1.1, c); } for (const x of [10.4, 32]) m.post(x, 8, 0, 12.4, .7, .6, C.pale);
    for (const [z, r] of [[36.4, 18.9], [42.6, 14]]) ring(m, [DX, DY, z + 1.2], X, Y, r, 30, .75, C.gold, 'm'); for (const z of [10.8, 30.2]) m.post(DX, DY, z, .9, 16.7, 16.7, C.gold, 'm');
    m.box(27.6, 22, .4, 5, 3.6, .4, C.wood, 'p'); for (const [x, y] of [[21.6, 27.4], [24.4, 28.4]]) { m.el(x, y, 1.4, 1.6, 1.5, 1.6, '#c9a877', 'n'); m.post(x, y, 2.6, .9, .6, .9, '#c9a877', 'n'); m.post(x, y, 2.5, .4, .75, .75, 'T'); }
  }
  // Ore in the open strongbox, catching the light one lump at a time
  function chest(m, t, f) {
    const x = 28, y = 21; m.box(x, y, 2.8, 4.2, 2.6, 2.1, C.wood, 'p'); for (const s of [-1, 0, 1]) m.box(x + s * 3.6, y, 2.8, .5, 2.8, 2.25, C.gold, 'm'); m.box(x, y - 3.4, 6.6, 4.2, .6, 2.2, C.wood, 'p'); m.box(x, y - 3.2, 8.8, 4.4, .8, .4, C.gold, 'm'); m.el(x, y + 2.9, 3.6, .8, .4, .9, C.gold, 'm');
    for (let i = 0; i < 11; i++) { const a = i * 2.4, d = 2.7 * Math.sqrt(i / 11), g = Math.pow(Math.max(0, cos(TAU * (f - i * 5 % 11 / 11))), 8), px = x + d * 1.15 * cos(a), py = y + d * .7 * sin(a), z = 5.7 - .2 * d, r = .95 + .15 * g; m.el(px, py, z, r, r, r, g > .25 ? '#ffd27a' : i & 1 ? '#f08a2c' : '#ffa63f', g > .25 ? 'g' : 'm'); if (g > .55) { const s = 2.3 * g; m.cyl(px - s, py + 1, z + 1, px + s, py + 1, z + 1, .22, .22, '#fff6d8', 'g'); m.cyl(px, py + 1, z + 1 - s, px, py + 1, z + 1 + s, .22, .22, '#fff6d8', 'g'); } }
  }
  // Gilt sun turning above the sheaf
  function vane(m, t, f) { const p = [DX, DY, 73], v = [0, -.42, .91], g = f * TAU / 8; m.post(DX, DY, 62, 6, .7, .6, C.gold, 'm'); ring(m, p, X, v, 4, 18, .75, C.gold, 'm'); m.el(...p, 1.5, 1.5, 1.5, HI, 'm'); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + g; m.cyl(...on(p, X, v, 1, a), ...on(p, X, v, 4, a), .4, .4, C.gold, 'm'); m.cyl(...on(p, X, v, 4.2, a), ...on(p, X, v, 7, a + .1), .85, .1, HI, 'm'); } }

  // She dips the tray, lifts it and lets the grain pour into the sack while the husks blow off downwind
  const pour = track({ ...STAND, lean: .5, nod: .4, rh: [3.4, 1.9, 7.4], lh: [3.4, -1.9, 7.4], w: [0, 0, 0] }, [[0, {}], [.14, { lean: 1.8, sink: 1, nod: .8, rh: [3.8, 1.9, 4.8], lh: [3.8, -1.9, 4.8], w: [.3, 0, 0] }], [.22, { lean: 1.9, sink: 1.1, nod: .8, rh: [4, 1.9, 4.6], lh: [4, -1.9, 4.6], w: [-.2, 0, 0] }], [.38, { lean: .1, nod: .2, rh: [3.4, 1.9, 9.2], lh: [3.4, -1.9, 9.2], w: [-.1, 0, 0] }], [.48, { lean: .5, rh: [3.7, 1.9, 9.6], lh: [3.7, -1.9, 9.6], w: [.55, 0, 0] }], [.7, { lean: .7, rh: [3.9, 1.9, 9.6], lh: [3.9, -1.9, 9.6], w: [.85, 0, 0] }], [.8, { lean: .6, rh: [3.8, 1.9, 9.2], lh: [3.8, -1.9, 9.2], w: [1, 0, 0] }], [1, {}]]);
  function winnow(m, t, f) {
    const p = pour(f), x = 9.6, y = 23.6, h = man(m, x, y, 0, p, { dress: '#7d4a35', tunic: '#5f7350', sleeve: LINEN, head: 'scarf' }), tilt = p.w[0], c = mix(h.r, h.l, .5), d = [cos(tilt), 0, -sin(tilt)], u = [sin(tilt), 0, cos(tilt)], q = along(c, d, 1.6);
    m.cyl(...along(q, u, -.5), ...along(q, u, .5), 2.6, 3.5, C.wick, 'w'); ring(m, along(q, u, .6), d, Y, 3.4, 14, .45, C.rope); const load = f < .16 ? 0 : f < .24 ? smooth((f - .16) / .08) : f < .48 ? 1 : 1 - smooth((f - .48) / .3); if (load > .05) m.el(...along(along(q, u, .6), d, .8 * tilt), 2.7 * Math.sqrt(load), 2.6 * Math.sqrt(load), .4 + .9 * load, GRAIN, 'n');
    const sx = x + 11.4; m.el(sx, y, 2.4, 2.9, 2.7, 2.7, '#c9a877', 'n'); m.post(sx, y, 3.6, 1.6, 2.5, 2.7, '#d8bb8c', 'n'); m.post(sx, y, 5.1, .2, 2.2, 2.2, '#8a6a3e'); m.el(sx, y, 4.7 + .5 * smooth((f - .5) / .3) * (1 - smooth((f - .9) / .1)), 2, 1.9, .9, GRAIN, 'n');
    // m.box behind her feet: the heap she fills the tray from
    m.el(x + 4.2, y + 3.4, .6, 2.6, 2, 1.3, GRAIN, 'n');
    const lip = along(q, d, 3.4); if (f > .46 && f < .84) for (let i = 0; i < 16; i++) { const g = (i / 16 + f * 5) % 1, born = f - g * .07; if (born < .48 || born > .78) continue; const o = (rnd(i) - .5) * 1.4, z = lip[2] - (lip[2] - 5) * g * g; m.el(lip[0] + (sx - lip[0]) * Math.min(1, g * 1.1), y + o, z, .55, .5, .75, i % 3 ? GRAIN : '#f7dc86'); }
    for (let i = 0; i < 18; i++) { const born = .5 + .28 * i / 18, g = ((f - born + 1) % 1) / .42; if (g >= 1) continue; const k = .55 * (1 - g * g); m.el(lip[0] + 1 + 21 * g * (.7 + .5 * rnd(i)), y - 1 - 5 * g * rnd(i + 9), 9.6 - 7 * g * g + 3 * sin(g * PI) * rnd(i + 5) + sin(g * 9 + i) * .8, k * 1.5, k * .6, k, i & 1 ? '#f4e2ac' : '#fff3cf'); }
  }
  // Balance settling: the pans swing after the beam
  function scale(m, t, f) { const x = 21, y = 9, a = .2 * sin(TAU * f) + .07 * sin(TAU * 2 * f + 1), lag = .12 * sin(TAU * f - 1); m.post(x, y, 0, .8, 2.4, 2, C.wood2); m.post(x, y, 0, 11.4, .6, .5, C.wood); m.el(x, y, 11.6, .9, .9, .9, C.gold, 'm'); m.limb(x - 5.4 * cos(a), y, 11 - 5.4 * sin(a), x + 5.4 * cos(a), y, 11 + 5.4 * sin(a), .5, .5, C.gold, 'm'); for (const s of [-1, 1]) { const px = x + s * 5.4 * cos(a), pz = 11 + s * 5.4 * sin(a), bx = px + 5 * sin(lag), bz = pz - 5.6; for (const [u, v] of [[-2, .8], [2, .8], [0, -1.6]]) m.cyl(px, y, pz, bx + u, y + v, bz, .16, .16, C.dark); m.post(bx, y, bz - .7, .8, 1.3, 2.4, '#e0b24a', 'm'); if (s > 0) m.el(bx, y, bz + .3, 1.6, 1.4, .9, GRAIN, 'n'); else m.post(bx, y, bz, 1.6, .9, .8, '#5c666d', 'm'); } }
  function hen(m, x, y, dir, f, c, off) { // pecks twice, then looks about
    const q = (f + off) % 1, peck = bump(q, .08, .24) + bump(q, .26, .42), look = bump(q, .55, .9), hop = bump(q, .46, .56), a = dir + .5 * look * sin(q * 30 | 0), ca = cos(dir), sa = sin(dir), at = (u, v, z) => [x + u * ca - v * sa, y + u * sa + v * ca, z + hop * .9], hx = 2.4 + 1.1 * peck, hz = 4.9 - 4 * peck, H = at(hx, .5 * look * sin(q * 14), hz);
    m.el(...at(0, 0, 2.6), 2.1, 1.7, 1.6, c, 'n'); m.limb(...at(-1.4, 0, 3), ...at(-2.9, 0, 4.7), 1, .4, C.dark); m.limb(...at(1.2, 0, 3.2), ...H, 1, .75, c); m.el(...H, .85, .8, .85, c); m.el(...add(H, [0, 0, .9]), .5, .3, .5, C.red); m.cyl(...H, H[0] + 1.6 * cos(a), H[1] + 1.6 * sin(a), H[2] - .3 - peck * .5, .4, .08, C.gold); for (const s of [-1, 1]) { const g = at(0, s * .7, 1.4); m.cyl(...g, g[0], g[1], 0, .25, .25, '#d99a3a'); m.el(...at(-.1, s * 1.4, 2.8), 1.4, .5, 1, C.wood); }
  }
  function hens(m, t, f) { hen(m, -14.6, 23.6, .4, f, '#e9dcc0', 0); hen(m, -6, 26.4, 2.7, f, '#a9693a', .45); }
  function ties(m, t, f) { for (const [dz, L, s, c] of [[0, 15, 0, 'T'], [-.8, 12, 1.5, 'T'], [.3, 9, 3, C.gold]]) for (const w of [-.7, .7]) { const P = []; for (let k = 0; k <= 8; k++) { const g = k / 8; P.push([DX + 2.4 + L * g, DY + 2 + 2 * g * sin(TAU * f - g * 5 + s), 58.4 + dz + w - 3.6 * g * g + 2 * g * sin(TAU * f - g * 6 + s)]); } line(m, P, .85, .5, c); } m.el(DX + 2.4, DY + 2, 58.4, 1.3, 1.3, 1.3, 'T'); }
  function grass(m, t, f) { for (const [x, y, n] of [[-28, 5, 9], [-27, 21, 7]]) for (let i = 0; i < n; i++) { const q = rnd(i + n), h = 9 + 5 * q, a = i * 2.4, bx = x + 2.4 * cos(a), by = y + 1.8 * sin(a), P = []; for (let k = 0; k <= 4; k++) { const g = k / 4, b = 2.6 + 1.3 * sin(TAU * f - g * 1.4 + i * .5); P.push([bx + cos(a) * g * 1.4 + b * g * g, by, h * g - .06 * b * g * h * .4]); } line(m, P, .5, .28, i % 3 ? '#7f8a45' : '#a29a55'); if (i % 2) m.limb(...P[3], ...P[4], .75, .45, C.straw, 'y'); } }

  // box is in sprite units round the building's centre: x right, y down
  const PARTS = {
    barracks: [
      { id: 'bell', n: 16, fps: 12, busy: true, box: [22, -72, 46, -46], build: bell }, { id: 'banners', n: 12, fps: 9, box: [10, -54, 58, -14], build: banners }, { id: 'flag', n: 12, fps: 10, box: [30, -104, 66, -80], build: (m, t, f) => pennant(m, TWX + .6, TWY, 96.6, 25, 6, f) },
      { id: 'smith', n: 18, fps: 14, shadow: true, box: [18, -8, 62, 24], build: smith }, { id: 'archer', n: 36, fps: 11, shadow: true, box: [-12, -26, 30, 38], build: archer },
      { id: 'quintain', n: 30, fps: 12, shadow: true, box: [-56, -4, -8, 34], build: quintain }, { id: 'spar', n: 32, fps: 13, shadow: true, box: [-32, 2, 24, 40], build: spar },
    ],
    farm: [
      { id: 'ties', n: 12, fps: 9, box: [-12, -62, 16, -40], build: ties }, { id: 'grass', n: 12, fps: 6, shadow: true, box: [-36, -12, -4, 28], build: grass }, { id: 'scale', n: 16, fps: 6, shadow: true, box: [10, -6, 42, 16], build: scale },
      { id: 'hens', n: 24, fps: 7, shadow: true, box: [-22, 14, 6, 32], build: hens }, { id: 'vane', from: 2, n: 10, fps: 8, box: [-19, -72, 1, -50], build: vane }, { id: 'chest', from: 2, n: 22, fps: 8, shadow: true, box: [20, 8, 44, 30], build: chest },
      { id: 'winnow', n: 34, fps: 10, shadow: true, box: [2, 4, 50, 34], build: winnow },
    ],
  };
  const farmParts = t => PARTS.farm.filter(p => t >= (p.from || 1));
  const siteHoist = { id: 'siteHoist', n: 32, box: () => [10, -17, 23, 20], build: hoist };
  for (const w in PARTS) for (const p of PARTS[w]) { const b = p.box; p.of = w; p.box = () => b; }
  // live: leave the moving parts out, because the caller draws them itself
  BM.wick.barracks = barracks; BM.wick.farm = farm;
  return {
    hall: WickHall,
    mill: createWickMill({ STAND, man, hang }),
    smithy: createWickFoundry({ STAND, man, hang, smith }),
    tower: createWickTower({ hang, rack, pennant, man, STAND }),
    stable: createWickStable({ STAND, man, hang, pennant, smith, wattle }),
    aviary: createWickLoft({ STAND, man }),
    barracks: {
      parts: () => PARTS.barracks, FIRES: [[21, 29, 11], [44.4, 6.6, 5]], LANTERNS: [[-34, 5, 9.6], [-18, 5, 9.6]], SMOKE: [[1, -26, 52], [46, -5, 30]],
      buildHeights: [57, 68, 80, 99], height: () => 111, hoist: siteHoist,
    },
    farm: {
      parts: farmParts, FIRES: [], LANTERNS: [],
      buildHeights: [46, 56, 61, 69], height: tier => tier > 1 ? 79 : 69,
      hoist: siteHoist,
    },
  };
})();
