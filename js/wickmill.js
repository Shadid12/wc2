// Concord sawmill. The drive tower, gabled mill and open cutting shed share a
// stone yard. Only the machinery, livestock and crew need new frames at runtime.
function createWickMill({ STAND, man, hang }) {
  const { C, line, ring, wheel, thatch, gableTrim, horn, lantern, barrel, reeds, bush } = WickHall.kit;
  const { add, mix, cols, euler, mul, bump } = Swordsman.kit;
  const { sin, cos, PI } = Math, TAU = 2 * PI, rand = i => R3.hash3(i, 15, 39);
  const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1];
  const bark = '#70452a', honey = '#d8a968', oak = '#9f6836', linen = '#f4e8c7', iron = '#505055', steel = '#c7c8c3';
  const beam = (m, a, b, r = .78, c = C.wood) => m.cyl(...a, ...b, r, r, c, 'o');
  const hub = [-32, -10, 69];

  // Logs lie along x. Pale cut ends have a bark rim, growth rings and a split.
  function log(m, x, y, z, half, r) {
    m.cyl(x - half, y, z, x + half, y, z, r, r, bark, 'o');
    for (const s of [-1, 1]) {
      const a = x + s * half;
      for (const [d, k, c] of [[.08, .87, honey], [.17, .6, oak], [.24, .48, honey], [.3, .2, C.pale]])
        m.cyl(a, y, z, a + d * s, y, z, r * k, r * k, c, 'n');
      beam(m, [a + s * .32, y, z + .36 * r], [a + s * .32, y + r * .38, z + .85 * r], .12, C.wood2);
    }
    for (let i = 0; i < 5; i++) {
      const a = .52 * i - .35, dx = (rand(i) - .5) * 4;
      beam(m, [x - half + 1, y + r * cos(a), z + r * sin(a)], [x + half * .65 + dx, y + r * cos(a), z + r * sin(a) + .2], .19, i % 2 ? oak : C.wood2);
    }
  }
  function boards(m, x, y, n) {
    for (let i = 0; i < n; i++) for (let j = -1; j <= 1; j++)
      m.box(x + rand(i * 4 + j) * 1.3, y + j * 2.7, 1 + i * 1.53, 8.2 + rand(i), 1.28, .72, i % 2 ? C.pale : honey, 'o');
    for (const k of [-5, 5]) m.box(x + k, y, 1 + (n - 1) * .76, .44, 4.2, .8 + (n - 1) * .77, C.wood2);
  }
  function yard(m, stage) {
    m.el(-2, 16, -.52, 48, 31, 1.3, '#a98b5d', 'n');
    m.el(28, 23, -.42, 20, 23, 1.2, '#b39666', 'n');
    m.box(0, 8, .26, 7.4, 8, .57, C.stone, 'x');
    // Dry-stone returns leave the delivery lane open at the front.
    const wall = (x, y, hx, hy) => {
      m.box(x, y, 2.55, hx, hy, 2.55, C.stone2, 'x');
      const n = Math.ceil(Math.max(hx, hy) / 2.8);
      for (let i = 0; i < n; i++) {
        const f = (i + .5) / n * 2 - 1;
        m.box(x + (hx > hy ? hx * f : 0), y + (hx > hy ? 0 : hy * f), 5.33, hx > hy ? hx / n - .09 : hx + .18, hy > hx ? hy / n - .09 : hy + .18, .75 + rand(i) * .34, C.stone, 'n');
      }
    };
    wall(-46.4, 18, 1.6, 23); wall(-37, 42, 10.8, 1.65); wall(46, 18, 1.6, 23); wall(28, 43, 19.4, 1.65);
    boards(m, 31, 35.5, stage === 4 ? 4 : 5 - stage);
    // The log pile faces the camera, with triangular stacking and retaining pegs.
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3 - i; j++) {
      const x = -15 + i * 2.35 + j * 4.7, z = 2.9 + i * 4.05, y = 44.6 - rand(i * 3 + j) * 1.4;
      m.cyl(x, 34, z, x, y, z, 2.35, 2.35, bark, 'n');
      for (const [d, r, c] of [[.22, 2, honey], [.35, 1.35, C.pale], [.44, 1.05, honey]]) m.cyl(x, y, z, x, y + d, z, r, r, c, 'n');
    }
    for (const x of [-17.6, -2.9]) m.post(x, 39, 0, 7, .71, .64, C.wood2);
    for (const [x, y] of [[-43, -4], [-43, 37], [40, 27]]) barrel(m, x, y, 2.4, 5.7);
    // Split wood by the shed and an axe sunk in the chopping block.
    m.post(40, 21.5, .5, 3.6, 2.6, 2.4, bark, 'p'); m.post(40, 21.5, 4.1, .28, 2.1, 2.1, honey, 'n');
    beam(m, [40, 21.5, 4.6], [44, 21.5, 10], .42, C.pale);
    m.box(40, 21.5, 5, 1.52, .51, .76, steel, 'm', -.2);
    for (let i = 0; i < 4; i++) m.box(42.6, 11.3 + i * 1.6, 1.35, 1.96, .72, .76, i % 2 ? honey : C.pale, 'o');
    reeds(m, -43, 40, -.24, 4, 12); bush(m, -46, -12, 3.6); bush(m, 45, 43, 3.9);
    for (let i = 0; i < 16; i++) m.el(-32 + i * 2.5, 45 + 2 * sin(i), .33, .47 + rand(i), .74, .55, C.stone, 'n');
  }

  function tower(m, stage) {
    const x = hub[0], y = -26;
    m.post(x, y, 0, stage ? 15 : 4, 14.8, 13.4, C.stone, 'x');
    if (!stage) return;
    m.box(x, -12, 6, 3.5, .86, 6, C.wood2, 'p'); m.box(x, -11.4, 12.3, 4.6, 1, .76, C.pale);
    for (const z of [2.5, 9]) m.box(x, -11.1, z, 3.6, .3, .45, iron);
    m.el(x + 2.3, -10.8, 6, .6, .55, .58, C.gold, 'm');
    m.post(x, y, 14, 5, 16.3, 12, C.thatch, 'a');
    for (let i = 0; i < Math.min(3, stage); i++) {
      const z = 18 + i * 15, r = 11.6 - i * .86;
      if (stage > i + 1) m.post(x, y, z, 15, r, r - .85, C.wick, 'r');
      for (let j = 0; j < 8; j++) {
        const at = (k, h) => [x + (r + .58 - h * .057) * cos(k * PI / 4 + PI / 8), y + (r + .58 - h * .057) * sin(k * PI / 4 + PI / 8), z + h];
        beam(m, at(j, 0), at(j, 15), 1.08, C.wood2);
        beam(m, at(j, 0), at(j + 1, 15), .61, C.pale); beam(m, at(j + 1, 0), at(j, 15), .61, C.pale);
      }
      if (i + 1 === stage) {
        ring(m, [x, y, z + 14.7], X, Y, r, 16, 1, C.wood2);
        for (const k of [-1, 1]) beam(m, [x - r, y + k * 3, z + 14], [x + r, y + k * 3, z + 14], .83, C.pale);
        for (let k = 0; k < 4; k++) m.box(x - r * .66 + k * 2.36, y, z + 15, 1.12, r * .67, .48, C.pale, 'o');
      } else m.post(x, y, z + 14, 1.7, r + .8, r + .8, C.wood2, 't');
    }
    if (stage < 3) return;
    m.post(x, y, 63, 7, 10.8, 10.8, C.wood, 'p');
    m.post(x, y, 63, 2, 11, 11, 'T');
    for (const [z, r, top] of [[69, 15, 8.4], [77, 9.4, .6]]) {
      m.post(x, y, z, 9.2, r, top, C.thatch, 'a');
      for (let i = 0; i < 32; i++) {
        const a = TAU * i / 32;
        m.cyl(x + (r - .6) * cos(a), y + (r - .6) * sin(a), z + .9, x + (r + 1) * cos(a), y + (r + 1) * sin(a), z - 1.2 - 2.1 * rand(i), 1.4, .3, C.thatch, 'a');
      }
    }
    m.post(x, y, 85.4, 3, 1.5, 1, C.wood2); m.el(x, y, 88.7, 1.45, 1.45, 1.88, C.gold, 'm');
    beam(m, [x, y + 6, 66], hub, 2.2, C.wood2);
  }

  function longhouse(m, stage) {
    m.box(0, -18, 2.45, 16.6, 20.5, 2.45, C.stone, 'x');
    for (let i = 0; i < 3; i++) m.box(0, 4 + i * 1.9, 2 - i * .66, 6, 1.1, 2 - i * .66, C.stone, 'x');
    if (!stage) return;
    for (const s of [-1, 1]) {
      for (const y of [-37, -24, -11, 2]) {
        m.post(s * 15.5, y, 4, 20, 1.15, 1.02, C.wood2);
        beam(m, [s * 15.5, y, 16], [s * 10, y, 23.5], .8, C.pale);
        if (stage >= 2) beam(m, [s * 17.7, y, 22], [0, y, 49], 1.05, C.wood);
      }
      m.box(s * 15.5, -17.6, 23, 1, 21, 1, C.wood2);
      if (stage >= 2) m.box(s * 15, -18, 13.5, .8, 20, 9, C.wick, 'w');
    }
    m.box(0, 2, 23, 16.5, 1.1, 1.2, C.wood, 'o');
    if (stage < 2) return;
    m.box(0, -16, 14, 15, 1, 10.5, C.wood2, 'p');
    m.box(0, -1.9, 12.2, 6.2, 1, 8, C.dark);
    for (const s of [-1, 1]) {
      m.box(s * 4.47, -.6, 11.6, 1.91, .72, 7.4, C.wood, 'p');
      for (const z of [7, 15.9]) m.box(s * 4.52, .21, z, 1.9, .35, .53, iron, 'm');
    }
    m.gable(0, stage === 2 ? 1.3 : -17.8, 23, 16.5, stage === 2 ? .9 : 20, 26, C.wick2, 'w', true);
    if (stage === 2) {
      beam(m, [0, -38, 49], [0, 2, 49], 1.1, C.wood2);
      for (const s of [-1, 1]) for (let i = 1; i <= 3; i++) beam(m, [s * 4.4 * i, -38, 49 - 6.7 * i], [s * 4.4 * i, 2, 49 - 6.7 * i], .65, C.pale);
    }
    for (const s of [-1, 1]) {
      m.post(s * 6.5, 2, 4, 19, .96, .96, C.wood);
      m.box(s * 11, 2, 8.1, 4.5, .81, 3.15, C.wick, 'w'); m.box(s * 11, 2, 11.4, 4.6, 1, .55, C.pale);
      beam(m, [s * 14, 2.9, 24], [s * 3, 2.9, 39], .77, C.pale);
      beam(m, [s * 14, 2.9, 24], [s * 4, 2.9, 24], .84, C.wood2);
    }
    m.cyl(0, 2.1, 32, 0, 3, 32, 7.45, 7.45, C.dark); wheel(m, [0, 3.6, 32], 6.6, 12);
    m.el(0, 4.4, 32, 1.6, .86, 1.6, C.gold, 'm');
    if (stage < 3) return;
    thatch(m, 0, -18, 22, 18.3, 22, 28, true, 6.6); gableTrim(m, 0, 4.6, 18.3, 22, 28, .59);
    // A small dormer over the right-hand slope and a stone flue behind the ridge.
    m.box(12, -16, 35, 4.6, 3, 4.5, C.wood2, 'p'); m.gable(12, -16, 39.4, 4.6, 3, 5, C.wick, 'w', true);
    m.box(12, -12.8, 37, 3.3, .5, 2.35, C.glow, 'g'); for (const x of [10, 12, 14]) m.box(x, -12.2, 37, .32, .35, 2.4, C.pale);
    thatch(m, 12, -16, 4, 5.4, 39, 5.5, true, 5);
    m.box(6, -32, 47, 2.4, 2.4, 9, C.stone2, 'b'); m.box(6, -32, 56.4, 2.9, 2.9, .9, C.stone, 'x'); m.box(6, -32, 57.4, 1.87, 1.87, .24, C.dark);
    if (stage === 4) for (const s of [-1, 1]) {
      lantern(m, 8.3 * s, 3.5, 16.8);
      for (let i = 0; i < 3; i++) {
        const x = (10.6 + 1.65 * i) * s;
        m.post(x, 3.4, 17, 5, .19, .19, C.rope); m.post(x, 3.4, 15.6 + sin(i), 2.6, .87, .42, C.straw, 'y');
      }
    }
  }

  function shed(m, stage) {
    m.box(31, -19, 1.8, 15.8, 17, 1.8, C.stone2, 'x');
    if (!stage) return;
    for (let i = 0; i < 10; i++) m.box(31, -34.6 + 3.38 * i, 4, 16.2, 1.63, .52, C.pale, 'o');
    for (const x of [17, 31, 45]) for (const y of [-34, -3]) {
      m.post(x, y, 4, 17, 1.05, .95, C.wood2); beam(m, [x, y, 14.6], [x + (x === 45 ? -5 : 5), y, 20]);
    }
    for (const y of [-34, -3]) m.box(31, y, 20, 15.4, 1, .93, C.wood, 'o');
    if (stage < 2) return;
    m.box(31, -34, 12, 14.2, 1, 8, C.wood, 'p');
    for (const x of [17, 24, 31, 38, 45]) for (const y of [-36, -1]) beam(m, [x, y, 19], [x, -18.5, 35], .89, oak);
    if (stage < 4) return;
    thatch(m, 31, -18.5, 16.9, 18, 19.4, 16.7, false, 5.4);
    for (const y of [-11, -3.8]) {
      const z = y < -6 ? 29.6 : 23.1;
      beam(m, [15, y, z], [48, y, z], .52, C.wood2);
      for (let j = 0; j < 6; j++) {
        const x = 19 + j * 5.4;
        beam(m, [x - .49, y - .58, z + .63], [x + .49, y + .58, z - .43], .41, C.rope);
      }
    }
    for (const s of [-1, 1]) horn(m, [47, -18.5, 36.4], [0, s], .48);
    for (let i = 0; i < 4; i++) m.box(30, -5.5, 5.2 + i * 1.86, 10, 1.3, .85, i % 2 ? oak : C.pale, 'o');
    for (const x of [20, 40]) m.post(x, -4.8, 4, 8, .72, .65, C.wood2);
    m.box(31, -2.6, 18.9, 14.4, .73, .68, 'T');
  }

  function scaffold(m, stage) {
    boards(m, 10, 24, 5 - stage);
    for (let i = 0; i < 4 - stage; i++) log(m, -27, 10 + 5 * i, 3, 10, 2.3);
    for (const x of [-43, -12, 16, 44]) {
      m.post(x, 9, 0, 7, .76, .6, C.wood); m.post(x, 9, 5, 1.7, .88, .88, 'T');
    }
    if (stage === 0) return;
    const z = [0, 13, 25, 39][stage];
    for (const x of [-44, -31, -18, -5, 8]) {
      for (const y of [7, 13]) {
        m.post(x, y, 0, z + 5, .86, .7, C.wood); m.post(x, y, z - 1, 1.7, 1.04, 1, C.rope, 't');
      }
      if (x < 8) beam(m, [x, 13, 1], [x + 13, 13, z], .73, C.pale);
    }
    for (const y of [7.7, 10.1, 12.5]) m.box(-18, y, z, 27, 1.14, .6, C.pale, 'o');
    m.box(-18, 13, z + 4, 27, .52, .5, C.wood);
    for (const x of [-11, -6]) beam(m, [x, 21, 0], [x, 11, z + 2], .65, C.pale);
    for (let h = 2; h <= z + 2; h += 3) { const y = 21 - h * 10 / (z + 2); beam(m, [-11, y, h], [-6, y, h], .5); }
  }

  // Four identical sails make a quarter turn a seamless cycle. The sailcloth
  // bellies out between the spars and the lower lattice is left uncovered.
  function sails(m, tier, f) {
    const up = [0, -.36, Math.sqrt(1 - .36 ** 2)], out = [0, up[2], .36];
    for (let i = 0; i < 4; i++) {
      const a = (i + .46 - f) * PI / 2;
      const radial = add([cos(a), 0, 0], up, sin(a)), cross = add([-sin(a), 0, 0], up, cos(a));
      m.frame(cols(radial, out, cross), hub);
      m.box(13.3, 0, 0, 13.3, .61, .64, C.wood2, 'o');
      m.box(17.3, 0, -1.9, 9, .3, .34, C.pale, 'o');
      for (let j = 0; j <= 9; j++) m.box(8.4 + j * 1.96, 0, -.9, .23, .3, 1.46, C.rope);
      for (let j = 0; j < 4; j++) {
        const r = 8.5 + 5.73 * j;
        beam(m, [r, 0, -.55], [r, -.8, 6.9], .37, C.wood);
        if (j === 3) break;
        // A backing sheet closes the seams between the curved sail panels.
        m.box(r + 2.86, -.52, 3.37, 2.92, .24, 3.1, '#dac699', 'n');
        for (let k = 0; k < 4; k++) {
          const h = .68 + k * 1.49, bow = sin(PI * h / 6.3);
          m.box(r + 2.86, .9 * bow - h * .16, h + .47, 2.9, .39, .84, k === 3 ? '#dec697' : linen, 'n');
        }
        beam(m, [r, .47, .45], [r, .15, 6.5], .23, '#b59461');
      }
      beam(m, [8.4, -.85, 6.5], [25.8, -.85, 6.5], .24, C.rope);
      m.box(10.1, 1.15, 3.33, .61, .14, 2.85, 'T');
      m.box(6, 0, 0, 1, .8, .82, C.rope, 't');
    }
    m.frame(cols(X, out, up), hub);
    for (const [y, r, c] of [[1, 3.4, C.wood2], [1.8, 2.89, C.rope], [2.3, 2.23, oak], [2.8, 1.25, C.gold]])
      m.cyl(0, y - 1, 0, 0, y, 0, r, r, c, 'm');
    m.frame();
  }

  // A pair of yoked oxen pull the sweep. Their shoulders carry the traces;
  // hooves lift only on the return stroke, with a slower nod and tail flick.
  function ox(m, a, steps, light) {
    const coat = light ? '#e0ca9e' : '#a3582a', shade = light ? '#a5906d' : '#71381e';
    const bob = .28 * cos(2 * steps), nod = .48 * sin(steps + .7);
    const pos = [-26 + 12.5 * cos(a), 16.6 + 12.5 * sin(a), .5];
    m.frame(euler(a + PI / 2), pos);
    m.el(-.3, 0, 5.5 + bob, 5.26, 2.5, 2.78, coat, 'f');
    m.el(-3.8, 0, 5.75 + bob, 2.28, 2.52, 2.66, coat, 'f');
    m.el(3.35, 0, 6.2 + bob, 2.9, 2.52, 2.89, coat, 'f');
    for (const s of [-1, 1]) {
      for (const k of [-1, 1]) {
        const ph = steps + (s * k === 1 ? PI : 0) + k * .33, lift = Math.max(0, sin(ph)), x = k * 3.6;
        const knee = [x + .78 * cos(ph) + k * .55, s * 1.59, 2.86 + lift * .55];
        const hoof = [x + 1.49 * cos(ph), s * 1.7, .56 + 1.22 * lift];
        m.limb(x, s * 1.41, 5.4 + bob, ...knee, 1.13, .68, coat);
        m.limb(...knee, ...hoof, .66, .52, shade); m.el(...hoof, .85, .66, .56, C.dark);
      }
      beam(m, [3.5, s * 2.4, 8.3 + bob], [2.45, s * 2.12, 3.9 + bob], .4, C.wood2);
    }
    m.cyl(3.5, -3.65, 8.45 + bob, 3.5, 3.65, 8.45 + bob, .74, .74, C.pale, 'o');
    m.el(6.1, 0, 6.5 + nod, 2.5, 1.86, 2.15, coat, 'f');
    m.el(8, 0, 5.5 + nod, 1.54, 1.65, 1.21, shade);
    for (const s of [-1, 1]) {
      m.el(6.93, s * 1.63, 7 + nod, .36, .29, .35, C.dark);
      m.el(8.94, s * .74, 5.73 + nod, .38, .26, .29, C.dark);
      line(m, [[6, s, 7.6 + nod], [6.3, s * 2.5, 8 + nod], [7.1, s * 3.5, 9.7 + nod]], .8, .14, linen);
    }
    const whip = sin(steps * .5) + 1.38 * sin(steps);
    line(m, [[-5, 0, 6.7 + bob], [-6.2, whip * .4, 5], [-6, whip, 2.5]], .42, .28, shade);
    m.el(-6, whip, 2.4, .56, .56, .98, C.dark, 'f'); m.frame();
    return add(pos, mul(euler(a + PI / 2), [3.5, 3.6, 8.45 + bob]));
  }
  function sweep(m, tier, f) {
    const a = TAU * f, p = [-26, 16.6, 8];
    m.post(-26, 16.6, 0, 3, 4.5, 3.6, C.stone, 'x'); m.post(-26, 16.6, 2, 11, 2.44, 1.8, C.wood, 'p');
    for (let i = 0; i < 2; i++) {
      const end = ox(m, a + i * PI, a * 8 + i * PI / 2, i === 0);
      beam(m, p, end, .72, C.pale); beam(m, [-26, 16.6, 4], mix(p, end, .62), .52, C.wood2);
    }
    m.frame(euler(a), [-26, 16.6, 12]);
    ring(m, [0, 0, 0], X, Y, 6.1, 16, .87, C.wood2);
    for (let i = 0; i < 16; i++) {
      const b = i * PI / 8;
      if (i % 2 === 0) beam(m, [0, 0, 0], [6 * cos(b), 6 * sin(b), 0], .57, C.pale);
      m.box(6.7 * cos(b), 6.7 * sin(b), 0, .91, .55, .8, C.rope, 'o', 0, b);
    }
    m.post(0, 0, -.6, 2.7, 2.48, 2.21, C.wood); m.post(0, 0, 2, .6, 1.95, 1.93, iron, 'm'); m.frame();
  }

  function saw(m, tier, f) {
    // The handle, saw teeth and both workers share one sliding stroke. The log
    // is clamped in two trestles; the flying chips follow the cutting edge.
    const phase = TAU * f, stroke = 3.3 * sin(phase), dip = .42 * cos(phase * 2);
    for (const x of [22, 36]) {
      for (const s of [-1, 1]) beam(m, [x, 12 + s * 4.2, 0], [x, 12 - s * 2, 7.7], .9, C.wood2);
      m.box(x, 12, 4.35, .9, 4, .74, C.pale, 'o');
    }
    log(m, 29, 12, 7.2, 10, 2.75);
    const blade = 9.2 + dip;
    m.box(29, 12 + stroke, blade, .33, 10.5, 1.02, steel, 'm');
    for (let i = -8; i <= 8; i++) m.cyl(29, 12 + stroke + i, blade - .8, 29, 11.7 + stroke + i, blade - 1.7, .49, .04, iron, 'm');
    for (const s of [-1, 1]) {
      const y = 12 + s * 13.3, pull = -s * stroke;
      const pose = { ...STAND, at: [0, 0], sink: .62 + .32 * sin(phase * 2), lean: .82 + pull * .53, twist: s * .19 * cos(phase), nod: .45 + .24 * cos(phase),
        rf: [-2.45, 1.55, 0], lf: [2.38, -1.55, 0], rh: [3.1 + pull, 1.75, blade + .65], lh: [3.1 + pull, -1.75, blade + .65] };
      const hands = man(m, 29, y, -s * PI / 2, pose, { head: s > 0 ? 'straw' : 'scarf', apron: true, sleeve: linen, tunic: s > 0 ? 'T' : '#69805c' });
      beam(m, hands.r, hands.l, .61, C.wood2);
    }
    m.el(29, 13, 1, 4.72, 4.45, 1.42, C.straw, 'y');
    for (let i = 0; i < 14; i++) {
      const q = (f * 2 + rand(i)) % 1, s = cos(phase - PI * q) > 0 ? 1 : -1;
      m.el(29 + (rand(i + 7) - .5) * 8 * q, 12 + s * (2 + 4 * q), 8.6 + 2 * q - 9 * q * q, .32, .49, .36, C.straw);
    }
  }

  // The rope length, crank, operator's grip and load all follow the same lift.
  function derrick(m, tier, f) {
    const lift = bump(f, .05, .92), sway = sin(TAU * f * 2) * lift;
    const z = 3.4 + 10.8 * lift, x = 10 + 1.12 * sway, y = 33.4 - .86 * lift;
    const a = lift * TAU * 1.5, grip = [1.2 + 2.6 * cos(a), 36.3, 8.2 + 2.6 * sin(a)];
    for (const s of [-1, 1]) {
      beam(m, [s * 3, 30, 0], [0, 30, 19], 1.02); beam(m, [0, 30 + s * 5, 0], [0, 30, 16], .89, C.pale);
      beam(m, [0, 30 + s * 1.2, 16], [10, 33.4 + s * .74, 25], .86, C.pale);
      beam(m, [x + s * 5, y, z], [x, y, z + 5], .36, C.rope);
    }
    m.post(0, 30, 0, 23, 1.2, .94, C.wood2);
    beam(m, [0, 30, 22.8], [10, 33.4, 25.7], .38, C.rope);
    beam(m, [10, 33.4, 25], [x, y, z + 5], .37, C.rope);
    beam(m, [0, 30, 22], [1.2, 33, 8.2], .35, C.rope);
    m.cyl(10, 32.4, 25, 10, 34.4, 25, 1.41, 1.41, C.wood2); m.el(10, 34.5, 25, .68, .35, .68, C.gold, 'm');
    m.cyl(1.2, 30, 8.2, 1.2, 35.3, 8.2, 2.14, 2.14, C.rope, 't');
    beam(m, [1.2, 35.3, 8.2], grip, .51, iron);
    log(m, x, y, z, 8, 2.48);
    for (const s of [-1, 1]) m.cyl(x + s * 4.6, y, z, x + s * 5.4, y, z, 2.65, 2.65, C.rope, 't');
    const hand = man(m, 1.6, 41.2, -PI / 2, { ...STAND, lean: 1.3 + .36 * cos(a), sink: .72 - .53 * sin(a), nod: .44 - .33 * sin(a),
      rh: [4.4, grip[0] - 1.6, grip[2]], lh: [3.1, -1.9, 9.1], twist: .15 * sin(a) }, { head: 'straw', sleeve: linen, beard: C.wood2 });
    beam(m, grip, hand.r, .58, C.pale);
  }

  function mill(m, tier, live, stage = 4) {
    yard(m, stage); tower(m, stage); longhouse(m, stage); shed(m, stage);
    if (stage < 4) { scaffold(m, stage); return; }
    m.post(-44, 3, 0, 21, .61, .47, C.wood2); m.el(-44, 3, 21, .83, .83, .94, C.gold, 'm');
    // Shaft from the sweep to a bearing on the front of the mill.
    beam(m, [-26, 16.6, 14], [-11, 3.5, 13.3], .86, oak);
    m.cyl(-11, 2.5, 13.3, -11, 4.5, 13.3, 2.3, 2.3, C.wood2, 'm');
    m.el(-11, 4.6, 13.3, 1.25, .6, 1.25, C.gold, 'm');
    for (const [x, y] of [[-2, 17], [5, 15], [9, 19]]) barrel(m, x, y, 2.4, 5.8);
    for (let i = 0; i < 8; i++) m.box(16 + 3 * rand(i), 12 + 7 * rand(22 + i), 1.4, 2.35, .45, .35, C.pale, 'o', .12, i * 1.6);
    if (!live) for (const p of parts) p.build(m, tier, 0);
  }

  const part = (id, n, fps, box, build, shadow = false) => ({ of: 'mill', id, n, fps, box: () => box, build, shadow });
  const parts = [
    part('sails', 40, 22, [-62, -93, -2, -30], sails),
    part('banner', 20, 10, [-52, -16, -35, 5], (m, t, f) => hang(m, -44, 3.4, 19.8, 3.45, 13, f, .4)),
    part('sweep', 144, 15, [-48, -11, 2, 40], sweep, true),
    part('saw', 24, 18, [12, -18, 58, 32], saw, true),
    part('derrick', 56, 12, [-10, 3, 37, 46], derrick, true),
  ];
  BM.wick.mill = mill;
  return { parts: () => parts, FIRES: [], LANTERNS: [[-8.3, 3.5, 16.8], [8.3, 3.5, 16.8]], SMOKE: [[6, -32, 57.4]],
    iconBox: [-75, -94, 69, 50], buildHeights: [62, 76, 89, 106], height: () => 105 };
}
