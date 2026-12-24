// Concord Knight Stables. A gabled hay hall, a long wing of open stalls and a carved porch stand round
// a yard with a riding ring, where a knight tilts at a straw quintain. Small lives are looping parts.
// x = right, y = toward the viewer, z = up.
function createWickStable({ STAND, man, hang, pennant, smith, wattle }) {
  const { C, line, on, ring, thatch, gableTrim, horn, wheel, basket, barrel, bush, lantern } = WickHall.kit;
  const { add, mix, mul, euler, track, bump, clamp } = Swordsman.kit;
  const { sin, cos, PI } = Math, TAU = PI * 2, rand = i => R3.hash3(i, 47, 29);
  const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1], EYE = [1, 0, 0, 0, 1, 0, 0, 0, 1];
  const iron = '#4c4a4e', steel = '#b9c3c9', linen = '#e6d8b4', sand = '#c0a273', leather = '#74421f';
  const beam = (m, a, b, r = .72, c = C.wood) => m.cyl(...a, ...b, r, r, c, 'o');
  const smooth = q => { q = clamp(q, 0, 1); return q * q * (3 - 2 * q); };
  const DONE = 5; // construction models 0 to 4 come first

  const HX = -31, HF = -8, WY = -27, WF = -12, PX = 6.5, PF = -5; // hall middle and front, wing ridge and front, porch
  const STALLS = [-12.4, -4.6, 18.4, 27.6];
  const RX = 8, RY = 23, RR = 19.4; // riding ring

  // ---------- carving
  // Horse-head finial looking along s, with a comb of pegs for a mane
  function finial(m, [x, y, z], s, k = 1) {
    const q = (a, b, c = 0) => [x + s * a * k, y + c * k, z + b * k];
    line(m, [q(-.6, -2), q(-1, 2.5), q(-.2, 6), q(1.6, 9)], 2.3 * k, 1.5 * k, C.pale, 'n');
    m.limb(...q(1.8, 9.1), ...q(6.2, 6.7), 1.6 * k, .95 * k, C.pale, 'n'); m.el(...q(6.6, 6.5), 1.05 * k, .95 * k, 1 * k, C.wood, 'n');
    for (const c of [-.75, .75]) m.cyl(...q(1.2, 10, c), ...q(.7, 12.4, c * 1.3), .6 * k, .1, C.wood, 'n');
    m.el(...q(2.9, 9.2, 1.35), .42 * k, .35 * k, .42 * k, C.dark);
    for (let i = 0; i < 6; i++) { const a = [-3, -2.9, -2.6, -2.1, -1.2, -.1][i], b = .2 + i * 1.9; m.cyl(...q(a + 1.6, b), ...q(a - .5, b + 1), .62 * k, .3 * k, C.wood2); }
    for (const b of [1, 4]) m.cyl(...q(-2.9, b + .2), ...q(1.4, b - .2), .42 * k, .42 * k, C.rope);
  }
  function antlers(m, x, y, z) {
    m.cyl(x, y, z + 1.6, x, y + 2, z - 2.2, 1.5, .8, C.pale, 'n');
    for (const s of [-1, 1]) {
      line(m, [[x + s * .7, y, z + 2], [x + s * 3.2, y, z + 4], [x + s * 4.6, y, z + 7.4], [x + s * 4, y, z + 11]], .75, .22, C.straw, 'n');
      m.cyl(x + s * 3.2, y, z + 4, x + s * 6, y, z + 5.6, .5, .1, C.straw); m.cyl(x + s * 4.6, y, z + 7.4, x + s * 7, y, z + 10, .45, .1, C.straw); m.cyl(x + s * 2.4, y, z + 3.4, x + s * 1.6, y, z + 7.4, .45, .1, C.straw);
      m.el(x + s * .75, y + 1.5, z + .4, .35, .3, .4, C.dark);
    }
  }
  // The seated wicker horse by the gate, bound round with willow
  function statue(m, x, y) {
    m.box(x, y, 2.3, 4.9, 4, 2.3, C.wood2, 'j'); for (const z of [.5, 4.5]) m.box(x, y, z, 5.3, 4.4, .55, C.wood);
    const s = -1, q = (a, b, c = 0) => [x + s * a, y + c, z0 + b], z0 = 5;
    m.el(...q(-1.4, 3.2), 3.6, 3.2, 3.6, C.wick, 'w'); m.cyl(...q(-.8, 3), ...q(1.3, 10), 3.2, 2.5, C.wick, 'w');
    for (const c of [-1.6, 1.6]) { m.limb(...q(1.4, 8, c), ...q(2.4, .6, c), 1.15, .8, C.wick2, 'n'); m.el(...q(-1.2, 1.6, c * 1.7), 2.5, .9, 1.8, C.wick2, 'n'); }
    line(m, [q(.8, 9.6), q(1.2, 13), q(2.3, 15.8)], 2.3, 1.6, C.wick, 'w'); m.limb(...q(2.4, 16), ...q(6.2, 13.4), 1.65, 1, C.wick, 'n'); m.el(...q(6.5, 13.2), 1.05, 1, 1, C.wick2, 'n');
    for (const c of [-.8, .8]) { m.cyl(...q(1.9, 17, c), ...q(1.5, 19.2, c * 1.3), .6, .1, C.wood); m.el(...q(3.5, 15.9, c * 1.6), .42, .35, .42, C.dark); }
    for (let i = 0; i < 6; i++) m.cyl(...q(-1.1 + i * .42, 9.6 + i * 1.4), ...q(-3 + i * .4, 10.7 + i * 1.5), .6, .28, C.pale);
    for (const [b, r] of [[5, 3.5], [8, 3], [11, 2.45]]) ring(m, q(.2 + (b - 5) * .13, b), X, Y, r, 12, .42, C.rope);
    line(m, [q(-3.8, 2.4), q(-6, 1.8), q(-6.2, .2)], .9, .4, C.pale, 'y');
  }

  // ---------- living horses, about 11 units at the withers
  // legs = [x offset, lift] for fore right, fore left, hind right, hind left. neck = elevation, face = slope of the head
  const COATS = {
    bay: ['#8b4f28', '#6b3a1e', '#2e1d16'], grey: ['#a3a29c', '#7d7c79', '#5a5856'], chestnut: ['#b26a36', '#8d4f27', '#e6cfa0'], cream: ['#d2ab72', '#ab8450', '#f2e4c2'],
  };
  const REST = { bob: 0, pitch: 0, neck: .95, turn: 0, face: .75, ear: 0, tail: 0, stream: 0, legs: [[0, 0], [.5, 0], [0, 0], [-.6, 0]] };
  function headNeck(m, R, at, root, p, c, bridle = true) {
    // Neck and head share a turned plane so the muzzle follows the crest
    const u = [cos(p.turn), sin(p.turn), 0], w = [-sin(p.turn), cos(p.turn), 0], q = (o, a, b, s = 0) => [o[0] + u[0] * a + w[0] * s, o[1] + u[1] * a + w[1] * s, o[2] + b];
    const n = [cos(p.neck), sin(p.neck)], mid = q(root, n[0] * 3.1 - .3, n[1] * 3.1 + .2), poll = q(root, n[0] * 6.1, n[1] * 6.1), f = [cos(p.face), -sin(p.face)], k = [-f[1], f[0]], h = (a, b, s = 0) => q(poll, f[0] * a + k[0] * b, f[1] * a + k[1] * b, s);
    m.limb(...root, ...mid, 2.35, 1.75, c[0], 'n'); m.limb(...mid, ...poll, 1.75, 1.35, c[0], 'n');
    m.el(...h(.8, -.2), 1.55, 1.25, 1.5, c[0], 'n'); m.cyl(...h(.8, -.2), ...h(4.2, -.5), 1.4, .9, c[0], 'n'); m.el(...h(4.4, -.55), 1.05, .95, .95, c[1], 'n');
    if (c[3]) m.limb(...h(1.2, 1.05), ...h(3.6, .35), .5, .36, c[3]);
    for (const s of [-1, 1]) {
      m.cyl(...h(-.1, 1, .7 * s), ...h(-.7 - p.ear * (s > 0 ? 1 : .2), 2.9 - p.ear * .5, 1 * s), .58, .1, c[1]);
      m.el(...h(1.5, .4, 1.15 * s), .35, .3, .35, '#17100e'); m.el(...h(4.9, -.2, .6 * s), .24, .22, .24, '#17100e');
      if (bridle) { m.limb(...h(.2, .9, 1.15 * s), ...h(3.5, -.6, .98 * s), .24, .24, leather); m.el(...h(3.5, -.6, 1.1 * s), .38, .25, .38, C.gold, 'm'); }
    }
    if (bridle) m.cyl(...h(3, -.45), ...h(3.5, -.5), 1.18, 1.12, leather);
    const crest = (t, r) => { const a = t < .5 ? mix(root, mid, t * 2) : mix(mid, poll, t * 2 - 1); return add(a, [-n[1] * u[0] * r, -n[1] * u[1] * r, n[0] * r + .3]); };
    for (let i = 0; i < 7; i++) { const t = i / 6, a = crest(t, 1.9 - .7 * t), sw = .4 * sin(p.stream * 3 + i); m.limb(...a, ...add(a, [-u[0] * (.7 + p.stream * 1.4), 1.2 * w[1] + sw * .3, -1.5 + p.stream * .9]), .72, .3, c[2], 'f'); }
    m.limb(...h(-.2, 1.2), ...h(1.3, 1), .55, .3, c[2], 'f');
    return h(3.5, -.6);
  }
  function horse(m, x, y, dir, pose, coat, tack = {}) {
    const p = { ...REST, ...pose }, c = COATS[coat], R = euler(dir, p.pitch), at = [x, y, p.bob]; m.frame(R, at);
    m.el(0, 0, 8.6, 5.4, 2.55, 2.75, c[0], 'n'); m.el(3.4, 0, 8.8, 2.8, 2.4, 2.85, c[0], 'n'); m.el(-3.8, 0, 9, 2.9, 2.55, 2.75, c[0], 'n');
    for (const [i, [fore, s]] of [[1, 1], [1, -1], [0, 1], [0, -1]].entries()) {
      const [dx, lift] = p.legs[i], bx = fore ? 3.9 : -4.3, foot = [bx + dx, s * 1.35, .7 + lift - p.bob * .8], knee = [bx + dx * .5 + (fore ? .5 + lift * .55 : -.5 - lift * .1), s * 1.45, 4.3 + lift * .45];
      m.limb(bx, s * 1.4, 7.6, ...knee, fore ? 1.35 : 1.65, .85, c[0], 'n'); m.limb(...knee, ...foot, .78, .6, i % 3 ? c[1] : c[0], 'n'); m.cyl(foot[0] - .1, foot[1], foot[2] + .7, foot[0] + .1, foot[1], foot[2] - .65, .72, .95, coat === 'cream' || coat === 'chestnut' ? '#eadfc4' : C.dark);
    }
    const bit = headNeck(m, R, at, [5, 0, 10], p, c, tack.bridle !== false), T = []; // tail
    for (let i = 0; i <= 5; i++) { const g = i / 5; T.push([-6 - (1.7 + 4.6 * p.stream) * Math.pow(g, .7), p.tail * 2.6 * g * g, 10.2 - (6.8 - 4.2 * p.stream) * g * g + .8 * sin(g * 3)]); }
    line(m, T, 1, .35, c[2], 'f'); line(m, T.map((q, i) => add(q, [.2, i % 2 ? .4 : -.4, -.3 * i / 5])), .8, .2, c[2], 'f');
    if (tack.cloth) { // saddle cloth, girth and high-backed saddle
      m.el(-.2, 0, 8.9, 3.4, 2.8, 2.85, tack.cloth); for (const s of [-1, 1]) for (let i = -1; i <= 1; i++) m.el(i * 2 - .2, s * 2.55, 7.4, .5, .4, .7, C.gold, 'm');
      m.el(0, 0, 11.5, 2.2, 1.6, .75, leather); m.el(-2, 0, 12.2, .55, 1.5, 1.2, leather); m.el(1.9, 0, 12, .5, 1, .95, leather);
      m.cyl(1.6, 0, 8.7, 2.2, 0, 8.7, 2.95, 2.95, leather);
    }
    if (tack.bard) { m.el(-4, 0, 9.3, 3, 2.75, 2.75, 'T'); m.el(4, 0, 9, 2.7, 2.6, 2.9, 'T'); for (const s of [-1, 1]) for (const a of [-5.6, -3.8, 3.2, 4.8]) m.cyl(a, s * 2.35, 8, a, s * 2.5, 5.9, .85, .1, C.gold, 'm'); m.el(6.5, 0, 9.6, .8, 1.7, 1.7, C.gold, 'm'); }
    m.frame(); return { R, at, bit, W: q => add(at, mul(R, q)) };
  }

  // ---------- buildings, by construction stage
  function footings(m) {
    m.box(HX, -27, 1.5, 14.6, 19.4, 1.5, C.stone2, 'x'); m.box(8, WY, 1.3, 26, 15.4, 1.3, C.stone2, 'x'); m.box(PX, -9, 1.1, 7.4, 5, 1.1, C.stone, 'x'); m.box(40.6, -22, .7, 7, 9.6, .7, C.stone2, 'x');
  }
  function rafters(m, cx, cy, half, wide, z, h, alongY, step) {
    const at = (s, l, u) => alongY ? [cx + s, cy + l, u] : [cx + l, cy + s, u];
    for (let l = -half + 1; l <= half; l += step) { for (const s of [-1, 1]) { beam(m, at(s * wide, l, z), at(s * wide * .52, l, z + h * .43), .85, C.pale); beam(m, at(s * wide * .52, l, z + h * .43), at(0, l, z + h), .85, C.pale); } beam(m, at(-wide * .52, l, z + h * .43), at(wide * .52, l, z + h * .43), .6); }
    for (const [s, u, r] of [[0, z + h, 1.1], [wide * .52, z + h * .43, .8], [-wide * .52, z + h * .43, .8], [wide, z, 1], [-wide, z, 1]]) beam(m, at(s, -half, u), at(s, half, u), r);
    for (const s of [-1, 1]) for (const g of [.25, .75]) beam(m, at(s * wide * (1 - .48 * g), -half, z + h * .43 * g + .7), at(s * wide * (1 - .48 * g), half, z + h * .43 * g + .7), .38, C.rope);
  }
  // The lowest thatch course only: the flared slab and its shaggy eave
  function course(m, cx, cy, half, wide, z, h) {
    for (const s of [-1, 1]) {
      const a = [wide * .52, z + h * .43], len = Math.hypot(wide - a[0], a[1] - z), pitch = Math.atan2(a[1] - z, wide - a[0]);
      m.box(cx, cy + s * (a[0] + wide) / 2, (a[1] + z) / 2 + .4, len / 2 + .5, half, 1.6, C.thatch, 'a', pitch, s < 0 ? PI / 2 : -PI / 2);
      for (let i = 0, n = Math.round(half); i <= n; i++) { const l = cx - half + i * half * 2 / n, q = rand(i + 9 * s + 20); m.cyl(l, cy + s * (wide - .6), z + .3, l + q - .5, cy + s * (wide + 1.4 + q), z - 2 - 1.6 * q, 1.35, .3, i % 3 ? C.thatch : C.thatch2, 'a'); m.cyl(l, cy + s * a[0], a[1], l + q - .5, cy + s * (a[0] - 1), a[1] + 2 + 2 * q, 1.1, .3, C.straw, 'y'); }
    }
  }
  function hall(m, stage) {
    if (stage < 1) return; const top = 20;
    for (const s of [-1, 1]) for (const y of [-45, -33, -20, HF]) m.post(HX + s * 13.4, y, 2, top - 1, 1.25, 1.1, C.wood, 'o');
    for (const s of [-1, 1]) m.box(HX + s * 13.4, -27, top, 1.1, 19.4, 1, C.wood, 'o'); for (const y of [-45, HF]) m.box(HX, y, top, 14.4, 1.1, 1, C.wood, 'o');
    const low = stage === 1; for (const s of [-1, 1]) m.box(HX + s * 13, -27, low ? 3.6 : 4.4, 1.1, 18.6, low ? 2 : 3, C.stone, 'x'); m.box(HX, HF - .6, low ? 3.6 : 4.4, 13, 1, low ? 2 : 3, C.stone, 'x'); m.box(HX, -45, 5, 13, 1, 4, C.stone2, 'x');
    if (low) { for (const s of [-1, 1]) beam(m, [HX + s * 12.5, HF, 11], [HX + s * 6, HF, top], .8, C.pale); return; }
    m.box(HX, -27, 13, 13, 18.4, 6.4, C.wick, 'w'); for (const s of [-1, 1]) { beam(m, [HX + s * 13, HF + .3, 8], [HX + s * 5, HF + .3, 19.4], .8); m.post(HX + s * 5, HF, 4, 16, .9, .9, C.wood); }
    if (stage === 2) { rafters(m, HX, -27, 19, 17, 20, 27, true, 6.2); return; }
    m.gable(HX, -27, 20.4, 14.2, 18.4, 23.6, C.wick2, 'w', true); m.box(HX, HF + .2, 20.6, 14.8, 1.1, 1.1, C.wood, 'o');
    for (const s of [-1, 1]) { beam(m, [HX + s * 13, HF, 21.5], [HX + s * 5.6, HF, 35], .8); beam(m, [HX + s * 4, HF, 21.5], [HX + s * 10, HF, 28], .7); }
    thatch(m, HX, -26.6, 20.4, 17, 20, 27, true, 6);
    if (stage < 4) return;
    gableTrim(m, HX, HF + 2.4, 17, 20, 27, 0);
    // The great sun wheel in the gable, with a small wheel at either hand
    m.cyl(HX, HF - 1, 31, HX, HF + .7, 31, 7.7, 7.7, C.wood2, 'w'); for (const s of [-1, 1]) { ring(m, [HX + s * 10.6, HF + .8, 24.4], X, Z, 2.3, 10, .5, C.rope); for (let i = 0; i < 6; i++) { const a = i * PI / 3; m.cyl(HX + s * 10.6, HF + .8, 24.4, ...on([HX + s * 10.6, HF + .8, 24.4], X, Z, 2.3, a), .32, .32, C.pale); } }
    if (stage === DONE) finial(m, [HX, HF + 2, 47.6], -1, 1.12);
    // Open lean-to across the front, for barrels, bridles and forage
    for (const x of [-44.6, -33, -21.4]) { m.post(x, 3, 0, 11, 1, .9, C.wood, 'o'); m.post(x, 3, 0, 1.8, 1.5, 1.4, C.stone2, 'x'); for (const s of [-1, 1]) if ((x > -44 || s > 0) && (x < -22 || s < 0)) beam(m, [x, 3, 7.4], [x + s * 3.2, 3, 11], .5); }
    m.box(-33, 3, 11.4, 13, .9, .8, C.wood, 'o'); const pitch = Math.atan2(5.4, 12);
    if (stage < DONE) { for (let x = -45; x < -20; x += 4) beam(m, [x, HF, 17], [x, 5, 11.4], .6, C.pale); return; }
    m.box(-33, -2, 14.7, 6.9, 14.2, 1.3, C.thatch, 'a', pitch, -PI / 2); for (let i = 0; i <= 17; i++) { const x = -46.6 + i * 1.6, q = rand(i + 60); m.cyl(x, 4, 12.2, x + q - .5, 5.6 + q, 9.8 - 1.4 * q, 1.25, .3, i % 3 ? C.thatch : C.thatch2, 'a'); }
    for (const x of [-43, -33, -23]) beam(m, [x, HF, 18.4], [x, 4.4, 13], .5, C.pale); beam(m, [-47, -1.5, 16], [-19, -1.5, 16], .5);
    barrel(m, -41, -3, 2.3, 5.6); barrel(m, -36.4, -2.4, 2, 5); for (const x of [-30, -26.6]) { ring(m, [x, -6.4, 6.6], X, Z, 1.7, 8, .35, leather); m.cyl(x, -6.4, 9.4, x, -6.4, 8, .3, .3, iron); }
  }
  function halfDoor(m, x, y = WF + 1.2) {
    m.box(x, y, 3.8, 3.3, .5, 2.9, C.wood2, 'p'); m.box(x, y + .5, 6.5, 3.5, .45, .55, C.pale, 'o'); m.box(x, y + .5, 1.3, 3.5, .45, .5, C.pale, 'o');
    beam(m, [x - 2.9, y + .7, 1.6], [x + 2.9, y + .7, 6.2], .42, C.pale); beam(m, [x + 2.9, y + .7, 1.6], [x - 2.9, y + .7, 6.2], .42, C.pale);
  }
  function wing(m, stage) {
    if (stage < 1) return; const posts = [-16.6, -8.5, -.8, 13.8, 23, 32.6], top = 21;
    for (const x of posts) for (const y of [WF, -41]) { m.post(x, y, 2, top - 2, 1.05, .95, C.wood, 'o'); if (y === WF) m.post(x, y + .2, 0, 3.4, 1.7, 1.45, C.stone2, 'x'); }
    for (const y of [WF, -41]) m.box(8, y, top, 25.6, 1, 1, C.wood, 'o');
    if (stage === 1) { m.box(8, -41, 5, 25, 1, 3.6, C.stone, 'x'); m.box(33, WY, 4.6, 1, 14, 3, C.stone, 'x'); for (const x of posts.slice(1)) m.box(x, -26.5, top, .7, 14.6, .7, C.pale); return; }
    m.box(8, -40.4, 12, 25, .8, 9, C.wick, 'w'); m.box(33, WY, 12, .8, 14, 9, C.wick, 'w');
    for (const x of posts) m.box(x, -19, 8, .5, 6.6, 7, C.wood2, 'l'); // stall partitions
    m.box(8, -25.6, 11, 24.6, .6, 9.6, '#3a281c', 'p');
    for (const x of STALLS) { for (const s of [-1, 1]) beam(m, [x + s * 3.6, WF, 15.6], [x + s * 1.2, WF, 20.2], .6); m.el(x, -17, .9, 3, 4, 1.2, C.straw, 'y'); if (stage > 3) halfDoor(m, x); }
    if (stage === 2) { rafters(m, 8.4, WY, 26, 17.6, 21, 20, false, 6.4); return; }
    if (stage === 3) { rafters(m, 8.4, WY, 26, 17.6, 21, 20, false, 6.4); course(m, 8.4, WY, 26.4, 17.6, 21, 20); return; }
    m.gable(8, WY, 21, 25, 14, 18, C.wick2, 'w'); thatch(m, 8.6, WY, 27, 17.6, 21, 20, false, 5.6);
    // Eyebrow window in the thatch
    m.cyl(24, -23, 30, 24, -10.8, 25.8, 4, 5.3, C.thatch, 'a'); for (const s of [-1, 1]) m.limb(24 + s * 5, -19, 28, 24 + s * 6.6, -11.4, 24.4, 2, 1.7, C.thatch, 'a'); for (let i = 0; i <= 12; i++) { const a = PI * i / 12, q = rand(i + 130); m.cyl(24 + 5 * cos(a), -11.4, 25.8 + 5 * sin(a), 24 + 5.2 * cos(a), -9.2 - q * .7, 25 + 4.7 * sin(a) - q, 1.1, .3, i % 3 ? C.thatch : C.thatch2, 'a'); } m.cyl(24, -11, 26.4, 24, -10.1, 26.4, 3.7, 3.7, C.wood); m.cyl(24, -10.4, 26.4, 24, -9.8, 26.4, 3, 3, stage === DONE ? '#6b4420' : C.dark); for (const a of [.2, .5, .8]) m.cyl(24, -9.6, 25.4, 24 + 3.3 * cos(a * PI), -9.6, 26.4 + 3.3 * sin(a * PI), .32, .32, C.pale); m.box(24, -9.5, 25.2, 4, .5, .5, C.wood);
    if (stage < DONE) return;
    // Slatted hay vent astride the ridge, and curling horns with a horse head at the far end
    m.box(-5, WY, 41, 7.4, 4.6, 4.4, C.dark); for (const z of [38.6, 40.8, 43]) m.box(-5, WY + 5, z, 7.4, .4, .55, C.pale); for (const s of [-1, 0, 1]) m.box(-5 + s * 7.2, WY + 5, 41, .7, .8, 4.6, C.wood); thatch(m, -5, WY, 9.4, 7.8, 45, 8, false, 4.4);
    finial(m, [34.4, WY, 41.8], 1, 1.05);
    m.limb(10, -13.6, 21.8, 12.6, -19, 30, .3, .3, C.rope); // net-mending line on the slope
  }
  function porch(m, stage) {
    if (stage < 2) return; const z = 18.6;
    for (const s of [-1, 1]) { m.post(PX + s * 6, PF, 0, z, 1.15, 1, C.wood, 'o'); m.post(PX + s * 6, PF, 0, 3.2, 1.8, 1.5, C.stone2, 'x'); m.box(PX + s * 6, -9, z, .9, 5, .8, C.wood, 'o'); }
    m.box(PX, PF, z, 7, .9, .9, C.wood, 'o');
    if (stage < 4) { for (const y of [PF, -10]) for (const s of [-1, 1]) beam(m, [PX + s * 8, y, z], [PX, y, z + 15], .75, C.pale); beam(m, [PX, PF, z + 15], [PX, -14, z + 15], .8); return; }
    for (const s of [-1, 1]) m.box(PX + s * 5.2, -8.4, 10, .7, 3, 8.4, C.wick, 'w'); m.box(PX, -11.4, 9, 5, .4, 9, C.dark);
    for (const s of [-1, 1]) m.box(PX + s * 4.2, PF + .2, 7, .8, .7, 6.8, C.wood2, 'p'); { const P = []; for (let i = 0; i <= 8; i++) { const a = PI * i / 8; P.push([PX + 4.3 * cos(a), PF + .5, 12.6 + 4.3 * sin(a)]); } line(m, P, .95, .95, C.pale, 'n'); }
    for (const [x, y, r] of [[PX - 1.4, -9.4, 2.2], [PX + 2, -10, 2]]) m.cyl(x, y - 1, r, x, y + 1.6, r, r, r, C.straw, 'y'); // bales inside the door
    m.gable(PX, -10, z + .4, 6.8, 4.6, 12.8, C.wick2, 'w', true); for (const s of [-1, 1]) beam(m, [PX + s * 6, PF - .2, z + 1], [PX + s * .6, PF - .2, z + 9], .55); beam(m, [PX, PF - .2, z], [PX, PF - .2, z + 12], .6);
    thatch(m, PX, -10.6, 7.4, 9.2, z, 15, true, 4); gableTrim(m, PX, PF + 1.8, 9.2, z, 15, 0);
    if (stage === DONE) { antlers(m, PX, PF + 2, z + 16.6); lantern(m, PX - 5.4, PF + 2, 10); lantern(m, PX + 5.4, PF + 2, 10); }
  }
  function tackShed(m, stage) {
    if (stage < 2) return;
    for (const y of [-30, -13]) { m.post(46, y, 0, 13, 1, .9, C.wood, 'o'); m.post(46, y, 0, 2, 1.5, 1.4, C.stone2, 'x'); beam(m, [34, y, 17.6], [47, y, 12.6], .8); beam(m, [46, y, 8], [42.6, y, 13.4], .5); }
    m.box(40, -30, 7, 6, .5, 6, C.wick, 'w'); if (stage < 4) return;
    const p = -Math.atan2(5, 13); m.box(40.6, -21.5, 16, 7.5, 10.2, 1.3, C.thatch, 'a', p); for (let i = 0; i <= 12; i++) { const y = -31.5 + i * 1.65, q = rand(i + 80); m.cyl(47.4, y, 13.6, 49 + q, y, 11 - 1.4 * q, 1.2, .3, i % 3 ? C.thatch : C.thatch2, 'a'); } for (let i = 0; i <= 8; i++) { const x = 34 + i * 1.65, q = rand(i + 95); m.cyl(x, -12, 18.8 - (x - 34) * .385, x + .2, -10.4 - q * .6, 15.6 - (x - 34) * .385 - q, 1.1, .3, i % 3 ? C.thatch : C.thatch2, 'a'); }
    if (stage < DONE) return;
    // Saddle on its horse and a rail of harness
    beam(m, [36.6, -14, 5], [41.6, -14, 5], .9, C.pale); for (const x of [37, 41.2]) for (const s of [-1, 1]) beam(m, [x, -14, 5], [x, -14 + s * 2.4, 0], .5); m.el(39.2, -14, 6, 2.6, 1.9, 1.2, leather); m.el(37.2, -14, 7, .6, 1.6, 1.3, leather); m.box(39.2, -12.2, 4.4, 1.7, .3, 1.9, 'T');
  }

  // ---------- yard
  const OUT = [ // wattle runs: back left, left, front, right
    [[-48, -8], [-50.4, 8], [-50, 28], [-44, 43], [-40, 46]], [[-20, 47], [-8, 49.4], [8, 50.4], [22, 49.4], [31, 46.6]], [[44, 42], [49.6, 28], [50.6, 12], [49, -6]],
  ];
  const post = i => { const a = (i + .5) / 22 * TAU; return [RX + RR * cos(a), RY + RR * sin(a)]; };
  function paddock(m, part, rails = 3) { // part: 1 near half, -1 far half, 0 all
    for (let i = 0; i < 22; i++) {
      const p = post(i), q = post(i + 1), near = (p[1] + q[1]) / 2 > RY; if (part && (part > 0) !== near) continue;
      m.post(...p, 0, 7.6, .85, .75, C.wood); m.el(...p, 7.7, .8, .8, .5, C.pale); if (part > 0 && post(i + 1)[1] <= RY + 3) m.post(...q, 0, 7.6, .85, .75, C.wood);
      if (i === 15) { m.box((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, 3.8, 2.6, .5, 2.9, C.wood2, 'p', 0, Math.atan2(q[1] - p[1], q[0] - p[0])); continue; }
      for (let k = 0; k < rails; k++) beam(m, [...p, 2 + k * 2.1], [...q, 2 + k * 2.1], .46, k % 2 ? C.wood : C.pale);
    }
  }
  function gate(m, stage) {
    for (const x of [-38, -22]) { m.post(x, 46.6, 0, 15.5, 1.5, 1.3, C.wood, 'o'); m.post(x, 46.6, 12, 1.6, 1.8, 1.8, C.rope, 't'); m.post(x, 46.6, 15.4, 1, 1.6, 1, C.pale); }
    beam(m, [-40.4, 46.6, 13.6], [-19.6, 46.6, 13.6], 1.15); if (stage < DONE) return;
    // Leaves standing open into the yard
    for (const [x, s] of [[-37, 1], [-23, -1]]) { const yaw = -s * 1.2, e = [x + 6 * cos(yaw) * s, 46 - 6 * sin(1.2)], c = mix([x, 46, 0], [...e, 0], .5); m.box(c[0], c[1], 4.6, 3.1, .5, 3.4, C.wood2, 'p', 0, yaw); for (const z of [1.8, 7.4]) beam(m, [x, 46.5, z], [e[0], e[1] + .5, z], .5, C.pale); }
  }
  function bale(m, x, y, z, a = 0, k = 1) { m.box(x, y, z + 1.6 * k, 2.9 * k, 1.8 * k, 1.6 * k, C.straw, 'y', 0, a); for (const s of [-1, 1]) m.box(x + s * 1.3 * k * cos(a), y + s * 1.3 * k * sin(a), z + 1.65 * k, .22, 1.95 * k, 1.68 * k, C.wood2, '', 0, a); }
  function yard(m, stage) {
    m.el(0, 16, -.54, 52, 36, 1.3, '#a98d63', 'n'); m.el(38, 2, -.5, 13, 18, 1.2, '#a98d63', 'n'); m.el(-38, 6, -.5, 12, 16, 1.2, '#a98d63', 'n'); m.box(-30, 42, .1, 7, 9, .5, '#a49a83', 'x'); m.box(PX, 0, .1, 7, 4.5, .55, '#a49a83', 'x');
    if (stage < 3) return;
    m.post(RX, RY, 0, .82, RR, RR, sand, 'n');
    if (stage === 3) { for (let i = 0; i < 22; i += 2) m.post(...post(i), 0, 7.6, .85, .75, C.wood); wattle(m, OUT[0]); return; }
    for (const w of stage === 4 ? [OUT[0], OUT[2]] : OUT) wattle(m, w); paddock(m, 0, stage === 4 ? 1 : 3); gate(m, stage);
    if (stage < DONE) return;
    statue(m, -13.6, 45);
    // Forge, water and tools of the farrier's corner
    m.box(43, -6, 3.4, 3.6, 2.8, 3.4, C.stone2, 'x'); m.box(43, -6, 7.2, 4, 3.2, .6, C.stone, 'x'); m.box(43, -3.1, 3.6, 1.9, .3, 1.9, C.dark); m.el(43, -5.8, 7.9, 2.6, 1.9, .7, '#ff7a26', 'g'); for (const s of [-1, 1]) m.box(43 + s * 3.3, -6.4, 9.2, .7, 2.4, 1.5, C.stone2, 'b'); m.box(43, -8.6, 10, 3.9, .6, 2.4, C.stone2, 'b');
    m.post(36, 8, 0, 3, 2.4, 2.2, C.wood, 'p'); m.box(36, 8, 3.8, 1.4, 1.1, 1, iron, 'm'); m.box(36, 8, 5.3, 3, 1.5, .8, '#6d777d', 'm'); m.cyl(33.4, 8, 5.3, 31, 8, 5.6, 1.1, .3, '#6d777d', 'm');
    m.post(46, 16, 0, 5, 2.4, 2.9, C.wick, 'w'); m.post(46, 16, 4.6, .5, 2.6, 2.6, '#66939a', 'm'); ring(m, [46, 16, 5], X, Y, 2.9, 12, .4, C.rope);
    // Hay, bales and feed baskets
    m.el(-41.4, 15, 1.5, 6, 5.4, 5.4, C.straw, 'y'); m.el(-39.4, 18.5, .8, 4.8, 3.6, 3, C.straw, 'y'); for (let i = 0; i < 54; i++) { const a = i * 2.4, u = (i + .5) / 54, e = u * 1.35, q = k => [-41.4 + (6.1 + k * .5) * cos(a) * sin(e), 15 + (5.5 + k * .5) * sin(a) * sin(e), 1.5 + (5.5 + k * .3) * cos(e) - k * 1.7]; m.cyl(...q(0), ...q(1), .7, .16, i % 3 ? C.straw : C.thatch, 'y'); } for (let i = 0; i < 16; i++) { const a = i * 2.4, r = 5 + 3 * rand(i); m.limb(-41 + r * cos(a), 16 + r * .8 * sin(a), .7, -41 + (r + 2) * cos(a + .3), 16 + (r + 2) * .8 * sin(a + .3), .7, .28, .2, C.straw); }
    bale(m, -20, 7, 0); bale(m, -15.6, 11, 0, .3); bale(m, -19.4, 11.2, 0, .1); bale(m, -18.4, 9, 3.2, .15);
    for (const [x, y, r] of [[-4.8, -7, 2.3], [15.6, -6.4, 2.2], [20.6, -4.2, 3.2]]) { basket(m, x, y, r, r * 1.6); m.el(x, y, r * 1.6, r * .95, r * .95, r * .55, C.straw, 'y'); }
    m.box(-26, 36, 0, .1, .1, .1, C.dirt); m.cyl(-1.6, -5.4, 0, -.6, -6.8, 8, .35, .35, C.wood); m.cyl(-1.7, -5.3, 0, -1.4, -5.7, 2.6, 1.4, .5, C.straw, 'y'); // broom
    for (let i = 0; i < 26; i++) { const x = -16 + 48 * rand(i), y = -9 + 9 * rand(i + 40), a = i * 1.7; m.limb(x, y, .8, x + 1.8 * cos(a), y + 1.2 * sin(a), .8, .24, .2, C.straw); }
    basket(m, 31.6, 31.6, 2.4, 2.6); m.el(31.6, 31.6, 3.2, 2.2, 2.2, 1.1, C.straw, 'y');
    // Straw watchman, banner poles and gorse
    m.post(-49.4, 33, 0, 19, .6, .5, C.wood2); m.post(-49.4, 33, 13, 4, 1.9, .9, C.straw, 'y'); beam(m, [-52.4, 33, 16], [-46.4, 33, 16.4], .55, C.straw); m.el(-49.4, 33, 18.6, 1.2, 1.2, 1.3, C.straw, 'y'); m.post(-49.4, 33, 19, .4, 2.4, 2.2, C.pale); m.post(-49.4, 33, 19.3, 1.4, 1.2, .8, C.pale);
    for (const [x, y, z] of [[-47, 2, 25], [51.5, 1, 25]]) { m.post(x, y, 0, z, .75, .6, C.wood2); m.el(x, y, z + .5, .8, .8, 1.2, C.gold, 'm'); } m.post(47.6, -11, 0, 33, .6, .45, C.wood2); m.el(47.6, -11, 33.4, .7, .7, 1.3, steel, 'm');
    bush(m, -49, 48, 3.8); bush(m, 38, 48, 3.4); bush(m, 52, 38, 3);
  }

  // ---------- the building site
  const SCZ = [0, 13, 24, 31, 22];
  function site(m, stage) {
    // Stakes and cord mark the ring; stock dwindles as the work goes up
    if (stage < 2) for (let i = 0; i < 10; i++) { const at = k => [RX + RR * cos(k * TAU / 10), RY + RR * sin(k * TAU / 10)]; m.post(...at(i), 0, 5, .6, .5, C.pale); m.post(...at(i), 4, 1, .72, .7, 'T'); beam(m, [...at(i), 3.6], [...at(i + 1), 3.6], .2, C.rope); }
    for (let i = 0; i < 4 - stage; i++) for (let j = 0; j < 4; j++) m.box(-32 + rand(i + j), 14 + j * 2.6, 1.4 + i * 1.9, 11 - j * .6, 1.2, .9, (i + j) % 2 ? C.pale : C.wood, 'o');
    if (stage < 2) for (let i = 0; i < 16 - stage * 6; i++) { const a = i * 2.4, r = Math.sqrt(i) * 1.7; m.el(38 + r * cos(a), 26 + r * sin(a), 1.5, 2.2, 1.9, 1.6, i % 2 ? C.stone : C.stone2, 'n'); }
    if (stage && stage < 4) for (let i = 0; i < 3 * (4 - stage); i++) { const k = i % 3, l = i / 3 | 0; m.cyl(-37 + l * .6, 30 + k * 4.2, 2.2 + l * 3.4, -28 + l * .6, 30 + k * 4.2, 2.2 + l * 3.4, 2.3, 1.8, C.straw, 'y'); m.cyl(-33, 30 + k * 4.2, 2.2 + l * 3.4, -32.2, 30 + k * 4.2, 2.2 + l * 3.4, 2.4, 2.3, C.wood2); }
    // Carpenter's trestle with a hewn beam
    if (stage < 4) { for (const x of [2, 14]) for (const s of [-1, 1]) beam(m, [x, 26 + s * 2.6, 0], [x, 26 - s, 6], .7); m.box(8, 26, 6.6, 10, 1.3, 1, C.pale, 'o'); for (let i = 0; i < 9; i++) m.box(2 + 13 * rand(i), 27 + 5 * rand(i + 20), .8, 1, .3, .15, C.straw, '', 0, i); }
    if (!stage) { for (let i = 0; i < 6; i++) m.box(HX - 12 + i * 4.8, HF + 2.6 + (i % 2), 1.1, 1.9, 1.1, 1.1, C.stone, 'n'); return; }
    // Lashed scaffold with ladder, rail and the hoisting mast
    const z = SCZ[stage], xs = [-15, -3, 9, 21, 33];
    for (const x of xs) { for (const y of [-2.6, 3]) { m.post(x, y, 0, z + 4.6, .85, .7, C.wood); m.post(x, y, z - 1.4, 1.6, 1.12, 1.05, C.rope, 't'); } if (x < 33) beam(m, [x, 3, 1], [x + 12, 3, z - 1], .58, C.pale); }
    for (const y of [-2, .2, 2.4]) m.box(9, y, z, 25.6, 1.05, .6, y ? C.pale : C.wood, 'o'); beam(m, [-15, 3, z + 3.8], [33, 3, z + 3.8], .5);
    for (const x of [-12, -7.4]) beam(m, [x, 11, 0], [x, 3.4, z + 3], .6, C.pale); for (let i = 2; i < z + 2; i += 2.8) { const y = 11 - 7.6 * i / (z + 3); beam(m, [-12, y, i], [-7.4, y, i], .42); }
    m.post(33, 3, z, 13, 1.1, .9, C.wood, 'o'); beam(m, [31, 3, z + 12], [42.6, 3, z + 12], .95); beam(m, [33, 3, z + 5], [39, 3, z + 11.4], .6, C.pale); m.post(33, 3, z + 11, 2, 1.4, 1.4, C.rope, 't');
    m.cyl(41, 2, z + 10.6, 41, 4, z + 10.6, 1.5, 1.5, C.wood2); m.el(41, 4.1, z + 10.6, .55, .4, .55, C.gold, 'm'); m.box(33, 4.2, z + 8, 1.7, .3, 2.4, 'T');
    for (const s of [-1, 1]) beam(m, [33, 8 + s * 2, 0], [33, 8 + s * .6, 6], .8, C.wood2);
  }
  // Load, rope and windlass follow construction progress, so they rest when the builders leave
  function hoist(m, stage, f) {
    const top = SCZ[stage] + 10.6, h = 3 + (top - 11 - (stage === 4 ? 4 : 0)) * smooth(f * 1.1), a = f * TAU * 3;
    m.cyl(41, 3, h + 4, 41, 3, top, .32, .32, C.rope); beam(m, [40, 3.4, top], [33.6, 8, 6], .26, C.rope);
    m.cyl(30.6, 8, 6, 35.4, 8, 6, 1.5, 1.5, C.rope, 't'); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const b = a + i * PI / 2; beam(m, [33 + s * 3, 8, 6], [33 + s * 3, 8 + 3.6 * cos(b), 6 + 3.6 * sin(b)], .4, C.pale); }
    if (stage === 4) { finial(m, [40, 3, h - 4], 1, .9); return; }
    for (const s of [-1, 1]) m.cyl(41, 3, h + 4, 41 + s * 3, 3, h + .8, .3, .3, C.rope);
    const straw = stage === 3; for (const [y, z] of straw ? [[3, 0]] : [[2, 0], [4.2, 0], [3.1, 1.8]]) m.cyl(35.6, y, h + z, 46.4, y, h + z, straw ? 2.4 : 1.1, straw ? 1.9 : 1.1, straw ? C.straw : C.pale, straw ? 'y' : 'o');
    for (const s of [-1, 1]) m.cyl(41 + s * 3 - .35, 3, h + .4, 41 + s * 3 + .35, 3, h + .4, 2.5, 2.5, C.wood2);
  }

  // ---------- life in the yard
  // One lap of the ring: the lance comes down, takes the quintain's shield and swings up again
  const LAP = 72, STRIDES = 6, ORBIT = 12.7, HIT = .3, START = -PI / 2 - .35 - TAU * HIT;
  const lance = track({ h: [1.4, 2.7, 15], w: [.18, .1, .98] }, [[0, {}], [.1, {}], [.22, { h: [.8, 2.9, 13.2], w: [.86, .5, -.05] }], [HIT, { h: [1.4, 2.9, 13], w: [.8, .6, -.08] }], [HIT + .05, { h: [-.6, 3.2, 13.4], w: [.72, .69, .02] }], [.5, { h: [1, 2.9, 14.6], w: [.5, .3, .8] }], [.62, {}], [1, {}]]);
  const REACH = 11.5;
  function ride(f) {
    const a = START + TAU * f, dir = a + PI / 2, ph = f * STRIDES, legs = [.5, .28, .28, 0].map((o, i) => { const u = (ph - o + 9) % 1, k = 2.6; return u < .4 ? [k - 2 * k * u / .4, 0] : [-k + 2 * k * smooth((u - .4) / .6), 2.5 * sin(PI * (u - .4) / .6)]; });
    return { a, dir, x: RX + ORBIT * cos(a), y: RY + ORBIT * sin(a), ph, legs, bob: .55 + .55 * sin(TAU * (ph - .55)), pitch: .075 * sin(TAU * (ph - .1)) };
  }
  const aim = (r, q) => { const n = Math.hypot(...q.w); return q.w.map(v => v / n); };
  const shieldAt = (() => { const r = ride(HIT), q = lance(HIT), w = aim(r, q), t = add([r.x, r.y, 0], mul(euler(r.dir), add(q.h, w, REACH))); return { a: Math.atan2(t[1] - RY, t[0] - RX), r: Math.hypot(t[0] - RX, t[1] - RY), z: t[2] }; })();
  function joust(m, t, f) {
    // Straw quintain: struck, it whirls ahead of the rider and settles before the next pass
    const q = clamp((f - HIT) / .52, 0, 1), spin = TAU * (1 - Math.pow(1 - q, 2.8)), sa = shieldAt.a + spin, hit = bump(f, HIT - .005, HIT + .07), L = shieldAt.r, c = cos(sa), s = sin(sa), tip = .5 * bump(q, 0, .4), z = shieldAt.z;
    m.post(RX, RY, 0, z, .8, .7, C.wood2); for (const k of [0, 1]) m.box(RX, RY, .8, k ? 3 : .7, k ? .7 : 3, .6, C.wood2);
    m.post(RX, RY, z - 6.4, 2.6, 2.7, 1.6, C.straw, 'y'); m.limb(RX, RY, z - 3.6, RX + tip * c, RY + tip * s, z, 1.7, 2, C.straw, 'y'); m.post(RX, RY, z - 4.2, .8, 2, 2, 'T'); m.el(RX + tip * c, RY + tip * s, z + 3.4, 1.55, 1.55, 1.75, C.straw, 'y'); m.post(RX + tip * c, RY + tip * s, z + 4, 1.9, 1.7, .3, C.pale, 'w');
    m.limb(RX - 6 * c, RY - 6 * s, z, RX + (L - 1) * c, RY + (L - 1) * s, z, .75, .6, C.straw, 'y'); const n = [-s, c, 0], e = [RX + (L - .4) * c, RY + (L - .4) * s, z];
    m.cyl(...add(e, n, -.45), ...add(e, n, .25), 2.3, 2.3, C.gold, 'm'); m.cyl(...add(e, n, -.6), ...add(e, n, .4), 1.9, 1.9, 'T'); m.el(...add(e, n, -.6), .7, .7, .7, C.gold, 'm');
    const out = 2.6 * bump(q, 0, .7); m.cyl(RX - 6 * c, RY - 6 * s, z, RX - (6 + out) * c, RY - (6 + out) * s, z - 3.6 + out * .5, .25, .25, C.rope); m.el(RX - (6 + out) * c, RY - (6 + out) * s, z - 4.6 + out * .5, 1.1, 1.1, 1.4, C.wick2, 'n');
    if (hit > 0) for (let i = 0; i < 9; i++) { const g = clamp((f - HIT) / .07, 0, 1), b = i * 2.4, r = 1 + 6 * g * rand(i + 3), k = .85 * hit; m.el(e[0] + r * cos(b), e[1] + r * sin(b) * .8, z + 1 + 4 * g * rand(i) - 3 * g * g, k * 1.4, k * .6, k, i % 3 ? C.straw : '#fff0c0', i % 3 ? '' : 'g'); }
    // Horse and rider
    const r = ride(f), near = smooth((f - .1) / .12) * (1 - smooth((f - .38) / .16)), H = horse(m, r.x, r.y, r.dir, { bob: r.bob, pitch: r.pitch, legs: r.legs, neck: .72 + .12 * sin(TAU * (r.ph - .2)), face: .62 - .1 * sin(TAU * (r.ph - .2)), turn: .16, ear: near, stream: .85 + .12 * sin(TAU * r.ph), tail: .25 * sin(TAU * r.ph) }, 'bay', { cloth: 'T', bard: true });
    const l = lance(f), rise = .5 * sin(TAU * (r.ph - .75)), lean = .9 * near, S = [lean + .3, 0, 17.6 + rise], up = [0, 0, rise * .4]; m.frame(H.R, H.at);
    for (const y of [-1, 1]) { m.limb(.2, y * 1.6, 12.6 + rise, 2.1, y * 3, 9.6, 1.15, .95, steel, 'm'); m.limb(2.1, y * 3, 9.6, .7, y * 3.1, 6.2, .9, .7, '#8d989f', 'm'); m.el(1.3, y * 3.1, 5.6, 1.2, .65, .6, iron, 'm'); m.cyl(.9, y * 3, 5, .4, y * 2.7, 10, .2, .2, leather); }
    m.cyl(0, 0, 12.2 + rise, lean * .4, 0, 14 + rise, 1.9, 1.5, 'T'); m.limb(lean * .3, 0, 14 + rise, ...S, 1.65, 1.95, steel, 'm'); m.el(S[0] + .7, 0, S[2] - 1.4, 1.5, 1.5, 1.8, '#d2dade', 'm'); m.el(S[0] + 1.6, 0, S[2] - 1, .7, .8, .9, C.gold, 'm');
    for (const y of [-1, 1]) m.el(S[0], y * 2.2, S[2], 1.25, 1.1, 1.1, C.gold, 'm');
    const cape = []; for (let i = 0; i <= 5; i++) { const g = i / 5; cape.push([S[0] - 1.4 - 5.4 * g, .5 * g * sin(TAU * r.ph - g * 4), S[2] - 1 - 3.6 * g * g + .9 * g * sin(TAU * r.ph - g * 3.4)]); } for (const y of [-1.2, 0, 1.2]) line(m, cape.map((v, i) => add(v, [0, y * (1 + i * .12), 0])), .75, .6, y ? 'T' : 'D');
    const hd = [S[0] + .6 + lean * .3, 0, S[2] + 2.9]; m.el(...hd, 1.5, 1.4, 1.75, steel, 'm'); m.box(hd[0] + 1.25, 0, hd[2] + .1, .35, 1.05, .22, C.dark); m.cyl(hd[0], 0, hd[2] - 1.6, hd[0], 0, hd[2] - 1, 1.5, 1.4, C.gold, 'm');
    line(m, [[hd[0], 0, hd[2] + 1.5], [hd[0] - .8, 0, hd[2] + 3], [hd[0] - 2.6, .3 * sin(TAU * r.ph), hd[2] + 2.8], [hd[0] - 4, .7 * sin(TAU * r.ph - 1), hd[2] + 1.6 + .5 * sin(TAU * r.ph)]], .85, .3, C.red, 'f');
    const arm = (h, y) => { const a0 = [S[0], y * 2.3, S[2] - .2], el = add(mix(a0, h, .5), [-1.1, y * .7, -.9]); m.limb(...a0, ...el, .95, .8, steel, 'm'); m.limb(...el, ...h, .8, .65, steel, 'm'); m.el(...h, .85, .85, .85, leather); };
    const h = add(l.h, up), w = aim(r, l), rein = [3.6, -.9, 13.4 + rise * .3]; arm(h, 1); arm(rein, -1); m.limb(...rein, ...H.bit, .2, .2, leather);
    m.cyl(...add(h, w, -5), ...add(h, w, REACH - 1.6), .5, .38, C.pale); m.cyl(...add(h, w, .8), ...add(h, w, 2), 1.5, .5, C.gold, 'm'); m.cyl(...add(h, w, REACH - 1.8), ...add(h, w, REACH), .62, .08, steel, 'm');
    for (let i = 0; i < 4; i++) { const g = i / 3, b = add(h, w, REACH - 2.6 - i * .9); m.limb(...b, ...add(b, [-2.6 * (1 - g * .5), .8 * sin(TAU * r.ph * 2 - i), -.5]), .4, .16, i % 2 ? C.gold : 'T'); }
    m.frame();
  }
  // Dust hangs where the hooves struck. It is soft, so it is painted straight on the canvas, on the joust's clock.
  let puff;
  function effects(c, x, y, time) {
    if (!puff) { puff = document.createElement('canvas'); puff.width = puff.height = 48; const g = puff.getContext('2d'), q = g.createRadialGradient(24, 24, 0, 24, 24, 24); q.addColorStop(0, 'rgba(222,198,150,.8)'); q.addColorStop(.5, 'rgba(210,184,136,.4)'); q.addColorStop(1, 'rgba(210,184,136,0)'); g.fillStyle = q; g.fillRect(0, 0, 48, 48); }
    const beat = time * 18 / LAP * STRIDES * 2, n = Math.floor(beat); c.save();
    for (let i = 0; i < 9; i++) { const age = (i + beat - n) / 9, k = n - i, o = ride(k / (STRIDES * 2)), side = (rand(k & 255) - .5) * 4, r = 2 + 4.4 * age, px = o.x - 4 * cos(o.dir) - side * sin(o.dir), py = o.y - 4 * sin(o.dir) + side * cos(o.dir) - 1 - 4 * age; c.globalAlpha = .62 * Math.min(1, age * 8) * Math.pow(1 - age, 1.4); c.drawImage(puff, x + px - r, y + py - r * .7, r * 2, r * 1.4); }
    c.restore();
  }
  // Rails, wicker horse and wattle that stand between the viewer and the ring
  const nearside = m => { paddock(m, 1); statue(m, -13.6, 45); wattle(m, OUT[1]); };

  // Four horses at their half-doors: they nod, chew, look round and shake their heads
  const LOOKS = [['bay', 0, .95], ['grey', .3, .8], ['chestnut', .55, .7], ['cream', .8, -.9]];
  function stalls(m, t, f) {
    STALLS.forEach((x, i) => {
      const [coat, off, side] = LOOKS[i], q = (f + off) % 1, nod = bump(q, .06, .2) + .7 * bump(q, .2, .32), look = smooth((q - .4) / .1) * (1 - smooth((q - .74) / .12)), shake = bump(q, .84, .98) * sin(q * 14 * TAU), chew = .05 * sin(q * 24 * TAU) * bump(q, .34, .8), c = COATS[coat];
      m.frame(euler(PI / 2 + side * (1 - 1.35 * look) + .28 * shake), [x, WF - 2.2, 0]);
      headNeck(m, null, null, [-.6, 0, 7.2], { neck: .95 - .35 * nod, turn: 0, face: .45 + .35 * nod + chew, ear: bump(q, .5, .56) + bump(q, .6, .66), stream: .1 }, i === 1 || i === 2 ? [...c, '#efe3cd'] : c); m.frame(); halfDoor(m, x);
    });
  }
  // A groom works along the flank while the horse pulls at its hay
  const brush = track({ ...STAND, lean: 1, nod: .3, rh: [3.4, 1.6, 9.6], lh: [3.2, -2.6, 8.6] }, [[0, {}], [.16, { lean: 1.4, rh: [4, 3.6, 7.6], sink: .5, twist: -.2 }], [.25, { rh: [3, 3, 9] }], [.34, { rh: [3.6, .8, 10.6], lean: 1.2, twist: .2 }], [.5, { lean: 1.5, rh: [4, 2.8, 7.4], sink: .6, twist: -.2 }], [.6, { rh: [3, 2, 9.4] }], [.68, { rh: [3.6, 0, 10.4], twist: .3 }], [.84, { lean: 1.5, rh: [4, 2, 7.4], sink: .6 }], [1, {}]]);
  function groom(m, t, f) {
    const eat = bump(f, .55, .98), chew = .05 * sin(f * 14 * TAU), sw = sin(TAU * f * 3) * (.3 + .7 * bump(f, .1, .5)), shift = .5 * bump(f, .2, .5), dir = PI * .9;
    horse(m, 40.6, 25.6, dir, { neck: -.42 + .3 * (1 - eat) * bump(f, 0, .56), face: 1.15 + chew - .2 * bump(f, 0, .56), turn: -.12, ear: bump(f, .3, .36) + bump(f, .7, .76), tail: sw, legs: [[0, 0], [.8, 0], [.2, shift], [-.7, 0]], bob: .12 * sin(TAU * f) }, 'chestnut', { cloth: 'T' });
    const h = man(m, 43.8, 32.6, -PI / 2, brush(f), { tunic: '#6d7a4c', sleeve: linen, head: 'scarf' }); m.box(...add(h.r, [0, -.9, 0]), 1.1, .5, .6, C.wood); m.box(...add(h.r, [0, -1.5, 0]), 1, .3, .5, C.straw);
  }
  // Forking hay from the stack into a feed basket
  const toss = track({ ...STAND, lean: .5, rh: [1.4, 2.2, 7.2], lh: [3.6, .4, 7.8], w: [.86, -.2, -.1], g: 0 }, [[0, {}], [.16, { at: [.8, 0], lean: 1.9, sink: 1.2, nod: .6, rh: [1.8, 2.2, 6.2], lh: [4.4, .6, 4.8], w: [.9, -.1, -.4] }], [.26, { at: [1.2, 0], lean: 2, sink: 1.3, nod: .6, rh: [2.4, 2.2, 6], lh: [5, .6, 4.6], w: [.92, -.1, -.36] }], [.42, { lean: .2, rh: [1, 2.4, 6.6], lh: [3.4, .6, 9.4], w: [.8, 0, .6], g: .2 }], [.58, { lean: .4, twist: .3, rh: [1, 2.4, 7], lh: [3.4, .6, 9.6], w: [.8, 0, .55], g: 1 }], [.68, { lean: 1.2, twist: -.2, rh: [1.4, 2.2, 8.4], lh: [4, .4, 8.4], w: [.93, 0, -.3], g: 1 }], [.8, { lean: .8, rh: [1.4, 2.2, 8], w: [.93, 0, -.2], g: 1 }], [1, {}]]);
  function fork(m, t, f) {
    const p = toss(f), dir = PI + PI * .86 * p.g, x = -29, y = 21, H = man(m, x, y, dir, p, { head: 'straw', tunic: 'T', sleeve: linen, beard: '#6b3f22' }), d = (() => { const q = add(H.l, H.r, -1), n = Math.hypot(...q) || 1; return q.map(v => v / n); })(), end = add(H.l, d, 5.6);
    beam(m, add(H.r, d, -2.6), end, .38, C.pale); const sd = [-sin(dir), cos(dir), 0]; beam(m, add(end, sd, -1.3), add(end, sd, 1.3), .3, iron); for (const k of [-1, 0, 1]) m.cyl(...add(end, sd, k * 1.2), ...add(add(end, sd, k * 1.2), d, 2.8), .28, .1, iron, 'm');
    const load = f > .22 && f < .68, B = [x + 8.6 * cos(PI * 1.86), y + 8.6 * sin(PI * 1.86) + .6]; if (load) { const c = add(end, d, 1.8); m.el(...c, 1.9, 1.8, 1, C.straw, 'y'); for (let i = 0; i < 14; i++) { const a = i * 2.4, k = 1.8 + .7 * rand(i); m.cyl(c[0] - .8 * cos(a), c[1] - .8 * sin(a), c[2] + .8, c[0] + k * cos(a), c[1] + k * sin(a), c[2] - 1.1 + .9 * rand(i + 4), .5, .2, i % 3 ? C.straw : C.thatch); } }
    basket(m, ...B, 3, 4); m.el(...B, 4.1 + .5 * smooth((f - .72) / .06) * (1 - smooth((f - .9) / .1)), 2.6, 2.6, 1.2, C.straw, 'y');
    for (let i = 0; i < 12; i++) { const g = (f - .64 - .05 * rand(i)) / .13; if (g > 0 && g < 1) { const s = 4 * (1 - g) * (rand(i + 5) - .5); m.el(B[0] + s, B[1] + 3 * (1 - g) * (rand(i + 9) - .5), 5 + 5.5 * (1 - g * g), .9, .35, .35, C.straw); } else if (f > .3 && f < .62) { const u = (f * 6 + rand(i)) % 1; if (i < 3) m.el(end[0] + 2 * (rand(i + 3) - .5), end[1] + 1, Math.max(.4, end[2] * (1 - u * u)), .55, .22, .22, C.straw); } }
  }
  const smithing = (m, t, f) => { m.frame(EYE, [5, -6, 0]); smith(m, t, f); m.frame(); };
  const banners = (m, t, f) => { m.cyl(-47, 2, 24, -47, 2.8, 24, .5, .5, C.wood2); hang(m, -47, 3, 24, 3.6, 16, f, 0); hang(m, 51.5, 2, 24, 3.4, 15, f, 2.1); };
  // Gate garland and its straw charms, stirred by the same wind
  function garland(m, t, f) {
    const sway = k => .5 * sin(TAU * f + k), P = []; for (let i = 0; i <= 10; i++) { const u = i / 10, a = Math.abs(sin(u * TAU)); P.push([-37 + 14 * u, 48 + .4 * a * sway(u * 3), 12.8 - 3 * a + .3 * a * sway(u * 5)]); } line(m, P, .85, .85, C.leaf, 'n'); P.forEach((p, i) => m.el(...add(p, [0, .8, .1]), .62, .5, .62, i % 2 ? C.red : '#f0e2c0'));
    for (const [x, L] of [[-39.6, 3.4], [-30, 1.8], [-20.4, 3.6]]) { const s = sway(x) * 1.2, z = 12.6; m.cyl(x, 47.6, z, x + s * .6, 47.8, z - L, .22, .22, C.rope); m.el(x + s * .7, 47.8, z - L - .5, .7, .7, .7, C.straw, 'y'); m.cyl(x + s * .7, 47.8, z - L - .8, x + s, 47.9, z - L - 3.4, .5, 1.15, C.straw, 'y'); m.cyl(x + s * .7, 47.8, z - L - 1.1, x + s * .75, 47.8, z - L - 1.6, .8, .85, 'T'); }
  }
  // The gable wheel turns only while a knight is in training
  function sunwheel(m, t, f) { const p = [HX, HF + 1.6, 31], a = f * TAU / 12; m.frame([cos(a), 0, sin(a), 0, 1, 0, -sin(a), 0, cos(a)], p); wheel(m, [0, 0, 0], 6.6, 12); for (let i = 0; i < 12; i++) m.el(...on([0, .6, 0], X, Z, 6.6, i / 12 * TAU), .6, .5, .6, C.pale); m.el(0, .8, 0, 1.7, .8, 1.7, C.gold, 'm'); m.frame(); }

  function stable(m, tier, live, stage = DONE) {
    footings(m); yard(m, stage); hall(m, stage); wing(m, stage); porch(m, stage); tackShed(m, stage);
    if (stage < DONE) { site(m, stage); return; }
    if (!live) for (const p of parts) if (p.id !== 'nearside') p.build(m, tier, p.id === 'joust' ? .27 : 0);
  }
  const part = (id, n, fps, box, build, o = {}) => ({ id, of: 'stable', n, fps, box: () => box, build, ...o });
  const parts = [
    part('sunwheel', 10, 10, [-41, -42, -21, -20], sunwheel, { busy: true }),
    part('banners', 20, 10, [-56, -20, 60, 18], banners),
    part('pennant', 16, 11, [44, -42, 72, -24], (m, t, f) => pennant(m, 48, -11, 31.6, 20, 5, f)),
    part('stalls', 72, 10, [-23, -30, 37, -3], stalls),
    part('fork', 48, 13, [-50, -4, -6, 38], fork, { shadow: true }),
    part('smith', 30, 16, [23, -14, 66, 20], smithing, { shadow: true }),
    part('groom', 72, 12, [22, 8, 62, 46], groom, { shadow: true }),
    part('joust', LAP, 18, [-24, -20, 48, 48], joust, { shadow: true }),
    part('nearside', 1, 1, [-26, 14, 36, 58], nearside),
    part('garland', 16, 9, [-44, 30, -14, 52], garland),
  ];
  BM.wick.stable = stable;
  return {
    parts: () => parts, effects, iconBox: [-66, -86, 66, 46], buildHeights: [56, 68, 92, 92, 92], height: () => 92, hoistFrom: 1,
    hoist: { id: 'stableHoist', n: 40, box: () => [24, -46, 54, 20], build: hoist },
    FIRES: [[43, -11.4, 7, 4]], LANTERNS: [[PX - 5.4, PF + 2, 10], [PX + 5.4, PF + 2, 10]], SMOKE: [[-5, WY, 54], [43, -8, 13]],
  };
}
