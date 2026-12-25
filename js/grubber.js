// Gloamroot Grubber: plump mushroom-folk worker in a player-coloured spotted cap,
// brass-rimmed green goggles, wrapped teal cowl and buttoned coat, wielding a
// carved bog-fork and root-dibble, or a two-handed splitting axe for timber.
const Grubber = (() => {
  const { add, sub, mix, norm, cross, cols, mul, euler, reach, track, copy, clamp, bump, plate } = Swordsman.kit;
  const { sin, cos, PI, max, min, abs } = Math, TAU = 2 * PI;

  const FRAMES = { i: 36, w: 16, k: 18, d: 26 }, STRIDE = 5.5, IDLE_T = 6.8;
  const FALL_T = [1.5, 1.68], FALLS = [
    { soft: true, thud: .54, clang: .64, drop: [14, -15], pool: [8, 0], spores: [21, 15] },
    { soft: true, thud: .58, clang: .68, drop: [-7, -16], pool: [-10, 0], spores: [-27, 11] },
  ];
  const smooth = (t, a, b) => { const u = clamp((t - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
  const at = (p, R, v) => add(p, mul(R, v));
  const compose = (R, B) => cols(...[0, 1, 2].map(i => mul(R, [B[i], B[i + 3], B[i + 6]])));

  // Body and face angles are world-aligned; brim pitch/roll rides on top of face.
  // Feet store [x, y, z, toePitch] at the ankle so planted boots stay put.
  const rest = {
    hip: [0, 0, 8.2], body: [-.05, .05, 0], face: [0, -.21, 0], brim: [-.22, .03],
    left: [3.4, -7.5, 9.6], right: [1.8, 6.8, 8.2], shaft: [.24, -.28, .93],
    lf: [.5, -2.9, 1.5, 0], rf: [-.5, 2.9, 1.5, 0],
    grip: 0, spore: 0, dibble: 1, sprout: 0, shed: 0, flutter: 0,
  };

  // Detailed 4-beat idle vignette (36 frames over 6.8s):
  // 1) leans out right to inspect and double-poke a tiny bog-sprout with the dibble pin,
  // 2) stands tall, pushes the brass goggles snug and scans wide left & right across the fen,
  // 3) shivers the great spotted cap (shedding drifting spore droplets) and hefts/stomps the fork,
  // 4) takes a deep settling breath back into rest.
  const idleFree = track(rest, [
    [0, {}],
    [.06, { hip: [.2, 1.1, 7.6], body: [-.32, .16, .1], face: [-.56, .08, -.12], brim: [-.16, -.12], right: [4.8, 7.4, 7.1], left: [3.5, -7.6, 9.4], sprout: .45 }],
    [.12, { hip: [.35, 1.45, 7.05], body: [-.4, .24, .14], face: [-.66, .14, -.16], brim: [-.12, -.16], right: [5.9, 8.2, 4.9], rf: [.1, 3.2, 1.5, 0], sprout: .9 }],
    [.16, { hip: [.3, 1.35, 7.3], body: [-.37, .2, .12], face: [-.62, .1, -.13], brim: [-.16, -.13], right: [5.5, 7.9, 6.7], sprout: 1 }],
    [.2, { hip: [.38, 1.5, 6.98], body: [-.42, .25, .15], face: [-.68, .15, -.17], brim: [-.11, -.17], right: [6.1, 8.3, 4.8], sprout: 1 }],
    [.27, { hip: [.1, .45, 8.35], body: [-.16, .06, .05], face: [-.24, -.1, -.04], brim: [-.22, -.04], right: [5.5, 5.4, 14.2], dibble: .3, sprout: .35 }],
    [.33, { hip: [-.1, -.3, 8.7], body: [-.02, -.03, -.04], face: [-.14, -.36, .12], brim: [-.34, .11], right: [6.25, 3.85, 20.3], left: [4.1, -8.3, 10.1], shaft: [.2, -.36, .91], dibble: 0, sprout: 0 }],
    [.38, { hip: [-.15, -.45, 8.6], body: [.04, -.02, -.05], face: [.08, -.32, .08], brim: [-.31, .08], right: [6.1, 4.05, 19.9], left: [4.1, -8.3, 10.1], shaft: [.2, -.36, .91], dibble: 0 }],
    [.45, { hip: [-.1, -.95, 8.45], body: [.22, .03, -.08], face: [.72, -.2, -.15], brim: [-.24, -.13], right: [3.8, 6.6, 12.6], rf: [.5, 2.9, 2.25, -.18], dibble: .55 }],
    [.54, { hip: [.1, .85, 8.4], body: [-.2, .04, .08], face: [-.62, -.18, .14], brim: [-.22, .15], right: [2.1, 7, 8.5], rf: [-.5, 2.9, 1.5, 0], dibble: 1 }],
    [.6, { hip: [0, .1, 7.35], body: [-.04, .16, 0], face: [0, .02, 0], brim: [-.14, 0], left: [3.2, -7.7, 9.1], right: [2.2, 7.2, 7.8] }],
    [.65, { hip: [0, -.45, 8.5], body: [.1, .03, -.1], face: [.38, -.24, -.26], brim: [-.3, -.26], left: [3.5, -8, 10.2], right: [1.5, 7.5, 9.3], flutter: 1.1 }],
    [.7, { hip: [0, .5, 8.55], body: [-.11, .02, .11], face: [-.4, -.26, .27], brim: [-.16, .27], left: [3.4, -7.5, 10], right: [2.1, 7.4, 9.2], flutter: 1.45 }],
    [.76, { hip: [.2, -.25, 8.7], body: [.08, -.01, -.06], face: [.26, -.28, -.18], brim: [-.32, -.18], left: [5.4, -7.3, 13.9], shaft: [.32, -.2, .93], lf: [1.2, -3, 3.1, -.2], flutter: 1 }],
    [.83, { hip: [.2, 0, 7.6], body: [-.02, .11, .03], face: [.04, -.14, .07], brim: [-.11, .09], left: [3.5, -7.5, 9.2], shaft: [.24, -.28, .93], lf: [.5, -2.9, 1.5, 0] }],
    [.91, { hip: [0, 0, 8.6], body: [-.05, .02, 0], face: [0, -.25, 0], brim: [-.27, .02], flutter: .4 }],
    [1, {}],
  ]);

  function stroll(t, walk, loaded) {
    if (!walk && !loaded) {
      const o = idleFree(t), br = sin(TAU * 2 * t);
      o.hip[2] += .18 * br;
      o.brim[0] += .025 * sin(TAU * 2 * t - .7);
      o.shed = t > .63 && t < .9 ? (t - .63) / .27 : 0;
      return o;
    }
    const o = copy(rest), a = t * TAU, lift = sin(a), step = 1 - 4 * abs(t - .5);
    const sway = walk ? -lift : .42 * sin(a), bob = walk ? (loaded ? .8 : 1.18) * lift * lift : .38 * sin(a * 2);
    o.hip = [walk ? .38 * sin(2 * a) : 0, sway * .78, 8.2 + bob - .65 * loaded];
    o.body = [walk ? step * .22 : .12 * sin(a), .05 + .25 * loaded + .04 * bob, .08 * sway];
    o.face = [walk ? -.11 * step : .38 * sin(a), -.21 + .06 * loaded - .06 * bob, .08 * sway];
    o.brim = [-.22 + (walk ? .09 * sin(2 * a - .85) : .05 * sin(2 * a - .5)), .03 + .08 * sin(a - .8)];
    o.flutter = walk ? 1.5 + .95 * sin(2 * a - .5) : .45 * sin(a + 1);
    o.dibble = loaded ? 0 : 1;
    if (walk) for (const side of [-1, 1]) {
      const p = (t + (side < 0 ? 0 : .5)) % 1;
      let fx, fz, toe;
      if (p < .5) {
        fx = STRIDE * (1 - 4 * p); fz = 1.5;
        toe = p < .11 ? -.28 * (1 - p / .11) : p > .34 ? .54 * ((p - .34) / .16) : 0;
      } else {
        const q = (p - .5) * 2, e = q * q * (3 - 2 * q);
        fx = -STRIDE + 2 * STRIDE * (.3 * q + .7 * e);
        fz = 1.5 + (loaded ? 2.2 : 2.95) * sin(PI * q);
        toe = q < .45 ? .54 - 1.22 * q : -.02 - .26 * ((q - .45) / .55);
      }
      o[side < 0 ? 'lf' : 'rf'] = [fx, 2.9 * side, fz, toe];
    }
    const sw = walk ? step : 0;
    o.left = [3.4 + 2.3 * sw + 1.1 * loaded, -7.5 + sway * .45, 9.6 + bob * .8 + .85 * loaded + .75 * sw];
    o.shaft = [.24 + .26 * sw - .06 * loaded, -.28 + .07 * sway + .08 * loaded, .93];
    o.right = loaded ? [4.75, 4.15, 13.6 + bob] : [1.8 - 4.6 * sw, 6.8 + sway * .45, 8.2 + bob + 1.65 * sw * sw];
    return o;
  }

  // Lift beside the wide brim, then straighten the swing over the log. The lower
  // glove anchors the haft; the upper glove slides down as the blade accelerates.
  const axeReady = {
    ...rest, lf: [-2.4, -3.6, 1.5, 0], rf: [3.1, 3.6, 1.5, 0], dibble: 0,
    right: [6.8, .3, 12.2], swing: [.83, .66], slide: 4.6,
  };

  // Working and combat strokes (contact lands at t = .5):
  // 0 harvest timber, 1 cultivate/grow structure, 2 bog-fork jab, 3 spore-gall mend.
  const work = [
    [[0, {}],
      [.12, { hip: [-.65, .2, 7.6], body: [-.28, .1, 0], right: [7, -1.1, 13.6], swing: [1.12, .84], slide: 5.2, brim: [-.16, .12] }],
      [.27, { hip: [-1.15, .4, 8.9], body: [-.56, -.14, -.1], face: [-.14, -.25, .1], right: [6.8, -3.6, 17.4], swing: [1.73, .94], slide: 5.9, brim: [-.32, .21] }],
      [.33, { hip: [-1.1, .35, 9.15], body: [-.58, -.17, -.12], face: [-.12, -.24, .1], right: [6.4, -4.1, 18.5], swing: [1.96, .96], slide: 5.6, brim: [-.36, .18] }],
      [.39, { hip: [.1, .25, 8.7], body: [-.24, .04, -.09], face: [-.04, -.22, .05], right: [8.2, -3, 18.1], swing: [1.62, .85], slide: 4.7, brim: [-.37, .1], flutter: 1.3 }],
      [.445, { hip: [.8, .15, 7.85], body: [.08, .14, -.03], face: [0, -.16, 0], right: [8.7, -1.3, 16.4], swing: [1.04, .56], slide: 3.9, brim: [-.31, -.06], flutter: 2 }],
      [.5, { hip: [1.25, .1, 6.75], body: [.24, .25, .04], face: [.02, -.08, -.06], right: [7.8, .2, 13.8], swing: [.31, .1], slide: 3.55, brim: [-.2, -.12], flutter: 2.6 }, true],
      [.56, { hip: [1.5, .15, 6.3], body: [.29, .3, .06], face: [.04, -.02, -.08], right: [7.9, .45, 12.9], swing: [.24, .02], slide: 3.55, brim: [-.09, -.11], flutter: 1.7 }],
      [.64, { hip: [1.25, .1, 6.8], body: [.22, .26, .03], face: [0, -.1, -.03], right: [7.65, .5, 13.3], swing: [.27, .08], slide: 3.6, brim: [-.24, -.02], flutter: .3 }],
      [.8, { hip: [.45, 0, 7.65], body: [.06, .15, 0], face: [0, -.16, 0], right: [6.75, .65, 12.4], swing: [.62, .47], slide: 4.1, brim: [-.28, .04] }],
      [1, {}]],
    [[0, {}],
      [.22, { hip: [-.6, 0, 8.9], body: [-.3, .04, 0], face: [-.1, -.14, 0], left: [4.2, -7.8, 15.6], shaft: [.9, -.46, .4], right: [5.4, 4.8, 13.4], dibble: 0 }],
      [.36, { hip: [-.1, 0, 9.1], body: [-.1, .22, 0], face: [0, -.08, 0], left: [9.2, -4.6, 15.2], shaft: [.96, .1, -.26], right: [6.6, 1.8, 14.2], grip: .72, lf: [3.4, -3, 3.1, -.2], brim: [-.3, .05], dibble: 0 }],
      [.5, { hip: [2, 0, 6], body: [.12, .52, 0], face: [.04, -.04, 0], left: [11.6, -2.2, 8.4], shaft: [.76, .1, -.64], grip: 1, lf: [4.6, -3, 1.5, 0], brim: [-.22, 0], flutter: 1.8, dibble: 0 }, true],
      [.68, { hip: [.7, .4, 5.9], body: [.02, .44, -.1], face: [0, -.06, .08], left: [8.2, -2.6, 9], shaft: [.54, .14, -.82], grip: 1, lf: [4.6, -3, 1.5, 0], brim: [-.24, .08], dibble: 0 }],
      [.84, { body: [-.12, .16, 0], face: [0, -.14, 0], left: [5.4, -6, 10.6], right: [6, 3.2, 11.4], shaft: [.84, -.16, .26], lf: [2, -3, 2.4, .1], spore: .55, dibble: .4 }],
      [1, {}]],
    [[0, {}],
      [.31, { hip: [-2.2, 1, 6.8], body: [-.64, .12, 0], face: [-.18, -.2, 0], left: [-2, -7.8, 11.2], shaft: [1, .18, .1], right: [5.2, 3.2, 12.6], grip: .78, lf: [2.4, -3, 3.1, -.3], brim: [-.3, .12], dibble: 0 }],
      [.5, { hip: [4.4, -.8, 7.3], body: [.52, .36, .1], face: [.1, -.2, -.06], left: [16.2, -2, 13], shaft: [1, .05, .05], grip: .92, lf: [7.6, -3, 1.5, 0], rf: [-2.4, 3, 2.6, .42], brim: [-.22, -.1], flutter: 2.8, dibble: 0 }, true],
      [.63, { hip: [3.3, -.6, 7.2], body: [.42, .32, 0], face: [.06, -.18, 0], left: [13.8, -2.6, 12.8], shaft: [1, .07, 0], grip: .82, lf: [7.4, -3, 1.5, 0], rf: [-2.1, 3, 2.4, .36], dibble: 0 }],
      [.83, { hip: [.5, 0, 7.8], body: [.1, .1, 0], left: [5.4, -6, 10.8], shaft: [.8, -.2, .5], lf: [3, -3, 2.9, .15], dibble: .5 }],
      [1, {}]],
    [[0, {}],
      [.22, { body: [.3, .12, 0], right: [4.8, 6, 13.2], face: [-.34, -.06, -.06], brim: [-.22, -.05], spore: .65, dibble: .6 }],
      [.37, { hip: [.6, 0, 8.6], body: [.12, .1, 0], right: [8.2, 3.8, 16], face: [-.18, -.12, -.08], brim: [-.24, -.06], spore: 1, left: [2.2, -7.8, 10], dibble: .4 }],
      [.5, { hip: [2.4, 0, 7], body: [-.46, .42, 0], right: [15, 1.2, 11.4], left: [.8, -8, 9.2], shaft: [.14, -.3, .95], face: [-.12, -.08, 0], brim: [-.22, .06], rf: [4.4, 3, 1.5, 0], spore: 1, dibble: .8, flutter: 1.5 }, true],
      [.66, { hip: [1.9, 0, 6.9], body: [-.38, .38, .05], right: [13.6, 2.1, 10.4], left: [1.2, -7.9, 9.2], face: [-.16, -.06, 0], brim: [-.2, .04], rf: [4.1, 3, 1.5, 0], spore: .75, dibble: 1 }],
      [.84, { hip: [.7, 0, 7.6], body: [-.18, .2, 0], right: [7.4, 4.9, 9.4], face: [0, -.14, 0], rf: [2.2, 3, 2.1, .1], spore: .18, dibble: 1 }],
      [1, {}]],
  ].map((keys, i) => track(i === 0 ? axeReady : rest, keys));

  // Two directional falls: thrown forward onto the belly or knocked backward off the heels.
  // Both send the oversized cap rolling clear of the stipe head and the bog-fork clattering loose.
  const falls = [
    [[0, {}],
      [.15, { hip: [1.1, 0, 8.9], body: [.18, .42, -.13], face: [0, .24, -.1], left: [6, -9.2, 12.4], right: [7.2, 7.2, 13.2], dibble: 0 }],
      [.35, { hip: [2.2, 0, 4.7], body: [.08, .68, .04], face: [.24, .48, 0], left: [9.4, -8.2, 6], right: [11.2, 5.4, 6], lf: [-2.2, -3, 3, .9], rf: [-3.1, 3, 3, 1], dibble: 0 }],
      [.54, { hip: [4, 0, 3.8], body: [.06, 1.52, 0], face: [.95, 1.12, .72], left: [12.4, -8.4, 1.5], right: [14.8, 7.2, 1.5], lf: [-2.4, -3, 4, 1.3], rf: [-3.4, 3, 3.1, 1.2], dibble: 0 }, true],
      [.66, { hip: [4, 0, 4.35], body: [.06, 1.38, .1], face: [1.02, 1.02, .78], lf: [-2.4, -3, 5, 1.44], rf: [-3.4, 3, 4, 1.38], dibble: 0 }],
      [.85, { hip: [4, 0, 3.7], body: [.06, 1.49, .1], face: [1.05, 1.1, .86], lf: [-2.4, -4, 2.5, 1.25], rf: [-3.4, 3.2, 2.5, 1.35], sprout: .35, dibble: 0 }],
      [1, { hip: [4, 0, 3.7], body: [.06, 1.49, .1], face: [1.05, 1.1, .86], lf: [-2.4, -4, 2.5, 1.25], rf: [-3.4, 3.2, 2.5, 1.35], sprout: 1, dibble: 0 }]],
    [[0, {}],
      [.15, { hip: [-1.1, 0, 8.4], body: [-.16, -.46, .12], face: [0, -.7, .16], left: [3, -10.2, 14.2], right: [4, 9.2, 15], dibble: 0 }],
      [.37, { hip: [-3.2, 0, 5.2], body: [.14, -.78, .1], face: [-.18, -.82, .2], left: [-6, -10, 11], right: [-5, 10, 11], lf: [3.2, -3, 2.2, -.6], rf: [1.2, 3, 3.2, -.75], dibble: 0 }],
      [.58, { hip: [-5, 0, 3.8], body: [.14, -1.53, 0], face: [-.32, -1.46, .28], left: [-10.4, -9.2, 1.4], right: [-12.8, 8.4, 1.5], lf: [2.2, -3, 5, -1.1], rf: [1.2, 3, 6, -1.25], dibble: 0 }, true],
      [.7, { hip: [-5, 0, 4.3], body: [.14, -1.37, -.1], face: [-.38, -1.24, .2], lf: [2.2, -3.2, 5.8, -1.2], rf: [1.2, 3.2, 4.4, -1.1], dibble: 0 }],
      [.86, { hip: [-5, 0, 3.8], body: [.14, -1.49, -.06], face: [-.46, -1.44, .4], lf: [2.2, -4, 2, -1.15], rf: [1.2, 4, 2, -1.3], sprout: .35, dibble: 0 }],
      [1, { hip: [-5, 0, 3.8], body: [.14, -1.49, -.06], face: [-.46, -1.44, .4], lf: [2.2, -4, 2, -1.15], rf: [1.2, 4, 2, -1.3], sprout: 1, dibble: 0 }]],
  ].map(keys => track(rest, keys, true));

  const coat = '#258c71', coat2 = '#2ea083', trim = '#145344', cowl = '#2c9b7e', cowl2 = '#1c6d58';
  const plum = '#682a46', gaiter = '#dc5325', boot = '#5c3556', strap = '#844e30', gold = '#f2b12e';

  function leg(m, hip, foot, side, body) {
    const top = at(hip, body, [0, side * 2.35, 0]), ankle = foot.slice(0, 3);
    const [knee] = reach(top, ankle, 4, 3.85, [1, side * .38, .2]);
    // Baggy burgundy-plum breeches blousing above burnt-orange wrapped gaiters
    m.frame();
    m.limb(...top, ...knee, 2.95, 2.35, plum, 'n');
    m.el(...mix(top, knee, .72), 2.55, 2.65, 2.1, plum, 'n');
    m.cyl(...mix(knee, ankle, .02), ...mix(knee, ankle, .28), 2.05, 1.55, '#4b1c32');
    m.cyl(...mix(knee, ankle, .24), ...ankle, 1.24, 1.08, gaiter, 'l');
    m.cyl(...mix(knee, ankle, .5), ...mix(knee, ankle, .64), 1.32, 1.28, '#8c2d14');
    // Turned-out plum boots with dark bog-soles
    m.frame(euler(.2 * side, foot[3]), ankle);
    m.el(.95, 0, -.22, 2.95, 1.88, 1.34, boot);
    m.el(-.05, 0, .38, 1.65, 1.62, 1.52, boot);
    m.el(1.02, 0, -1.02, 3.05, 1.96, .56, '#341c31');
  }

  function jacket(m, R, o, dying) {
    m.frame(R, o.hip);
    // Flared teal tunic with notched asymmetrical front flap and brass buttons
    m.post(0, 0, -1.75, 8.75, 5.2, 3.92, coat, 'n');
    m.el(0, 0, 6.65, 4.2, 4.98, 2.15, coat, 'n');
    m.post(0, 0, -1.85, .62, 5.26, 5.2, trim);
    m.box(4.65, -.55, -1.35, .58, 1.75, 1.45, coat2, 'n', -.12, -.12);
    m.box(4.35, 1.85, -1.15, .52, 1.35, 1.1, coat, 'n', -.1, .22);
    m.cyl(4.98, .95, -2.1, 3.92, .95, 5.8, .21, .19, trim);
    for (let i = 0; i < 3; i++) m.el(5.12 - i * .33, .42, -.1 + i * 2.05, .48, .48, .48, gold, 'm');
    // Brown leather chest harness, backpack loops, knotted left sash and ridged brass medallion
    m.post(0, 0, 5.25, 1.18, 4.5, 4.4, strap);
    for (const s of [-1, 1]) m.limb(-4.1, 2.75 * s, 4.15, 2.9, 3.15 * s, 6.25, .68, .66, strap);
    m.el(3.55, -2.45, 5.75, 1.05, 1.15, 1.05, '#9d6239', 'n');
    m.cyl(3.65, -2.2, 5.5, 4.45, -2.05, 1.9, .72, .52, '#a8693d');
    m.cyl(3.45, -2.85, 5.45, 4.05, -3.15, 2.45, .66, .48, '#8d5530');
    m.cyl(4.15, 0, 5.82, 4.88, 0, 5.82, 1.42, 1.34, gold, 'm');
    m.cyl(4.82, 0, 5.82, 5.1, 0, 5.82, 1.02, .96, '#c47918', 'm');
    m.box(5.12, 0, 5.82, .16, .88, .38, gold, 'm');
    // Thick wrapped teal scarf/cowl around the stipe neck + trailing scarf end
    m.el(.32, 0, 7.85, 5.05, 5.42, 1.92, cowl2, 'n');
    m.el(.42, 0, 8.55, 5.18, 5.6, 1.65, cowl, 'n');
    m.cyl(.38, 0, 8.95, .45, 0, 9.75, 5.05, 4.75, cowl2, 'n');
    m.limb(-3.7, 3.3, 8.45, -7.4 - o.flutter * .85, 5.5, 5 + o.flutter * .75, 1.35, .82, cowl, 'n');
    // Tiny Gloamroot toadstools sprouting skyward from the fallen body after death
    if (dying && o.sprout > .02) {
      m.frame();
      const c = at(o.hip, R, [0, 0, 3.6]);
      for (const [dx, dy, s] of [[-1.2, -1.8, 1], [1.8, 2.1, .82], [-2.5, 1.3, .7]]) {
        const k = o.sprout * s, bx = c[0] + dx, by = c[1] + dy, bz = c[2] + 3.4;
        m.cyl(bx, by, bz - .4, bx + dx * .2, by + dy * .2, bz + 2.5 * k, .46 * k, .36 * k, '#f5e6bc');
        m.el(bx + dx * .22, by + dy * .22, bz + 2.75 * k, 1.55 * k, 1.55 * k, .72 * k, 'T', 'n');
      }
    }
  }

  function arm(m, o, R, side, hand) {
    const sh = at(o.hip, R, [0, side * 4.15, 6.7]);
    const [elbow] = reach(sh, hand, 4.45, 4.4, [-.75, side, -.8]);
    m.frame();
    m.limb(...sh, ...elbow, 2.08, 2.04, coat, 'n');
    m.cyl(...elbow, ...mix(elbow, hand, .62), 2.04, 2.34, coat, 'n');
    m.cyl(...mix(elbow, hand, .5), ...mix(elbow, hand, .7), 2.32, 2.38, trim);
    // Earthy brown gardening gloves with articulated thumb
    m.el(...hand, 1.72, 1.62, 1.78, '#8d6650', 'n');
    m.el(...add(hand, [.95, -.88 * side, .45]), .86, .82, .98, '#ab7e62');
    // Slender bone/root dibble needle pinched in the right glove (concept art detail)
    if (side > 0 && o.dibble > .05) {
      const l = 4.6 * o.dibble, tip = add(hand, [.8 * o.dibble, .15 * o.dibble, -1.2 - l]);
      m.cyl(...add(hand, [.45, 0, -.5]), ...tip, .38, .08, '#cdb696');
      m.el(...add(hand, [.42, 0, -.35]), .58, .55, .62, '#5c4132');
    }
    if (side > 0 && o.spore > .02) {
      const r = 2.05 * o.spore;
      m.el(...add(hand, [1.4, -.1, 1.45]), r, r, r, '#b6ed4e', 'g');
      m.el(...add(hand, [1.82, -.1, 1.88]), r * .5, r * .5, r * .5, '#fff7b2', 'g');
    }
  }

  function goggles(m, R, head, dead) {
    m.frame(R, head);
    // Plump cream mushroom-stipe head + wrap-around leather goggle strap and nose bridge
    m.el(0, 0, 0, 4.92, 5.38, 5.25, '#f4e6be', 'n');
    m.post(0, 0, -.32, 1.24, 5.44, 5.44, '#663e28');
    m.box(4.95, 0, .26, .48, 1.25, .56, '#784a30');
    for (const s of [-1, 1]) {
      const lens = compose(R, euler(.31 * s));
      m.frame(lens, at(head, R, [4.22, 2.95 * s, .2]));
      m.cyl(-.95, 0, 0, .42, 0, 0, 2.52, 2.66, '#5c341f');
      m.cyl(.34, 0, 0, 1.32, 0, 0, 2.74, 2.54, gold, 'm');
      m.cyl(1.18, 0, 0, 1.44, 0, 0, 2.46, 2.22, '#b97818', 'm');
      m.el(1.38, 0, 0, .72, 1.96, 1.96, dead ? '#303328' : '#4c6d31', dead ? '' : 'g');
      if (!dead) {
        m.el(1.88, .62, .74, .18, .54, .36, '#f6ffc2', 'g');
        m.el(1.82, -.55, -.58, .14, .32, .22, '#9fd169', 'g');
      }
    }
  }

  // Player-coloured ('T'/'D') spotted toadstool cap with recessed radiating gills
  // and raised cream warts tangent to the dome curvature.
  const spots = [
    [.08, .38, 1.45], [.86, .3, .82], [1.68, .44, 1.52], [2.48, .28, .74],
    [3.22, .45, 1.62], [4.04, .3, 1.02], [4.92, .46, 1.38], [5.62, .26, .68],
    [.52, .9, 1.62], [1.72, 1.08, .96], [2.66, .88, 1.38], [3.98, .94, 1.72],
    [5.32, 1.02, .94], [1.05, 1.38, 1.18], [3.35, 1.44, 1.24],
  ];
  function cap(m, R, p) {
    m.frame(R, p);
    // Dark gill cavity & radiating gills visible beneath the tilted cap rim
    m.post(0, 0, -1.65, 1.75, 4.75, 10.95, '#8c5d4c', 'i');
    m.post(0, 0, -1.7, .45, 4.6, 5.2, '#59382d');
    // Rolled dark team-colour outer margin ('D') with subtle organic rim lobes
    m.post(0, 0, -.12, .82, 10.9, 11.22, 'D', 'n');
    for (const a of [.4, 1.55, 2.7, 3.85, 5.1]) {
      m.el(cos(a) * 10.65, sin(a) * 10.65, .22, .95, 1.35, .58, 'D', 'n');
    }
    const r = 11.2, h = 6.85;
    for (let i = 0; i < 7; i++) {
      const a = i * PI / 14, b = (i + 1) * PI / 14;
      m.post(0, 0, .62 + h * sin(a), h * (sin(b) - sin(a)), r * cos(a), r * cos(b), 'T', 'n');
    }
    for (const [a, b, size] of spots) {
      const pos = [r * cos(a) * cos(b), r * sin(a) * cos(b), .6 + h * sin(b)];
      m.frame(compose(R, euler(a, Math.atan2(h * cos(b), r * sin(b)))), at(p, R, pos));
      m.el(0, 0, 0, size, size * 1.08, .5, '#faecc2');
    }
  }

  // Local x runs up the handle, y points toward the cutting edge.
  function axe(m, o, reverse) {
    // Swap shoulders on westward swings to keep the blade clear of the cap.
    if (reverse) {
      o.swing[1] *= -1; o.right[1] *= -1; o.hip[1] *= -1;
      for (const angles of [o.body, o.face]) { angles[0] *= -1; angles[2] *= -1; }
      o.brim[1] *= -1;
      [o.lf[0], o.rf[0]] = [o.rf[0], o.lf[0]];
    }
    const [lift, cant] = o.swing;
    const shaft = [cos(lift), -sin(lift) * sin(cant), sin(lift) * cos(cant)];
    const edge = [sin(lift), cos(lift) * sin(cant), -cos(lift) * cos(cant)];
    const R = cols(shaft, edge, cross(shaft, edge));
    m.frame(R, o.right);
    m.cyl(-2.7, 0, 0, 12, 0, 0, .93, .78, '#ba7843', 'o');
    m.cyl(-2.9, 0, 0, 1.7, 0, 0, 1.12, 1, '#673920');
    m.cyl(-3.4, 0, 0, -2.5, 0, 0, 1.4, 1.18, gold, 'm');
    m.frame(R, add(o.right, shaft, 1.2));
    m.cyl(6.5, 0, 0, 7.5, 0, 0, 1.28, 1.3, gold, 'm');
    // Blunt poll, flared blue-steel cheek and curved, freshly honed bevel.
    m.box(8.9, -.6, 0, 1.85, 1.75, 1.37, '#526579', 'm');
    plate(m, [[7.1, .7], [10.7, .7], [11.9, 3.8], [5.3, 3.8]], 1.05, '#91b7bd');
    plate(m, [[5.4, 3.65], [11.85, 3.65], [12.65, 4.7], [10.4, 5.45], [7.1, 5.45], [4.55, 4.7]], .72, '#effff1');
    m.cyl(8.9, -.3, -1.52, 8.9, -.3, 1.52, .87, .87, gold, 'm');
    const upper = add(o.right, shaft, o.slide);
    if (reverse) { o.left = o.right; o.right = upper; }
    else o.left = upper;
  }

  // Weathered bog-wood three-tined digging fork from the concept art:
  // rough flared paddle butt, curved U-yoke with outer root barbs, two slender side
  // prongs, and a wide flat central blade stamped with two circular ring-holes.
  function fork(m, hand, z) {
    const ref = abs(z[1]) > .92 ? [1, 0, 0] : [0, 1, 0];
    const x = norm(cross(ref, z)), y = cross(z, x);
    m.frame(cols(x, y, z), hand);
    // Upper grip & carved wooden collar
    m.post(0, 0, -2.6, 5.9, .95, .86, '#86654f', 'n');
    m.post(0, 0, 2, 1.3, 1.14, 1.06, '#694d3b', 'n');
    // Flared rough-hewn lower paddle butt with chipped edge
    m.cyl(0, 0, -2.4, 0, -.16, -9.1, .96, 1.44, '#7d5d47', 'n');
    m.box(0, -.24, -6.6, .5, 1.5, 2.7, '#8f6e57', 'o');
    m.box(0, .96, -5.8, .48, .58, 1.4, '#684c3a');
    m.box(0, -.36, -9.25, .46, 1.24, .52, '#5e4333');
    // Broad flat plank center tine with two carved ring-knots/holes
    const wood = '#96765e', pale = '#b6967c', dark = '#4c3629';
    m.box(0, 0, 8.85, .46, 1.28, 5.75, wood, 'o');
    m.box(0, -.14, 14.9, .42, 1.05, .62, pale);
    for (const u of [7.1, 10.6]) {
      m.cyl(-.5, -.05, u, .5, -.05, u, .72, .72, pale);
      m.cyl(-.55, -.05, u, .55, -.05, u, .42, .42, dark);
    }
    // Curved U-yoke shoulders, outer root-barbs and slender curved outer prongs
    for (const s of [-1, 1]) {
      m.limb(0, 0, 3.2, 0, s * 2.85, 4.15, .78, .66, wood, 'n');
      m.limb(0, s * 2.85, 4.15, 0, s * 3.85, 6.3, .66, .58, wood, 'n');
      m.cyl(0, s * 3.15, 3.95, 0, s * 3.7, 3, .38, .12, '#6d503e');
      m.cyl(0, s * 3.85, 6.2, 0, s * 3.68, 12.8, .6, .18, pale);
    }
  }

  function cargo(m, o, carry) {
    const p = at(o.hip, euler(...o.body), [-7.3, 0, 5.2]);
    m.frame(euler(o.body[0], .06, -.14 * o.hip[1]), p);
    if (carry === 1) {
      for (const [x, z] of [[-1.8, 0], [1.8, 0], [0, 3.2]]) {
        m.cyl(x, -8.3, z, x, 8.3, z, 1.9, 1.9, '#8e5733', 'n');
        for (const s of [-1, 1]) m.cyl(x, s * 8.2, z, x, s * 8.5, z, 1.62, 1.52, '#ffd290');
      }
      for (const s of [-1, 1]) m.cyl(0, 3.8 * s, 1.1, 0, 4.65 * s, 1.1, 4, 4, '#c39057');
    } else {
      m.el(0, 0, -.3, 4.4, 5.4, 4.7, strap, 'n');
      m.post(0, 0, 1.5, 1.25, 4.45, 4.55, '#c28347');
      for (const [x, y, h] of [[-1, -2.7, 4.5], [-1.8, 1.2, 6.4], [1.3, 2.5, 4.3]]) {
        if (carry === 0) m.el(x, y, h - .6, 2.4, 2.25, 2.25, y > 0 ? '#ffb534' : '#ea7725', 'g');
        else m.cyl(x, y, 2, x * 1.9, y * 1.9, h + 3.4, 2.3, .16, '#4ae4ce', 'g');
      }
    }
  }

  // Idle ambient props inspired directly by the concept art:
  // a tiny mushroom cluster peeking out of the moss when poked, and drifting
  // spore-droplets shaking loose from both sides of the gills.
  function idleLife(m, o, head) {
    m.frame();
    if (o.sprout > .02) {
      const k = o.sprout;
      m.el(7.1, 9.1, .38 * k, 2.1 * k, 1.9 * k, .6 * k, '#5e7d37', 'f');
      for (const [dx, dy, h, r] of [[0, 0, 2.6, 1.65], [-1.2, 1.2, 1.55, 1.08]]) {
        m.cyl(7.1 + dx, 9.1 + dy, .2, 7.1 + dx * 1.15, 9.1 + dy * 1.15, h * k, .5 * k, .4 * k, '#f2e2b6');
        m.el(7.1 + dx * 1.18, 9.1 + dy * 1.18, (h + .3) * k, r * k, r * k, .8 * k, 'T', 'n');
      }
    }
    if (o.shed > .01) {
      const drops = [
        [0, 9.6, -1.2, .86, 'T'], [.14, -9.4, .6, .8, 'T'],
        [.24, 10.4, 1.1, .68, '#faecc2'], [.34, -10.1, -1.6, .66, '#faecc2'],
      ];
      for (const [lag, y, x, r, col] of drops) {
        const u = clamp((o.shed - lag) / (1 - lag), 0, 1);
        if (u <= 0 || u >= 1) continue;
        const s = r * sin(PI * min(1, u * 1.15));
        if (s > .14) m.el(head[0] + x, head[1] + y + Math.sign(y) * 1.5 * u, (head[2] + 1.4) * (1 - u) + .8 * u, s * 1.15, s * 1.15, s * .92, col);
      }
    }
  }

  function draw(m, p) {
    const act = p.act || 'idle', n = p.n || 0, t = p.act ? (p.t || 0) : 0, carry = p.carry ?? null;
    const dying = act === 'fall', o = dying ? falls[n](t) : act === 'work' ? work[n](t) : stroll(t, act === 'walk', carry != null);
    if (o.swing) axe(m, o, p.reverse);
    const R = euler(...o.body), H = euler(...o.face), head = at(o.hip, R, [.95, 0, 12.1]);
    const dir = norm(o.shaft), other = mix(o.right, add(o.left, dir, -4.4), o.grip);
    leg(m, o.hip, o.lf, -1, R); leg(m, o.hip, o.rf, 1, R);
    jacket(m, R, o, dying);
    arm(m, o, R, -1, o.left); arm(m, o, R, 1, other);
    goggles(m, H, head, dying && t > .42);
    if (carry != null && !dying) cargo(m, o, carry);
    const brim = at(head, H, [-.55, 0, 3.85]), B = compose(H, euler(0, ...o.brim));
    if (!dying) {
      cap(m, B, brim);
      if (!o.swing) fork(m, o.left, dir);
      if (act === 'idle' && carry == null) idleLife(m, o, head);
    } else {
      const F = FALLS[n], sign = n ? -1 : 1;
      const fly = smooth(t, .15, F.thud), bounce = bump(t, F.thud, F.thud + .22);
      const loose = smooth(t, .13, F.clang), skip = bump(t, F.clang, F.clang + .18);
      const hat = mix(brim, [...F.spores, 3.2 + 3.4 * bounce], fly);
      hat[2] += 7.8 * sin(PI * fly);
      // The detached cap tumbles onto its tilted rim so both dome spots and dark gills show
      const capRot = compose(
        euler(2.35 * fly, sign * (.52 * sin(PI * fly) + .24 * bounce), (.92 - .2 * bounce) * fly),
        euler(0, (o.face[1] + o.brim[0]) * (1 - fly))
      );
      cap(m, capRot, hat);
      const drop = mix(o.left, [...F.drop, 1.2 + 1.85 * skip], loose);
      drop[2] += 6.2 * sin(PI * loose);
      fork(m, drop, norm(mix(dir, [sign, -.26, .12 * skip], loose)));
    }
    m.frame();
  }

  M.grubber = draw;
  return { FRAMES, IDLE_T, STRIDE, FALLS, FALL_T };
})();
