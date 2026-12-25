// The Storm Kite faces +x. Each span of sail turns about the preceding
// spar; the basket hangs from the keel and lags behind the airframe.
const StormKite = (() => {
  const { add, mul, cols, axis, euler, clamp, bump, plate } = Swordsman.kit;
  const { sin, cos, PI } = Math, TAU = 2 * PI;
  const FRAMES = { i: 28, w: 24, k: 26, pre: 7, d: 34 };
  const FALLS = [{ thud: .72, clang: .86, drop: [14, 9] }, { thud: .72, clang: .86, drop: [14, -9] }];
  const oak = '#724329', reed = '#bf8847', binding = '#e4bc73', linen = '#f4dfa8', tan = '#d0a66b';
  const gold = '#edb54d', skin = '#d59664', dark = '#39281f';
  const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1];
  const compose = (a, b) => cols(...[0, 1, 2].map(i => mul(a, axis(b, i))));
  const smooth = (t, a, b) => { const q = clamp((t - a) / (b - a), 0, 1); return q * q * (3 - 2 * q); };
  const rod = (m, p, q, r, c = oak, end = r) => m.cyl(...p, ...q, r, end, c);
  const hoop = (m, p, u, v, r, w, c) => {
    const at = a => add(add(p, u, r * cos(a)), v, r * sin(a));
    for (let i = 0; i < 12; i++) rod(m, at(i * PI / 6), at((i + 1) * PI / 6), w, c);
  };

  function pose(act, t, n = 0) {
    const flight = act === 'walk', attack = act === 'blow', fall = act === 'fall';
    const phase = TAU * t, side = n ? -1 : 1;
    let pitch = .04 * sin(phase), bank = .09 * sin(phase + .4), yaw = 0, height = 21;
    let sway = 1.4 * sin(phase - .7), sweep = 0, lift = 0, charge = 0, kick = 0, crush = 0, drop = 0;
    if (flight) {
      pitch = .1 + .055 * cos(phase * 2); bank = .22 * sin(phase); sweep = .15 + .055 * sin(phase * 2);
      height += 1.45 * sin(phase * 2 - .75); sway = 2.1 * sin(phase - 1.1);
    } else if (attack) {
      const brace = bump(t, 0, .49), dive = bump(t, .27, .73), recover = bump(t, .6, 1);
      kick = bump(t, .49, .69); charge = smooth(t, .03, .46) * (1 - smooth(t, .51, .65));
      pitch = -.17 * brace + .33 * dive - .16 * kick - .1 * recover;
      bank = -.23 * brace + .12 * recover; height += 3 * brace - 4.1 * dive + 1.7 * recover;
      lift = .32 * brace - .32 * dive + .28 * recover; sweep = .27 * dive;
      sway = 1.7 * brace - 2.4 * kick;
    } else if (fall) {
      // A snapped bridle rolls one wing under. The basket hits first, the
      // sail folds over it and the loose spars bounce before coming to rest.
      drop = smooth(t, .06, .72); crush = smooth(t, .56, .8);
      const tumble = smooth(t, .03, .69), bounce = bump(t, .72, .9);
      yaw = side * (2.5 * tumble + .44 * smooth(t, .68, .98));
      bank = side * (1.42 * bump(t, 0, .71) - .27 * bounce + .08 * crush);
      pitch = .81 * bump(t, .08, .77) - .26 * bounce + .09 * crush;
      height += 44 * (1 - drop) - 15 * crush + 4 * bounce;
      sway = side * (4.8 * sin(tumble * PI) + 4 * crush); sweep = .31 * tumble;
      charge = bump(t, 0, .19);
    } else height += 1.1 * sin(phase);
    const R = euler(yaw, pitch, bank), origin = [fall ? 11 * drop : -1.9 * kick, fall ? side * 5 * drop : 0, height];
    const world = p => add(origin, mul(R, p));
    // The suspension stays closer to vertical than the banked wings. In a
    // dive the pilot swings forward, then the launch pushes the basket back.
    const sling = euler(yaw, .35 * pitch, .48 * bank);
    const basket = add(origin, mul(sling, [6.4 - (flight ? 1.8 : 0) + 2.3 * charge - 3 * kick, sway, -17]));
    basket[2] = Math.max(3.4, basket[2]);
    const B = euler(yaw, pitch * .38 - kick * .36, bank * .48 + .065 * sway);
    return { phase, flight, attack, fall, side, t, R, B, origin, world, basket, lift, sweep, charge, kick, crush };
  }

  // Cross sections are [distance from keel, leading edge, trailing edge].
  // Adjacent panels share both endpoints, even at the top of a wing beat.
  const sections = [[2, 10, -11], [8, 8, -9], [14, 7, -9.5], [20, 5.4, -8], [24, 2.5, -7]];
  function wing(m, p, s) {
    let hinge = [0, s * 2, 0];
    const broken = p.fall && s === p.side;
    const fold = broken ? smooth(p.t, .12, .65) : p.crush * .34;
    for (let i = 0; i < sections.length - 1; i++) {
      const [y, front, back] = sections[i], [next, tip, aft] = sections[i + 1], w = next - y;
      const wave = p.phase * (p.flight ? 2 : 1) - i * .43;
      const flex = p.fall ? .42 * sin(wave * 2) * (1 - p.crush) : p.attack ? p.lift : (p.flight ? .28 : .125) * sin(wave);
      const angle = .25 - .12 * i + flex * (.72 + i * .23) + fold * (i > 1 ? 2.34 : .3);
      const R = euler(0, 0, s * angle), far = add(hinge, mul(R, [0, s * w, 0]));
      const a = p.sweep * (y - 2), b = p.sweep * (next - 2);
      m.frame(compose(p.R, R), p.world(hinge));
      const edge = (u, v) => [(front - a + (back - front) * u) * (1 - v) + (tip - b + (aft - tip) * u) * v, s * w * v];
      const panel = (u, v, c) => plate(m, [edge(u, 0), edge(v, 0), edge(v, 1), edge(u, 1)], .21, c, 'n');
      panel(0, .26, i === 0 ? 'T' : tan);
      if (i === 1) {
        // Open reed lattice lets the terrain show through the wing.
        for (let j = 0; j <= 5; j++) rod(m, [...edge(.26 + j * .148, 0), 0], [...edge(.26 + j * .148, 1), 0], .23, reed);
        for (let j = 1; j < 4; j++) rod(m, [...edge(.26, j / 4), 0], [...edge(1, j / 4), 0], .23, binding);
      } else {
        panel(.26, .66, i % 2 ? tan : linen); panel(.66, 1, i === 3 ? 'T' : '#dcb77d');
      }
      for (const u of [0, .26, .66, 1]) rod(m, [...edge(u, 0), .22], [...edge(u, 1), .22], u === 0 ? .65 : .34, oak);
      rod(m, [...edge(0, 1), .25], [...edge(1, 1), .25], .55, oak, .37);
      for (const u of [0, .26, .66]) m.el(...edge(u, 1), .28, .73, .72, .61, binding, 't');
      if (i === 2) streamer(m, [...edge(1, 1), 0], 9, s, p, 'T');
      hinge = far;
    }
    // Five individually split flights with a darker central quill.
    for (let i = 0; i < 5; i++) {
      const flutter = sin(p.phase * 2 - i * .49), x = 1.68 - i * 1.92 - p.sweep * 22;
      const span = [9.8, 11, 10.1, 8.8, 7.2][i], lean = 3.4 + i * .68;
      const R = euler(s * (p.sweep + .035 * flutter), 0, s * (.02 + .2 * flutter + 2.5 * fold));
      m.frame(compose(p.R, R), p.world(add(hinge, [x, 0, .12 * i])));
      plate(m, [[1.22, -s * .8], [.84 - lean * .48, s * span * .56], [-lean, s * span], [-lean * .6 - 1.27, s * span * .56], [-1.1, -s * .8]], .2, i % 2 ? tan : linen, 'y');
      rod(m, [0, 0, .25], [-lean, s * span, .25], .32, oak, .09);
    }
    m.frame();
  }
  function streamer(m, root, length, s, p, color) {
    let last = root;
    for (let i = 1; i <= 6; i++) {
      const u = i / 6, a = 2 * p.phase - 6 * u + s * 2;
      const q = add(root, [-length * u, u * (s * 2 + 2.1 * sin(a)), u * (2 * cos(a) - (p.flight ? 1.4 : 4.5))]);
      rod(m, last, q, .76 - u * .27, color, .71 - u * .27); last = q;
    }
  }
  function keel(m, p) {
    m.frame(p.R, p.origin);
    m.cyl(-17, 0, 0, 6, 0, 0, 1.52, 4.3, reed, 'w');
    m.cyl(6, 0, 0, 16.8, 0, 0, 4.3, .19, oak, 'j');
    for (const s of [-1, 1]) {
      rod(m, [-17, 0, .4], [6, s * 4.1, 1], .68, oak);
      rod(m, [6, s * 4.1, 1], [17.2, 0, .52], .61, binding, .27);
      plate(m, [[-12, 0], [-21, s * 7.4], [-24, 0]], .33, s > 0 ? tan : linen, 'n');
      for (let i = 1; i <= 3; i++) rod(m, [-13, 0, .38], [-24 + i, s * i * 2.4, .38], .38, oak);
      streamer(m, [-21, s * 6.5, 0], 13, s, p, binding);
      streamer(m, [-23, s * 2.2, 0], 17, s, p, 'T');
    }
    rod(m, [6, 0, 4.1], [17.2, 0, .52], .55, oak, .34);
    for (const x of [-15, -13, -6]) m.cyl(x - .46, 0, 0, x + .46, 0, 0, 2.07 + (x + 15) * .13, 2.2 + (x + 15) * .13, x === -13 ? 'T' : binding, 't');
    const core = [3.4, 0, 3.6], radius = 4.03 + .24 * sin(p.phase * 2) + p.charge * .5;
    const spent = p.fall && p.t > .18;
    m.el(...core, radius, radius, radius, spent ? '#526348' : p.charge > .63 ? '#e7fc94' : '#92d561', spent ? 'n' : 'g');
    for (let i = 0; i < 3; i++) {
      const a = PI * i / 3;
      hoop(m, core, [cos(a), sin(a), 0], Z, 4.57, .43, oak);
    }
    hoop(m, core, X, Y, 4.61, .44, gold);
    m.post(3.4, 0, 7.85, 1, 1.61, 1.28, gold, 'm');
    m.frame();
  }
  function gondola(m, p) {
    const at = q => add(p.basket, mul(p.B, q)), duck = p.kick * 1.6 + p.crush * 4;
    for (const s of [-1, 1]) for (const k of [-1, 1]) {
      const end = at([k * 3.3, s * 3.7, 3.7]), root = p.world([k * 7.5 + 2, s * 5.6, 0]);
      if (p.fall && p.t > .12 && s === p.side) rod(m, root, add(root, [k * 3, s * 3, -7]), .31, reed);
      else rod(m, end, root, .31, oak);
    }
    m.frame(p.B, p.basket);
    m.post(0, 0, -2.5, 6.1, 4.2, 5.5, reed, 'w');
    m.post(0, 0, 3.4, .55, 5.3, 5.3, dark);
    hoop(m, [0, 0, 3.95], X, Y, 5.33, .67, binding);
    m.post(0, 0, -1.9, 1.26, 4.55, 4.87, 'T');
    const lean = p.charge * 1.2 - p.kick * 1.4, head = [lean + .85, 0, 9.5 - duck];
    m.cyl(0, 0, 3, lean, 0, 7.15 - duck, 1.78, 2.19, 'T');
    m.el(...head, 1.9, 1.84, 2.16, skin);
    m.el(lean + 1.92, 0, 8.6 - duck, 1.32, 1.59, 1.56, dark, 'f');
    m.el(lean + 2.73, 0, 9.51 - duck, .61, .55, .45, skin);
    m.post(head[0], 0, head[2] + .86, .52, 3.7, 3.52, binding, 'y');
    m.post(head[0], 0, head[2] + 1.33, 1.83, 2.38, .85, tan, 'h');
    m.post(head[0], 0, head[2] + 1.3, .67, 2.42, 2.03, 'D');
    for (const s of [-1, 1]) {
      const hand = [3.75 + lean, 2.95 * s, 7.15 - duck + s * .51 * sin(p.phase)];
      m.limb(lean, s * 1.85, 6.65 - duck, ...hand, .93, .7, linen); m.el(...hand, .85, .8, .9, skin);
      rod(m, hand, [5.3, s * 3.94, 12.6 - duck], .26, oak);
      const x = 1.6 - 2.6 * p.kick;
      m.cyl(x - 5, s * 4.82, .81, x + 4, s * 4.82, .81, 1.19, .91, oak, 'o');
      for (const u of [-3, 3]) m.cyl(x + u, s * 4.82, .81, x + u + .8, s * 4.82, .81, 1.31, 1.31, gold, 'm');
      if (!p.attack || p.t < .5 || p.t > .79) {
        rod(m, [x + 4, s * 4.82, .81], [x + 7, s * 4.82, .81], .46, binding);
        m.cyl(x + 7, s * 4.82, .81, x + 10, s * 4.82, .81, 1.15, .05, p.charge > .4 ? '#e7ffa2' : '#c2c6be', p.charge > .4 ? 'g' : 'm');
      }
    }
    m.frame();
  }
  M.kite = (m, { act = 'idle', t = 0, n = 0 }) => {
    const p = pose(act, t, n);
    keel(m, p); for (const s of [-1, 1]) wing(m, p, s); gondola(m, p);
    return p;
  };
  const shot = pose('blow', .5);
  const launch = [-1, 1].map(s => add(shot.basket, mul(shot.B, [11.6, 4.82 * s, .81])));
  return { FRAMES, FALLS, FALL_T: [1.65, 1.65], COMBO: [0], COMBO_B: [0], IDLE_T: 2.1, STRIDE: 36, launch };
})();
