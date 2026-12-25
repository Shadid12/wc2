// Gloamroot Grubber: plump mushroom-folk worker in a player-coloured spotted cap,
// brass-rimmed green goggles, wrapped teal cowl and buttoned coat, wielding a
// carved three-tined bog-fork in the left glove and a root-dibble pin in the right.
const Grubber = (() => {
  const { add, sub, mix, norm, cross, cols, mul, euler, reach, track, copy, clamp, bump } = Swordsman.kit;
  const { sin, cos, PI, max, min, abs } = Math, TAU = 2 * PI;

  const FRAMES = { i: 36, w: 16, k: 18, d: 26 }, STRIDE = 5.4, IDLE_T = 6.8;
  const FALL_T = [1.5, 1.68], FALLS = [
    { soft: true, thud: .54, clang: .64, drop: [13, -13], pool: [8, 0], spores: [22, 6] },
    { soft: true, thud: .58, clang: .68, drop: [-6, -15], pool: [-10, 0], spores: [-21, -3] },
  ];
  const smooth = (t, a, b) => { const u = clamp((t - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
  const at = (p, R, v) => add(p, mul(R, v));
  const compose = (R, B) => cols(...[0, 1, 2].map(i => mul(R, [B[i], B[i + 3], B[i + 6]])));

  // Body and face angles are world-aligned; brim pitch/roll rides on top of face.
  // Feet store [x, y, z, toePitch] at the ankle so planted boots stay put.
  const rest = {
    hip: [0, 0, 8.2], body: [-.05, .06, 0], face: [0, -.2, 0], brim: [-.22, .03],
    left: [3.3, -7.4, 9.2], right: [1.8, 6.7, 8.2], shaft: [.27, -.32, .91],
    lf: [.5, -2.9, 1.5, 0], rf: [-.5, 2.9, 1.5, 0],
    grip: 0, spore: 0, dibble: 1, sprout: 0, shed: 0, flutter: 0,
  };

  // Rich 4-beat idle vignette:
  // 1) crouches to inspect and double-poke a tiny bog-sprout with the dibble needle,
  // 2) straightens up, nudges the brass goggles snug and scans left-right across the fen,
  // 3) shivers the great spotted cap (shedding drifting spore droplets) and hefts/taps the fork,
  // 4) takes a deep settling breath back into rest.
  const idleFree = track(rest, [
    [0, {}],
    [.07, { hip: [.3, .45, 7.6], body: [-.16, .22, .06], face: [-.38, .2, -.1], brim: [-.06, -.08], right: [4.8, 5.8, 6.8], left: [3.5, -7.5, 9.1] }],
    [.13, { hip: [.5, .6, 7], body: [-.24, .34, .09], face: [-.46, .3, -.14], brim: [.05, -.14], right: [6.4, 5.1, 4.7], rf: [-.2, 2.95, 1.5, 0], sprout: .75 }],
    [.17, { hip: [.45, .55, 7.25], body: [-.22, .3, .08], face: [-.42, .26, -.1], brim: [-.04, -.1], right: [5.9, 5.3, 6.4], sprout: 1 }],
    [.21, { hip: [.55, .62, 6.95], body: [-.26, .35, .1], face: [-.48, .32, -.15], brim: [.07, -.15], right: [6.5, 5, 4.6], sprout: .95 }],
    [.28, { hip: [.15, .2, 8.35], body: [-.1, .08, .03], face: [-.2, -.05, -.02], brim: [-.2, -.02], right: [5.4, 5.2, 13.8], dibble: .35, sprout: .25 }],
    [.35, { hip: [-.1, -.2, 8.65], body: [-.02, -.02, -.03], face: [-.1, -.34, .11], brim: [-.32, .1], right: [6.2, 3.85, 20.1], dibble: 0, sprout: 0 }],
    [.4, { hip: [-.15, -.45, 8.55], body: [.08, 0, -.05], face: [.22, -.28, .05], brim: [-.28, .06], right: [6, 4.1, 19.6], dibble: 0 }],
    [.45, { hip: [-.1, -.75, 8.4], body: [.16, .04, -.06], face: [.56, -.18, -.11], brim: [-.22, -.09], right: [4.2, 6.4, 13.2], rf: [.4, 2.9, 2.1, -.16], dibble: .5 }],
    [.53, { hip: [.1, .65, 8.35], body: [-.14, .05, .06], face: [-.44, -.16, .1], brim: [-.2, .11], right: [2.1, 6.8, 8.6], rf: [-.5, 2.9, 1.5, 0], dibble: 1 }],
    [.6, { hip: [0, .1, 7.45], body: [-.04, .18, 0], face: [0, .08, 0], brim: [-.12, 0], left: [3.2, -7.6, 8.9], right: [2.2, 7.1, 7.8] }],
    [.65, { hip: [0, -.3, 8.45], body: [.08, .04, -.08], face: [.32, -.22, -.24], brim: [-.28, -.22], left: [3.4, -7.8, 9.8], right: [1.6, 7.3, 9.1], shed: .22, flutter: .9 }],
    [.7, { hip: [0, .35, 8.5], body: [-.09, .03, .09], face: [-.34, -.24, .25], brim: [-.16, .24], left: [3.3, -7.4, 9.6], right: [2, 7.2, 9], shed: .5, flutter: 1.2 }],
    [.75, { hip: [.1, -.2, 8.55], body: [.06, .02, -.05], face: [.24, -.26, -.18], brim: [-.3, -.18], left: [4.1, -7.3, 12.4], shaft: [.2, -.25, .95], lf: [.9, -2.9, 2.55, -.14], shed: .75, flutter: .8 }],
    [.82, { hip: [.15, 0, 7.85], body: [-.02, .1, .02], face: [.04, -.14, .06], brim: [-.12, .08], left: [3.5, -7.4, 9], shaft: [.27, -.32, .91], lf: [.5, -2.9, 1.5, 0], shed: .95 }],
    [.91, { hip: [0, 0, 8.55], body: [-.05, .02, 0], face: [0, -.24, 0], brim: [-.26, .02], shed: 0, flutter: .35 }],
    [1, {}],
  ]);

  function stroll(t, walk, loaded) {
    if (!walk && !loaded) {
      const o = idleFree(t), br = sin(TAU * 2 * t);
      o.hip[2] += .18 * br;
      o.brim[0] += .025 * sin(TAU * 2 * t - .7);
      return o;
    }
    const o = copy(rest), a = t * TAU, lift = sin(a), step = 1 - 4 * abs(t - .5);
    const sway = walk ? -lift : .4 * sin(a), bob = walk ? (loaded ? .78 : 1.15) * lift * lift : .38 * sin(a * 2);
    o.hip = [walk ? .35 * sin(2 * a) : 0, sway * .75, 8.2 + bob - .65 * loaded];
    o.body = [walk ? step * .2 : .1 * sin(a), .06 + .25 * loaded + .04 * bob, .075 * sway];
    o.face = [walk ? -.1 * step : .32 * sin(a), -.2 + .13 * loaded - .06 * bob, .08 * sway];
    o.brim = [-.22 + (walk ? .085 * sin(2 * a - .85) : .05 * sin(2 * a - .5)), .03 + .08 * sin(a - .8)];
    o.flutter = walk ? 1.45 + .95 * sin(2 * a - .5) : .45 * sin(a + 1);
    o.dibble = loaded ? 0 : 1;
    if (walk) for (const side of [-1, 1]) {
      const p = (t + (side < 0 ? 0 : .5)) % 1;
      let fx, fz, toe;
      if (p < .5) {
        fx = STRIDE * (1 - 4 * p); fz = 1.5;
        toe = p < .11 ? -.28 * (1 - p / .11) : p > .34 ? .52 * ((p - .34) / .16) : 0;
      } else {
        const q = (p - .5) * 2, e = q * q * (3 - 2 * q);
        fx = -STRIDE + 2 * STRIDE * (.3 * q + .7 * e);
        fz = 1.5 + (loaded ? 2.15 : 2.85) * sin(PI * q);
        toe = q < .45 ? .52 - 1.2 * q : -.02 - .26 * ((q - .45) / .55);
      }
      o[side < 0 ? 'lf' : 'rf'] = [fx, 2.9 * side, fz, toe];
    }
    const sw = walk ? step : 0;
    o.left = [3.3 + 2.2 * sw + 1.1 * loaded, -7.4 + sway * .45, 9.2 + bob * .8 + .9 * loaded + .7 * sw];
    o.shaft = [.27 + .25 * sw - .08 * loaded, -.32 + .07 * sway + .1 * loaded, .91];
    o.right = loaded ? [4.75, 4.15, 13.6 + bob] : [1.8 - 4.5 * sw, 6.7 + sway * .45, 8.2 + bob + 1.6 * sw * sw];
    return o;
  }

  // Working and combat strokes (impact/contact lands at t = .5):
  // 0 harvest timber, 1 cultivate/grow structure, 2 bog-fork jab, 3 spore-gall mend.
  const work = [
    [[0, {}],
      [.16, { hip: [-.8, 0, 7.6], body: [-.28, .18, 0], left: [4.2, -6.8, 12.8], right: [6.8, 2.2, 11.2], shaft: [.66, -.38, .72], dibble: 0 }],
      [.34, { hip: [-1.2, -.6, 9.3], body: [-.48, -.18, -.1], face: [0, -.08, .1], left: [2.8, -8.8, 18.2], shaft: [.22, -.8, .58], right: [5.8, -1, 15.2], grip: .85, rf: [3, 3, 3, -.22], brim: [-.36, .14], dibble: 0 }],
      [.5, { hip: [2.2, 0, 7], body: [.26, .48, 0], face: [0, .14, 0], left: [10.4, -1.8, 12.2], shaft: [1, .1, -.26], grip: 1, rf: [4.2, 3, 1.5, 0], lf: [-2, -3, 2, .24], brim: [-.08, -.08], flutter: 2.1, dibble: 0 }, true],
      [.6, { hip: [2.5, 0, 6.6], body: [.34, .56, 0], face: [0, .22, 0], left: [10.8, -1, 11.4], shaft: [1, .04, -.34], grip: 1, rf: [4.2, 3, 1.5, 0], lf: [-2, -3, 2, .24], brim: [-.04, 0], dibble: 0 }],
      [.8, { hip: [-.3, 0, 8], body: [0, .12, 0], left: [6.8, -3.4, 10.2], shaft: [.94, -.12, .2], right: [6.6, 3.2, 10], grip: .55, rf: [2, 3, 2.3, .14], dibble: .3 }],
      [1, {}]],
    [[0, {}],
      [.22, { hip: [-.6, 0, 8.9], body: [-.32, .04, 0], left: [4, -7.8, 15.4], shaft: [.92, -.48, .38], right: [5.2, 4.8, 13.2], face: [0, .16, 0], dibble: 0 }],
      [.36, { hip: [-.2, 0, 9.1], body: [-.12, .28, 0], left: [8.2, -4.8, 15.2], shaft: [.98, .1, -.24], right: [6.2, 1.8, 14.2], grip: .7, face: [0, .24, 0], lf: [3.2, -3, 3.1, -.2], brim: [-.3, .05], dibble: 0 }],
      [.5, { hip: [1.7, 0, 5.9], body: [.12, .66, 0], left: [9.4, -2.5, 7.9], shaft: [.68, .12, -.78], grip: 1, face: [0, .42, 0], lf: [4.3, -3, 1.5, 0], brim: [-.05, 0], flutter: 1.7, dibble: 0 }, true],
      [.68, { hip: [.5, .4, 5.8], body: [.02, .54, -.1], left: [6.2, -2.8, 8.7], shaft: [.42, .16, -.9], grip: 1, face: [0, .38, .1], lf: [4.3, -3, 1.5, 0], brim: [-.14, .08], dibble: 0 }],
      [.84, { body: [-.12, .2, 0], left: [5, -6, 10.4], right: [5.6, 3, 11], shaft: [.88, -.16, .2], face: [0, .12, 0], lf: [2, -3, 2.4, .1], spore: .45, dibble: .4 }],
      [1, {}]],
    [[0, {}],
      [.31, { hip: [-2, 1, 6.8], body: [-.64, .14, 0], left: [-2.2, -7.8, 11], shaft: [1, .18, .1], right: [5.2, 3.2, 12.6], grip: .75, lf: [2.2, -3, 3.1, -.3], brim: [-.3, .12], dibble: 0 }],
      [.5, { hip: [4, -.8, 7.2], body: [.54, .44, .1], left: [14.8, -2.2, 13], shaft: [1, .06, .06], grip: .9, lf: [7.4, -3, 1.5, 0], rf: [-2.2, 3, 2.6, .42], face: [0, -.04, 0], brim: [-.06, -.1], flutter: 2.7, dibble: 0 }, true],
      [.63, { hip: [3.1, -.6, 7.1], body: [.42, .38, 0], left: [12.8, -2.8, 12.8], shaft: [1, .08, 0], grip: .8, lf: [7.2, -3, 1.5, 0], rf: [-2, 3, 2.4, .36], dibble: 0 }],
      [.83, { hip: [.5, 0, 7.8], body: [.1, .12, 0], left: [5.2, -6, 10.8], shaft: [.82, -.2, .48], lf: [3, -3, 2.9, .15], dibble: .5 }],
      [1, {}]],
    [[0, {}],
      [.22, { body: [.32, .16, 0], right: [4.4, 5.8, 13], face: [-.34, .18, -.06], spore: .6, dibble: .6 }],
      [.37, { hip: [.5, 0, 8.6], body: [.14, .12, 0], right: [7.4, 3.6, 15.8], face: [-.18, .1, -.08], spore: 1, left: [2.2, -7.8, 9.8], dibble: .4 }],
      [.5, { hip: [2.2, 0, 6.9], body: [-.46, .52, 0], right: [13.4, 1.1, 11.2], left: [.8, -8, 9], shaft: [.14, -.3, .95], face: [0, .22, 0], brim: [-.08, .06], rf: [4.2, 3, 1.5, 0], spore: 1, dibble: .8, flutter: 1.4 }, true],
      [.66, { hip: [1.8, 0, 6.8], body: [-.38, .48, .05], right: [12.4, 2, 10.1], left: [1.2, -7.9, 9], face: [-.1, .26, 0], rf: [4, 3, 1.5, 0], spore: .7, dibble: 1 }],
      [.84, { hip: [.7, 0, 7.6], body: [-.18, .26, 0], right: [7.2, 4.8, 9.2], face: [0, .08, 0], rf: [2.2, 3, 2.1, .1], spore: .15, dibble: 1 }],
      [1, {}]],
  ].map(keys => track(rest, keys));

  // Two directional falls: thrown forward onto the belly or knocked backward off the heels.
  // Both send the oversized cap rolling and the bog-fork clattering loose.
  const falls = [
    [[0, {}],
      [.15, { hip: [1.1, 0, 8.9], body: [.18, .42, -.13], face: [0, .28, -.1], left: [6, -9.2, 12.4], right: [7.2, 7.2, 13.2], dibble: 0 }],
      [.35, { hip: [2.2, 0, 4.7], body: [.08, .68, .04], face: [.2, .5, 0], left: [9.4, -8.2, 6], right: [11.2, 5.4, 6], lf: [-2.2, -3, 3, .9], rf: [-3.1, 3, 3, 1], dibble: 0 }],
      [.54, { hip: [4.2, 0, 3.8], body: [.06, 1.52, 0], face: [.92, 1.16, .68], left: [12.4, -8.2, 1.5], right: [15, 7, 1.5], lf: [-2.2, -3, 4, 1.3], rf: [-3.2, 3, 3.1, 1.2], dibble: 0 }, true],
      [.66, { hip: [4.2, 0, 4.35], body: [.06, 1.38, .1], face: [.98, 1.05, .74], lf: [-2.2, -3, 5, 1.44], rf: [-3.2, 3, 4, 1.38], dibble: 0 }],
      [.85, { hip: [4.2, 0, 3.7], body: [.06, 1.49, .1], face: [1, 1.14, .84], lf: [-2.2, -4, 2.5, 1.25], rf: [-3.2, 3.2, 2.5, 1.35], sprout: .35, dibble: 0 }],
      [1, { hip: [4.2, 0, 3.7], body: [.06, 1.49, .1], face: [1, 1.14, .84], lf: [-2.2, -4, 2.5, 1.25], rf: [-3.2, 3.2, 2.5, 1.35], sprout: 1, dibble: 0 }]],
    [[0, {}],
      [.15, { hip: [-1.1, 0, 8.4], body: [-.16, -.46, .12], face: [0, -.7, .16], left: [3, -10.2, 14.2], right: [4, 9.2, 15], dibble: 0 }],
      [.37, { hip: [-3.2, 0, 5.2], body: [.14, -.78, .1], face: [-.14, -.82, .2], left: [-6, -10, 11], right: [-5, 10, 11], lf: [3.2, -3, 2.2, -.6], rf: [1.2, 3, 3.2, -.75], dibble: 0 }],
      [.58, { hip: [-5.2, 0, 3.8], body: [.14, -1.53, 0], face: [-.2, -1.5, .25], left: [-10.4, -9, 1.4], right: [-13, 8, 1.5], lf: [2.2, -3, 5, -1.1], rf: [1.2, 3, 6, -1.25], dibble: 0 }, true],
      [.7, { hip: [-5.2, 0, 4.3], body: [.14, -1.37, -.1], face: [-.26, -1.26, .16], lf: [2.2, -3.2, 5.8, -1.2], rf: [1.2, 3.2, 4.4, -1.1], dibble: 0 }],
      [.86, { hip: [-5.2, 0, 3.8], body: [.14, -1.49, -.06], face: [-.32, -1.48, .36], lf: [2.2, -4, 2, -1.15], rf: [1.2, 4, 2, -1.3], sprout: .35, dibble: 0 }],
      [1, { hip: [-5.2, 0, 3.8], body: [.14, -1.49, -.06], face: [-.32, -1.48, .36], lf: [2.2, -4, 2, -1.15], rf: [1.2, 4, 2, -1.3], sprout: 1, dibble: 0 }]],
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
    // Tiny Gloamroot toadstools sprouting from the fallen coat after death
    if (dying && o.sprout > .02) {
      for (const [x, y, z, s] of [[-4.4, -1.6, 4.4, 1], [-3.8, 2.1, 2.6, .78], [-4.7, .6, 6.1, .68]]) {
        const k = o.sprout * s;
        m.cyl(x, y, z, x - 2.6 * k, y + .3 * k, z + .6 * k, .45 * k, .36 * k, '#f5e6bc');
        m.el(x - 2.85 * k, y + .34 * k, z + .66 * k, .62 * k, 1.55 * k, 1.55 * k, 'T');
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
      const l = 4.5 * o.dibble, tip = add(hand, [.75 * o.dibble, -.15, -1.2 - l]);
      m.cyl(...add(hand, [.45, -.1, -.5]), ...tip, .38, .08, '#cdb696');
      m.el(...add(hand, [.42, -.1, -.35]), .58, .55, .62, '#5c4132');
    }
    if (side > 0 && o.spore > .02) {
      const r = 1.95 * o.spore;
      m.el(...add(hand, [1.35, -.1, 1.45]), r, r, r, '#b6ed4e', 'g');
      m.el(...add(hand, [1.75, -.1, 1.85]), r * .48, r * .48, r * .48, '#fff7b2', 'g');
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

  // Weathered bog-wood three-tined digging fork from the concept art:
  // rough flared paddle butt, curved U-yoke with outer root barbs, two slender side
  // prongs, and a wide flat central blade stamped with two circular ring-holes.
  function fork(m, hand, z) {
    const ref = abs(z[1]) > .92 ? [1, 0, 0] : [0, 1, 0];
    const x = norm(cross(ref, z)), y = cross(z, x);
    m.frame(cols(x, y, z), hand);
    // Upper grip & carved wooden collar
    m.post(0, 0, -2.6, 5.6, .92, .82, '#86654f', 'n');
    m.post(0, 0, 1.85, 1.2, 1.08, 1.02, '#694d3b', 'n');
    // Flared rough-hewn lower paddle butt with chipped edge
    m.cyl(0, 0, -2.4, 0, -.15, -8.7, .94, 1.38, '#7d5d47', 'n');
    m.box(0, -.22, -6.35, .48, 1.42, 2.55, '#8f6e57', 'o');
    m.box(0, .92, -5.6, .46, .55, 1.35, '#684c3a');
    m.box(0, -.35, -8.85, .44, 1.18, .48, '#5e4333');
    // Broad flat plank center tine with two carved ring-knots/holes
    const wood = '#96765e', pale = '#b4947a', dark = '#4c3629';
    m.box(0, 0, 7.8, .44, 1.16, 4.9, wood, 'o');
    m.box(0, -.12, 12.95, .4, .96, .55, pale);
    for (const u of [6.3, 9.3]) {
      m.cyl(-.48, -.05, u, .48, -.05, u, .64, .64, pale);
      m.cyl(-.52, -.05, u, .52, -.05, u, .38, .38, dark);
    }
    // Curved U-yoke shoulders, outer root-barbs and slender curved outer prongs
    for (const s of [-1, 1]) {
      m.limb(0, 0, 3, 0, s * 2.55, 3.85, .74, .62, wood, 'n');
      m.limb(0, s * 2.55, 3.85, 0, s * 3.45, 5.75, .62, .56, wood, 'n');
      m.cyl(0, s * 2.85, 3.7, 0, s * 3.35, 2.85, .36, .12, '#6d503e');
      m.cyl(0, s * 3.45, 5.65, 0, s * 3.32, 11.2, .56, .16, pale);
    }
  }

  function cargo(m, o, carry) {
    const p = at(o.hip, euler(...o.body), [-7.5, 0, 4.6]);
    m.frame(euler(o.body[0], .06, -.14 * o.hip[1]), p);
    if (carry === 1) {
      for (const [x, z] of [[-1.8, 0], [1.8, 0], [0, 3]]) {
        m.cyl(x, -7, z, x, 7, z, 1.85, 1.85, '#8e5733', 'n');
        for (const s of [-1, 1]) m.cyl(x, s * 6.91, z, x, s * 7.17, z, 1.58, 1.48, '#ffd290');
      }
      for (const s of [-1, 1]) m.cyl(0, 3.5 * s, 1, 0, 4.35 * s, 1, 3.92, 3.92, '#c39057');
    } else {
      m.el(0, 0, -.4, 4.2, 5.1, 4.5, strap, 'n');
      m.post(0, 0, 1.3, 1.2, 4.2, 4.3, '#c28347');
      for (const [x, y, h] of [[-1, -2.3, 4], [-2, 1, 5.8], [1.4, 2, 3.8]]) {
        if (carry === 0) m.el(x, y, h - .9, 2.24, 2.08, 2.1, y === 1 ? '#ffb534' : '#ea7725', 'g');
        else m.cyl(x, y, 2, x * 1.8, y * 1.8, h + 2.7, 2.23, .15, '#4ae4ce', 'g');
      }
    }
  }

  // Idle ambient props inspired directly by the concept art:
  // a tiny mushroom sprout peeking up when poked, and drifting spore-droplets shed from the gills.
  function idleLife(m, o, head) {
    m.frame();
    if (o.sprout > .02) {
      const k = o.sprout;
      m.el(6.9, 4.7, .35 * k, 1.8 * k, 1.6 * k, .55 * k, '#5e7d37', 'f');
      for (const [dx, dy, h, r] of [[0, 0, 2.3, 1.45], [-1.1, 1.1, 1.4, .95]]) {
        m.cyl(6.9 + dx, 4.7 + dy, .2, 6.9 + dx * 1.15, 4.7 + dy * 1.15, h * k, .45 * k, .36 * k, '#f2e2b6');
        m.el(6.9 + dx * 1.18, 4.7 + dy * 1.18, (h + .25) * k, r * k, r * k, .72 * k, 'T', 'n');
      }
    }
    if (o.shed > .01) {
      for (const [lag, y, x, r, col] of [[0, 8.8, -1.2, .72, 'T'], [.18, 9.6, .8, .58, '#faecc2'], [.34, 8.1, -2.4, .52, 'T']]) {
        const u = clamp((o.shed - lag) / (1 - lag), 0, 1);
        if (u <= 0 || u >= 1) continue;
        const s = r * sin(PI * min(1, u * 1.15));
        if (s > .14) m.el(head[0] + x, head[1] + y + 1.4 * u, (head[2] + 1.2) * (1 - u) + .7 * u, s * 1.15, s * 1.15, s * .9, col);
      }
    }
  }

  function draw(m, p) {
    const act = p.act || 'idle', n = p.n || 0, t = p.act ? (p.t || 0) : 0, carry = p.carry ?? null;
    const dying = act === 'fall', o = dying ? falls[n](t) : act === 'work' ? work[n](t) : stroll(t, act === 'walk', carry != null);
    const R = euler(...o.body), H = euler(...o.face), head = at(o.hip, R, [.95, 0, 12.1]);
    const dir = norm(o.shaft), other = mix(o.right, add(o.left, dir, -4.4), o.grip);
    leg(m, o.hip, o.lf, -1, R); leg(m, o.hip, o.rf, 1, R);
    jacket(m, R, o, dying);
    arm(m, o, R, -1, o.left); arm(m, o, R, 1, other);
    goggles(m, H, head, dying && t > .42);
    if (carry != null && !dying) cargo(m, o, carry);
    const brim = at(head, H, [-.55, 0, 3.85]), B = compose(H, euler(0, ...o.brim));
    if (!dying) {
      cap(m, B, brim); fork(m, o.left, dir);
      if (act === 'idle' && carry == null) idleLife(m, o, head);
    } else {
      const F = FALLS[n], sign = n ? -1 : 1;
      const fly = smooth(t, .16, F.thud), bounce = bump(t, F.thud, F.thud + .22);
      const loose = smooth(t, .13, F.clang), skip = bump(t, F.clang, F.clang + .18);
      const hat = mix(brim, [...F.spores, 1.65 + 3.4 * bounce], fly);
      hat[2] += 7.2 * sin(PI * fly);
      cap(m, compose(euler(2.5 * fly, sign * (.58 * sin(PI * fly) + .28 * bounce)), euler(0, (o.face[1] + o.brim[0]) * (1 - fly))), hat);
      const drop = mix(o.left, [...F.drop, 1.15 + 1.85 * skip], loose);
      drop[2] += 6.2 * sin(PI * loose);
      fork(m, drop, norm(mix(dir, [sign, -.26, .12 * skip], loose)));
    }
    m.frame();
  }

  M.grubber = draw;
  return { FRAMES, IDLE_T, STRIDE, FALLS, FALL_T };
})();
