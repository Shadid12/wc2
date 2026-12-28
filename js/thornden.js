// Thorn Den. A lookout grown through two bark-roofed lodges, with a fenced
// drill yard in front. Only the standards and the two spears need pose sprites.
const ThornDen = (() => {
  const { sin, cos, PI } = Math, TAU = 2 * PI, rnd = i => R3.hash3(i, 23, 12);
  const { line, barrel, lantern, arch } = WickHall.kit;
  const { cap, standard, fronds, gallery, haze } = GloamHall.kit;
  const { track, mix } = Swordsman.kit;
  const bark = '#885137', wood = '#b37a45', dark = '#48251e', pale = '#edbd79', moss = '#84a63d';
  const bronze = '#e9a449', amber = '#ffac35', steel = '#c5dae4';
  const sides = [-1, 1], flags = sides.map(s => ({ x: 27 * s, y: -13, z: 94, phase: s * .75 }));
  const pods = [[23, 11, 4], [30, 7, 5.6], [38, 9, 4.7], [32, 15, 3.5]];
  const lamps = [[-33, 1, 14], [15, 1, 14], [22, 45, 12], [40, 45, 12]];

  function briar(m, path, r) {
    line(m, path, r, r * .55, '#687e33', 'moss');
    for (let i = 1; i < path.length; i++) {
      const [x, y, z] = mix(path[i - 1], path[i], .6);
      m.cyl(x, y, z, x + (i % 2 ? -2 : 2), y + 1.8, z + 3 * r, r * .8, .06, pale, 'n');
    }
  }

  function tower(m) {
    m.cyl(0, -14, 0, 0, -20, 68, 17, 10, bark, 'e');
    for (const s of sides) {
      line(m, [[s * 7, -16, 66], [s * 9, -9, 42], [s * 8, 0, 17], [s * 10, 4, 5], [s * 16, 9, .6]], 4, .6, moss, 'moss');
      briar(m, [[s * 8, 4, 2], [s * 10, 2, 16], [s * 6, 0, 29], [s * -4, -3, 41], [s * -10, -7, 50], [s * -8, -11, 63]], 1.55);
    }
    for (const [x, y, z, r] of [[-14, -9, 49, 9], [13, -9, 43, 7.6], [15, -12, 54, 6.1], [-6, -1, 36, 5]]) {
      m.cyl(x * .6, y - 3, z - 11, x, y, z, 3, 2, wood, 'e');
      cap(m, x, y, z, r, '#cd673b');
    }
    // Golden throat and flared gills above the torch rail.
    gallery(m, 0, -20, 68, 16);
    m.post(0, -20, 68, 24, 6.6, 4.5, '#ed933a', 'g');
    for (let i = 0; i <= 8; i++) {
      const a = i * PI / 8, x = cos(a), y = sin(a);
      m.cyl(6.5 * x, -20 + 6.5 * y, 68, 6 * x, -20 + 6 * y, 85, .85, .35, '#ffdb8e', 'n');
    }
    for (const s of sides) {
      const at = (x, z) => [s * x, -13, z];
      line(m, [at(11, 68), at(13, 86), at(17, 95)], 1.5, .7, wood);
      line(m, [at(13, 86), at(11, 92), at(8, 95)], 1.1, .6, bark);
      line(m, [at(13, 88), at(20, 94), at(34, 94), at(38, 98)], 1.2, .4, wood);
      for (const d of [21, 33]) m.el(...at(d, 94), 1.1, 1.1, 1.2, bronze, 'm');
      m.post(s * 9, -7, 68, 7, 1.1, 1.1, dark);
      m.post(s * 9, -7, 74, 3, 1.3, 2.3, bronze, 'm');
    }
    cap(m, 0, -20, 93, 21, '#cf6138', .66, true);
    for (const s of sides) {
      m.cyl(10 * s, -20, 98, 12 * s, -20, 104, 2.9, 2.1, '#a1442c', 'n');
      for (const d of [-1, 0, 1]) m.cyl(12 * s + d, -19, 102, 13 * s + d * 2, -19, 106 - Math.abs(d), 1, .12, pale);
    }
    // Recessed door and a fanlight underneath a shelf fungus.
    m.box(0, 2, 9, 6.4, 2, 9, dark); m.el(0, 3, 17, 6.4, 1.2, 7, dark);
    m.el(0, 4, 16, 5, 1, 6, amber, 'g');
    m.box(0, 4.5, 9, 5, .8, 7.7, wood, 'p');
    for (const s of sides) {
      m.post(6 * s, 5, 2, 15, 1.2, .9, wood);
      m.box(0, 5.4, 10 + s * 5, 5.3, .4, .68, dark);
      m.post(1.6 * s, 5, 16, 6, .4, .4, dark);
    }
    arch(m, 0, 5, 17, 6, 6, pale); cap(m, 0, 1, 26, 8.6, '#a24b2f');
    m.el(2.8, 6, 10, 1, 1, 1, bronze, 'm');
    for (let i = 0; i < 3; i++) m.box(0, 6 + 2 * i, 2.7 - i, 6 + .6 * i, 1.2, .6, '#b29976', 'x');
  }

  function lodge(m, s) {
    const x = 28 * s, h = s > 0 ? 3 : 0;
    m.box(x, -24, 11, 15.5, 14, 11, bark, 'p');
    m.gable(x, -24, 21, 16, 18, 16 + h, dark, 'e');
    for (let i = 0; i < 5; i++) m.box(x, -9 + 3 * i, 2.6, 16, 1.45, .85, wood, 'o');
    for (const d of [-13, 0, 13]) {
      m.post(x + d, -1, 0, 22 + h, 1.45, 1.2, wood, 'e');
      for (const z of [5, 18]) m.post(x + d, -1, z, 1.3, 1.5, 1.5, pale, 'y');
      m.cyl(x + d, -1, 14, x + d - s * 5, -1, 21, .9, 1.1, wood);
    }
    m.box(x, -1, 20, 17, 1, 1.4, wood, 'o');
    for (const d of [-7, 7]) {
      m.box(x + d, -9, 11, 4, 1, 5, dark);
      m.box(x + d, -7.9, 11, 3, .5, 3.9, amber, 'g');
      m.box(x + d, -7.2, 11, .55, .4, 4, bark);
      m.box(x + d, -7.2, 11, 3, .4, .6, bark);
    }
    // Overlapping scales curve up towards the outer tips of the roof.
    const a = .61, c = cos(a), v = sin(a);
    m.frame([1, 0, 0, 0, c, v, 0, -v, c], [x, -12, 29 + h]);
    m.box(0, -1.5, 0, 17.5, 14.9, 1, dark, 'p');
    for (let i = -5; i <= 5; i++) m.box(i * 3.2, 10, 1, 1.47, 6 + rnd(i), .65, wood, 'p');
    for (let j = 0; j < 3; j++) {
      const n = j === 1 ? 5 : 4, width = 36 / n;
      for (let i = 0; i < n; i++) {
        const seed = i + j * 7 + s * 30, u = (i - (n - 1) / 2) * width;
        const col = ['#a45735', '#c27243', '#a64d2f', '#bf6435'][Math.floor(rnd(seed) * 4)];
        const curl = (u * s / 14) ** 3, w = 7 - 10 * j + rnd(seed + 1) * 1.6 - 1.4 * curl;
        const z = 2.5 + j * 1.5 + Math.max(0, curl) * 2, r = width * .53;
        m.box(u, w - 2, z, r - .3, 5.5, 1, col, 'n');
        m.el(u, w + 3.6, z - .4, r, 3.9, .94, '#673824', 'n');
        m.el(u, w + 3, z, r, 3.8, 1.05, '#e7a35c', 'n');
        m.el(u, w, z + .6, r, 6.2, 1.25, col, 'n');
      }
    }
    for (const d of sides) line(m, [[d * 17, 14, 2], [d * 18, 3, 5], [d * 18, -10, 8], [d * 20, -19, 10]], 1.2, .5, pale);
    m.frame();
    line(m, [[x - 17 * s, -26, 40 + h], [x + 9 * s, -26, 42 + h], [x + 17 * s, -25, 48 + h]], 2.1, .65, wood, 'e');
    briar(m, [[x - 9 * s, -26, 42 + h], [x + 2 * s, -21, 41 + h], [x + 9 * s, -17, 38 + h], [x + 6 * s, -8, 32 + h], [x + 12 * s, 0, 24 + h]], 1.35);
    fronds(m, x + 7 * s, -12, 34 + h, 5);
    fronds(m, x - 11 * s, -7, 30 + h, 6);
    const cx = 37 * s;
    m.post(cx, -24, 35, 17 + h, 3.3, 2.7, '#918175', 'b');
    m.post(cx, -24, 51 + h, 2, 3.5, 3.5, '#c9ac86', 'n');
    m.post(cx, -24, 53 + h, .3, 2.3, 2.3, dark);
    barrel(m, x - s * 8, 4, 3.2, 8);
  }

  function palisade(m, path) {
    for (let i = 1; i < path.length; i++) {
      const [x, y] = path[i - 1], [u, v] = path[i], n = Math.round(Math.hypot(u - x, v - y) / 3.55);
      for (let j = 0; j < n; j++) {
        const a = x + (u - x) * j / n, b = y + (v - y) * j / n, h = j ? 8 + 4 * rnd(x + j) : 15;
        m.post(a, b, 0, h, 1.95, 1.75, j % 2 ? bark : wood, 'e');
        m.post(a, b, h, 4.8, 1.8, .1, pale, 'n');
      }
      for (const z of [3, 7]) m.cyl(x, y + 1.6, z, u, v + 1.6, z, .65, .65, '#d79e59', 'y');
    }
  }

  function yard(m) {
    m.el(0, 16, -.55, 49, 32, 1.45, '#b89461', 'n');
    m.el(-5, 21, -.45, 24, 14, 1.5, '#d5ad72', 'n');
    for (const s of sides) {
      palisade(m, [[44 * s, -15], [48 * s, 4], [47 * s, 26], [40 * s, 39]]);
      for (let i = 0; i < 3; i++) {
        const y = 6 + i * 12;
        line(m, [[44 * s, y - 3, 9], [49 * s, y, 3], [55 * s, y + 1, .3]], 2.5, .4, moss, 'moss');
        m.cyl(48 * s, y, 2, 53 * s, y - 2, 10, 1.8, .1, pale);
      }
    }
    palisade(m, [[-40, 39], [-27, 45], [-17, 46]]);
    palisade(m, [[1, 46], [13, 45], [23, 42]]);
    for (const x of [-17, 1]) {
      m.post(x, 46, 0, 16, 1.9, 1.6, bark, 'e'); m.post(x, 46, 16, 5, 1.65, .1, pale);
      for (const h of [6, 13]) m.post(x, 46, h, 1.5, 2, 2, pale, 'y');
    }
    m.cyl(-18, 46, 13, 2, 46, 13, 1.2, 1.2, wood, 'o');
    // The hinged side gate sits between two roots; leave the drill lane open.
    m.box(31, 41, 7, 8.5, 1.6, 7, wood, 'p');
    m.cyl(31, 40, 14, 31, 42.6, 14, 8.5, 8.5, wood, 'p');
    m.post(31, 43, 0, 22, .6, .6, dark);
    for (const s of sides) {
      const x = 31 + 9 * s;
      line(m, [[x + 4 * s, 47, 0], [x, 43, 6], [x, 43, 16], [31 + 6 * s, 43, 22], [31, 43, 25]], 2.5, 1.4, bark, 'e');
      briar(m, [[x + 3 * s, 45, 9], [x + s, 43, 20], [31 + s * 4, 44, 24], [31, 44, 25]], 1.3);
      for (const h of [4, 14]) m.box(x - 3 * s, 43, h, 3.1, .6, .68, dark);
      m.el(31 + 2 * s, 43.6, 9, 1, .6, 1.3, bronze, 'm');
    }
    // Barbed spears and a painted practice shield on the left.
    for (const x of [-40, -26]) m.post(x, 12, 0, 12, 1, 1, bark);
    for (const h of [3, 10]) m.box(-33, 12, h, 8, .7, .8, wood);
    for (let i = -2; i <= 2; i++) {
      const x = -33 + i * 2.9, h = 16 + (i + 2) % 3 * 1.6;
      m.cyl(x, 14, 0, x + i, 11, h, .56, .54, pale);
      m.post(x + i, 11, h, 5, 1.35, .06, steel, 'm');
      m.post(x + i, 11, h - 1.5, 1.5, .9, .9, 'T');
    }
    for (const [r, col] of [[6, dark], [5, pale], [4, '#b94224'], [2.6, pale], [1.4, '#a6241b']]) {
      m.cyl(-34, 23, 8, -34, 27 - r * .35, 9, r, r, col);
    }
    for (const x of [-37, -31]) m.post(x, 23, 0, 8, 1, 1, bark);
    for (const [x, y, r] of pods) {
      m.el(x, y, 3, r + 2, r + 1, 4, moss, 'moss');
      m.el(x, y, 4 + r, r, .84 * r, r * 1.55, '#da842a', 'g');
      m.el(x - .35 * r, y + .45 * r, 5 + 1.8 * r, r * .23, r * .23, r * .46, '#ffe7a5', 'g');
      for (const s of sides) line(m, [[x, y + r, 2], [x + r * s * .72, y + r * .69, 3 + r * .4], [x + r * s, y, 5 + r]], 1.7, .25, '#a2b341', 'n');
    }
    for (const [x, y] of [[42, 16], [21, 16], [10, 47], [-39, 37], [-22, 46], [44, 41]]) fronds(m, x, y, 0, 6);
    for (const [x, y, r] of [[15, 48, 3.6], [20, 49, 2.3], [-42, 39, 3], [-46, 37, 2.1]]) {
      m.post(x, y, 0, r * 1.7, 1, .7, pale); cap(m, x, y, r * 1.7, r, '#e36937');
    }
    for (const p of lamps) lantern(m, ...p);
  }

  // The trainees plant the back foot, draw back, then cross spears in the ring.
  const guard = { shift: 0, lean: 0, sink: 0, step: 0, lift: 0, angle: .98, reach: 2 };
  const thrust = track(guard, [
    [0, {}], [.22, { shift: -1, lean: -.7, sink: .6, angle: .56, reach: 1 }],
    [.34, { shift: -.7, lean: .3, sink: 1.6, step: 1, lift: 1.4, angle: .37, reach: 1 }],
    [.45, { shift: 3.4, lean: 1.5, sink: 1.2, step: 4.2, angle: .22, reach: 4.5 }, true],
    [.53, { shift: 3.8, lean: 1.7, sink: 1.6, step: 4.2, angle: .39, reach: 4.5 }],
    [.67, { shift: 1, lean: -.6, sink: .4, step: 2.7, angle: 1.22, reach: 1.6 }],
    [.83, { shift: -.3, sink: 1, step: 1, lift: .8, angle: 1.13 }], [1, {}],
  ]);
  const parry = track(guard, [
    [0, {}], [.23, { shift: .5, angle: 1.26, reach: 2.7 }],
    [.38, { shift: 1.2, lean: .7, step: 2, lift: .5, reach: 3.5, angle: .84 }],
    [.45, { shift: 1.5, lean: .5, sink: 1.1, step: 2, reach: 4, angle: .32 }, true],
    [.56, { shift: -.6, lean: -.7, sink: 1.6, step: 1, reach: 3.6, angle: .66 }],
    [.74, { shift: -1, lean: -.3, sink: .7, step: -.8, lift: 1, reach: 2.1, angle: 1.35 }], [1, {}],
  ]);

  function recruit(m, s, p) {
    const x = -4 + s * 12, y = 21 - s * 1.6;
    const at = (u, v, z) => [x - s * (u + p.shift), y + v, z + 1 - p.sink];
    for (const d of sides) {
      const foot = [x - s * (d * 2.2 + (d > 0 ? p.step : 0)), y - d, 1.6 + (d > 0 ? p.lift : 0)];
      const knee = at(d * 1.6 + 1, -d, 3.6);
      m.limb(...at(0, -d, 6.7), ...knee, 1.35, 1, '#838348', 'n');
      m.limb(...knee, ...foot, 1, .9, bark); m.el(...foot, 1.6, 1, .85, dark);
    }
    m.limb(...at(0, 0, 6.6), ...at(p.lean, 0, 10.4), 2.3, 2.7, '#709147', 'n');
    m.post(...at(p.lean * .4, 0, 6.5), 1.5, 2.65, 2.55, 'T');
    m.el(...at(p.lean, 0, 13), 2.35, 2.35, 2.55, dark);
    m.el(...at(p.lean + 1.7, 1.4, 13), .68, .68, 1, '#ffe365', 'g');
    const tilt = .61 - p.lean * .08, c = cos(tilt), v = sin(tilt);
    m.frame([1, 0, 0, 0, c, -v, 0, v, c], at(p.lean, 0, 14.4));
    m.post(0, 0, 0, .65, 4.6, 4.7, '#ffcb82');
    m.post(0, 0, .6, 2.7, 4.8, .95, '#da4b2d', 'n');
    m.el(0, 0, 3.1, 1.35, 1.35, .7, '#ffa765');
    m.frame();
    const a = p.angle, shaft = d => at(p.reach + d * cos(a), s * (1.65 + d * .02), 9 + d * sin(a));
    m.limb(...at(p.lean, s * 2, 10.6), ...shaft(0), 1.1, .94, pale);
    m.cyl(...shaft(-8.5), ...shaft(6), .69, .62, pale);
    m.cyl(...shaft(4.7), ...shaft(6), .8, .8, bronze, 'm');
    m.cyl(...shaft(6), ...shaft(9), 1.2, .06, steel, 'm');
    const shield = d => at(2.3 + p.lean + d, -2.5 * s + d, 9);
    m.limb(...at(p.lean, -s * 2, 10), ...shield(0), 1.2, 1, pale);
    m.cyl(...shield(0), ...shield(.7), 3.8, 3.8, bronze, 'm');
    m.cyl(...shield(.7), ...shield(1), 3.2, 3.2, 'T');
    m.el(...shield(1.1), 1.1, 1.1, 1.1, bronze, 'm');
  }

  const parts = flags.map(flag => ({
    of: 'thornDen', id: 'flag' + flag.x, n: 32, fps: 13,
    box: () => [flag.x - 13, -88, flag.x + 13, -50],
    build(m, tier, f) { standard(m, flag, f); },
  }));
  parts.push({
    of: 'thornDen', id: 'drill', n: 72, box: () => [-31, -2, 34, 31], shadow: true,
    frame(b, time, busy) {
      // Only add the counterattack if training was underway at the start of
      // the beat. Wait in guard if a unit was just queued or supply is short.
      const beat = time % 3;
      if (beat < 1.8) return Math.floor(beat / 1.8 * this.n / 2);
      if (!busy || (b && b.q[0]?.t <= beat - 1.8)) return 0;
      return Math.floor((1 + (beat - 1.8) / 1.2) * this.n / 2) % this.n;
    },
    build(m, tier, phase) {
      const lead = phase < .5 ? -1 : 1, f = phase * 2 % 1;
      recruit(m, lead, thrust(f)); recruit(m, -lead, parry(f));
      if (f < .44 || f >= .6) return;
      const q = (f - .44) / .16, r = 1 + 7 * q;
      for (let i = 0; i < 7; i++) {
        const a = i * TAU / 7, w = .84 * (1 - q);
        m.el(-4 - lead * 2 + r * cos(a), 22, 11 + r * sin(a) - 4 * q * q, w, w, w, '#ffe389', 'g');
      }
    },
  });

  let gold, violet;
  function effects(c, x, y, time, tier, busy, b) {
    gold ??= haze('#ffbf55'); violet ??= haze('#d482ef');
    const job = busy && b?.q[0], progress = job ? job.t / job.total : 0;
    Fire.lamp(c, x, y - 78, 22, .26 + .11 * sin(time * 2), 1);
    Fire.lamp(c, x, y - 9, 12, .4, 2);
    c.save(); c.translate(x, y); c.globalCompositeOperation = 'lighter';
    function mist(tile, dx, dy, r, alpha) {
      c.globalAlpha = alpha; c.drawImage(tile, dx - r, dy - r, r * 2, r * 2);
    }
    // A gold flush runs through the clutch as a new unit nears emergence.
    pods.forEach(([u, v, r], i) => {
      const pulse = .5 + .5 * sin(time * 2.7 - i * 1.4), charge = Math.max(0, Math.min(1, progress * pods.length - i));
      mist(gold, u, v - (4 + r) * R3.K, r * (1.6 + .5 * pulse + .6 * charge), .09 + pulse * .14 + charge * .22);
      if (progress > 0) for (let k = 0; k < 3; k++) {
        const age = (time * .64 + rnd(i * 3 + k)) % 1;
        mist(gold, u + 4 * sin(6 * age + i + k), v - 8 - age * 17, 1.6, sin(PI * age));
      }
    });
    for (const s of sides) for (const top of [true, false]) {
      const u = top ? 13 * s : 37 * s, v = top ? -99 : -24 - (s > 0 ? 56 : 53) * R3.K;
      const pulse = .5 + .5 * sin(time * 2.2 + .7 * s + (top ? 0 : 2));
      mist(top ? gold : violet, u, v, 7, .44 + .34 * pulse);
      for (let i = 0; i < 7; i++) {
        const age = (time * .46 + i / 7 + .2 * (1 + s)) % 1;
        const dx = u + age * (s * 13 + 4 * sin(time * 2 - 6 * age));
        mist(top && age < .38 ? gold : violet, dx, v - 19 * age, 2.5 + age * 6, sin(PI * age) * (.16 + .11 * pulse));
      }
      for (let i = 0; i < (busy ? 15 : 9); i++) {
        const k = i + s * 23 + (top ? 0 : 60), age = (time * (.42 + .25 * rnd(k)) + rnd(k + 5)) % 1;
        const dx = u + s * age * (8 + 14 * rnd(k + 9)) + age * 5 * sin(k + time * 3);
        const dy = v - age * (12 + 15 * rnd(k + 4));
        c.globalAlpha = sin(PI * age) * (.65 + .34 * sin(k + time * 5));
        c.fillStyle = i % 3 ? '#ffde73' : '#f1a8ff';
        c.beginPath(); c.arc(dx, dy, .45 + .54 * rnd(k + 11), 0, TAU); c.fill();
      }
    }
    c.restore();
  }

  BM.gloam.barracks = (m, tier = 1, live = false) => {
    yard(m); tower(m);
    for (const s of sides) lodge(m, s);
    if (!live) for (const p of parts) p.build(m, tier, 0);
  };
  return {
    parts: () => parts, effects, LANTERNS: lamps, FIRES: [[-9, -65, 6, 2], [9, -65, 6, 2]],
    height: () => 110, box: [-60, -112, 122, 57], iconBox: [-80, -106, 80, 54],
    hitCrown: (x, y) => (x / 22) ** 2 + ((y + 89) / 15) ** 2 <= 1 ||
      (Math.abs(x) < 17 && y >= -89 && y < -60) || (Math.abs(Math.abs(x) - 27) < 7 && y > -85 && y < -60),
  };
})();
