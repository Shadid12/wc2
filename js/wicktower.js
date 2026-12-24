// The Concord lookout. The gallery, ladder and construction scaffold share
// the same landings. Positions are in model space, with +y towards the gate.
function createWickTower({ hang, rack }) {
  const { C, wall, barrel, line, ring, reeds } = WickHall.kit;
  const { mix, euler, bump, clamp } = Swordsman.kit;
  const { sin, cos, PI } = Math, TAU = PI * 2, rand = i => R3.hash3(i, 37, 9);
  const X = [1, 0, 0], Y = [0, 1, 0], cy = -4, deck = 53;
  const honey = '#d6a565', iron = '#474349', straw = '#ddbc70', bronze = '#eca93d';
  const beam = (m, a, b, r = .75, c = C.wood) => m.cyl(...a, ...b, r, r, c, 'o');
  const at = (i, r, z) => [r * sin((i - .5) * PI / 4), cy + r * cos((i - .5) * PI / 4), z];
  const ease = t => t * t * (3 - 2 * t);

  function yard(m, stage) {
    m.el(0, 1, -.4, 31, 28, 1.1, '#ac9062', 'n');
    const h = stage ? 3.7 : 1.4;
    wall(m, [[-16, 24], [-26, 19], [-30, 9], [-29, -14], [-20, -23], [17, -24], [28, -15], [30, 8]], h);
    wall(m, [[-4, 27], [10, 27], [20, 23], [25, 18]], h);
    for (let i = 0; i < 6; i++) m.el(-6 - i + sin(i), 11 + i * 3, .57, 3.4, 1.8, .52, i % 2 ? C.stone : C.stone2, 'n');
    // Stacked, end-on logs and an iron-hooped water butt.
    for (let j = 0; j < 2; j++) for (let i = 0; i < 3 - j; i++) {
      const x = 17.4 + 3.45 * i + j * 1.72, z = 2.1 + 2.98 * j, y = 3 + rand(i * 2 + j);
      m.cyl(x, -7, z, x, y, z, 1.75, 1.75, C.wood2, 'n');
      m.cyl(x, y, z, x, y + .2, z, 1.39, 1.39, honey, 'n');
      m.el(x, y + .24, z, .68, .1, .68, C.pale);
    }
    barrel(m, 25, 7, 2.65, 6.7);
    if (stage < 4) return;
    rack(m, -21, 6, 4);
    for (let i = 0; i < 2; i++) {
      const y = -3 - i * 4;
      line(m, [[-26, y, 2], [-25, y, 7], [-20, y, 10], [-16, y, 10.5]], .57, .37, honey);
      beam(m, [-26, y, 2], [-16, y, 10.5], .19, C.rope);
    }
    reeds(m, -26, 16, 0, 3, 8);
    m.post(22, 13.4, 0, 34, .69, .45, C.wood2);
    m.el(22, 13.4, 34, .88, .88, 1.44, C.gold, 'm');
    for (const s of [-1, 1]) beam(m, [22, 13.4, 33], [22 + 4.6 * s, 13.4, 30], .24, C.rope);
  }

  function shaft(m, stage) {
    m.post(0, cy, 0, 6.4, 16.1, 14.7, C.stone, 'x');
    const radius = z => 14.9 - .077 * z, top = stage === 0 ? 10 : stage === 1 ? 27 : 51;
    for (let i = 0; i < 8; i++) {
      const foot = at(i, radius(6), 6);
      beam(m, foot, at(i, radius(top), top), 1.12, C.wood2);
      if (!stage) {
        m.post(foot[0], foot[1], 8.1, 1.46, 1.23, 1.23, 'T');
        beam(m, foot, at(i + 1, radius(6), 6), .58, C.rope);
      }
    }
    if (!stage) return;
    // Each side is a flat woven panel. The centre course is crossed by
    // pairs of split willow strips on the outside of the heavy uprights.
    for (const [lo, hi] of [[6, 25], [25, 38], [38, 51]]) {
      if (stage === 1 && lo > 6) break;
      const lattice = lo === 25, filled = stage > 2 || (stage === 2 && hi <= 38);
      if (filled) m.post(0, cy, lo, hi - lo, radius(lo) * .9, radius(hi) * .9, C.wick2, 'r');
      for (let i = 0; i < 8; i++) {
        const a = i * PI / 4, mid = (lo + hi) / 2, r = radius(mid) * cos(PI / 8);
        if (filled) {
          m.frame(euler(PI / 2 - a, -.071), at(i + .5, r - .48, mid));
          const w = radius(lo) * sin(PI / 8), h = (hi - lo) / 2;
          m.box(0, 0, 0, .56, w, h, lattice ? C.wood : '#c28c51', 'v');
          if (!lattice && cos(a) > .5) {
            for (let z = -h + 1.3; z < h; z += 1.54) beam(m, [.56, -w, z], [.56, w, z + .14], .27, honey);
            for (const y of [-w / 2, w / 2]) m.post(.75, y, -h, h * 2, .28, .28, C.pale);
          }
          m.frame();
        }
        const edge = (u, z) => mix(at(i, radius(z) + .4, z), at(i + 1, radius(z) + .4, z), u);
        if (lattice || !filled) for (const s of [0, 1]) {
          beam(m, edge(s, lo), edge(1 - s, hi), .68, C.rope);
          if (lattice) {
            beam(m, edge(.5, lo), edge(s, mid), .48, honey);
            beam(m, edge(s, mid), edge(.5, hi), .48, honey);
          }
        }
        beam(m, edge(0, hi), edge(1, hi), 1.05, C.wood2);
        m.el(...edge(0, hi), 1.32, 1.32, 1.24, C.rope, 't');
      }
    }
    if (stage === 1) return;
    // Recessed entry to the left of the ladder.
    m.frame(euler(.48), [-6.7, 8.5, 0]);
    m.box(0, .1, 7.7, 4, 1.96, 7.6, C.dark);
    for (const s of [-1, 1]) m.post(4.2 * s, 2, 0, 15.7, 1.02, .86, C.wood, 'p');
    m.box(0, 2, 15.4, 5.5, 1, 1, honey, 'o'); m.box(0, 2.3, .9, 4, 1.2, .6, C.wood);
    m.frame();
  }

  function ladder(m, top, bottom) {
    for (const s of [-1, 1]) beam(m, [bottom[0] + s * 2.46, bottom[1], 0], [top[0] + s * 2.46, top[1], top[2]], .72, C.pale);
    for (let z = 2; z <= top[2]; z += 3.8) {
      const [x, y] = mix(bottom, top, z / top[2]);
      beam(m, [x - 2.88, y + .35, z], [x + 2.88, y + .35, z], .48, honey);
    }
  }

  function gallery(m, complete) {
    m.post(0, cy, deck - 2.3, 2.3, 16.5, 16.5, C.wood, 'p');
    beam(m, [-5.3, 8.5, 79], [5.3, 8.5, 79], .83, C.wood);
    for (let i = 0; i < 8; i++) {
      const p = at(i, 15.8, deck), q = at(i + 1, 15.8, deck);
      beam(m, at(i, 11.1, 43), p, .95, C.wood2);
      beam(m, p, q, 1.04, C.pale);
      m.post(...p, 9.6, .88, .74, C.wood2);
      if (complete && i !== 1) {
        m.frame(euler(PI / 2 - i * PI / 4), mix(p, q, .5));
        m.box(0, 0, 4, .6, 6, 3.77, '#c8995f', 'v');
        m.box(0, 0, 8, .87, 6.25, .69, C.pale, 'o');
        for (const y of [-3, 3]) m.post(.54, y, .4, 7.5, .32, .32, C.rope);
        m.frame();
      }
      const base = at(i, 13.4, deck), cap = at(i, 13.4, 82);
      beam(m, base, cap, 1.03, C.wood2);
      for (const s of [-1, 1]) beam(m, at(i, 13.4, 75), mix(cap, at(i + s, 13.4, 82), .48), .72, C.pale);
      beam(m, cap, at(i + 1, 13.4, 82), 1, C.wood2);
      if (!complete) beam(m, at(i, 17.4, 81), [0, cy, 101], .74, C.pale);
    }
    ladder(m, [9, 10, deck + 2], [13.6, 20, 0]);
    if (!complete) return;
    // Forked stock support behind the front rail.
    m.post(-7.4, 8.2, deck, 10, 1.02, .85, C.wood2);
    for (const s of [-1, 1]) beam(m, [-7.4, 8.2, 62], [-7.4 + s * 1.2, 8.2, 65.2], .48, C.pale);
    // The iron fire basket is cantilevered clear of the eaves.
    beam(m, [14, 2, 55], [18, 3, 66], .85, iron);
    m.post(18, 3, 65, 4, 1.45, 2.48, C.wood2);
    for (let i = 0; i < 8; i++) {
      const a = i * PI / 4;
      beam(m, [18 + 1.4 * cos(a), 3 + 1.4 * sin(a), 65], [18 + 2.67 * cos(a), 3 + 2.67 * sin(a), 70], .33, iron);
    }
    for (const z of [66, 69]) ring(m, [18, 3, z], X, Y, z === 66 ? 1.9 : 2.55, 10, .36, iron);
    // A sheaf of spare bolts beside the open ladder bay.
    m.cyl(7, 5, deck, 8.8, 5, 62, 1.42, 1.8, C.wood2, 'p');
    for (let i = -2; i <= 2; i++) {
      const x = 9.8 + i * .94, z = 67 + rand(i) * 2;
      beam(m, [8.6 + i * .53, 5, 61], [x, 5, z], .26, honey);
      m.el(x, 5, z, .43, .5, 1.37, '#f0dfb5');
    }
  }

  function thatch(m) {
    for (const [z, r, top, n] of [[82, 17.8, 11, 68], [88.1, 12.8, 6, 47], [94.2, 7.7, .8, 29]]) {
      m.post(0, cy, z, 7.5, r, top, straw, 'a');
      for (let i = 0; i < n; i++) {
        const a = TAU * i / n, q = rand(i + n), u = cos(a), v = sin(a);
        const end = r + .73 + 1.2 * q;
        m.cyl((r - .7) * u, cy + (r - .7) * v, z + .84, end * u, cy + end * v, z - .71 - 1.49 * q,
          1.35, .55, i % 3 ? straw : C.thatch, 'a');
      }
    }
    for (let i = 0; i < 6; i++) beam(m, at(i * 8 / 6, 7.3, 95.4), at(i * 8 / 6 + 4, 2.6, 105.4), .61, C.wood);
    for (const s of [-1, 0, 1]) beam(m, [0, cy, 101], [s * 2.4, cy - 1, 109 - Math.abs(s)], .74, C.pale);
    ring(m, [0, cy, 95.7], X, Y, 7.25, 14, .44, C.wood2);
    m.post(0, cy, 100.4, 2.2, 1.86, 1.73, C.rope, 't');
  }

  const lifts = [0, 25, 48, 76];
  function site(m, stage) {
    for (let j = 0; j < 4 - stage; j++) for (let i = 0; i < 3; i++)
      m.box(3 + rand(i + j), 15 + i * 2.6, 1.5 + 1.63 * j, 6.7, 1.2, .78, j % 2 ? honey : C.pale, 'o');
    if (!stage) {
      for (let i = 0; i < 4; i++) beam(m, at(i, 14, 6.5), at(i + 4, 14, 6.5), .79, C.pale);
      return;
    }
    const h = lifts[stage];
    for (const x of [-19, -13]) for (const y of [5, 12]) {
      m.post(x, y, 0, h + 3, .8, .65, C.wood);
      for (let z = h; z > 0; z -= 15) {
        m.post(x, y, z - .8, 1.46, 1.08, 1.04, C.rope, 't');
        if (x === -19) beam(m, [x, y, z], [x + 6, y, Math.max(0, z - 15)], .54, honey);
      }
    }
    for (const y of [5.6, 8.5, 11.4]) m.box(-15, y, h, 5.8, 1.37, .54, C.pale, 'o');
    m.post(-19, 12, h, 10.8, .86, .77, C.wood2);
    beam(m, [-27, 12, h + 9], [-17, 12, h + 9], .87, C.pale);
    beam(m, [-19, 12, h + 3], [-25, 12, h + 9], .67, C.wood);
    m.cyl(-26, 11, h + 8, -26, 13, h + 8, 1.3, 1.3, iron);
    m.box(-19, 12.6, h + 5, 1.57, .41, 2.6, 'T');
    if (stage < 3) ladder(m, [-15, 12, h + 2], [-18, 20, 0]);
  }
  function hoist(m, stage, f) {
    const h = lifts[stage], t = ease(f), x = -26 + sin(TAU * f) * .72, z = 3 + (h - 2) * t;
    beam(m, [-26, 12, h + 8], [x, 12, z + 4], .36, C.rope);
    m.cyl(x - 4, 12, z, x + 4, 12, z, 1.85, 1.75, stage === 3 ? straw : honey, stage === 3 ? 'y' : 'o');
    for (const s of [-1, 1]) {
      beam(m, [x, 12, z + 4], [x + s * 2.5, 12, z], .3, C.rope);
      m.cyl(x + s * 2.2, 12, z, x + s * 2.8, 12, z, 1.96, 1.96, C.wood2);
    }
  }

  function banner(m, tier, f) {
    hang(m, 22, 14, 30, 4.37, 17.5, f, .3);
    for (const s of [0, 1]) {
      const path = [];
      for (let i = 0; i <= 9; i++) {
        const g = i / 9, a = TAU * f - 7 * g + s * .85;
        path.push([26 + g * (11 - s * 2), 14 + 1.3 * g * cos(a), 29 - s * 1.6 - g * g * (3 + 1.6 * s) + 1.6 * g * sin(a)]);
      }
      line(m, path, .77, .32, s ? C.gold : 'T');
    }
  }

  // The string snaps forward on release, then draws back as the bell's
  // clapper follows the swing. Frame zero is the loaded, resting pose.
  const muzzle = [-9, 12, 65];
  function alarm(m, tier, f) {
    const a = .62 * sin(TAU * f * 1.5) * (1 - f), clapper = a - .34 * sin(TAU * f * 3) * (1 - f);
    m.frame(euler(0, -a), [0, 9, 79]);
    m.post(0, 0, -4, 4, .72, .72, C.wood2);
    m.post(0, 0, -9, 5.9, 2.84, 1.58, bronze, 'm');
    m.post(0, 0, -10.5, 1.6, 3.72, 2.72, '#ffd35f', 'm');
    m.post(0, 0, -5.1, .61, 2.26, 2.11, C.gold, 'm'); m.frame();
    m.el(11 * sin(clapper), 9, 79 - 11.1 * cos(clapper), .93, .93, 1.03, C.wood2);
    const kick = bump(f, 0, .33), draw = f === 0 ? 1 : ease(clamp((f - .18) / .58, 0, 1));
    m.frame(euler(.4, 0, -.13 + .22 * kick), [muzzle[0] + .65 * kick, muzzle[1] - 1.9 * kick, muzzle[2]]);
    m.box(0, -4, 0, .79, 5.2, .74, C.wood, 'o');
    for (const s of [-1, 1]) {
      const tip = [s * 5.7, -1.5 - 1.7 * draw, 0];
      line(m, [[0, 0, 0], [s * 3.3, -.4, 0], tip], .84, .41, iron);
      beam(m, tip, [0, -1.5 - 5.2 * draw, .42], .18, '#e2cf9f');
    }
    if (draw > .82) beam(m, [0, -6.8, .9], [0, 1, .9], .33, '#e6d4a4');
    m.frame();
  }

  // Short sentry walk between the door and the ladder, pausing at each end.
  function sentry(m, tier, f) {
    const half = f < .5 ? 1 : -1, t = f * 2 % 1, walk = clamp(t / .68, 0, 1);
    const turn = ease(clamp((t - .73) / .27, 0, 1)), stride = walk * 4;
    const x = 1 + half * (10 * walk - 5), bob = .42 * sin(PI * stride) ** 2;
    m.frame(euler(PI / 2 + half * (turn - .5) * PI), [x, 20, .6]);
    for (const s of [-1, 1]) {
      // Alternate planted feet; the first and last steps bring them together.
      const first = clamp(stride - (s < 0 ? 1 : 0), 0, 1), last = clamp(stride - (s < 0 ? 3 : 2), 0, 1);
      const lift = sin(PI * first) + sin(PI * last), reach = s < 0 ? 2.5 : 1.5;
      const step = 2.5 * (reach * ease(first) + (4 - reach) * ease(last) - stride);
      const foot = [step, s * 1.21, .68 + lift], knee = [.6 + step * .55, s * 1.16, 3 + lift];
      beam(m, [0, s, 6 + bob], knee, 1.03, C.wick2); beam(m, knee, foot, .78, C.wick);
      m.el(...foot, 1.25, .8, .74, C.wood2);
      m.limb(0, s * 2.12, 10.4 + bob, -step, s * 2.64, 5.9 + bob, .9, .64, C.wick, 'w');
    }
    m.post(0, 0, 4.8 + bob, 2.4, 2.31, 1.69, C.wick, 'w');
    m.post(0, 0, 7 + bob, 4.23, 1.61, 2.25, '#c18e4e', 'w');
    m.post(0, 0, 6.6 + bob, .86, 1.94, 1.94, C.wood2);
    m.post(0, 0, 10.6 + bob, 1.38, 2.41, 1.94, 'T');
    m.el(.32, 0, 13.4 + bob, 1.88, 1.88, 2.3, honey, 'r');
    for (const s of [-1, 1]) m.el(2, s * .7, 13.6 + bob, .31, .33, .37, C.glow, 'g');
    m.frame();
  }

  const parts = [
    { id: 'alarm', of: 'tower', n: 22, box: () => [-18, -54, 10, -30], build: alarm,
      frame(b) { return b?.cd > 0 ? 1 + Math.floor((1 - b.cd / b.d.cd) * (this.n - 1)) : 0; } },
    { id: 'banner', of: 'tower', n: 30, fps: 15, box: () => [14, -13, 41, 12], build: banner },
    { id: 'sentry', of: 'tower', n: 88, fps: 14, box: () => [-12, 1, 23, 27], shadow: true, build: sentry },
  ];
  BM.wick.tower = (m, tier = 1, live = false, stage = 4) => {
    yard(m, stage); shaft(m, stage);
    if (stage >= 3) gallery(m, stage === 4);
    if (stage < 4) { site(m, stage); return; }
    thatch(m);
    if (!live) for (const p of parts) p.build(m, tier, 0);
  };
  return {
    parts: () => parts, muzzle, FIRES: [[18, 3 - 69 * R3.K, 9]], LANTERNS: [],
    iconBox: [-58, -87, 60, 31], buildHeights: [41, 49, 67, 93], height: () => 95,
    hoistFrom: 1, hoist: { id: 'towerHoist', n: 48, box: stage => [-34, 3 - lifts[stage] * R3.K, -18, 15], build: hoist },
  };
}
