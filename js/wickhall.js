// The Wicker Concord town hall: a thatched longhouse with a wicker bell tower, its yard and dry-stone wall.
// Tier 2 adds the side wing and the maypole; tier 3 the belfry, the beehive shed and the wicker man.
// Moving pieces are separate small models (parts) so that they can be drawn over the still building.
// x = right, y = toward the viewer, z = up.
const WickHall = (() => {
  const { sin, cos, PI } = Math, TAU = PI * 2, rnd = i => R3.hash3(i, 5, 11);
  const C = {
    thatch: '#b79a5a', thatch2: '#9a7e45', wood: '#7b5432', wood2: '#5c3d25', pale: '#a87d4c', wick: '#a9773f', wick2: '#8b5e30', rope: '#b99059',
    stone: '#99968a', stone2: '#7f7d75', plaster: '#cdbb90', dark: '#2a1c15', gold: '#e6b437', red: '#c0392b', leaf: '#5d7a33', dirt: '#8f7650', glow: '#ffb84f', straw: '#d9bb72',
  };
  const TX = 2, TY = -4; // the tower stands here
  const spire = t => [0, 53, 58, 71][t]; // foot of the lattice spire
  const line = (m, P, r0, r1, c, tx) => { const n = P.length - 1; for (let i = 0; i < n; i++) m.limb(...P[i], ...P[i + 1], r0 + (r1 - r0) * i / n, r0 + (r1 - r0) * (i + 1) / n, c, tx); };
  // A ring through p in the plane of the unit vectors u and v
  const on = (p, u, v, r, a) => [0, 1, 2].map(i => p[i] + r * (cos(a) * u[i] + sin(a) * v[i]));
  const ring = (m, p, u, v, r, n, w, c, tx) => { for (let i = 0; i < n; i++) m.limb(...on(p, u, v, r, i / n * TAU), ...on(p, u, v, r, (i + 1) / n * TAU), w, w, c, tx); };
  const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1];

  // ---------- thatched roof: a steep upper and a flared lower slab each side, shaggy eaves, lashed ridge
  function thatch(m, cx, cy, half, wide, z, h, alongY, gap = 7) {
    const at = (s, l, up) => alongY ? [cx + s, cy + l, up] : [cx + l, cy + s, up], mid = [wide * .52, z + h * .43];
    for (const s of [-1, 1]) {
      for (const [a0, z0, a1, z1] of [[0, z + h, ...mid], [...mid, wide, z]]) {
        const len = Math.hypot(a1 - a0, z0 - z1), pitch = Math.atan2(z0 - z1, a1 - a0), yaw = alongY ? (s < 0 ? 0 : PI) : (s < 0 ? PI / 2 : -PI / 2);
        m.box(...at(s * (a0 + a1) / 2, 0, (z0 + z1) / 2), len / 2 + .7, half, 1.7, C.thatch, 'a', pitch, yaw);
      }
      for (let i = 0, n = Math.round(half * 2 / 1.9); i <= n; i++) { const l = -half + i * half * 2 / n, q = rnd(i + 31 * (s + 2)); m.cyl(...at(s * (wide - .6), l, z + .3), ...at(s * (wide + 1.4 + q), l + q - .5, z - 2 - 1.6 * q), 1.35, .3, i % 3 ? C.thatch : C.thatch2, 'a'); }
      m.cyl(...at(s * wide * .2, -half + .5, z + h * .8 + 1.4), ...at(s * wide * .2, half - .5, z + h * .8 + 1.4), .6, .6, C.wood2);
    }
    m.cyl(...at(0, -half - .6, z + h + .6), ...at(0, half + .6, z + h + .6), 2, 2, C.thatch2, 'a');
    for (let l = -half + gap * .6; l < half - 1; l += gap) for (const s of [-1, 1]) m.cyl(...at(-s * wide * .26, l - s * .5, z + h * .76), ...at(s * 2.6, l + s * .5, z + h + 5), .62, .5, C.pale);
  }
  // Plaited bargeboards and a pair of curling horns on a gable end
  function gableTrim(m, cx, y, wide, z, h, big = 1) {
    for (const s of [-1, 1]) {
      const P = [[cx, y, z + h + 1], [cx + s * wide * .52, y, z + h * .43 + 1], [cx + s * (wide + .5), y, z]]; line(m, P, 1.2, 1.2, C.pale, 'n');
      for (let i = 0; i < 2; i++) for (let k = 0; k < 6; k++) { const f = (k + .5) / 6; m.el(...P[i].map((q, j) => q + (P[i + 1][j] - q) * f + (j === 1 ? .7 : 0)), 1.5, .9, 1, k & 1 ? C.rope : C.wood); }
      if (big) horn(m, [cx, y, z + h + 1], [s, 0], big);
    }
  }
  function horn(m, p, d, k = 1) { line(m, [[-2, -3], [1, 1.5], [4.4, 6], [6, 11], [5.4, 15.5], [3.6, 18.5]].map(([a, b]) => [p[0] + d[0] * a * k, p[1] + d[1] * a * k, p[2] + b * k]), 1.7 * k, .4, C.pale, 'n'); }
  function wheel(m, p, r, n = 12) { ring(m, p, X, Z, r, 20, .95, C.rope); ring(m, p, X, Z, r * .34, 10, .7, C.rope); for (let i = 0; i < n; i++) { const a = i / n * TAU; m.cyl(...on(p, X, Z, r * .34, a), ...on(p, X, Z, r, a), .5, .5, C.pale); } m.el(...p, 1, 1, 1, C.rope); }

  // ---------- yard furniture
  function basket(m, x, y, r, h, z = 0) { m.post(x, y, z, h, r * .82, r, C.wick, 'w'); m.post(x, y, z + h - .7, 1, r * 1.12, r * 1.1, C.rope, 'y'); m.post(x, y, z + h + .3, .08, r * .82, r * .82, C.dark); }
  function barrel(m, x, y, r = 2.6, h = 6.4) { m.post(x, y, 0, h / 2, r * .85, r, C.wood, 'p'); m.post(x, y, h / 2, h / 2, r, r * .85, C.wood, 'p'); for (const z of [1.1, h - 1.6]) m.post(x, y, z, .6, r * .97, r * .97, '#4d555a', 'm'); }
  function reeds(m, x, y, s, k = 5, h = 13) { for (let i = 0; i < k; i++) { const q = rnd(i + x | 0) - .5; m.cyl(x + i * 1.5, y + 2, .4, x + i * 1.5 + s * 3 + q * 2, y - 2.5, h + q * 3, .85, 1.1, i & 1 ? C.straw : C.thatch, 'y'); } m.cyl(x - .5 + s, y + .8, h * .4, x + k * 1.5 + s, y + .8, h * .4, .55, .55, C.wood2); }
  function wall(m, P, h = 6) {
    for (let i = 0; i < P.length - 1; i++) {
      const [ax, ay] = P[i], [bx, by] = P[i + 1], L = Math.hypot(bx - ax, by - ay), yaw = Math.atan2(by - ay, bx - ax), n = Math.max(1, Math.round(L / 4)); m.box((ax + bx) / 2, (ay + by) / 2, h / 2, L / 2 + .8, 2, h / 2, C.stone, 'x', 0, yaw);
      for (let k = 0; k < n; k++) { const f = (k + .5) / n, q = rnd(k * 7 + i * 31 + (ax | 0)); m.box(ax + (bx - ax) * f, ay + (by - ay) * f, h + .5 + q * .3, L / n / 2 - .15, 2.5, .8, q > .5 ? C.stone : '#a9a69a', 'n', 0, yaw); }
    }
    for (const [x, y] of [P[0], P[P.length - 1]]) m.post(x, y, 0, h + 3, 2.5, 2.2, C.stone, 'x');
  }
  function bush(m, x, y, r) { for (let i = 0; i < 9; i++) { const a = i * 2.4 + x, d = r * .75 * Math.sqrt(i / 9), q = r * (.34 + .16 * rnd(i + (x | 0) + 70)), h = r * (.75 - .06 * i), px = x + cos(a) * d, py = y + sin(a) * d * .85; m.el(px, py, h, q, q, q, i & 1 ? C.leaf : '#4c6a2c', 'n'); for (let k = 0; k < 4; k++) { const b = k * 1.6 + i; m.el(px + q * .6 * cos(b), py + q * .3 + q * .5 * sin(b), h + q * .75, .7, .7, .7, (x < 0 || i % 3) ? '#f0c630' : '#c98ac0'); } } }
  function pit(m, x, y) { for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; m.el(x + 4 * cos(a), y + 4 * sin(a), 1, 1.6, 1.5, 1.4, i & 1 ? C.stone : C.stone2, 'n'); } m.post(x, y, 0, 1, 3.6, 3.6, '#2b2020'); for (const a of [.4, 1.5, 2.6]) m.limb(x - 2.6 * cos(a), y - 2.6 * sin(a), 1.2, x + 2.6 * cos(a), y + 2.6 * sin(a), 2, .7, .7, '#46291a'); m.el(x, y, 1.6, 2, 2, .9, '#ff7a26', 'g'); }
  function lantern(m, x, y, z) { m.cyl(x, y, z + 2, x, y, z + 5, .4, .4, C.dark); m.post(x, y, z + 1.4, 1.3, 1.7, .4, C.dark); m.post(x, y, z - 1.6, 3, 1.25, 1.25, C.glow, 'g'); m.post(x, y, z - 2.2, .7, 1.5, 1.5, C.dark); }
  function rabbit(m, x, y, a) { const u = cos(a), v = sin(a); m.el(x, y, 2.6, 2, 2, 2.7, C.wick, 'w'); m.el(x + u * 1.5, y + v * 1.5, 5.6, 1.5, 1.3, 1.3, C.wick2, 'n'); for (const s of [-1, 1]) m.limb(x + u * .8 - v * .7 * s, y + v * .8 + u * .7 * s, 6.4, x - v * 1.2 * s, y + u * 1.2 * s, 10, .6, .35, C.pale); m.el(x + u * 1.7, y + v * 1.7, .8, 1.3, 1.3, .8, C.wick2); m.el(x - u * 2, y - v * 2, 1.4, .9, .9, .9, C.straw); }
  function arch(m, x, y, z, w, h, c = C.pale) { const P = []; for (let i = 0; i <= 6; i++) { const a = PI * i / 6; P.push([x + w * cos(a), y, z + h * sin(a)]); } line(m, P, .7, .7, c); }

  // ---------- the longhouse: stone below, open timber gallery above, sun wheel in the gable
  function longhouse(m) {
    const cx = -30, F = 38;
    m.box(cx, 41, 1.6, 25, 13, 1.6, C.stone, 'x'); for (let i = 0; i < 3; i++) m.box(cx, 54.5 + i * 2.6, 1.6 - i * .5, 10, 1.5, 1.3 - i * .4, '#aaa79b', 'x'); for (const s of [-1, 1]) m.box(cx + s * 11.6, 56, 2.2, 1.6, 4.6, 2.2, C.stone2, 'x');
    m.box(cx, -9, 10, 20, 39, 10, C.stone, 'x');
    // carved door, lanterns and garlands under the gallery
    m.box(cx, 30.5, 8, 6, .8, 6, C.wood2, 'p'); m.box(cx, 31, 7, 4.2, .8, 5, '#d9822e', 'g'); m.box(cx, 31.6, 7, .6, .6, 5, C.wood2); arch(m, cx, 31.4, 12, 6, 5); for (const s of [-1, 1]) m.post(cx + s * 6, 31.4, 3, 9, 1, 1, C.pale);
    m.box(cx, -5, 27, 20.5, 36, 7, '#4a3423', 'p'); for (const x of [-13, 0, 13]) { m.box(cx + x, 31.4, 28, 3, .5, 3.6, '#8f5b26', 'g'); m.box(cx + x, 32, 28, .5, .4, 3.6, C.dark); }
    m.box(cx, 34.5, 20.6, 22.5, 5, 1.2, C.wood, 'p'); m.box(cx, F, 24.4, 22, .7, 2.9, C.pale, 'j'); m.box(cx, F + .2, 27.6, 22.5, 1, .7, C.wood); m.box(cx, F + .2, 21.2, 23, 1.3, 1, C.wood);
    m.box(cx, F, 34.4, 23, 1.6, 1.3, C.wood, 'l');
    for (const x of [-21.5, -8, 8, 21.5]) { m.post(cx + x, F, 3, 18, 1.9, 1.6, C.pale, 'j'); m.post(cx + x, F, 3, 2.4, 2.4, 2, C.wood2); m.box(cx + x, F + .3, 20.8, 2.1, 1.9, 1.7, C.wood2); m.post(cx + x, F, 22, 12, 1.2, 1.2, C.wood); }
    for (const [x, w] of [[-14.7, 5.8], [0, 7], [14.7, 5.8]]) arch(m, cx + x, F, 29.4, w, 4.2, C.wood);
    for (const s of [-1, 1]) { const P = [-21.5, -16, -8, 0].map((x, i) => [cx + s * x, F + 2.4, [19.4, 16.4, 19.2, 16.6][i]]); line(m, P, 1, 1, C.leaf, 'n'); for (let i = 0; i < 9; i++) { const q = i / 9 * 3, k = q | 0, f = q - k; m.el(...P[k].map((v, j) => v + (P[k + 1][j] - v) * f + (j === 1 ? 1 : 0)), .75, .75, .75, i % 3 ? C.red : '#f0e2c0'); } lantern(m, cx + s * 14, F + 1.5, 11.5); }
    // gable wall and its wheel
    m.gable(cx, -5, 34, 18.5, 39.5, 25, C.wick2, 'w', true); m.gable(cx, -5, 34, 23.5, 39.5, 14, C.wick2, 'w', true); for (const s of [-1, 1]) { m.limb(cx + s * 9, 35.4, 35, cx + s * 14, 35.4, 45, .8, .8, C.wood); m.limb(cx + s * 21, 35.4, 36, cx + s * 9, 35.4, 47, .8, .8, C.wood); ring(m, [cx + s * 15, 35.2, 38.6], X, Z, 2.4, 9, .45, C.rope); }
    wheel(m, [cx, 36.2, 45.6], 8.6); thatch(m, cx, -5, 44, 27, 33.5, 34, true); gableTrim(m, cx, 39.4, 27, 33.5, 34, .9); horn(m, [cx, -49, 68], [1, 0], .8); horn(m, [cx, -49, 68], [-1, 0], .8);
    // eyebrow window in the right-hand slope
    m.el(cx + 15, 9, 49, 7, 8, 5.4, C.thatch, 'a'); m.box(cx + 16.5, 16.2, 48.6, 3.4, .9, 2.2, C.glow, 'g'); m.box(cx + 16.5, 16.8, 48.6, .4, .6, 2.2, C.wood2); arch(m, cx + 16.5, 16.8, 48.4, 4.2, 3.6);
  }

  function tower(m, t) {
    const post = (z, h, r0, r1, c, tx) => m.post(TX, TY, z, h, r0, r1, c, tx), around = (n, r, f, off = 0) => { for (let i = 0; i < n; i++) { const a = i / n * TAU + off; f(TX + r * cos(a), TY + r * sin(a), a); } };
    post(0, 3, 14.5, 14, C.stone, 'x'); post(3, 20, 12, 11.4, C.wick, 'w'); m.post(TX, TY + 13, 0, 1.4, 8, 8, '#aaa79b', 'x');
    m.box(TX, TY + 11.6, 9, 4.2, 1.4, 6, C.dark); m.box(TX - .4, TY + 12.4, 7.6, 3.8, .6, 6.4, C.wood2, 'p'); m.el(TX + 2, TY + 13.2, 7.4, .6, .5, .6, C.gold, 'm'); lantern(m, TX + 7.4, TY + 13.6, 12); arch(m, TX, TY + 13, 14, 5, 4.6, C.rope); for (const s of [-1, 1]) m.post(TX + s * 5, TY + 13, 1.4, 13, 1, 1, C.rope);
    post(22.4, 1.4, 13.4, 13.4, C.wood, 'p'); post(23.8, 5, 12.6, 12.6, C.pale, 'j'); post(28.6, .9, 13.2, 13.2, C.wood); post(29.5, 5.6, 10.4, 10.4, '#3d2a1d'); around(12, 12.4, (x, y) => m.post(x, y, 23, 12.6, .8, .8, C.wood), .26);
    // skirt roofs of split withies, with a team-coloured valance under each
    const skirt = (z, r) => { post(z - 1.6, 1.8, r - .8, r - .4, 'T'); post(z, 5.2, r + 1.4, r - 4.4, C.wick, 'w'); around(26, r + 1, (x, y, a) => m.cyl(x, y, z + .5, x + 1.7 * cos(a), y + 1.7 * sin(a), z - 1.2, .9, .25, C.wick2)); };
    skirt(35, 13.4); post(40, 9 + (t > 1 ? 5 : 0), 9.2, 9.2, C.wick, 'w'); around(8, 9.1, (x, y, a) => { m.el(x, y, 45 + (t > 1 ? 3 : 0), 1.9, 1.9, 2.6, a > 0 && a < PI ? C.glow : C.dark, a > 0 && a < PI ? 'g' : ''); }, .39); around(8, 9.5, (x, y) => m.post(x, y, 40, 9 + (t > 1 ? 5 : 0), .8, .8, C.wood));
    let z = t > 1 ? 54 : 49;
    if (t > 2) { skirt(z, 10.6); z += 5; post(z, .8, 7.6, 7.6, C.wood); post(z + .8, 2.6, 7.3, 7.3, C.pale, 'j'); post(z + 3.4, .06, 6.8, 6.8, C.dark); around(6, 7, (x, y) => m.post(x, y, z, 12, .8, .8, C.wood), 0); z = 67; }
    post(z, 5.4, 11.4 - t, 4.8, C.wick, 'w'); around(24, 11 - t, (x, y, a) => m.cyl(x, y, z + .5, x + 1.5 * cos(a), y + 1.5 * sin(a), z - 1, .8, .2, C.wick2));
    // open lattice spire: two sets of rods winding opposite ways round a dark core
    const b = spire(t), H = 15; post(b, H, 3.2, .8, '#4a3220'); for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const P = []; for (let k = 0; k <= 5; k++) { const f = k / 5, a = i / 6 * TAU + s * f * 2.2, r = 5 - 3.7 * f; P.push([TX + r * cos(a), TY + r * sin(a), b + H * f]); } line(m, P, .62, .5, s > 0 ? C.pale : C.wood); }
    post(b + H - .6, 2, 1.8, 1.8, C.rope, 'y'); post(b + H, 5, 1, .8, C.pale);
  }

  function wing(m) { // tier 2: half-timbered side range running right along the back
    m.box(29, -40, 9, 18, 12, 9, C.stone, 'x'); m.box(29, -40, 24, 18.6, 12.6, 6.6, C.plaster, 'n'); for (const z of [18, 30.4]) m.box(29, -27.2, z, 19, .9, .9, C.wood); for (let i = 0; i < 6; i++) m.box(12 + i * 7.2, -27.2, 24, .8, .8, 6.4, C.wood);
    for (const x of [22.8, 37.2]) { m.box(x, -27.2, 25, 2.2, .7, 2.6, C.glow, 'g'); for (const s of [-1, 0, 1]) m.box(x + s * 1.3, -26.6, 25, .3, .3, 2.6, C.dark); } for (const x of [15.6, 30, 44.4]) { m.limb(x - 2.6, -27, 19, x + 2.6, -27, 23, .5, .5, C.wood); m.limb(x + 2.6, -27, 19, x - 2.6, -27, 23, .5, .5, C.wood); m.box(x, -27.6, 9, 1.2, .8, 3, C.dark); }
    m.gable(28, -40, 30, 19, 11, 18, C.wick2, 'w'); thatch(m, 28, -40, 23, 14.5, 30, 22, false); for (const s of [-1, 1]) horn(m, [51, -40, 53], [0, s], .7); horn(m, [51, -40, 53], [.7, 0], .6);
  }

  function shed(m) { // tier 3: open store with beehives and a bell on its ridge
    m.box(49, -16, .4, 13, 11, .4, C.dirt, 'n'); m.box(49, -25, 8, 13, 1.4, 8, C.wood2, 'p'); for (const x of [37, 49, 61]) m.post(x, -6, 0, 15, 1.1, 1, C.wood); m.box(49, -6, 14.6, 13, 1, .9, C.wood);
    thatch(m, 49, -16, 14, 11.5, 14.5, 12, false, 6); for (const [x, y] of [[41, -4], [47, -3], [53, -4]]) { for (const s of [-1, 1]) m.post(x + s * 1.8, y + 1, 0, 2.4, .5, .5, C.wood2); m.post(x, y, 2, 6, 2.6, 2.9, C.wick, 'w'); m.post(x, y, 8, 3, 3, .8, C.straw, 'y'); m.el(x, y + 2.7, 4, .8, .5, .8, C.dark); } basket(m, 59, -2, 2.6, 4); basket(m, 60, 3.4, 2.2, 3.4);
    for (const x of [51, 57]) for (const y of [-18, -14]) m.post(x, y, 24, 11, .7, .7, C.wood); m.gable(54, -16, 35, 4.6, 4, 4.4, C.wood, 'l');
  }
  function wickerMan(m, x, y) {
    for (const s of [-1, 1]) { m.limb(x + s * 1.9, y, 9.5, x + s * 2.3, y, 1.6, 1.7, 1.3, C.wick, 'w'); m.el(x + s * 2.4, y + 1, 1, 1.4, 2.1, 1, C.wick2); line(m, [[x + s * 3.6, y, 17], [x + s * 5.4, y + .4, 12.6], [x + s * 5.2, y + 1.6, 8.6]], 1.5, 1, C.wick, 'w'); m.el(x + s * 3.5, y, 17.4, 2, 1.9, 1.5, C.pale, 'w'); line(m, [[x + s * 1.2, y, 24], [x + s * 2.8, y, 27], [x + s * 2.4, y, 30]], .8, .3, C.pale); }
    m.post(x, y, 8, 3.4, 3.9, 3, C.wick2, 'w'); m.post(x, y, 11, 7, 2.7, 3.5, C.wick, 'w'); m.el(x, y, 21.6, 2.3, 2.3, 2.9, C.wick, 'w'); m.limb(x - 3, y + 2.6, 17, x + 2.4, y + 2.8, 11.4, .6, .6, C.straw); m.limb(x + 3, y + 2.6, 17, x - 2.4, y + 2.8, 11.4, .6, .6, C.straw); for (const s of [-1, 1]) m.el(x + s * .9, y + 2, 22, .5, .5, .5, C.glow, 'g');
  }

  const FIRES = [[57, 27], [15, 9]];
  function yard(m, t) {
    m.el(27, 25, -.4, 32, 29, 1.2, '#a49a83', 'x'); m.box(-30, 59, .2, 9, 4, .3, '#a49a83', 'x'); m.box(47, 56, .2, 6, 6, .3, '#a49a83', 'x');
    wall(m, [[-5, 57], [10, 60], [26, 60], [39, 57]]); wall(m, [[55, 53], [61, 43], [62.5, 28], [62.5, t > 2 ? 9 : -6]]); wall(m, [[-54, -30], [-61, -14], [-62, 14], [-62, 40], [-58, 54], [-48, 57]]);
    for (const [x, y] of FIRES) pit(m, x, y);
    for (const [x, y, r, h] of [[-2, 51, 2.8, 5], [4, 53.6, 2.5, 4], [10, 54.6, 3, 6], [16.4, 55, 2.6, 4.4], [-5, 45, 2.4, 4]]) basket(m, x, y, r, h);
    for (const [x, y] of [[24, 65], [30, 65.6], [36, 63.5]]) barrel(m, x, y); basket(m, 41.6, 63, 2.3, 4);
    m.box(-2, 26, 2.2, 3.6, 8, 2.2, '#5c6a5c', 'p'); reeds(m, -5, 24, .1); reeds(m, -4, 32, .1, 4, 11); basket(m, 7, 14, 2.2, 5); barrel(m, -12, 48, 2, 5);
    bush(m, -55, 62, 6); bush(m, 60, 60, 5); bush(m, -61, -36, 5); if (t < 3) reeds(m, 46, -8, -.3, 6, 12); if (t < 2) { reeds(m, 20, -16, .2, 6, 14); reeds(m, 32, -18, -.2, 5, 12); basket(m, 28, -9, 3, 5.6); basket(m, 35, -9, 2.6, 4.4); bush(m, 48, -36, 6); }
  }

  // ---------- moving parts. Every loop of f = 0..1 joins up with its start
  const ribbon = (m, P, w, c) => line(m, P, w, w * .62, c);
  function sun(m, t, f) { const p = [TX, TY, spire(t) + 27], v = [0, -.42, .91], g = f * TAU / 12; ring(m, p, X, v, 5.6, 24, .8, C.pale); ring(m, p, X, v, 2, 12, .7, C.rope); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + g; m.cyl(...on(p, X, v, 2, a), ...on(p, X, v, 5.6, a), .42, .42, C.rope); const q = on(p, X, v, 7.4, a + .09); m.limb(...on(p, X, v, 5.8, a), ...q, .8, .55, C.straw); m.cyl(...q, ...on(p, X, v, 9.4, a - .05), .55, .1, C.straw); } }
  function streamers(m, t, f) {
    const z = spire(t) + 14.6; for (let i = 0; i < 8; i++) {
      const a = i / 8 * TAU + .25, L = 13 + 8 * rnd(i + 3), P = []; for (let k = 0; k <= 8; k++) { const g = k / 8, w = sin(TAU * f - g * 7 + i * 1.7); P.push([TX + cos(a) * (1.6 + L * g) + 1.2 * g * sin(TAU * f + i), TY + sin(a) * (1.6 + L * .55 * g) + .8 * g * w, z - (5 + 9 * rnd(i + 20)) * Math.pow(g, 1.35) + 2.5 * sin(g * PI) + 2.6 * g * w]); }
      ribbon(m, P, .8, ['T', C.gold, 'T', 'D'][i & 3]);
    }
  }
  function maypole(m, t, f) {
    const x = 28, y = 24; for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; m.el(x + 7 * cos(a), y + 7 * sin(a), .8, 1.7, 1.5, 1.3, i % 3 ? C.stone : C.stone2, 'n'); } m.post(x, y, 0, 1, 6.4, 6.2, '#6f7f3c', 'n'); m.post(x, y, 0, 34, 1.7, 1.1, C.wood); for (let k = 0; k < 14; k++) { const a = k * 1.05, b = a + 1.05, r = 1.6 - k * .03; m.cyl(x + r * cos(a), y + r * sin(a), 2 + k * 2.2, x + r * cos(b), y + r * sin(b), 4.2 + k * 2.2, .6, .6, C.rope); }
    ring(m, [x, y, 31.5], X, Y, 3.4, 12, .8, C.rope); m.post(x, y, 34, 1.2, 2, 2, C.rope, 'y'); m.el(x, y, 37.6, 2.7, 2.7, 2.7, C.wick, 'w');
    for (let i = 0; i < 8; i++) { const a0 = i / 8 * TAU + .2, P = []; for (let k = 0; k <= 7; k++) { const g = k / 7, a = a0 + .16 * g * sin(TAU * f + i * .8), r = 3.4 + 9.4 * Math.pow(g, .85) + .9 * g * sin(TAU * f - g * 4 + i * 1.3); P.push([x + r * cos(a), y + r * sin(a), 31.4 - 25 * g + 1.1 * g * sin(TAU * f - g * 5 + i)]); } ribbon(m, P, .8, ['T', C.gold, 'D', 'T'][i & 3]); }
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + .52; rabbit(m, x + 16 * cos(a), y + 13 * sin(a), a); }
  }
  function banners(m, t, f) { for (const [x, s] of [[-54, 0], [-6, 1.6]]) { const y = 40.5; m.cyl(x - 4.4, y, 24, x + 4.4, y, 24, .7, .7, C.wood2); for (let j = 0; j < 5; j++) { const P = [], o = (j - 2) * 1.6, L = 15 - Math.abs(j - 2) * 1.6; for (let k = 0; k <= 6; k++) { const g = k / 6; P.push([x + o + .9 * g * sin(TAU * f - g * 3 + s), y + 1.5 * g * sin(TAU * f - g * 4 + j * .5 + s), 23.6 - L * g]); } line(m, P, 1.05, 1, j === 2 ? C.gold : j & 1 ? 'T' : 'D'); } } }
  function bell(m, t, f) { const p = [54, -11.6, 34.6], a = .5 * sin(TAU * f), d = [sin(a), .1, -cos(a)], q = k => p.map((v, i) => v + d[i] * k); m.cyl(...q(.6), ...q(4), 1, 1.7, '#c99a3c', 'm'); m.cyl(...q(4), ...q(5), 1.7, 2.4, '#e0b452', 'm'); const c = .8 * sin(TAU * f - .7); m.el(p[0] + sin(c) * 5.8, p[1], p[2] - cos(c) * 5.8, .75, .75, .75, C.dark); }

  // box is in sprite units round the building's centre: x right, y down
  const up = (t, a, b) => [TX - 22, TY - .75 * (spire(t) + a), TX + 22, TY - .75 * (spire(t) + b)];
  const PARTS = [
    { id: 'maypole', from: 2, n: 12, fps: 8, shadow: true, box: () => [8, -10, 74, 48], build: maypole },
    { id: 'banners', from: 1, n: 12, fps: 9, box: () => [-62, 18, 2, 40], build: banners },
    { id: 'bell', from: 3, n: 16, fps: 10, box: () => [46, -42, 62, -26], build: bell },
    { id: 'streamers', from: 1, n: 12, fps: 9, box: t => { const b = up(t, 24, -8); return [b[0] - 4, b[1] - 6, b[2] + 4, b[3] + 14]; }, build: streamers },
    { id: 'sun', from: 1, n: 10, fps: 8, box: t => [TX - 11, up(t, 40, 0)[1], TX + 11, up(t, 0, 15)[3]], build: sun },
  ];
  const parts = t => PARTS.filter(p => t >= p.from);
  // live: leave the moving parts out, because the caller draws them itself
  BM.wick.hall = (m, t = 1, live = false) => {
    yard(m, t); if (t > 1) wing(m); if (t > 2) { shed(m); wickerMan(m, 47, 49); } longhouse(m); tower(m, t);
    if (!live) for (const p of parts(t)) p.build(m, t, 0);
  };
  return { kit: { C, line, on, ring, thatch, gableTrim, horn, wheel, basket, barrel, reeds, bush, pit, lantern, arch, wall }, parts, FIRES, LANTERNS: [[-44, 39.5, 11.5], [-16, 39.5, 11.5]], spire };
})();
