// Concord Foundry. The stone furnaces sit forward of the thatched roofs, with
// two tapping floors and a travelling ladle between the hearth and casting beds.
function createWickFoundry({ STAND, man, hang, smith }) {
  const { C, thatch, gableTrim, horn, wheel, line, barrel, basket, bush, lantern } = WickHall.kit;
  const { add, mix, mul, euler, track, bump, clamp } = Swordsman.kit;
  const { sin, cos, PI } = Math, TAU = PI * 2, rand = i => R3.hash3(i, 83, 17);
  const iron = '#494449', rim = '#938375', brick = '#98593a', soot = '#271f21', bone = '#ecdaad';
  const orange = '#ff6414', yellow = '#ffbd30', white = '#fff09b';
  const beam = (m, a, b, r = .72, c = C.wood) => m.cyl(...a, ...b, r, r, c, 'o');
  const stacks = [ { x: -6, y: -7, h: 81, r: 11 }, { x: 13, y: -14, h: 62, r: 8.5 } ];
  const apron = { apron: true, tunic: '#95532e', sleeve: '#dbc7a1', beard: C.wood2 };

  function skull(m, x, y, z) {
    m.el(x, y, z, 1.65, 1.15, 2.05, bone, 'n');
    m.cyl(x, y, z, x, y + .55, z - 3.25, 1.4, .65, bone, 'n');
    for (const s of [-1, 1]) {
      m.el(x + s * .83, y + .97, z, .46, .38, .67, C.dark);
      line(m, [[x + s, y, z + 1.1], [x + 2.85 * s, y, z + 1.45], [x + 3.36 * s, y, z + 3.4]], .69, .14, C.rope, 'n');
    }
  }
  function arch(m, x, y, z, r, c) {
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) m.box(x + s * r, y, z - (i + .5) * r / 2, 1.1, 1, r * .23, c, 'n');
    for (let i = 0; i <= 8; i++) {
      const a = i * PI / 8;
      m.box(x + r * cos(a), y, z + r * sin(a), i === 4 ? 1.55 : 1.06, 1.1, r * .186, i === 4 ? C.pale : c, 'n', a);
    }
  }
  function hall(m, stage) {
    m.box(-28, -22, 2.6, 16.5, 20, 2.6, C.stone2, 'x');
    m.box(2, -31, 2.6, 18, 10, 2.6, C.stone2, 'x');
    for (let i = 0; i < 3; i++) m.box(-29, -.5 + i * 1.82, 2.35 - .72 * i, 6.6, 1, 2.35 - .72 * i, C.stone, 'x');
    if (!stage) return;
    const top = stage === 1 ? 13 : 24;
    for (const [x, y, w, d] of [[-28, -22, 15.8, 19.6], [1, -31, 18, 9.8]]) {
      for (const s of [-1, 1]) {
        m.box(x, y + s * (d - 1), top / 2, w, 1, top / 2, C.stone, 'b');
        m.box(x + s * (w - 1), y, top / 2, 1, d, top / 2, C.stone2, 'b');
      }
      for (let i = -1; i <= 1; i++) m.box(x, y + i * d * .61, top, w, .86, .81, C.wood, 'o');
      for (let i = 0; i < 5; i++) m.box(x - w + 2.1 + 2.65 * i, y, top + 1.1, 1.24, d - 1, .42, i % 2 ? C.pale : C.wood, 'o');
    }
    for (const s of [-1, 1]) {
      for (const y of [-41, -28, -15, -2]) {
        m.post(-28 + s * 15.5, y, 4, 21, 1, 1, C.wood2);
        if (stage >= 2) beam(m, [-28 + s * 17, y, 23], [-28, y, 50], 1, C.pale);
      }
      m.box(-28 + s * 15.5, -21, 24, 1, 20.7, 1, C.wood, 'o');
    }
    if (stage < 2) return;
    m.box(-28, -2, 23.5, 16.6, 1.13, 1.2, C.wood2, 'o');
    m.box(-29, -2, 10.1, 4.7, 1, 5.6, C.wood2, 'p');
    m.cyl(-29, -2.6, 15, -29, -1, 15, 4.7, 4.7, C.wood2, 'p');
    arch(m, -29, -1.1, 14.6, 5.65, '#b4a795');
    m.box(-29, -.95, 12, .26, .33, 7.45, C.dark);
    for (const s of [-1, 1]) {
      for (const z of [7.3, 14.8]) m.box(-29 + s * 3.2, -.7, z, 1.62, .31, .42, iron, 'm');
      m.el(-29 + s * 1.2, -.7, 11.3, .43, .45, .74, C.gold, 'm');
    }
    m.gable(-28, -3.1, 24, 16.1, 1.3, 26, C.wick2, 'w', true);
    beam(m, [-28, -42, 50], [-28, -1, 50], 1.1);
    for (const s of [-1, 1]) for (let i = 1; i < 4; i++) {
      const x = -28 + s * 4.35 * i, z = 50 - 6.87 * i;
      beam(m, [x, -42, z], [x, -1, z], .78, C.pale);
      beam(m, [x, -1, z], [-28, -1, 24.5], .52, C.pale);
    }
    if (stage < 3) return;
    thatch(m, 0, -31, 19, 12.6, 22, 22, false);
    thatch(m, -28, -22, 22.4, 18.8, 22.8, 28, true, 6.5);
    gableTrim(m, -28, 1, 18.8, 22.8, 28, .66);
    m.cyl(-28, -1.9, 32.5, -28, -.5, 32.5, 7, 7, C.dark);
    wheel(m, [-28, .15, 32.5], 6.4, 12); m.el(-28, 1, 32.5, 1.45, .9, 1.45, C.gold, 'm');
    if (stage === 4) for (const s of [-1, 1]) skull(m, -29 + s * 10, -.8, 16.6);
  }

  function shop(m, stage) {
    m.box(32, -22, 1.25, 14.4, 16.4, 1.25, C.stone, 'x');
    if (!stage) return;
    for (const x of [19, 32, 45]) for (const y of [-37, -6]) {
      m.post(x, y, 2, 19, 1.1, .97, C.wood2);
      beam(m, [x, y, 14], [x + (x === 45 ? -5 : 5), y, 20]);
      m.post(x, y, 1, 3, 1.55, 1.48, C.stone2, 'x');
    }
    for (const y of [-37, -6]) m.box(32, y, 20.2, 14.6, 1, 1, C.wood, 'o');
    if (stage < 2) return;
    m.box(32, -37, 11, 13, .8, 9, C.wick, 'w');
    for (const x of [19, 25, 32, 39, 45]) for (const y of [-38, -5]) beam(m, [x, y, 20], [x, -21.5, 37], .88, C.pale);
    m.box(32, -21.5, 37, 15, 1, .92, C.wood2);
    if (stage < 4) return;
    thatch(m, 32, -21.5, 15.2, 17.8, 19.7, 17.5, false, 5.1);
    for (const s of [-1, 1]) horn(m, [46.8, -21.5, 37.6], [0, s], .54);
    // Slatted roof vent, small chimney and the hanging straw guardians.
    m.box(34, -12.6, 29.2, 5.65, 4.55, .58, soot, '', -.74, PI / 2);
    for (let i = -2; i <= 2; i++) m.box(34, -12.6 + i * 1.44, 30 - i * 1.3, 5.7, .41, .46, C.pale, 'o');
    for (const x of [30, 38]) beam(m, [x, -16, 33.5], [x, -9.3, 27.5], .61, C.wood);
    m.box(26, -26, 37, 2.48, 2.48, 7, C.stone2, 'b'); m.box(26, -26, 44, 2.9, 2.9, .75, C.stone, 'x'); m.box(26, -26, 44.8, 2, 2, .2, soot);
    m.box(32, -5.5, 18, 13.6, .67, .83, 'T'); lantern(m, 26, -4.8, 12);
    for (const x of [35, 38.5, 42]) {
      m.post(x, -5, 12, 6, .22, .22, C.rope); m.el(x, -5, 12, .74, .74, .86, C.straw, 'y');
      m.post(x, -5, 7.7, 3.8, 1.1, .51, C.straw, 'y'); beam(m, [x - 1.55, -5, 10.7], [x + 1.55, -5, 10.7], .31, C.rope);
      m.post(x, -5, 9, .62, 1, 1, 'D');
    }
  }

  function furnace(m, { x, y, h, r }, stage) {
    const post = (z, height, a, b, c, tx) => m.post(x, y, z, height, r * a, r * b, c, tx);
    post(0, 4, 1.1, 1.08, C.stone2, 'x');
    if (!stage) return;
    post(4, 14, 1.03, .96, brick, 'b'); post(17.9, 9.2, .97, .71, '#8b523c', 'b');
    const top = [0, 27, h * .62, h * .9, h][stage], radius = z => .71 - .26 * (z - 27) / (h - 27);
    if (stage >= 2) {
      const seam = Math.min(top, h * .6);
      post(27, seam - 27, .71, radius(seam), '#815847', 'b');
      if (top > seam) post(seam, top - seam, radius(seam), radius(top), '#918574', 'b');
      for (const z of [28, h * .61, h - 4]) if (z < top) post(z, 1.04, radius(z) + .04, radius(z) + .04, iron, 'm');
    }
    post(top - .15, .45, radius(top) * .8, radius(top) * .8, soot);
    const face = y + r;
    m.box(x, face - .39, 10.9, 3.58, .68, 3.6, soot);
    m.cyl(x, face - 1.1, 14.3, x, face + .34, 14.3, 3.6, 3.6, soot);
    arch(m, x, face + .26, 14.3, 4.2, '#ac7250');
    if (stage < 4) return;
    post(h - 1.8, 1.5, .55, .54, C.stone2, 'x'); post(h - .3, 1.7, .5, .5, C.stone, 'b');
    post(h + 1.4, .25, .4, .4, soot); post(h + 1.66, .14, .3, .3, '#ff5420', 'g');
    m.box(x, face + .36, 11, 3, .38, 3.2, orange, 'g'); m.cyl(x, face, 14.2, x, face + .77, 14.2, 3, 3, orange, 'g');
    m.el(x, face + .85, 12.3, 2.24, .52, 3.8, yellow, 'g');
    m.box(x, face + 4.8, 8.7, 2.2, 4.7, .74, iron, 'm', -.16, PI / 2);
    for (const s of [-1, 1]) beam(m, [x + s * 1.57, face, 10], [x + s * 1.57, face + 9, 8.7], .55, rim);
    m.box(x, face + 10.3, 2.6, 4.6, 3.4, 2.5, '#7a5843', 'b');
    m.box(x, face + 10.3, 5.3, 4.85, 3.6, .58, iron, 'm'); m.box(x, face + 10.3, 5.98, 3.99, 2.81, .2, orange, 'g');
  }

  function yard(m, stage) {
    m.el(0, 10, -.54, 49, 39, 1.32, '#a58a66', 'n');
    m.box(-28, 20, .22, 6.9, 26, .58, '#a79c84', 'x');
    m.el(15, 23, -.27, 28, 14.5, .96, '#8a704f', 'n');
    for (const [x, y, w, d] of [[-46, 18, 1.6, 22], [-42, 41, 5.6, 1.7], [-1, 43, 18.8, 1.8], [46, 17, 1.8, 23], [41, 41, 6.8, 1.7]]) {
      m.box(x, y, 3.1, w, d, 3.1, C.stone2, 'x');
      const n = Math.ceil(Math.max(w, d) / 2.9);
      for (let i = 0; i < n; i++) {
        const u = 2 * (i + .5) / n - 1;
        m.box(x + (w > d ? u * w : 0), y + (d > w ? u * d : 0), 6.32, w > d ? w / n - .08 : w + .15, d > w ? d / n - .08 : d + .15, .74 + rand(i) * .42, C.stone, 'n');
      }
    }
    // Banks of iron ore and coal, depleted construction stock, woven skips.
    for (const [x, y, c] of [[-40, 19, '#844630'], [40, 31, '#3a3437']]) {
      for (let i = 0; i < 26; i++) {
        const a = i * 2.4, r = Math.sqrt(i / 26), k = 1.7 + rand(i);
        m.el(x + r * 4.4 * cos(a), y + r * 7 * sin(a), 1.28 + (1 - r) * 5.8, k, k, k * .88, c, 'n');
      }
      basket(m, x, y + 7.8, 2.75, 4.1);
      for (let i = 0; i < 5; i++) m.el(x + 1.35 * cos(i * 1.3), y + 7.8 + 1.35 * sin(i * 1.3), 4.66, 1, 1, 1, c, 'n');
    }
    barrel(m, -41, 4, 2.5, 6); barrel(m, -15, 36, 2.8, 6); bush(m, 47, 41, 3.4);
    if (stage < 4) return;
    // Carved gate, trophies and finished bucklers hung on the low wall.
    for (const x of [-36, -21]) {
      m.post(x, 41, 0, 15, 1.29, 1.15, C.wood2); skull(m, x, 42.2, 12);
      m.box(x, 37.8, 4.75, .66, 3.2, 4.75, C.wood, 'p');
      beam(m, [x + .67, 41, 1], [x + .67, 34.6, 8.5], .5, C.pale);
    }
    thatch(m, -28.5, 41, 10.1, 5.3, 15, 6.5, false, 5.5);
    for (const x of [-43, -36]) {
      m.cyl(x, 42, 4, x, 43.3, 4, 3.7, 3.7, rim, 'm'); m.cyl(x, 43, 4, x, 43.6, 4, 3.25, 3.25, x === -43 ? 'T' : C.gold, 'p');
      m.el(x, 43.6, 4, 1.31, .86, 1.31, iron, 'm');
    }
    // Tool bench and a rail of tongs and horseshoes.
    m.box(1, 36, 6.3, 12, 3.1, .73, C.pale, 'o');
    for (const x of [-9, 11]) {
      m.post(x, 36, 0, 7, .85, .85, C.wood2); m.post(x, 33, 0, 14, .7, .6, C.wood);
    }
    beam(m, [-10, 33, 13], [12, 33, 13]);
    for (let i = 0; i < 5; i++) {
      const x = -6.7 + i * 3.8;
      if (i % 2) for (const s of [-1, 1]) beam(m, [x + s, 33.6, 8], [x - s * .85, 33.6, 13.4], .31, iron);
      else line(m, [[x - 1.2, 33.6, 13.2], [x - 1.5, 33.6, 11], [x, 33.6, 10], [x + 1.5, 33.6, 11], [x + 1.2, 33.6, 13.2]], .46, .46, iron, 'm');
    }
    for (let j = 0; j < 4; j++) m.box(-5 + j * 3.8, 37, 7.56, 1.53, .88, .58, j % 2 ? rim : C.gold, 'm');
    // Forge under the open shed, quench trough and anvil.
    m.box(32, -9, 6.3, 5, 4.4, 4.7, C.stone2, 'b'); m.box(32, -4.45, 8, 3.51, .6, 2.32, orange, 'g');
    m.box(32, -4, 10.7, 4.8, 1.1, .77, C.stone, 'b');
    m.box(35, 2, 2.8, 7.7, 3.55, 2.6, C.wood2, 'p'); m.box(35, 2, 5.64, 8, 3.8, .49, rim, 'm');
    m.box(35, 2, 6.14, 7.23, 3.05, .2, '#66939a', 'm');
    m.post(31, 14, 0, 3, 2.6, 2.4, C.wood, 'p'); m.box(31, 14, 3.8, 1.4, 1.1, 1, iron, 'm');
    m.box(31, 14, 5.3, 3, 1.5, .8, iron, 'm'); m.cyl(28.4, 14, 5.3, 26, 14, 5.6, 1.1, .3, rim, 'm');
    m.post(-46, 11, 0, 24, .66, .53, C.wood2); m.el(-46, 11, 24.4, .84, .84, 1.13, C.gold, 'm');
  }

  function scaffold(m, stage) {
    for (let i = 0; i < 4 - stage; i++) for (let j = 0; j < 3; j++) m.box(-6 + rand(j), 26 + j * 2.55, 1.5 + 1.8 * i, 9.5, 1.2, .85, i % 2 ? C.wood : C.pale, 'o');
    for (let i = 0; i < 3; i++) for (let j = 0; j < 5; j++) m.box(14 + j * 3.6 + (i % 2) * 1.5, 30, 1.6 + 2 * i, 1.69, 2.4, .91, brick, 'n');
    if (!stage) return;
    const z = [0, 15, 30, 46][stage];
    for (const x of [-18, -5, 8, 21, 34]) {
      for (const y of [7, 13]) {
        m.post(x, y, 0, z + 5, .88, .7, C.wood); m.post(x, y, z - 1.2, 1.55, 1.08, 1, C.rope, 't');
      }
      if (x < 34) beam(m, [x, 13, 1], [x + 13, 13, z], .64, C.pale);
    }
    for (const y of [7.7, 10, 12.3]) m.box(8, y, z, 27, 1.09, .65, C.pale, 'o');
    m.box(8, 13, z + 4, 27, .55, .5, C.wood);
    for (const x of [-16, -11]) beam(m, [x, 23, 0], [x, 11, z + 2], .61, C.pale);
    for (let i = 2; i < z + 2; i += 3) { const y = 23 - 12 * i / (z + 2); beam(m, [-16, y, i], [-11, y, i], .46); }
  }

  // Draw the jib with its moving tackle, in front of the furnace channels.
  function crane(m) {
    for (const s of [-1, 1]) {
      beam(m, [-18 + s * 4, 21, 0], [-18, 21, 16], 1.11);
      m.post(-18, 21 + s * 2.2, 0, 38, 1.06, .91, C.wood);
      beam(m, [-18, 21 + s * 2.2, 26], [-10, 20, 38], .84, C.pale);
    }
    beam(m, [-21, 21, 36], [17, 20, 44], 1.13, C.wood2);
    beam(m, [-18, 21, 40], [17, 20, 44.9], .34, C.rope);
    m.post(-18, 21, 26, 14, .86, .76, C.wood2);
    for (const z of [35.8, 37.3]) m.post(-18, 21, z, 1, 2.94, 3, C.rope, 't');
    m.cyl(-18, 19.3, 9, -18, 24.2, 9, 2.24, 2.24, C.rope, 't');
    beam(m, [-18, 21, 9], [-18, 21, 40], .39, C.rope);
  }

  function spatter(m, p, f, reach) {
    for (let i = 0; i < 9; i++) {
      const t = (f + rand(i)) % 1, a = i * 2.4, r = reach * (.45 + .55 * rand(i + 9)), k = .53 * (1 - t);
      const at = q => add(p, [q * r * cos(a), q * r * sin(a), r * (2.1 * q - 2.45 * q * q)]);
      m.cyl(...at(t), ...at(t + .12), k, k * .3, i % 3 ? yellow : orange, 'g');
    }
  }
  function tapping(m, tier, f) {
    for (const [i, { x, y, r }] of stacks.entries()) {
      const phase = f + i * .45, face = y + r, wave = sin(TAU * phase);
      const lip = [x, face + 9, 9.18], pool = [x, face + 10.3, 6.32];
      m.cyl(x, face + 1, 10.5, ...lip, 1.11, 1.04, orange, 'g');
      m.cyl(x, face + 1, 11.1, ...add(lip, [0, 0, .53]), .63, .63, yellow, 'g');
      for (let j = 0; j < 4; j++) {
        const u = (phase * 2 + j * .25) % 1;
        m.el(x + .34 * sin(2 * TAU * u), face + 1 + 8 * u, 11.61 - 1.45 * u, .29, .82, .24, white, 'g');
      }
      m.cyl(...lip, ...pool, .98 + .2 * wave, .83, yellow, 'g');
      m.el(...pool, 3.55, 2.23, .49, yellow, 'g'); m.el(...add(pool, [0, 0, .33]), 1.96 + .52 * wave, 1.42, .45, white, 'g');
      spatter(m, pool, phase * 3, 3.7);
    }
  }
  function quench(m, tier, f) {
    const dip = bump(f, .09, .76), splash = bump(f, .27, .49), ripple = clamp((f - .27) / .64, 0, 1);
    const worker = man(m, 44, .1, PI, { ...STAND, lean: .5 + 1.63 * dip, sink: 1.48 * dip, nod: .44 * dip,
      twist: -.17 + .39 * dip, rh: [3.6 + dip, -1.4, 12.6 - 5 * dip], lh: [2.9, -3.4, 10.7 - 2.8 * dip] },
    { ...apron, tunic: '#68734c', hair: C.wood2 });
    const end = [34.7, 2, 12.6 - 7.42 * dip];
    for (const hand of [worker.l, worker.r]) beam(m, hand, mix(hand, end, .86), .39, iron);
    if (end[2] > 6.33) m.cyl(...end, ...mix(end, worker.r, .34), .64, .68, f < .36 ? yellow : rim, f < .36 ? 'g' : 'm');
    if (ripple > 0 && ripple < 1) for (let i = 0; i < 10; i++) {
      const a = TAU * i / 10, r = 1 + 2.55 * ripple, k = .28 * (1 - ripple);
      m.el(34.7 + r * cos(a), 2 + .74 * r * sin(a), 6.6, k * 2, k, k, '#a1d5e2', 'm');
    }
    if (splash) for (let i = 0; i < 6; i++) {
      const a = i * 2.4, k = .34 * splash;
      m.el(35 + 2 * cos(a), 2 + 2 * sin(a), 6.6 + splash * (1.3 + rand(i) * 2), k, k, k * 1.47, '#bfe3ed', 'm');
    }
  }

  // Lift clear, traverse along the jib, tip, let the last drops fall and return.
  // The chain, tilt lever, smith's hands and liquid all use the same pivots.
  const cycle = track({ x: 3.2, z: 12.8, tilt: 0, flow: 0 }, [
    [0, {}], [.13, { z: 18 }], [.27, { x: 10.4, z: 18.5, tilt: .09 }],
    [.36, { x: 10, z: 16, tilt: .84 }], [.41, { x: 10, z: 15.6, tilt: 1.18, flow: 1 }],
    [.59, { x: 10, z: 15.6, tilt: 1.35, flow: .85 }], [.67, { x: 10, z: 16, tilt: .97 }],
    [.76, { x: 10, z: 18.3, tilt: .1 }], [.91, { x: 3, z: 17 }], [1, {}],
  ]);
  function casting(m, tier, f) {
    crane(m);
    const { x, z, tilt, flow } = cycle(f), y = 20 + .42 * sin(TAU * 3 * f), p = [x, y, z];
    const R = euler(0, 0, -tilt), lip = add(p, mul(R, [0, 4, 3.1])), hook = [x, 20, 40.9 + (x - 3) * .21];
    m.cyl(x, 18.8, hook[2], x, 21.2, hook[2], 1.86, 1.86, iron, 'm'); m.el(x, 21.3, hook[2], .86, .46, .86, C.gold, 'm');
    const link = [x, y, z + 6.2];
    beam(m, hook, link, .41, iron);
    const length = hook[2] - link[2];
    for (let i = 1; i < length; i += 1.48) m.el(...mix(link, hook, i / length), .63, .56, .36, rim, 'm');
    for (const s of [-1, 1]) {
      const pin = add(p, [4.05 * s, 0, 0]);
      beam(m, pin, add(link, [2.5 * s, 0, 0]), .44, iron); beam(m, add(link, [2.5 * s, 0, 0]), link, .47, iron);
      m.el(...pin, .92, .92, .92, C.gold, 'm');
    }
    m.frame(R, p);
    m.post(0, 0, -3.5, 6.6, 2.74, 4.14, '#81553a', 'b');
    for (const [h, r] of [[-3, 3.18], [.3, 3.88], [2.7, 4.42]]) m.post(0, 0, h, .68, r, r, iron, 'm');
    m.post(0, 0, 3.4, .22, 3.72, 3.72, orange, 'g'); m.el(0, .64, 3.63, 2.91, 2.52, .26, yellow, 'g'); m.frame();
    const bed = [10, 26, 4.7], hot = bump(f, .32, .97);
    for (const i of [-1, 0, 1]) {
      m.box(10 + 7.6 * i, 26, 2.54, 3.43, 2.89, 2.1, '#ab835d', 'n');
      m.box(10 + 7.6 * i, 26, 4.52, 3.57, 3.08, .39, iron, 'm');
      m.box(10 + 7.6 * i, 26, 4.99, 2.71, 2.13, .2, i ? '#823119' : hot > .12 ? '#fc4a10' : '#933115', 'g');
    }
    if (hot > .02) m.el(10, 26, 5.28, 2.72 * hot, 1.97 * hot, .38, yellow, 'g');
    if (flow > .02) {
      const hit = add(bed, [.34 * sin(TAU * 8 * f), 0, .79]);
      const mid = add(mix(lip, hit, .36), [0, 1.03, 1.36]);
      line(m, [lip, mid, hit], 1.14 * flow, .79 * flow, orange, 'g');
      line(m, [lip, mid, hit].map(q => add(q, [0, .46 * flow, .24])), .67 * flow, .46 * flow, white, 'g');
      spatter(m, hit, f * 6, 4.6 * flow);
    }
    // Lever extends from the right trunnion to the operator.
    const grip = [21, 20 + 2.4 * sin(tilt), 10.8 - 3.4 * tilt], tool = add(p, [4, 0, 0]);
    const worker = man(m, 25, 22, PI, { ...STAND, lean: 1 + .74 * tilt, sink: .87 * tilt, nod: .42 * tilt, twist: .32 * sin(tilt),
      rh: [4, 22 - grip[1], grip[2]], lh: [3, -1.45, 8.73 - .68 * tilt] }, { ...apron, head: 'scarf' });
    beam(m, tool, worker.r, .54, iron); beam(m, worker.r, worker.l, .56, C.wood2);
    const turn = (z - 12.8) * .61;
    m.frame(euler(0, turn), [-18, 24.6, 9]); wheel(m, [0, 0, 0], 6.53, 10);
    m.cyl(4, 0, 0, 4, 2, 0, .61, .61, C.pale); m.frame();
    const crank = [-18 + 4 * cos(turn), 26.6, 9 - 4 * sin(turn)];
    man(m, -18, 30.6, -PI / 2, { ...STAND, lean: 1.2 + .53 * sin(turn), nod: .35 + .26 * sin(turn), sink: .66 + .56 * sin(turn),
      rh: [4, crank[0] + 18, crank[2]], lh: [3.2, -2.3, 9], twist: .37 * cos(turn) }, { ...apron, head: 'straw', tunic: 'T' });
  }

  // Short plumes of steam follow the dipping billet. Use the same clock as
  // the cached animation so a hidden building never emits lingering particles.
  let mist;
  function effects(c, x, y, time) {
    const f = time / 4 % 1;
    if (f < .27 || f > .81) return;
    if (!mist) {
      mist = document.createElement('canvas'); mist.width = mist.height = 48;
      const ctx = mist.getContext('2d'), g = ctx.createRadialGradient(24, 24, 0, 24, 24, 24);
      g.addColorStop(0, '#d5eef3'); g.addColorStop(.4, '#cee7ed88'); g.addColorStop(1, '#e0f3ff00');
      ctx.fillStyle = g; ctx.fillRect(0, 0, 48, 48);
    }
    c.save();
    for (let i = 0; i < 8; i++) {
      const q = (f - .27 - i * .028) / .34;
      if (q < 0 || q > 1) continue;
      const r = 2.4 + 5 * q, dx = (rand(i) - .5) * (4 + 8 * q) + 2 * sin(q * 5 + i);
      c.globalAlpha = .57 * sin(PI * q);
      c.drawImage(mist, x + 35 + dx - r, y - 3 - q * 15 - r, r * 2, r * 2);
    }
    c.restore();
  }

  function foundry(m, tier, live, stage = 4) {
    yard(m, stage); hall(m, stage); shop(m, stage);
    for (const stack of stacks) furnace(m, stack, stage);
    if (stage < 4) { scaffold(m, stage); return; }
    if (!live) for (const part of parts) part.build(m, tier, part.id === 'casting' ? .48 : 0);
  }
  const part = (id, n, fps, box, build, shadow = false) => ({ id, of: 'smithy', n, fps, box: () => box, build, shadow });
  const parts = [
    part('banner', 20, 10, [-55, -10, -37, 12], (m, t, f) => hang(m, -46, 11, 22, 4.36, 16, f, .5)),
    part('taps', 30, 15, [-14, -17, 21, 16], tapping),
    part('quench', 48, 12, [27, -19, 52, 10], quench),
    part('hammer', 30, 16, [18, -8, 61, 26], smith, true),
    part('casting', 96, 16, [-28, -18, 32, 37], casting),
  ];
  BM.wick.smithy = foundry;
  return {
    parts: () => parts, effects, iconBox: [-66, -81, 64, 49], buildHeights: [57, 72, 92, 96], height: () => 98,
    FIRES: [...stacks.map(({ x, y, h }, i) => [x, y - (h + 1.8) * .75, i ? 6 : 9, i ? 4 : 6]), [32, -8.7, 4.8, 3]],
    SMOKE: [...stacks.map(({ x, y, h }) => [x, y, h + 2]), [26, -26, 45]],
    LANTERNS: [[26, -4.8, 12], ...stacks.map(({ x, y, r }) => [x, y + r, 12])],
  };
}
