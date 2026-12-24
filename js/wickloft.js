// Wicker Kite Loft: open willow-weaving shed, wind-core furnace and rooftop launch ramp.
function createWickLoft({ STAND, man }) {
  const { C, thatch, gableTrim, reeds, basket, barrel, bush, arch, line } = WickHall.kit;
  const { euler, plate } = Swordsman.kit;
  const { sin, cos, PI } = Math, TAU = PI * 2, rnd = i => R3.hash3(i, 19, 7);
  const oak = '#69452a', beamC = '#7c5333', ash = '#c29258', pale = '#dfc08e';
  const brick = '#b56d3f', brick2 = '#96532d', brass = '#dda84e', iron = '#4d5057';
  const smooth = q => { q = Math.max(0, Math.min(1, q)); return q * q * (3 - 2 * q); };

  function casement(m, x, y, z, w = 4.2, h = 4.6) {
    m.box(x, y, z, w, .45, h, C.dark);
    for (const s of [-1, 1]) {
      m.box(x + s * (w + .3), y + .15, z, .5, .75, h + .5, oak);
      m.box(x, y + .15, z + s * (h + .3), w + .6, .75, .5, oak);
      for (const i of [-3.4, 0, 3.4]) {
        m.cyl(x + Math.max(-w, i - h), y + .45, z - s * Math.min(h, i + w),
          x + Math.min(w, i + h), y + .45, z + s * Math.min(h, w - i), .34, .34, pale);
      }
    }
  }

  // Scaffold and jib on the front-center bay during the 50% and 75% stages.
  function scaffold(m, stage) {
    const z = stage === 2 ? 25 : 44;
    for (const x of [-14, -4, 6]) {
      for (const y of [8, 14]) {
        m.post(x, y, 0, z + 5, .8, .68, C.wood);
        for (const h of [z - 1.4, z + 2.5]) m.post(x, y, h, 1.4, 1.05, 1.05, C.rope, 't');
      }
      m.box(x, 11, z - .9, .7, 4.2, .65, C.wood2);
      if (x < 6) m.cyl(x, 14, 2, x + 10, 14, z - 1, .6, .6, ash);
    }
    for (const y of [8.8, 11, 13.2]) m.box(-4, y, z, 12, 1, .5, y === 11 ? C.wood : ash, 'o');
    m.cyl(-14, 14, z + 3.2, 6, 14, z + 3.2, .46, .46, oak);
    for (const x of [-12.5, -8]) m.cyl(x, 22, .1, x, 13, z + 1.8, .62, .62, ash);
    for (let h = 2.5; h < z + 1.8; h += 3.2) {
      const y = 22 - 9 * h / (z + 1.8);
      m.cyl(-12.5, y, h, -8, y, h, .42, .42, C.wood);
    }
    m.post(6, 14, z, 12, .95, .85, oak);
    m.box(10, 14, z + 10.5, 5.6, .9, .76, oak, 'o');
    m.cyl(6, 14, z + 4.6, 11.8, 14, z + 10.2, .6, .6, ash);
    m.cyl(14, 13, z + 9.3, 14, 15, z + 9.3, 1.4, 1.4, C.wood2);
    m.el(14, 15, z + 9.3, .5, .4, .5, brass, 'm');
  }

  function hoist(m, stage, f) {
    const top = stage === 2 ? 34 : 53, h = 4 + (top - 9) * smooth(f);
    m.post(14, 14, h + 2.8, top - h - 2.8, .34, .34, C.rope, 't');
    for (const s of [-1, 1]) m.cyl(14, 14, h + 2.8, 14 + s * 2.8, 14, h, .3, .3, C.rope);
    m.cyl(9.8, 14, h, 18.2, 14, h, 1.9, 1.65, stage === 2 ? ash : C.straw, stage === 2 ? 'o' : 'y');
    for (const x of [11.4, 16.6]) m.cyl(x - .35, 14, h, x + .35, 14, h, 2, 2, C.wood2);
  }

  function rearWing(m, stage) {
    m.box(7, -25, 2.2, 12, 10, 2.2, C.stone, 'x');
    if (!stage) return;
    for (const x of [-4, 18]) m.post(x, -34, 4, 18, 1.25, 1.15, oak);
    m.box(7, -34, 21.5, 12, .9, .9, oak);
    if (stage < 2) return;
    m.box(7, -25, 13, 11.4, 9.4, 9, C.wick2, 'w');
    if (stage === 2) {
      m.box(7, -25, 35, .9, 11, .9, oak);
      for (const y of [-33, -25, -17]) for (const s of [-1, 1]) m.cyl(7, y, 35, 7 + s * 13, y, 21.5, .85, .85, ash);
      return;
    }
    thatch(m, 7, -25, 12.5, 14.5, 21, 14.5, true, 7);
  }

  function loft(m, stage) {
    // Central two-storey wicker tower supporting the cantilevered launch deck.
    m.box(-8, -11, 2.5, 16.5, 14.5, 2.5, C.stone, 'x');
    if (!stage) return;
    const h = [0, 26, 45, 56, 56][stage];
    for (const x of [-23.5, 7.5]) for (const y of [-24.5, 2.5]) m.post(x, y, 4, h - 3, 1.65, 1.45, oak);
    for (const z of [25, h]) m.box(-8, -11, z, 16.6, 14.6, 1.05, oak, 'o');
    if (stage === 1) {
      for (const s of [-1, 1]) {
        m.cyl(-8 + s * 15, 2.5, 5, -8 - s * 15, 2.5, 24.5, .95, .95, ash);
        m.cyl(-23.5, -11 + s * 13, 5, -23.5, -11 - s * 13, 24.5, .95, .95, ash);
      }
      return;
    }
    // Lower and upper woven willow infill with oak studs and cross-bracing.
    m.box(-8, -11, 14.5, 15.3, 13.3, 10, C.wick2, 'w');
    m.box(-15, 2.2, 11.5, 4.4, .8, 9, C.dark);
    for (const s of [-1, 1]) m.cyl(-2 + s * 7.5, 2.8, 5, -2 - s * 7.5, 2.8, 24, .78, .78, beamC);
    m.box(-8, -11, (25 + h) / 2, 15.2, 13.2, (h - 25) / 2, C.wick, 'r');
    for (const z of [25.5, 33, h - .8]) {
      m.box(-8, 2.7, z, 16, .85, .8, oak);
      m.box(-23.7, -11, z, .85, 14, .8, oak);
    }
    for (const x of [-16, -8, 0]) m.box(x, 2.6, 25 + (h - 25) / 2, .75, .85, (h - 25) / 2, beamC);
    for (const y of [-18, -11, -4]) m.box(-23.6, y, 25 + (h - 25) / 2, .85, .75, (h - 25) / 2, beamC);
    if (stage === 2) {
      for (const x of [-20, -12, -4, 4]) m.box(x, -11, h + 1, .9, 14.6, .85, ash);
      return;
    }
    // Woven reed panels on the left wall and shuttered loft window on the front wall.
    for (const y of [-17.5, -5.5]) m.box(-23.8, y, 41, .6, 4.6, 5.8, pale, 'j');
    m.box(-18.8, 2.8, 41, 3.2, .6, 5.8, pale, 'j');
    m.box(-4, 2.9, 41, 5.2, .8, 6.6, C.dark);
    for (const s of [-1, 1]) {
      const sx = -4 + s * 7.8;
      m.box(sx, 4.1, 41, 2.4, .65, 6.5, ash, 'p', 0, -s * .28);
      for (const z of [37, 45]) m.box(sx - s * .3, 4.4, z, 2.3, .35, .45, oak, '', 0, -s * .28);
    }
    // Knee braces and overhanging launch deck.
    for (const x of [-23.5, -15.8, -8, -.2, 7.5]) {
      m.limb(x, 2.8, 48.5, x + (x + 8) * .2, 7.4, 57.2, 1.05, 1.05, oak);
      m.limb(x, -24.5, 48.5, x + (x + 8) * .2, -29, 57.2, 1, 1, oak);
    }
    for (const y of [-24.5, -11, 2.5]) m.limb(-23.5, y, 48.5, -28.2, y + (y + 11) * .18, 57.2, 1.05, 1.05, oak);
    m.box(-8, -11, 57.4, 21.4, 19.2, 1.25, oak, 'o');
    if (stage === 3) {
      // Deck joists exposed at the front while the rear planks and corner posts go in.
      for (const x of [-25, -16.5, -8, .5, 9]) m.box(x, -11, 58.9, .85, 18.6, .55, oak);
      for (let i = 0; i < 6; i++) {
        m.box(-8, -27.8 + i * 3.7, 59.5, 20.4, 1.72, .48, i % 2 ? ash : '#ab7b47', 'o');
      }
      for (const x of [-28.4, 12.4]) for (const y of [-29.2, 7.2]) m.post(x, y, 59.2, 6.4, .68, .62, oak);
      return;
    }
    for (let i = 0; i < 10; i++) {
      m.box(-8, -28.2 + i * 3.8, 58.9, 20.4, 1.76, .5, i % 2 ? ash : '#ab7b47', 'o');
    }
    for (const y of [-29.2, 7.2]) m.box(-8, y, 58.8, 21.4, .65, .7, oak);
    for (const x of [-28.8, 12.8]) m.box(x, -11, 58.8, .65, 18.8, .7, oak);
    // Deck balustrade.
    for (const y of [-29.2, 7.2]) {
      for (const x of [-28.4, -18.2, -8, 2.2, 12.4]) m.post(x, y, 59.3, 6.8, .68, .62, oak);
      for (const z of [62.4, 65.2]) m.box(-8, y, z, 20.8, .52, .48, z > 64 ? beamC : ash);
    }
    for (const x of [-28.4, 12.4]) {
      for (const y of [-20, -11, -2]) m.post(x, y, 59.3, 6.8, .66, .6, oak);
      for (const z of [62.4, 65.2]) m.box(x, -11, z, .52, 18.4, .48, z > 64 ? beamC : ash);
    }
    // Wind mast with yardarm, brass spear finial and rope stays.
    const mx = -26, my = -15;
    m.post(mx, my, 59.4, 43, 1.15, .62, oak);
    m.cyl(mx - .4, my - 3.8, 97, mx + .4, my + 3.8, 97, .46, .46, beamC);
    m.post(mx, my, 102, 5.4, 1.3, .1, brass, 'm');
    m.el(mx, my, 102.2, 1.15, 1.15, .85, brass, 'm');
    for (const [sx, sy] of [[-28.2, -28.8], [-28.2, 6.6], [-15, -28.8]]) {
      m.cyl(mx, my, 88, sx, sy, 60.5, .26, .26, C.rope);
    }
    // Rope winch / windlass behind the launch ramp.
    const wx = -19.5, wy = -2.5;
    for (const s of [-1, 1]) {
      const x = wx + s * 3.4;
      m.limb(x, wy - 2.3, 59.4, x, wy, 64.2, .68, .64, oak);
      m.limb(x, wy + 2.3, 59.4, x, wy, 64.2, .68, .64, oak);
      m.cyl(x - .4, wy, 63.8, x + .4, wy, 63.8, 2.2, 2.2, oak);
    }
    m.cyl(wx - 3.2, wy, 63.8, wx + 3.2, wy, 63.8, 1.65, 1.65, C.wood2);
    for (let i = -2; i <= 2; i++) m.cyl(wx + i * 1.1 - .4, wy, 63.8, wx + i * 1.1 + .4, wy, 63.8, 1.95, 1.95, C.rope, 't');
    m.cyl(wx + 3.6, wy, 63.8, wx + 4.8, wy, 63.8, .38, .38, iron, 'm');
    m.cyl(wx + 4.7, wy, 63.8, wx + 4.7, wy, 61.5, .38, .38, iron, 'm');
    // Elevated Kite Launch Ramp rising toward the upper right (+x, -y).
    const rx = 1, ry = -11, rz = 66.8, pitch = .34, yaw = -.62;
    const ca = cos(yaw), sa = sin(yaw);
    for (const s of [-1, 1]) {
      const lx = 11 * ca - s * 4.2 * sa, ly = 11 * sa + s * 4.2 * ca;
      m.post(rx + lx, ry + ly, 59.4, 11.6, .9, .84, oak);
      m.limb(rx + lx - 6.5 * ca, ry + ly - 6.5 * sa, 59.8, rx + lx, ry + ly, 68.8, .7, .7, beamC);
    }
    m.box(rx + 11 * ca, ry + 11 * sa, 70, .75, 5, .75, oak, 'o', 0, yaw);
    m.box(rx, ry, rz, 16, 5.3, .8, ash, 'o', pitch, yaw);
    for (let i = -12.5; i <= 12.5; i += 3.1) {
      const d = i * cos(pitch), zz = rz + i * sin(pitch) + .72;
      m.box(rx + d * ca, ry + d * sa, zz, .4, 4.7, .3, beamC, '', pitch, yaw);
    }
    for (const s of [-1, 1]) {
      const ox = -s * 4.9 * sa, oy = s * 4.9 * ca;
      m.box(rx + ox, ry + oy, rz + 1, 16.1, .46, .52, oak, 'o', pitch, yaw);
      m.box(rx + ox * .86, ry + oy * .86, rz + 1.48, 16, .26, .2, iron, 'm', pitch, yaw);
    }
    // Tether line from the winch up the ramp to the launch basket.
    const bx = rx + 10.8 * ca, by = ry + 10.8 * sa, bz = rz + 10.8 * Math.sin(pitch) + 1;
    m.cyl(wx + 1, wy - .6, 65.4, bx - 2.2 * ca, by - 2.2 * sa, bz + 1.6, .28, .28, C.rope);
    basket(m, bx, by, 3.1, 3.4, bz);
  }

  function workshop(m, stage) {
    // Open-sided Wicker Assembly Workshop projecting forward-left.
    const cx = -32.5, x0 = -47, x1 = -18, y0 = -6, y1 = 28;
    for (const x of [x0, x1]) for (const y of [y0, y1]) {
      m.box(x, y, 2.2, 2.3, 2.3, 2.2, C.stone, 'x');
      if (stage) m.post(x, y, 4, 19.5, 1.45, 1.28, oak);
    }
    if (!stage) return;
    for (const x of [x0, x1]) m.box(x, (y0 + y1) / 2, 23, 1.05, 18.2, .95, oak, 'o');
    for (const y of [y0, y1]) m.box(cx, y, 23, 15.5, .95, .95, oak, 'o');
    for (const x of [x0, x1]) for (const s of [-1, 1]) {
      if (x === x1 && s > 0) continue;
      m.limb(x, (s < 0 ? y0 : y1), 16.5, x - (x < cx ? -1 : 1) * 5.2, (s < 0 ? y0 : y1), 22.8, .78, .78, beamC);
    }
    if (stage < 2) return;
    // Open king-post gable truss and side X-rail.
    m.box(cx, (y0 + y1) / 2, 39.5, .95, 19.5, .95, oak);
    for (const y of [y0, 5, 16.5, y1]) {
      for (const s of [-1, 1]) m.cyl(cx + s * 15.5, y, 22.8, cx, y, 39.5, .95, .95, oak);
      if (y === y0 || y === y1) {
        m.post(cx, y, 23.2, 16, .95, .9, oak);
        for (const s of [-1, 1]) m.limb(cx, y, 28, cx + s * 7.8, y, 31.5, .75, .75, beamC);
      }
    }
    m.box(x0, (y0 + y1) / 2, 11.2, .75, 17, .65, oak);
    for (let j = 0; j < 3; j++) {
      const a = y0 + .8 + j * 11, b = a + 10.6;
      m.cyl(x0, a, 4.4, x0, b, 10.8, .68, .68, ash);
      m.cyl(x0, b, 4.4, x0, a, 10.8, .68, .68, ash);
      if (j < 2) m.post(x0, b + .2, 4, 7.2, .68, .68, beamC);
    }
    if (stage < 3) return;
    thatch(m, cx, (y0 + y1) / 2, 20.5, 17.6, 22.6, 17.2, true, 8);
    gableTrim(m, cx, y1 + 1.8, 17.6, 22.6, 17.2, 0);
    if (stage < 4) return;
    // Hanging bundles of split reed under the front tie beam, inner bench and sheaves.
    for (const [dx, len, c] of [[-8.5, 4.8, C.straw], [-4.2, 5.6, ash], [0, 4.4, 'T'], [4.4, 5.2, C.straw]]) {
      m.post(cx + dx, y1 - 1, 18.2, 4.6, .24, .24, C.rope);
      m.cyl(cx + dx, y1 - 1, 18.4, cx + dx + .3, y1 - .8, 18.4 - len, .72, 1.05, c, 'y');
    }
    m.box(-26.5, 11, 5.2, 2.2, 6.4, .6, ash, 'o');
    for (const y of [6, 16]) for (const x of [-28, -25]) m.post(x, y, 0, 5, .58, .55, oak);
    reeds(m, x1 - 1.8, y1 + 2.5, -.35, 4, 12.5);
    reeds(m, x0 - 2.2, y1 - 1, .35, 3, 10.5);
  }

  function kilnHouse(m, stage) {
    // Enclosed front-right wing housing the wind-core annealing room.
    m.box(20, 4, 2.4, 15.5, 14, 2.4, C.stone, 'x');
    if (!stage) return;
    for (const x of [5.5, 34.5]) for (const y of [-9, 17]) m.post(x, y, 4, 18.5, 1.45, 1.35, oak);
    for (const y of [-9, 17]) m.box(20, y, 22, 15.6, .95, .95, oak, 'o');
    if (stage < 2) return;
    m.box(20, 4, 13, 14.6, 13.1, 9.2, C.wick, 'w');
    for (const x of [5.8, 20.5, 34.2]) m.box(x, 17.2, 13, .75, .8, 9.2, oak);
    m.box(20, 17.3, 21.8, 15.2, .85, .8, oak);
    // Arched plank door and diamond-lattice window.
    m.box(13, 17.5, 6.8, 4.6, .75, 6.8, beamC, 'p');
    m.cyl(13, 16.9, 12.8, 13, 18.2, 12.8, 4.6, 4.6, beamC, 'p');
    arch(m, 13, 18.4, 12.8, 5.1, 5.1, oak);
    for (const s of [-1, 1]) m.post(13 + s * 5.1, 18.2, 2, 11, .75, .75, oak);
    for (const z of [4.2, 11.2]) m.box(12.2, 18.4, z, 3.6, .35, .48, iron, 'm');
    m.el(15.8, 18.7, 7.8, .68, .68, .68, brass, 'm');
    casement(m, 27.5, 17.4, 11.8, 4.1, 4.2);
    if (stage === 2) {
      m.box(20, 4, 38, 16, .95, .95, oak, 'o');
      for (const x of [6, 15, 25, 34]) for (const s of [-1, 1]) m.cyl(x, 4, 38, x, 4 + s * 16, 22, .95, .95, ash);
      return;
    }
    thatch(m, 20, 4, 17.6, 16.8, 21.6, 16.5, false, 7.5);
  }

  function furnace(m, stage) {
    // Beehive brick Wind-Core Furnace with upper core chamber and lower ash arch.
    const x = 41.5, y = 13.5;
    m.post(x, y, 0, 2.8, 10.6, 10.4, C.stone, 'x');
    if (!stage) return;
    m.post(x, y, 2.8, 6.4, 10, 9.8, brick, 'b');
    m.post(x, y, 8.8, 1.5, 10.5, 10.3, brick2, 'b');
    if (stage < 2) return;
    m.post(x, y, 10.1, 9.5, 9.6, 8.5, brick, 'b');
    m.post(x, y, 19.4, 9.5, 8.5, 5.2, brick, 'b');
    if (stage >= 3) {
      m.post(x, y, 28.6, 19.5, 5.1, 4.1, brick, 'b');
      m.post(x, y, 47.6, 2.2, 5.1, 4.9, brick2, 'b');
      m.post(x, y, 49.6, 1.2, 4.5, 4.2, C.stone, 'x');
      m.post(x, y, 50.7, .35, 3.3, 3.3, C.dark);
    }
    const lit = stage === 4;
    // Lower draft / ash arch.
    m.box(x, y + 9.4, 3.8, 2.5, 1.2, 2.6, lit ? '#ff9424' : C.dark, lit ? 'g' : '');
    arch(m, x, y + 10.2, 5.2, 2.9, 2.9, brick2);
    // Upper wind-core firing mouth with stone voussoir arch.
    m.box(x, y + 8.3, 14.2, 4.3, 1.4, 4.6, lit ? '#c9f257' : C.dark, lit ? 'g' : '');
    m.el(x, y + 8.6, 13.8, 3.1, 1, 3.3, lit ? '#fff394' : C.dark, lit ? 'g' : '');
    arch(m, x, y + 9.3, 15.2, 5, 5.4, C.stone);
    for (const s of [-1, 1]) m.post(x + s * 5, y + 9.2, 10.2, 5.2, .95, .95, C.stone, 'x');
    m.box(x, y + 9.7, 9.8, 5.8, 1.2, .75, C.stone, 'x');
  }

  function yard(m, stage) {
    m.el(-14, 17, -.55, 40, 26, 1.15, '#b69769', 'n');
    m.el(22, 16, -.55, 31, 21, 1.15, '#a88a5e', 'n');
    for (let i = 0; i < 6; i++) {
      m.el(13 - i * 1.4 + sin(i * 3), 20.5 + i * 3.5, .36, 3.6 - (i % 2) * .5, 1.85, .45, i & 1 ? C.stone : C.stone2, 'n');
    }
    if (stage < 4) {
      // Survey cord at 0%, dwindling timber & reed stock, then scaffold at 50% and 75%.
      if (!stage) {
        for (const [ax, ay, bx, by] of [[x0s, -6, -18, -6], [-47, 28, -18, 28], [-47, -6, -47, 28]]) {
          m.cyl(ax, ay, 3.4, bx, by, 3.4, .22, .22, C.rope);
        }
        for (const [x, y] of [[-47, -6], [-18, -6], [-47, 28], [-18, 28]]) {
          m.post(x, y, 0, 5.2, .65, .58, ash); m.post(x, y, 3.8, 1.1, .72, .7, 'T');
        }
      }
      for (let i = 0; i < 4 - stage; i++) {
        for (let j = 0; j < 3; j++) {
          m.box(-31 + rnd(i + j), 33 + j * 2.8, 1.1 + i * 2, 10.5 - j, 1.3, .95, (i + j) % 2 ? ash : C.wood, 'o');
        }
        reeds(m, 18 + i * 4.8, 26, .35, 3, 9.5 + i);
      }
      if (stage >= 2) scaffold(m, stage);
      return;
    }
    // Workbench under the front eaves of the open assembly workshop.
    const tx = -33, ty = 24.5;
    for (const dx of [-8.5, 8.5]) for (const dy of [-2.4, 2.4]) {
      m.post(tx + dx, ty + dy, 0, 6.2, .75, .7, oak);
      if (dy < 0) m.box(tx + dx, ty, 2.4, .55, 2.6, .45, beamC);
    }
    m.box(tx, ty, 6.5, 10.6, 3.5, .68, ash, 'o');
    // Finished yard props: barrels, willow sheaves, woven basket and marsh scrub.
    barrel(m, 30.5, 22.5, 2.9, 6.8);
    barrel(m, -4.5, 14.5, 2.4, 5.6);
    reeds(m, -11.5, 9.5, .55, 5, 15.5);
    reeds(m, 0, 12, -.4, 4, 13.5);
    basket(m, -20.5, 28, 2.5, 4.4);
    bush(m, -50, 25, 3.9);
    bush(m, 47, 25, 3.4);
    bush(m, 23, 33, 3.2);
  }
  const x0s = -47;

  // Bird-winged Storm Kite airframe with ribbed reed sails and glowing wind-core.
  function kiteFrame(m, origin, R, phase, tailDrop = .38) {
    m.frame(R, origin);
    for (const s of [-1, 1]) {
      // Gull-curved inner and outer wing panels with reed ribs and notched wingtips.
      plate(m, [[6.8, 0], [5.2, s * 8.2], [-2.2, s * 7.4], [-5.8, 0]], .22, pale, 'n');
      plate(m, [[5.2, s * 8.2], [2.2, s * 15.2], [-4.2, s * 13], [-2.2, s * 7.4]], .24, '#d6ab6d', 'n');
      plate(m, [[6.8, 0], [5.2, s * 8.2], [3.3, s * 7.9], [4.7, 0]], .28, 'T', 'n');
      plate(m, [[2.2, s * 15.2], [-.3, s * 18.4], [-4.8, s * 16.2], [-4.2, s * 13]], .22, 'T', 'n');
      m.cyl(6.9, 0, .34, 5.2, s * 8.2, .34, .54, .46, oak);
      m.cyl(5.2, s * 8.2, .34, -.3, s * 18.4, .34, .46, .22, oak);
      for (const [ax, ay, bx, by] of [[3.8, 0, 2.9, 10.2], [.5, 0, -.5, 13.8], [-2.6, 0, -4.2, 13], [3.1, 9.4, -4.7, 16.2]]) {
        m.cyl(ax, s * ay, .32, bx, s * by, .3, .34, .17, oak);
      }
      // Fanned tail plane and five trailing ribbons.
      plate(m, [[-5.4, 0], [-12, s * 4.6], [-13.4, 0]], .26, s > 0 ? '#d6ab6d' : pale, 'w');
      m.cyl(-5.8, 0, .33, -12, s * 4.6, .33, .36, .19, oak);
      for (const [k, len, col] of [[1.2, 11.5, 'T'], [3.3, 9.8, ash]]) {
        const P = [];
        for (let j = 0; j <= 6; j++) {
          const u = j / 6, wv = sin(phase - u * 4.5 + k);
          P.push([-12 - len * u, s * (k + u * 1.5) + .85 * u * wv, -len * tailDrop * u * u + .65 * u * cos(phase - u * 4 + s)]);
        }
        line(m, P, .48, .18, col);
      }
    }
    const mid = [];
    for (let j = 0; j <= 6; j++) {
      const u = j / 6;
      mid.push([-13 - 12 * u, .95 * u * sin(phase - u * 5), -12 * tailDrop * u * u + .55 * u * cos(phase - u * 4)]);
    }
    line(m, mid, .5, .18, C.gold);
    // Woven keel, beak and brass-caged glowing wind-core.
    m.cyl(-12, 0, 0, 3.2, 0, .5, .9, 3, C.wick, 'w');
    m.cyl(3.2, 0, .5, 10.2, 0, .1, 3, .2, oak, 'j');
    m.post(2, 0, 1, 1.3, 3.1, 2.8, brass, 'm');
    m.el(2, 0, 2.5, 2.3, 2.3, 1.45, '#cbf970', 'g');
    for (const a of [0, PI / 2]) {
      m.cyl(2 - 2.8 * cos(a), -2.8 * sin(a), 2.6, 2 + 2.8 * cos(a), 2.8 * sin(a), 2.6, .28, .28, oak);
    }
    m.frame();
  }

  function cradleKite(m, t, f) {
    const a = TAU * f, bob = .15 * sin(a);
    const ca = cos(-.62), sa = sin(-.62);
    const pos = [1 + 10.8 * ca, -11 + 10.8 * sa, 66.8 + 10.8 * Math.sin(.34) + 5.1];
    kiteFrame(m, pos, euler(-.84, -.31 + .025 * sin(a), .26 + .035 * bob), a, .08);
  }

  function testFlight(m, t, f) {
    // Faces up-left into the breeze while tethered to the front-right rail post.
    const a = TAU * f;
    const x = 44 + 2.5 * sin(a), y = -21 + 2 * cos(a), z = 94 + 2.4 * sin(2 * a - .6);
    const cord = [];
    for (let i = 0; i <= 8; i++) {
      const u = i / 8;
      cord.push([12.4 + (x - 12.4) * u, 7.2 + (y - 7.2) * u, 65.5 + (z - 2 - 65.5) * u - 6.5 * sin(PI * u)]);
    }
    line(m, cord, .35, .27, C.wood2);
    kiteFrame(m, [x, y, z], euler(-2.02 + .1 * cos(a), -.21 + .06 * sin(2 * a), .16 + .1 * sin(a)), a * 2, .3);
  }

  function streamers(m, t, f) {
    const mx = -26, my = -15;
    const bands = [[99.5, 17.5, C.gold, 0], [93.5, 16, C.straw, 1.3], [87.5, 17, 'T', 2.5]];
    for (const [z0, L, col, ph] of bands) {
      for (const split of [-1, 1]) {
        const P = [];
        for (let k = 0; k <= 9; k++) {
          const g = k / 9, wv = sin(TAU * f - g * 5.4 + ph);
          const fork = split * (.5 + 1.2 * Math.max(0, g - .58));
          P.push([mx + .8 + g * L * (1 - .04 * wv), my + 1.5 * g * cos(TAU * f - g * 4.8 + ph), z0 + fork - 1.9 * g * g + 1.5 * g * wv]);
        }
        line(m, P, .78, .32, col);
      }
    }
  }

  function weaver(m, t, f) {
    // Seated under the workshop gable, plaiting a kite spar across the workbench.
    const a = TAU * f, sweep = sin(a), press = .5 + .5 * cos(2 * a);
    m.post(-33, 18.4, 0, 4.2, 1.7, 1.5, C.wood2);
    const h = man(m, -33, 19.2, PI / 2, {
      ...STAND, sink: 2.3, lean: 1.15 + .35 * press, twist: .28 * sweep, nod: .48,
      rf: [2.2, 1.6, 0], lf: [2.2, -1.6, 0],
      rh: [4.5 + .6 * press, 2.2 * sweep + 1, 7.6 + .9 * press],
      lh: [4.3, 1.4 * sweep - 1.6, 7.5],
    }, { head: 'straw', tunic: '#8d6c43', sleeve: pale, apron: true });
    // Partially woven kite wing frame resting on the bench top.
    m.cyl(-40.5, 23.6, 7.4, -33, 25.8, 7.5, .44, .44, oak);
    m.cyl(-33, 25.8, 7.5, -25.5, 23.6, 7.4, .44, .44, oak);
    for (let i = -2; i <= 2; i++) m.cyl(-33 + i * 2.8, 25.4 - Math.abs(i) * .4, 7.45, -33 + i * 3.4, 22.8, 7.4, .3, .24, C.straw);
    m.cyl(...h.r, ...h.l, .34, .34, C.straw);
  }

  function factory(m, tier, live, stage = 4) {
    yard(m, stage); rearWing(m, stage); loft(m, stage); workshop(m, stage); kilnHouse(m, stage); furnace(m, stage);
    if (stage === 4 && !live) for (const p of parts) p.build(m, tier, 0);
  }

  const part = (id, n, fps, box, build, shadow = false) => ({ of: 'aviary', id, n, fps, box: () => box, build, shadow });
  const parts = [
    part('streamers', 16, 10, [-30, -98, 2, -66], streamers),
    part('cradle', 16, 8, [-18, -104, 42, -40], cradleKite),
    part('flight', 36, 9, [6, -124, 82, -32], testFlight),
    part('weaver', 20, 10, [-48, -2, -16, 38], weaver, true),
  ];
  BM.wick.aviary = factory;
  return {
    parts: () => parts,
    buildHeights: [38, 52, 68, 82],
    height: () => 112,
    iconBox: [-60, -110, 76, 26],
    hoist: { id: 'loftHoist', n: 32, box: () => [6, -32, 22, 16], build: hoist },
    FIRES: [[41.5, 22.2 - 14 * R3.K, 8.5, 3.5], [41.5, 23.2 - 3.8 * R3.K, 4.5, 1.5]],
    SMOKE: [[41.5, 13.5, 51.5]],
    LANTERNS: [[-18, 28, 17], [41.5, 22.5, 14]],
  };
}
