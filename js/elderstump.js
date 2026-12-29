// Gloamroot Elderstump. Local axes: forward, right, up. Positions are in sprite units.
const Elderstump = (() => {
  const { add, sub, mul, len, norm, cross, cols, euler, reach, clamp, track, bump } = Swordsman.kit;
  const { sin, cos, PI } = Math, TAU = PI * 2;
  const FRAMES = { i: 36, w: 20, k: 30, pre: 9, d: 32 }, IDLE_T = 4.6, STRIDE = 11;
  const COMBO = [0, 1, 2, 1, 0, 2, 0], COMBO_B = [2, 0, 2, 1], FALL_T = [2.15, 1.9];
  const smooth = (t, a, b) => { const q = clamp((t - a) / (b - a), 0, 1); return q * q * (3 - 2 * q); };

  // Feet pivot about the last root to leave the ground. Hand targets and feet
  // stay in ground space while the trunk winds up between them.
  const REST = {
    hip: [0, 0, 22], trunk: [.07, .08, 0], head: [0, -.35, 0],
    right: [9, 24, 15], left: [11, -24, 16], fr: [-4, 11, 0, 0], fl: [5, -11, 0, 0],
    curl: .22, light: 1, brace: 0,
  };

  function idle(t) {
    const a = TAU * t, breathe = sin(2 * a), lag = sin(2 * a - .85), look = bump(t, .09, .49) - .8 * bump(t, .54, .93);
    return { ...REST, hip: [.4 * breathe, 1.15 * sin(a), 22 + .74 * breathe],
      trunk: [.07 + .09 * look, .08 - .047 * breathe, .035 * sin(a)],
      head: [.26 * look, -.35 - .062 * lag, -.044 * look],
      right: [9 + 1.3 * sin(a), 24 + lag, 15 + 1.2 * lag + 1.8 * bump(t, .58, .87)],
      left: [11 - sin(a), -24 - lag, 16 + 1.4 * lag + 1.7 * bump(t, .11, .38)],
      curl: .2 + .13 * sin(2 * a - 1.8) + .28 * bump(t, .65, .9), light: 1 + .21 * lag };
  }

  function walk(t) {
    function foot(p, side) {
      p %= 1;
      if (p < .5) return [STRIDE * (1 - 4 * p), side * 10, 0, .56 * smooth(p, .33, .5) - .16 * (1 - smooth(p, 0, .08))];
      const q = 2 * p - 1, lift = sin(PI * q);
      return [STRIDE * (2 * smooth(q, 0, 1) - 1), side * (10 + 1.5 * lift), 6 * sin(PI * q ** 1.25), .56 - .72 * smooth(q, 0, .7)];
    }
    const a = TAU * t, s = sin(a), swing = cos(a - .32), bob = -cos(2 * a - .7);
    return { ...REST, hip: [.8 * sin(2 * a), 2.5 * s, 20.6 + 1.45 * bob], fr: foot(t, 1), fl: foot(t + .5, -1),
      trunk: [.23 * cos(a), .19 - .06 * bob, .085 * s], head: [.08 * swing, -.3 + .065 * cos(2 * a - 1.3), -.04 * s],
      right: [8 - 11 * swing, 24 + s, 15 + bob + 3 * swing * swing], left: [8 + 11 * swing, -24 + s, 15 + bob + 3 * swing * swing],
      curl: .32 - .13 * bob, light: 1.08 - .16 * bob, brace: .18 - .15 * bob };
  }

  // The two single-arm blows sweep in opposite directions, at different heights.
  // All three moves contact at .5, the simulation's damage tick.
  const MOVES = [
    { name: 'Root hook', hands: [0], at: track(REST, [[0, {}],
      [.17, { hip: [-1, 2, 20], trunk: [.46, .18, .08], right: [2, 31, 21], left: [19, -15, 24], curl: .5 }],
      [.34, { hip: [-3, 3, 22], trunk: [.8, -.08, .13], head: [.12, -.39, .07], right: [-9, 35, 39], left: [23, -9, 23], fl: [9, -11, 4, -.17], light: 1.5, curl: .85, brace: .65 }],
      [.415, { hip: [1, 2, 21], trunk: [.39, .12, .08], right: [16, 36, 35], left: [20, -17, 20], fl: [13, -11, 2, -.16], light: 1.7, curl: .96, brace: .9 }],
      [.47, { hip: [5, 0, 19], trunk: [-.22, .27, -.02], right: [33, 17, 22], left: [9, -25, 19], fl: [14, -11, .3, 0], fr: [-4, 11, 0, .33], light: 1.82, curl: 1, brace: 1 }],
      [.5, { hip: [7, -2, 18], trunk: [-.59, .34, -.08], head: [-.15, -.13, -.09], right: [37, 2, 17], left: [0, -28, 19], fl: [14, -11, 0, 0], fr: [-4, 11, 0, .45], light: 1.9, curl: 1, brace: 1 }, true],
      [.58, { hip: [7, -3, 17], trunk: [-.86, .43, -.12], head: [-.29, -.09, -.07], right: [28, -15, 12], left: [-5, -29, 21], fl: [14, -11, 0, 0], fr: [-4, 11, 0, .52], curl: .83, brace: .86 }],
      [.74, { hip: [4, -2, 19], trunk: [-.41, .28, -.05], right: [24, 5, 11], left: [4, -26, 18], fl: [14, -11, 0, 0], curl: .37, brace: .36 }],
      [.89, { hip: [1, 1, 22], trunk: [.01, .08, .04], right: [13, 22, 14], fl: [8, -11, 3, .12] }], [1, {}]]) },
    { name: 'Raking uppercut', hands: [1], at: track(REST, [[0, {}],
      [.22, { hip: [-2, -2, 18], trunk: [-.5, .26, .2], head: [-.12, -.19, .11], right: [23, 12, 24], left: [-5, -29, 12], light: 1.22, brace: .62 }],
      [.38, { hip: [0, -3, 16], trunk: [-.61, .37, .22], head: [-.09, -.21, .1], right: [24, 10, 27], left: [8, -34, 10], fr: [6, 11, 4, -.25], light: 1.52, curl: .3, brace: .9 }],
      [.5, { hip: [7, 1, 19], trunk: [.55, .26, .02], head: [.1, -.22, .05], right: [3, 30, 16], left: [38, -3, 15], fr: [12, 11, 0, 0], light: 1.84, curl: .55, brace: 1 }, true],
      [.6, { hip: [6, 2, 23], trunk: [.81, -.08, -.17], head: [.24, -.5, -.09], right: [-6, 27, 19], left: [30, 12, 38], fr: [12, 11, 0, 0], light: 1.32, curl: .8, brace: .64 }],
      [.73, { hip: [4, 2, 22], trunk: [.54, -.04, -.08], right: [-3, 27, 17], left: [28, -5, 34], fr: [12, 11, 0, 0], curl: .45, brace: .32 }],
      [.88, { hip: [1, -1, 21], trunk: [.16, .13, 0], left: [19, -20, 18], fr: [3, 11, 4, .18] }], [1, {}]]) },
    { name: 'Siege slam', hands: [0, 1], at: track(REST, [[0, {}],
      [.12, { hip: [-2, 0, 19], trunk: [0, .23, 0], right: [21, 25, 23], left: [21, -25, 23], curl: .56, brace: .45 }],
      [.31, { hip: [-4, 0, 24], trunk: [0, -.27, 0], head: [0, -.5, 0], right: [12, 22, 60], left: [12, -22, 60], fl: [9, -11, 5, -.2], light: 1.56, curl: 1, brace: .75 }],
      [.39, { hip: [-1, 0, 24], trunk: [0, -.18, 0], head: [0, -.23, 0], right: [19, 18, 56], left: [19, -18, 56], fl: [14, -11, 4, -.22], light: 1.8, curl: 1, brace: .9 }],
      [.455, { hip: [5, 0, 20], trunk: [0, .4, 0], head: [0, .05, 0], right: [36, 12, 29], left: [36, -12, 29], fl: [15, -11, 1, 0], light: 2, curl: 1, brace: 1 }],
      [.5, { hip: [7, 0, 16], trunk: [0, .66, 0], head: [0, .25, 0], right: [33, 8, 7], left: [33, -8, 7], fl: [15, -11, 0, 0], fr: [-4, 11, 0, .58], light: 2, curl: 1, brace: 1 }, true],
      [.56, { hip: [8, 0, 14], trunk: [0, .79, 0], head: [0, .4, 0], right: [33, 8, 6], left: [33, -8, 6], fl: [15, -11, 0, 0], fr: [-4, 11, 0, .62], light: 1.38, curl: 1, brace: 1 }],
      [.67, { hip: [6, 0, 16], trunk: [0, .61, 0], head: [0, .1, 0], right: [33, 10, 8], left: [33, -10, 8], fl: [15, -11, 0, 0], fr: [-4, 11, 0, .4], light: .85, curl: .6, brace: .85 }],
      [.84, { hip: [2, 0, 21], trunk: [0, .17, 0], right: [19, 20, 14], left: [19, -20, 14], fl: [11, -11, 3, .14], brace: .25 }], [1, {}]]) },
  ];

  // Chained keys let each part come to rest on its own beat.
  const FALLS = [
    { big: true, soft: true, thud: .71, clang: .36, drop: [13, 19], wreck: [3, 14, 24, 36, 44], spores: [43, 0], at: track(REST, [[0, {}],
      [.09, { hip: [-3, 1, 23], trunk: [.25, -.17, .08], head: [.24, -.64, .1], right: [8, 31, 31], left: [16, -26, 29], light: 2, brace: .6 }],
      [.23, { hip: [-2, -1, 17], trunk: [.04, .17, -.07], head: [-.12, .12, -.12], right: [17, 23, 16], left: [12, -25, 19], fr: [-9, 11, 0, .7], fl: [-4, -11, 0, .6], light: .72, brace: 1 }],
      [.36, { hip: [0, 0, 10], trunk: [-.18, .51, .07], head: [-.14, .65, .07], right: [15, 20, 5], left: [19, -21, 7], fr: [-12, 11, 0, 1.21], fl: [-10, -11, 0, 1.17], light: .48 }, true],
      [.48, { hip: [-1, 0, 11], trunk: [-.12, .24, -.05], head: [0, .03, -.12], right: [17, 20, 9], left: [20, -21, 10], light: .85 }],
      [.59, { hip: [1, 0, 10], trunk: [0, .57, 0], head: [.06, .42, -.08], right: [23, 21, 8], left: [24, -21, 7], light: .3 }],
      [.71, { hip: [6, 0, 8], trunk: [.04, 1.43, .03], head: [.21, 1.27, -.09], right: [37, 22, 4], left: [34, -25, 4], light: 1.15 }, true],
      [.78, { hip: [6, 0, 9], trunk: [.05, 1.34, .06], head: [.28, 1.19, -.12], right: [38, 23, 6], left: [35, -26, 5], light: .36 }],
      [.89, { hip: [6, 0, 7], trunk: [.06, 1.48, .07], head: [.33, 1.36, -.07], right: [38, 24, 4], left: [35, -27, 4], light: .12 }], [1, { light: 0 }]], true) },
    { big: true, soft: true, thud: .61, clang: .74, drop: [-33, -26], wreck: [-2, -13, -25, -38, -48], spores: [-46, 1], at: track(REST, [[0, {}],
      [.1, { hip: [-4, 2, 21], trunk: [-.26, -.32, .17], head: [-.32, -.68, .12], right: [19, 26, 33], left: [2, -32, 30], light: 2.1, brace: .68 }],
      [.29, { hip: [-9, 3, 19], trunk: [-.08, -.43, .09], head: [-.16, -.22, .16], right: [9, 32, 45], left: [14, -28, 44], fr: [-15, 11, 0, 0], fl: [6, -11, 3, -.55], light: .87, brace: 1 }],
      [.44, { hip: [-12, 2, 16], trunk: [.1, -.8, -.06], head: [.2, -.56, -.06], right: [-8, 33, 45], left: [0, -32, 41], fl: [6, -11, 7, -.83], light: .47 }],
      [.61, { hip: [-11, 0, 8], trunk: [.04, -1.53, -.1], head: [.16, -1.67, .04], right: [-32, 28, 5], left: [-28, -29, 10], fr: [0, 11, 4, -1.15], fl: [9, -11, 8, -1], light: 1.24 }, true],
      [.68, { hip: [-11, 0, 10], trunk: [.05, -1.39, -.03], head: [.2, -1.48, .1], right: [-34, 29, 8], left: [-31, -29, 8], light: .56 }],
      [.74, { hip: [-11, 0, 8], trunk: [.06, -1.52, -.06], head: [.29, -1.61, .19], right: [-34, 29, 4], left: [-33, -29, 4], fr: [3, 12, 0, -.94], fl: [9, -11, 0, -.45], light: .29 }],
      [.89, { head: [.34, -1.68, .28], fl: [9, -12, 0, -.23], light: .11 }], [1, { light: 0 }]], true) },
  ];

  function pose(act = 'idle', t = 0, n = 0) {
    const cyclic = act === 'walk' || act === 'idle', fall = act === 'fall';
    const at = act === 'walk' ? walk : act === 'idle' ? idle : (fall ? FALLS : MOVES)[n].at;
    const o = at(t), prev = at(cyclic ? (t + .93) % 1 : Math.max(0, t - .07));
    const live = fall ? 1 - smooth(t, .46, .9) : 1;
    o.phase = TAU * t * (act === 'idle' ? 3 : act === 'walk' ? 1 : 2);
    o.sway = clamp((prev.trunk[0] - o.trunk[0]) * 5 + (prev.hip[1] - o.hip[1]) * .8 + live * sin(o.phase), -5, 5);
    o.drag = clamp((prev.hip[0] - o.hip[0]) * .55 + (prev.trunk[1] - o.trunk[1]) * 5 + .7 * live * sin(o.phase - 1), -6, 5);
    o.open = fall ? 1 - smooth(t, .14, .56) : act === 'idle' ? 1 - .94 * bump(t, .448, .5) : 1;
    o.down = fall ? smooth(t, .3, FALLS[n].thud) : 0;
    return o;
  }

  function solve(o) {
    const R = euler(...o.trunk), H = euler(...o.head), at = p => add(o.hip, mul(R, p));
    const neck = at([4, 0, 19]), crown = add(neck, mul(H, [0, 0, 12]));
    const legs = [o.fr, o.fl].map(([x, y, z, pitch], i) => {
      const side = i ? -1 : 1, hip = add(o.hip, [0, 7 * side, 0]), yaw = .15 * side, foot = euler(yaw, pitch);
      const pivot = pitch > 0 ? 7 : -4, target = add([x + pivot * cos(yaw), y + pivot * sin(yaw), z], mul(foot, [-pivot, 0, 4]));
      const [knee, ankle] = reach(hip, target, 11.6, 11.4, [1, .37 * side, .08 + .95 * o.down]);
      return { hip, knee, ankle, foot, side };
    });
    const arms = [o.right, o.left].map((target, i) => {
      const side = i ? -1 : 1, shoulder = at([0, 14 * side, 16]);
      const [elbow, palm] = reach(shoulder, target, 14, 15, [-.62, side, -.4]);
      elbow[2] = Math.max(4, elbow[2]);
      const hand = euler(.24 * side, .11 - 1.39 * o.curl - 1.03 * o.down, side * .24);
      return { side, shoulder, elbow, palm, hand };
    });
    return { R, H, neck, crown, legs, arms };
  }

  const knuckles = ({ palm, hand }) => sides.map(s => add(palm, mul(hand, [3, s * 3.6, -5])));

  const bark = '#92613e', ridge = '#b58456', dark = '#593923', heart = '#d6a26a', shade = '#321f19';
  const moss = '#829537', leaf = '#b2bd4d', ivy = '#526530', cream = '#ffdfa0';
  const sides = [-1, 1];
  // A taper through a series of [x,y,z,radius] knots, with rounded bends.
  function root(m, knots, c = bark, tx = 'e') {
    for (let i = 1; i < knots.length; i++) {
      const [x, y, z, r] = knots[i - 1], [u, v, w, s] = knots[i];
      m.cyl(x, y, z, u, v, w, r, s, c, tx);
      if (i < knots.length - 1) m.el(u, v, w, s, s, s, c, tx);
    }
  }
  function fungus(m, x, y, z, r, c = 'T', h = 1) {
    const top = z + h * r;
    m.post(x, y, z, r * h, .32 * r, .22 * r, '#eed19a', 'n');
    m.post(x, y, top - .34 * r, .37 * r, .25 * r, r, cream, 'i');
    m.el(x, y, top + .08 * r, r, r, .24 * r, '#ffc576');
    m.el(x, y, top + .16 * r, .97 * r, .97 * r, .53 * r, c, 'c');
  }

  // Keep the grain and the climbing vine aligned with each bone.
  function wood(m, a, b, r, s, side, vine) {
    const bone = sub(b, a), z = norm(bone), x = norm(cross(z, [0, 1, 0])), h = len(bone);
    m.frame(cols(x, cross(z, x), z), a);
    m.post(0, 0, 0, h, r, s, bark, 'e');
    for (let i = 0; i < 5; i++) {
      const q = 1.257 * i + .42 * side, d = q + .41, k = (r + s) * .43;
      root(m, [[r * .68 * cos(q), r * .68 * sin(q), 0, r * .34], [k * cos(d), k * sin(d), h * .53, k * .33],
        [s * .83 * cos(d + .24), s * .83 * sin(d + .24), h, s * .2]], i % 2 ? bark : ridge);
    }
    if (vine) {
      const path = [];
      for (let i = 0; i <= 7; i++) {
        const t = i / 7, a = side * (t * 4.7 - 2.9), w = r + (s - r) * t + .6;
        path.push([w * cos(a), w * sin(a), t * h, .57]);
        if (i % 2) m.cyl(w * cos(a), w * sin(a), t * h, (w + 1.6) * cos(a), (w + 1.6) * sin(a), t * h - 1.7, .6, .05, ivy);
      }
      root(m, path, moss, 'n');
    }
  }
  function leg(m, { hip, knee, ankle, foot, side }) {
    wood(m, hip, knee, 6.4, 5.3, side, false);
    wood(m, knee, ankle, 5.3, 5.7, side, true);
    m.frame(null);
    m.el(...knee, 5.6, 5.6, 5.6, bark, 'e');
    m.el(...add(knee, [2.2, 0, 3.6]), 4.6, 5, 2.5, moss, 'moss');
    m.el(...add(knee, [4.5, 0, .2]), 2, 3.4, 3.5, ridge, 'e');
    if (side > 0) fungus(m, ...add(knee, [1, 2, 4.5]), 2.3, 'T', .8);
    m.frame(foot, ankle);
    m.el(0, 0, -1, 6.2, 5.8, 3.6, bark, 'e');
    for (const a of [-.92, -.32, .32, .92, 2.6, 3.7]) {
      const x = cos(a), y = sin(a), l = a > 2 ? 7 : 11 - Math.abs(a) * 2;
      root(m, [[2 * x, 2 * y, 1, 2.75], [5.6 * x, 5 * y, -1.3, 2.28], [l * x, l * y, -3.4, .65]], ridge);
    }
  }

  function arm(m, A, o) {
    const { shoulder, elbow, palm, side: s, hand } = A;
    wood(m, shoulder, elbow, 5.6, 3.9, s, true);
    wood(m, elbow, palm, 4.4, 5.2, s, false);
    m.el(0, 0, 0, 4.6, 4.4, 4.4, bark, 'e');
    root(m, [[0, -3 * s, 12, 2.1], [1, -5 * s, 3, 1.7], [-1, -6 * s, -4, .25]], ridge);
    root(m, [[1, -4 * s, 5, 1], [4, -6 * s, 1, .66], [4, -7 * s, -1, .11]], bark);
    m.el(1, -3.6 * s, 10, 3.9, 2.5, 4, moss, 'f');
    // Team-dyed ties among the roots
    m.post(0, 0, 7.4, 5.2, 5.5, 5.6, 'T');
    m.post(0, 0, 6.8, .72, 5.7, 5.7, '#d4ad6e', 't');
    m.post(0, 0, 12.5, .72, 5.7, 5.7, '#d4ad6e', 't');
    root(m, [[4.2, -2 * s, 5, .9], [5.7, 0, 10, .85], [4.8, 3 * s, 13, .5], [3.7, 5 * s, 15, .15]], ivy, 'n');
    m.frame();
    fungus(m, ...add(elbow, [0, 4 * s, 1.4]), 2.6, 'T', 1.32);
    m.frame(hand, palm);
    m.el(0, 0, 0, 5, 5.6, 5.2, bark, 'e');
    const curl = o.curl;
    for (let i = -1; i <= 1; i++) {
      const y = i * 3.6, d = i ? 0 : 1.4;
      root(m, [[1, y * .72, 2, 2], [3.2, y, -2.5, 1.92], [3.6 - 2.6 * curl, y * (1.53 - .42 * curl), -6 - d + curl, 1.48],
        [.4 - 2.7 * curl, y * (1.42 - .43 * curl), -10 - d + 5 * curl, 1.03], [-2.6 - 2 * curl, y * 1.08, -11 - d + 7.6 * curl, .16]], i ? bark : ridge);
    }
    root(m, [[0, -3 * s, 1, 2.4], [-2, -6 * s, -2, 1.9], [-2.6, (-6 + 3 * curl) * s, -5, 1.26], [-1.6, (-4 + 2 * curl) * s, -7 + curl, .2]], ridge);
    fungus(m, 3.2, s * 4.6, 1.3, 2.55, 'T', 1.65);
    fungus(m, .2, s * 5.2, 1, 1.74, 'D', 1.23);
  }

  function trunk(m, o, S) {
    m.frame(S.R, o.hip);
    m.el(0, 0, 1, 10.4, 12.3, 7.6, dark, 'e');
    m.post(0, 0, 0, 18, 9.8, 12.6, bark, 'e');
    m.el(0, 0, 14, 11, 17, 8, bark, 'e');
    for (let i = 0; i < 11; i++) {
      const a = i * TAU / 11, x = cos(a), y = sin(a), z = -4 - (i % 3) * 2.7;
      root(m, [[11 * x, 12 * y, 18, 3.1], [9 * x, 11 * y, 6, 2.6], [9 * x + o.drag * .35, 10 * y + o.sway * .5, z, .24]], i % 3 ? bark : moss, i % 3 ? 'e' : 'moss');
      if (i % 2) m.cyl(10 * x, 11 * y, 6, 10 * x + o.drag, 11 * y + o.sway, z - 3, 1.7, .1, ivy, 'f');
    }
    for (const s of sides) {
      m.el(0, 14 * s, 16, 7.7, 7.4, 6, bark, 'e');
      // Broad caps on the shoulders carry the team colour from every side.
      m.el(-1, 14.5 * s, 18.6, 9, 8.6, 3, moss, 'f');
      m.el(-1, 14.5 * s, 20.1, 8.8, 8.4, 1.3, '#ffc576');
      m.el(-1, 14.5 * s, 20.6, 8.5, 8.1, 4.1, 'T', 'c');
      root(m, [[5, 8 * s, 13, 2.6], [6, 14 * s, 15, 2.3], [1, 20 * s, 17, .63]], ridge);
      // Bare forked boughs flank the crown
      root(m, [[-4, 10 * s, 17, 2.9], [-5, 19 * s, 22, 1.65], [-4, 24 * s, 27, 1.1], [-5, 32 * s, 29, .12]]);
      root(m, [[-4, 24 * s, 27, .86], [-3, 25 * s, 30, .64], [-4, 27 * s, 33, .09]], ridge);
      m.cyl(-4, 28 * s, 28, -3, 30 * s, 31, .56, .06, bark);
    }
    for (const [x, y, z, r] of [[3, 16, 20, 4.4], [5, 17, 16, 4.9], [3, 16, 13, 3.6], [3, -12, 8, 3.8], [1, -12, 5, 2.9], [-9, 6, 12, 4.2], [-10, 5, 9, 3.5]]) fungus(m, x, y, z, r, 'T', .38);
    // Dyed cloth hangs from a belt, front and back, and trails with the body.
    m.post(0, 0, 1.4, 3.4, 11.6, 12.6, 'T');
    m.post(0, 0, .8, .8, 11.9, 12.9, '#d4ad6e', 't');
    for (const f of sides) for (let i = -2; i <= 2; i++) {
      const y = i * 3.3, x = f * (12 - .22 * i * i), l = 13 - Math.abs(i) * 1.7, c = i & 1 ? 'D' : 'T';
      root(m, [[x, y, 3, 1.75], [x + .4 * o.drag, y + .25 * o.sway, 2 - l * .5, 1.9], [x + .8 * o.drag, y + .5 * o.sway, 2 - l, 1.3]], c, '');
    }
    // A brass lantern swings from the outer twig, with the pennant on the other side.
    const x = -4.6 + .48 * o.drag, y = -29 + .48 * o.sway;
    m.cyl(-4.6, -29, 28.4, x, y, 24, .28, .28, shade);
    m.post(x, y, 20.2, 3, 1.15, 1.4, o.light > .22 ? '#ffaf25' : dark, o.light > .22 ? 'g' : '');
    m.post(x, y, 23, 1.4, 2, .5, dark); m.post(x, y, 19.4, .95, .7, 1.7, ridge);
    for (const s of sides) m.cyl(x, y + 1.22 * s, 20, x, y + 1.4 * s, 23.1, .24, .24, shade);
    for (let i = 0; i < 4; i++) {
      const y = 24.5 + i * 1.36;
      m.cyl(-4, y, 27.5 + .25 * i, -5 + o.drag, y + o.sway, 21 - (i % 3) * 2, 1.05, .5, i === 3 ? 'D' : 'T');
    }
  }

  function lookout(m, o, S) {
    // Knee braces run down into the moss. The rider ducks into the rail as the trunk pitches.
    m.frame(S.R, add(o.hip, mul(S.R, [-2, -16, 25])));
    for (const s of sides) m.cyl(0, 3, -6, s * 4, -3, 0, .85, .67, dark);
    for (let i = -2; i <= 2; i++) m.box(i * 2.35, 0, 0, 1.14, 6, .52, ridge, 'o');
    for (const s of sides) for (const j of sides) {
      m.post(5 * s, 5 * j, 0, 4.4, .46, .38, dark);
      m.cyl(5 * s, 5 * j, 3.6, 5 * j, -5 * s, 3.6, .28, .28, '#dbb777');
    }
    m.post(-3.6, -4, 0, 12.7, .34, .23, dark);
    const wind = sin(o.phase) * (1 - o.down);
    for (let i = 0; i < 5; i++) {
      const p = i / 4, y = -4 - 2 * p + p * o.sway * .38, z = 10.6 - p + p * wind;
      m.box(-4.2 - i * 1.44, y, z, .9, .33, i === 4 ? 1 : 1.63, i === 3 ? cream : 'T', 'n', -.18, .28 - o.sway * .05);
    }
    const z = 8.6 - 2.25 * o.brace + .34 * wind, x = .7 + .65 * o.brace;
    for (const s of sides) {
      m.cyl(0, 1.25 * s, .45, x, .67 * s, z - 2, .72, .55, dark);
      m.cyl(x, s, z - 2, 4.9, 2 * s, 3.7, .59, .44, cream);
    }
    m.post(x, 0, z - 4.5, 3.4, 1.8, 1.1, 'T', 'n');
    m.el(x, 0, z, 1.84, 2, 2, cream);
    for (const s of sides) m.el(x + 1.67, s * .79, z, .33, .33, .46, shade);
    fungus(m, x - .4, 0, z - .36, 3.7, 'T', .56);
  }

  function face(m, o, S) {
    m.frame(S.H, S.neck);
    m.el(-1, 0, .4, 11, 12.1, 11.5, bark, 'e');
    m.el(5, 0, -3, 6.5, 9.3, 6.7, ridge, 'e');
    m.el(11.55, 0, -6.5, 1.2, 5.4, 1.15, shade);
    for (const s of sides) {
      m.el(9, 4.45 * s, .1, 2.2, 3.8, 2.75, '#301b16');
      const eye = o.open;
      if (eye > .08) {
        m.el(10.88, 4.26 * s, .12, .92, 2.14, 1.13 * eye, '#ff7d0c', 'g');
        m.el(11.53, 4.14 * s, .12, .59, 1.34, .79 * eye, '#ffde65', 'g');
      }
      root(m, [[10, 1.8 * s, -2.7, 1.12], [9.1, 6 * s, -2.27, 1.55], [6, 10 * s, .85, 1.38]], heart);
      root(m, [[10, .84 * s, 1.9, 1.32], [10, 6.2 * s, 3.4, 2.06], [6.8, 11.9 * s, 4.8, .23]], ivy, 'f');
      root(m, [[11.35, .46 * s, 1.5, .72], [11.4, 5.4 * s, 3.44, 1.35], [9.3, 11 * s, 5.5, .15]], leaf, 'f');
      for (let i = 0; i < 3; i++) m.cyl(10.6 - i * .6, (4 + i * 1.7) * s, 3.5, 10 - i * .75, (7 + i * 2) * s, 6 + i * .36, .87, .08, moss, 'f');
      // Swept moustache and long sideburns
      root(m, [[12, 0, -4.4, 1.26], [12.2, 4.6 * s, -5, 1.47], [10.2, 7.6 * s, -8, .97], [10 + o.drag * .4, 8.4 * s, -12, .1]], leaf, 'f');
      root(m, [[6, 9.5 * s, -.5, 2.1], [7.6, 10.6 * s, -6, 2.3], [8 + o.drag, 9.6 * s + o.sway, -15, .12]], moss, 'f');
    }
    root(m, [[10, 0, 3, 1.26], [12.7, 0, -2.1, 2.13], [13.4, 0, -3.6, 1.25]], heart);
    // Locks fall away from the chin, with more drag at the tips.
    for (let i = -4; i <= 4; i++) {
      const y = i * 1.72, x = 10.1 - .067 * y * y, l = 16 - Math.abs(i) * 1.56 - (i & 1) * 2.3;
      root(m, [[x, y, -7.9, 1.53], [x + .2 * o.drag, y + .29 * o.sway, -8 - l * .4, 2.05],
        [x - 1 + .62 * o.drag, .85 * y + .64 * o.sway, -8 - l * .72, 1.22], [x - 3 + o.drag, .64 * y + o.sway, -8 - l, .1]], i === 0 ? '#c7bd69' : i & 1 ? moss : ivy, 'f');
      root(m, [[x + 1.25, y, -8.1, .46], [x + 2 + .25 * o.drag, y + .85 + .29 * o.sway, -8 - l * .43, .53],
        [x + .5 + .62 * o.drag, .83 * y - .35 + .64 * o.sway, -8 - l * .74, .42], [x - 2 + o.drag, .74 * y + o.sway, -10 - l, .06]], i & 1 ? ivy : leaf, 'f');
    }
  }

  function sporeCrown(m, o, S) {
    m.frame(S.H, S.neck);
    m.post(-1, 0, 2, 7, 11.4, 10.8, bark, 'e');
    m.post(-1, 0, 3.2, 4.2, 12.7, 12.7, 'T');
    for (const z of [2.7, 7.2]) m.post(-1, 0, z, .8, 13, 13, '#d4ad6e', 't');
    const f = o.light, live = f > .1;
    m.el(-1, 0, 8.7, 10.3, 10.3, 1.64, live ? '#e97113' : shade, live ? 'g' : '');
    if (live) {
      m.el(-1, 0, 9.47, 8.2, 8.2, 1.7 + f, f < .42 ? '#dc5714' : '#ffab19', 'g');
      const r = Math.min(6, 10 * f);
      m.el(-1, 0, 10, r, r, 1.2 + 3.5 * f, f < .42 ? '#ff9b26' : '#ffe57a', 'g');
      for (let i = 0; i < 8; i++) {
        const a = 2.4 * i, q = (o.phase / TAU + i * .38) % 1, r = (.05 + .62 * sin(PI * q)) * Math.min(1, f);
        m.el(-1 + cos(a) * (3 + 4 * q) + o.drag * q, sin(a) * 6 + o.sway * q, 11 + q * (9 + f * 4), r, r, r * 1.4, '#ffcf4b', 'g');
      }
    }
    // Splintered staves: the nearer edge is broken low, revealing the luminous hollow.
    const heights = [9, 13, 12, 17, 15, 21, 17, 23, 18, 20, 16, 19, 13, 15];
    heights.forEach((h, i) => {
      const a = TAU * i / heights.length, c = cos(a), s = sin(a), r = 10 + (i % 3) * .48, k = (h - 3) / 2;
      const plane = (u, v, z, d) => {
        const l = Math.hypot(u, v, z);
        return [(u * c - v * s) / l, (u * s + v * c) / l, z / l, d / l];
      };
      const slope = i % 2 ? -.68 : .82;
      m.hull(-1 + c * r, s * r, 3 + k, k + 5, [plane(1, 0, -.12, 1.42), plane(-1, 0, .2, 1.67),
        plane(0, 1, .07, 2.48), plane(0, -1, .08, 2.45), plane(0, 0, -1, k),
        plane(-.42, slope, 1, k), plane(-.36, -slope * 1.72, 1, k + 1.64)], i % 3 ? bark : ridge, 'e');
      m.cyl(-1 + c * 8, s * 8, 7, -1 + c * (r - .4), s * (r - .4), h - .84, 1.22, .48, f > .5 ? '#dc9241' : dark, 'e');
    });
  }

  M.elder = (m, p) => {
    const o = pose(p.act, p.t, p.n), S = solve(o);
    for (const l of S.legs) leg(m, l);
    for (const a of S.arms) arm(m, a, o);
    trunk(m, o, S); face(m, o, S); sporeCrown(m, o, S); lookout(m, o, S);
    m.frame();
    return { crown: S.crown, light: o.light };
  };
  return { FRAMES, IDLE_T, STRIDE, COMBO, COMBO_B, MOVES, FALLS, FALL_T, pose, solve, knuckles };
})();
