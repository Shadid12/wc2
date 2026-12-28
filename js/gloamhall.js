// Root Hollow, Elder Hollow and Worldroot. The old tree grows around two
// landings. The broken limbs carry the colours, lamps and new fruiting bodies.
const GloamHall = (() => {
  const { sin, cos, PI } = Math, TAU = 2 * PI, rnd = i => R3.hash3(i, 11, 7);
  const { line, ring, arch, basket } = WickHall.kit;
  const bark = '#785033', heart = '#a07548', dark = '#422820', moss = '#7d983d', fern = '#456b33';
  const oak = '#94613a', plank = '#c39058', rope = '#deb878', brass = '#e9ab4c', honey = '#ffb13d';
  const X = [1, 0, 0], Y = [0, 1, 0], crown = t => 103 + (t - 1) * 9;
  const beam = (m, a, b, w, col = oak) => m.cyl(...a, ...b, w, w, col, 'n');

  // Tilt the brims up towards the camera to expose the radiating golden gills.
  function cap(m, x, y, z, r, col, tilt = .52, royal = false) {
    const c = cos(tilt), s = sin(tilt);
    m.frame([1, 0, 0, 0, c, -s, 0, s, c], [x, y, z]);
    const band = (h, d, a, b, color, tx) => m.post(0, 0, h * r, d * r, a * r, b * r, color, tx);
    band(-.56, .26, .24, .45, '#eb9b3d', 'g');
    band(-.31, .3, .43, .98, '#e58d36', 'g');
    const n = royal ? 28 : 13;
    for (let i = 0; i <= n; i++) {
      const a = PI * i / n, u = r * cos(a), v = r * sin(a);
      m.cyl(.22 * u, .22 * v, -.55 * r, .96 * u, .96 * v, -.035 * r, .017 * r, .035 * r, i % 3 ? '#ffca65' : '#ffea9a', 'g');
    }
    band(-.045, .065, .98, 1, royal ? 'D' : '#87442c');
    band(.018, .057, 1, .97, royal ? '#eeae53' : '#ffbc72');
    band(.07, .16, .98, .75, col, 'n');
    band(.225, .19, .76, .48, col, 'n');
    m.el(0, 0, r * .334, r * .54, r * .54, r * .19, col, 'n');
    // Cream scales follow the slope of the dome.
    for (let i = 0; i < (royal ? 15 : 6); i++) {
      const a = 2.4 * i, d = .18 + .57 * rnd(20 + i), w = (.037 + .052 * rnd(40 + i)) * r;
      const h = d < .48 ? .334 + .19 * Math.sqrt(1 - (d / .54) ** 2) : .415 - (d - .48) * .68;
      m.el(d * r * cos(a), d * r * sin(a), h * r, w, w * .88, w * .46, '#ffe3a5', 'n');
    }
    m.frame();
  }

  function gallery(m, x, y, z, r) {
    m.post(x, y, z - 4, 3, r * .71, r, dark, 'p');
    m.post(x, y, z - 1.1, 1.5, r + .6, r + .6, plank, 'p');
    ring(m, [x, y, z + 5], X, Y, r, 16, .63, rope);
    for (let i = 0; i < 16; i++) {
      const a = i * TAU / 16, dx = r * cos(a), dy = r * sin(a);
      m.post(x + dx, y + dy, z - 1, 7.2, .83, .64, oak);
      if (!(i % 2)) beam(m, [x + .57 * dx, y + .57 * dy, z - 10], [x + dx, y + dy, z - 1], 1.1);
    }
  }

  function lookout(m, x, y, z, r) {
    gallery(m, x, y, z - r * 1.05, r * .67);
    m.post(x, y, z - r * 1.05, r, r * .33, r * .19, '#f5cb86', 'n');
    // Scalloped collar below the luminous throat.
    for (let i = 0; i < 13; i++) {
      const a = i * TAU / 13;
      m.cyl(x + r * .31 * cos(a), y + r * .31 * sin(a), z - .63 * r,
        x + r * .21 * cos(a), y + r * .21 * sin(a), z - .3 * r, .083 * r, .048 * r, '#ffcd74', 'g');
    }
    cap(m, x, y, z, r, 'T', .56, true);
  }

  // Jagged, splintered tips and a mossy ridge along each old limb.
  function bough(m, path, r, side) {
    line(m, path, r, r * .35, bark, 'e');
    const [x, y, z] = path.at(-1);
    for (const [dx, dy, h, w] of [[10, 1, 15, .36], [10, 2, 8, .29], [2, -3, 12, .25]]) {
      m.cyl(x, y + dy, z - 3, x + dx * side, y + dy, z + h, r * w, .45, dy < 0 ? heart : bark, 'e');
    }
    const ridge = path.map(([a, b, h], i) => [a - side * r * (.57 - i * .1), b + r * (.64 - i * .13), h + 2]);
    line(m, ridge, r * .34, 1.5, moss, 'moss');
  }

  function fronds(m, x, y, z, size) {
    for (let i = 0; i < 7; i++) {
      const a = i * 2.4, r = size * (.65 + rnd(i + x) * .5), u = r * cos(a), v = r * sin(a);
      const tip = [x + .56 * u, y + .56 * v, z + r * .8];
      m.cyl(x, y, z, ...tip, .3, r * .19, fern, 'n');
      m.cyl(...tip, x + u, y + v, z + r * .48, r * .19, .09, i % 3 ? '#829f3e' : '#b0be56', 'n');
    }
  }

  function tree(m, tier) {
    const h = crown(tier);
    m.el(1, 3, 1, 42, 35, 22, '#617832', 'moss');
    m.cyl(-5, 2, 0, -11, -6, 46, 32, 21, bark, 'e');
    m.cyl(-11, -6, 40, -6, -13, h - (26 + tier) * 1.05 - 3, 22, 13, bark, 'e');
    bough(m, [[-15, -6, 40], [-24, -9, 56], [-36, -12, 65]], 13, -1);
    bough(m, [[0, -9, 14], [18, -15, 52], [23, -18, 77]], 17, 1);
    bough(m, [[21, 8, 10], [24, 6, 40], [34, 3, 58], [42, 0, 67]], 15, 1);
    // Fluted buttresses twist into long, forking roots, leaving the doors clear.
    for (let i = 0; i < 17; i++) {
      const a = TAU * i / 17, r = 49 + 11 * rnd(i), g = i % 3 === 0 ? moss : i % 2 ? heart : '#637d34';
      const at = (d, turn, z) => [d * cos(a + turn), d * sin(a + turn) * .91, z];
      const bend = .33 * (rnd(70 + i) - .5);
      const path = [at(16, .23, 39 + 12 * rnd(i + 15)), at(28, .1, 21), at(34, bend, 8), at(43, bend + .08, 3), at(r, bend - .05, .6)];
      line(m, path, 7, .6, bark, 'e');
      line(m, path.slice(0, 4).map(([x, y, z]) => [x + 3 * cos(a), y + 3 * sin(a), z + 2]), 4, 1.1, g, 'moss');
      line(m, [path[2], at(40, bend - .15, 2.7), at(r - 1, bend - .24, .5)], 3.1, .35, heart, 'e');
    }
    for (let i = 0; i < 7; i++) {
      const a = i * .5;
      line(m, [[-6 + 12 * cos(a), -13 + 12 * sin(a), h - 34], [-9 + 18 * cos(a + .24), -6 + 18 * sin(a + .24), 53],
        [-7 + 24 * cos(a), 1 + 24 * sin(a), 25]], 2.6, 4.7, [moss, heart, fern][i % 3], i % 3 === 1 ? 'e' : 'moss');
    }
    for (const p of [[-4, 25, 34, 7], [1, 21, 39, 6], [-28, 16, 28, 6], [17, 18, 44, 5], [-24, -1, 61, 5], [5, 35, 8, 7], [39, 18, 10, 6], [-45, 8, 5, 6]]) fronds(m, ...p);
    // Shelves winding up between the trunks.
    for (let i = 0; i < 14; i++) {
      const a = i * .32, x = 11 + 8 * sin(a), y = 25 - i * 1.97, z = 18 + i * 3.6;
      m.el(x, y, z, 5, 4, 1.6, '#e8af6b', 'n');
      m.el(x, y, z + .78, 4.9, 3.9, 1.5, '#b66037', 'n');
    }
    for (const [x, y, z, r] of [[-31, 13, 37, 14], [-23, 16, 56, 13], [-14, 17, 48, 6], [37, 11, 35, 10], [35, 13, 30, 5], [19, -6, 65, 8], [28, -10, 74, 7]]) {
      cap(m, x, y, z, r, '#c86a3f');
    }
    if (tier >= 2) lookout(m, 27, -17, 100, 17);
    if (tier >= 3) lookout(m, -34, -12, 97, 16);
    lookout(m, -6, -13, h, 26 + tier);
  }

  function walkway(m, x, y, sign) {
    const a = sign * -.66, u = cos(a), v = sin(a);
    m.frame([u, -v, 0, v, u, 0, 0, 0, 1], [x, y, 0]);
    for (let i = 0; i < 10; i++) {
      m.box(0, i * 4, 5 - i * .36, 9.7 + rnd(i), 1.93, 1, i % 3 ? plank : '#ab7647', 'o');
    }
    for (const s of [-1, 1]) {
      beam(m, [s * 7, -1, 3.5], [s * 7, 37, .6], 1.45, dark);
      for (let i = 0; i <= 3; i++) {
        const h = 10.6 - i;
        m.post(s * 10, i * 12, 0, h, 1.65, 1.35, oak, 'n');
        m.post(s * 10, i * 12, h - 1.8, 1.05, 1.63, 1.63, rope, 'y');
        if (i < 3) line(m, [[s * 10, i * 12, h - 1], [s * 10, i * 12 + 6, h - 3], [s * 10, i * 12 + 12, h - 2]], .46, .46, rope);
      }
    }
    m.frame();
  }

  function landings(m) {
    walkway(m, 25, 28, 1); walkway(m, -24, 30, -1);
    for (let i = 0; i < 6; i++) m.box(-31, 12 + 4 * i, 5.3, 19, 1.9, 1.3, plank, 'o');
    for (const x of [-49, -14]) for (const y of [11, 32]) m.post(x, y, 0, 10, 1.65, 1.5, oak);
    for (const [x, y] of [[-39, 23], [-41, 16], [-33, 19], [-16, 29]]) {
      basket(m, x, y, 3.4, 5.5, 6.6);
      for (let i = 0; i < 5; i++) m.el(x + 1.6 * cos(i * 2.4), y + 1.6 * sin(i * 2.4), 12.1, 1.1, 1.2, 1.4, '#eab665', 'n');
    }
    // A braced cargo derrick. Its tackle is animated independently of the yard.
    m.post(-46, 27, 6, 26, 2.1, 1.6, oak, 'e');
    beam(m, [-41, 27, 25], [-64, 27, 35], 1.35, plank);
    beam(m, [-46, 27, 16], [-58, 27, 32], 1.18);
    for (const z of [11, 26, 28]) m.post(-46, 27, z, 1.5, 2.2, 2.2, rope, 'y');
    m.cyl(-63, 25, 34.6, -63, 29, 34.6, 1.9, 1.9, dark);

    // Recessed arched door, ribs and a little fanlight.
    const x = 23, y = 27;
    m.box(x, y - 3, 13, 8.4, 3, 9, dark);
    m.el(x, y, 21, 8, 2, 9, dark);
    m.el(x, y + 1.5, 21, 5.9, 1, 6.7, honey, 'g');
    m.box(x, y + 1.5, 13.7, 5.8, 1.1, 7.4, '#a96432', 'p');
    for (const i of [-1, 0, 1]) m.post(x + 2.6 * i, y + 2.6, 21, 6, .47, .47, dark);
    for (const s of [-1, 1]) {
      m.post(x + 7 * s, y + 2, 5, 16, 1.45, 1.1, plank);
      m.box(x, y + 2.7, 14 + 6.5 * s, 6, .55, .74, dark);
    }
    arch(m, x, y + 2.5, 21, 7, 7.8, plank);
    m.el(x + 3, y + 3.1, 13, .94, .74, .94, brass, 'm');
    for (const [wx, wy, wz, w] of [[-16, 26, 20, 6.1], [-8, 11, 66, 3.6]]) {
      m.box(wx, wy - 2, wz, w + 1.3, 3, w + 1.8, dark, 'p');
      m.box(wx, wy + 1, wz, w, .5, w, honey, 'g');
      for (const s of [-1, 1]) {
        m.box(wx + s * w / 3, wy + 1.7, wz, .48, .5, w, oak);
        m.box(wx, wy + 1, wz + s * (w + 1), w + 2, 1.5, .88, plank, 'o');
      }
      m.box(wx, wy + 1.7, wz, w, .4, .5, dark);
    }
    for (const [x, y] of [[2, 41], [40, 20], [-52, 3], [-7, 33], [55, 5]]) {
      for (let i = 0; i < 4; i++) {
        const a = i * 2.4, h = 4 + 5 * rnd(x + i), dx = x + 4 * cos(a), dy = y + 4 * sin(a);
        m.post(dx, dy, 0, h, 1.2, .82, '#ffdb97');
        m.el(dx, dy, h, h * .39, h * .36, h * .26, i % 3 ? '#e28243' : 'T', 'n');
      }
    }
  }

  const arms = [
    { x: -48, y: -9, z: 64, s: -1, phase: 0 },
    { x: 54, y: 1, z: 57, s: 1, phase: 1.7 },
  ];
  function branch(m, { x, y, z, s }) {
    const at = (d, h) => [x + s * d, y, z + h];
    line(m, [at(-19, -7), at(-10, 4), at(2, 5), at(13, 7), at(22, 13)], 3.3, .28, bark, 'e');
    line(m, [at(10, 7), at(17, 5), at(23, 6)], 1.12, .2, heart);
    line(m, [at(1, 5), at(8, 13), at(9, 18)], 1.2, .2, heart);
    beam(m, at(-8, 0), at(8, 0), .86, plank);
    for (const d of [-6, 6]) {
      beam(m, at(d, 0), at(d, 6), .46, rope);
      m.el(...at(d, 0), 1.1, 1.1, 1.1, brass, 'm');
    }
    line(m, [at(-10, 4), at(-4, 1), at(5, 2), at(12, 7)], .38, .38, rope);
  }

  // The spiral and its rootlets follow the same wave as the cloth beneath.
  function standard(m, { x, y, z, phase }, f) {
    const wave = TAU * f + phase;
    const at = (u, v, relief = 0) => {
      const q = v / 33, a = wave - 4 * q;
      return [x + u + q * (2.4 * sin(a) + .9 * sin(2 * a)),
        y + .6 + q * 2.2 * sin(a + u * .23) + relief, z - v + .9 * q * cos(a)];
    };
    for (let i = -4; i <= 4; i++) {
      const u = i * 1.43, len = 34 - Math.abs(i) * 2.4 - (i & 1) * 2;
      const pts = Array.from({ length: 7 }, (_, k) => at(u, len * k / 6));
      line(m, pts, 1.06, .9, Math.abs(i) === 4 ? 'D' : 'T');
    }
    const mark = [];
    for (let i = 0; i <= 22; i++) {
      const a = i * .43 - 1.2, d = .35 + i * .159;
      mark.push(at(d * cos(a), 12 + 1.23 * d * sin(a), 1.23));
    }
    const gold = '#ffe2a0';
    line(m, [...mark, at(-2, 19, 1.25), at(.8, 23, 1.25), at(0, 27, 1.25)], .65, .5, gold);
    for (const s of [-1, 1]) line(m, [at(-1, 17, 1.3), at(2 * s, 19, 1.3), at(3.5 * s, 23, 1.3)], .58, .32, gold);
    m.el(...at(0, 5, 1.3), .9, .55, 1.4, gold);
  }

  const lanternAt = ({ x, y, z, s, phase }, f) => {
    const a = .18 * sin(TAU * f + phase);
    return [x + s * 13 + 21 * sin(a), y, z + 7 - 21 * cos(a)];
  };
  function lantern(m, arm, f) {
    const [x, y, z] = lanternAt(arm, f);
    beam(m, [arm.x + arm.s * 13, y, arm.z + 7], [x, y, z + 4], .42, dark);
    m.post(x, y, z - 3, 6, 1.65, 2.36, '#ffd45b', 'g');
    m.post(x, y, z + 2.6, 2.65, 3.2, .66, oak, 'm');
    m.post(x, y, z - 4, 1.5, 1.1, 2.5, dark);
    for (const s of [-1, 1]) beam(m, [x + 1.7 * s, y, z - 3], [x + 2.4 * s, y, z + 3], .48, dark);
    m.el(x, y, z - 4.4, .9, .9, 1.15, brass, 'm');
  }

  function cargo(m, t, f) {
    const a = TAU * f, lift = .5 - .5 * cos(a), x = -63 + 1.65 * sin(2 * a - .45), y = 27, z = 4 + 12 * lift * lift * (3 - 2 * lift);
    beam(m, [-63, 27, 34.6], [x, y, z + 12], .47, rope);
    for (const s of [-1, 1]) beam(m, [x, y, z + 12], [x + 5 * s, y, z + 4], .5, rope);
    basket(m, x, y, 5, 4.6, z);
    for (let i = 0; i < 6; i++) m.el(x + cos(i) * 2.5, y + sin(i) * 2.5, z + 4.8, 1.7, 1.7, 1.5, i % 2 ? plank : brass, 'n');
    m.el(x, y, z + 5.8, 1.8, 1.8, 1.7, '#f1be69');
  }

  // Shared across tiers. Keep the moving silhouettes in small, separate caches.
  const wind = { n: 24, fps: 10 };
  const parts = arms.map(arm => ({
    of: 'gloamhall', id: 'flag' + arm.s, ...wind,
    box: () => arm.s < 0 ? [-73, -68, -36, -24] : [40, -52, 77, -10],
    build(m, t, f) { standard(m, arm, f); lantern(m, arm, f); },
  }));
  parts.push({ of: 'gloamhall', id: 'cargo', n: 42, fps: 9, box: () => [-73, -2, -53, 33], build: cargo });

  function haze(color) {
    const tile = document.createElement('canvas'); tile.width = tile.height = 40;
    const c = tile.getContext('2d'), mist = c.createRadialGradient(20, 20, 0, 20, 20, 20);
    mist.addColorStop(0, color); mist.addColorStop(1, color + '00');
    c.fillStyle = mist; c.fillRect(0, 0, 40, 40);
    return tile;
  }
  let goldMist, violetMist;
  function effects(c, x, y, time, tier, busy) {
    goldMist ??= haze('#ffbc68'); violetMist ??= haze('#cb88c2');
    const pulse = .5 + .5 * sin(time * 1.8), r = 26 + tier, cy = -13 - R3.K * crown(tier);
    for (const arm of arms) {
      const [dx, dy, z] = lanternAt(arm, Math.floor(time * wind.fps) / wind.n);
      Fire.lamp(c, x + dx, y + dy - R3.K * z, 16, .78, arm.s * 3);
    }
    Fire.lamp(c, x - 6, y + cy + 10, 27, .29 + pulse * .22, 1);
    Fire.lamp(c, x - 16, y + 12, 16, busy ? .72 : .38, 2);
    Fire.lamp(c, x + 23, y + 11, 11, .36, 4);
    // Two breathing plumes of spores; new workers stir up a brighter flush.
    c.save(); c.translate(x - 6, y + cy);
    for (const s of [-1, 1]) {
      const bx = s * r * .52, by = -r * .45, strength = .5 + .5 * sin(time * 1.8 + .63 * s);
      Fire.lamp(c, bx, by, 10, .26 + strength * .48, s);
      c.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 5; i++) {
        const age = (time * .39 + .2 * i + s + 1) % 1, w = 3 + 7 * age;
        const dx = bx + s * age * (18 + 5 * sin(time * 2 - age * 7)), dy = by - age * 24;
        c.globalAlpha = (.12 + .12 * strength) * sin(PI * age);
        c.drawImage(age < .4 ? goldMist : violetMist, dx - w, dy - w, w * 2, w * 2);
      }
      for (let i = 0; i < (busy ? 24 : 14); i++) {
        const k = i + 30 * s, age = (time * (.34 + .18 * rnd(k)) + rnd(k + 71)) % 1;
        const drift = age * (10 + 15 * rnd(k + 4)), dx = bx + s * drift + age * 5 * sin(time * 2 + k);
        const dy = by - age * (12 + rnd(k + 7) * 21) + 2 * sin(k + time * 3);
        c.globalAlpha = sin(PI * age) * (.52 + .42 * sin(time * 4 + i));
        c.fillStyle = i % 4 ? '#ffe28b' : '#ffb6ea';
        c.beginPath(); c.arc(dx, dy, .43 + .67 * rnd(k + 8), 0, TAU); c.fill();
      }
    }
    c.restore();
  }

  BM.gloam.hall = (m, tier = 1, live = false) => {
    tree(m, tier); landings(m);
    for (const arm of arms) branch(m, arm);
    if (!live) for (const p of parts) p.build(m, tier, 0);
  };
  // The mushroom crowns extend well above the four-tile selection footprint.
  function hitCrown(x, y, tier) {
    const onCap = (cx, cy, r) => ((x - cx) / r) ** 2 + ((y - cy) / (.77 * r)) ** 2 <= 1;
    return onCap(-6, -13 - R3.K * crown(tier), 26 + tier) ||
      (tier >= 2 && onCap(27, -92, 17)) || (tier >= 3 && onCap(-34, -85, 16));
  }
  return { kit: { cap, standard, fronds, gallery, haze }, parts: () => parts, effects, hitCrown, FIRES: [], LANTERNS: [], height: t => 43 + R3.K * crown(t),
    box: [-78, -130, 134, 74], iconBox: [-100, -130, 100, 70] };
})();
