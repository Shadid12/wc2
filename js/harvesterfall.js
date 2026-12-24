// How a Harvester dies: pitched onto the face by a blow from behind, or thrown onto the back by one from
// the front. The hat and back-basket come loose and tumble to rest on their own.
const HarvesterFall = (() => {
  const { sin, cos, min, max, hypot, PI } = Math, TAU = 2 * PI, HIP = 9.6;
  const clamp = v => max(0, min(1, v)), add = (a, b) => a.map((q, i) => q + b[i]), sub = (a, b) => a.map((q, i) => q - b[i]), mul = (a, k) => a.map(q => q * k);
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = a => mul(a, 1 / (hypot(...a) || 1)), lerp = (a, b, f) => Array.isArray(a) ? a.map((q, i) => q + (b[i] - q) * f) : a + (b - a) * f;
  const turn = (R, v) => [0, 3, 6].map(i => R[i] * v[0] + R[i + 1] * v[1] + R[i + 2] * v[2]);
  const mm = (A, B) => [0, 1, 2].flatMap(r => [0, 1, 2].map(c => A[r * 3] * B[c] + A[r * 3 + 1] * B[3 + c] + A[r * 3 + 2] * B[6 + c]));
  // pitch: forward onto the face; roll: over onto the right side; yaw: turn about the vertical
  const euler = ([pitch, roll, yaw]) => { const a = cos(pitch), b = sin(pitch), c = cos(roll), d = -sin(roll), e = cos(yaw), f = sin(yaw); return mm([e, -f, 0, f, e, 0, 0, 0, 1], mm([a, 0, b, 0, 1, 0, -b, 0, a], [1, 0, 0, 0, c, -d, 0, d, c])); };
  // Halfway orientations of a loose object: blend the axes, then square them up again
  const blend = (A, B, f) => { const M = lerp(A, B, f), z = unit([M[2], M[5], M[8]]); let x = [M[0], M[3], M[6]]; x = unit(sub(x, mul(z, dot(x, z)))); const y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]]; return [x[0], y[0], z[0], x[1], y[1], z[1], x[2], y[2], z[2]]; };

  // root: pelvis; hip: its pitch, roll, yaw; back: how the chest bends on it; neck: head on the chest
  // r, l: hands in the standing chest's frame; rf, lf: ankles on the ground; e: 'in' drops with gravity, 'out' brakes
  const REST = { root: [0, 0, HIP], hip: [0, 0, 0], back: [.06, 0, 0], neck: [0, 0, 0], r: [2, 6.4, 10], l: [2, -6.4, 10], rf: [0, 3, 1.9], lf: [0, -3, 1.9] };
  // For the renderer: thud, clang: when the body and the basket (at `drop`) land; pool: where he bleeds out
  const FALLS = [
    { // struck from behind: arches, sinks to the knees holding the wound, then pitches over
      thud: .71, clang: .62, drop: [-10, 11], soft: true, pool: [11, 1],
      hat: { off: .56, land: .84, at: [25, -11, .6], hop: 5, flip: 1, rest: [0, 0, .7] },
      basket: { off: .3, land: .62, at: [-10, 11, 4.4], hop: 4, flip: .5, rest: [0, PI / 2, .5] },
      keys: [[0, {}],
        [.09, { root: [1.6, 0, 9.9], hip: [-.1, 0, 0], back: [-.34, 0, .1], neck: [-.42, 0, 0], r: [-1, 10.5, 15], l: [0, -10.5, 14], e: 'out' }],
        [.24, { root: [2.2, .2, 8.2], hip: [.1, 0, 0], back: [.3, .05, 0], neck: [.18, 0, 0], r: [5.6, 2.2, 13], l: [5.6, -1.4, 11.6], rf: [3, 3.2, 1.9], lf: [-1.5, -3, 1.9] }],
        [.4, { root: [1.4, 0, 5.3], hip: [.02, 0, 0], back: [.26, .06, 0], neck: [.3, .05, 0], r: [5.8, 1.8, 13], l: [5.8, -1.2, 11.6], rf: [-3.4, 3.2, 1.6], lf: [-3.8, -3.2, 1.6], e: 'in' }],
        [.54, { root: [1.6, .3, 5.4], hip: [.12, .08, 0], back: [.3, .1, 0], neck: [.46, .12, 0], r: [5.4, 2.6, 12.4], l: [4.8, -3.6, 11], rf: [-3.4, 3.2, 1.6], lf: [-3.8, -3.2, 1.6] }],
        [.71, { root: [3.2, .4, 4.7], hip: [1.42, .16, .05], back: [.1, .1, 0], neck: [-.3, .1, .3], r: [4, 9, 20], l: [2, -7, 13], rf: [-4.6, 3.6, 1.7], lf: [-4.8, -3.4, 1.7], e: 'in' }],
        [.79, { root: [3.8, .4, 5.2], hip: [1.4, .18, .05], back: [.06, .1, 0], neck: [-.12, .1, .5], r: [3.6, 8.6, 22], l: [2.4, -7.6, 12], rf: [-5, 3.8, 2.4], lf: [-5, -3.4, 2.1], e: 'out' }],
        [1, { root: [4.4, .4, 4.5], hip: [1.5, .2, .06], back: [.06, .08, 0], neck: [-.04, .16, .85], r: [3.4, 7.4, 24], l: [2.6, -8.4, 11], rf: [-4.6, 4.4, 1.7], lf: [-3, -5, 1.7] }]],
    },
    { // struck from the front: driven back a step, arms thrown wide, down flat with the knees up
      thud: .58, clang: .52, drop: [-12, -15], soft: true, pool: [-14, 1],
      hat: { off: .16, land: .74, at: [-28, 9, .6], hop: 13, flip: 1, rest: [0, 0, -.6] },
      basket: { off: .2, land: .52, at: [-12, -15, 4.4], hop: 3, flip: .5, rest: [0, -PI / 2, -.5] },
      keys: [[0, {}],
        [.1, { root: [-1.8, 0, 9.5], hip: [-.12, 0, 0], back: [.34, 0, -.2], neck: [.34, 0, 0], r: [7.6, 6, 14], l: [7.4, -5, 13], e: 'out' }],
        [.28, { root: [-4.6, .4, 8.9], hip: [-.3, .06, 0], back: [-.16, 0, -.1], neck: [-.2, 0, 0], r: [2.4, 12.2, 18], l: [5.4, -1, 13.4], rf: [-5.6, 3.4, 1.9], lf: [.6, -3, 1.9] }],
        [.58, { root: [-8, .6, 4.6], hip: [-1.4, .06, 0], back: [-.06, 0, 0], neck: [.32, 0, 0], r: [2, 13, 19], l: [5.2, -1.6, 13], rf: [-2, 4, 2], lf: [1, -3.4, 2.4], e: 'in' }],
        [.67, { root: [-8.4, .6, 5.3], hip: [-1.44, .04, 0], back: [.1, 0, 0], neck: [.16, 0, .1], r: [3.6, 12, 20], l: [6.2, -1.8, 13.4], rf: [-1.6, 4.2, 4.2], lf: [1.4, -3.6, 5], e: 'out' }],
        [.8, { root: [-8.6, .6, 4.6], hip: [-1.52, .02, 0], back: [0, 0, 0], neck: [-.04, 0, .3], r: [.4, 11.6, 21], l: [5.6, -2.4, 12.6], rf: [-2.2, 4.4, 1.8], lf: [0, -3.8, 1.8], e: 'in' }],
        [1, { root: [-8.6, .6, 4.5], hip: [-1.54, 0, 0], back: [0, 0, 0], neck: [-.06, .1, .75], r: [-.4, 11, 21.6], l: [4.4, -5, 11], rf: [-2, 5, 1.8], lf: [.6, -4.8, 1.7] }]],
    },
  ];
  const FALL_T = [1.75, 1.45], FRAMES = { i: 1, d: 24 };

  function pose(t, n) {
    const K = FALLS[n].keys; let i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++;
    const [t0, a] = K[i], [t1, b] = K[i + 1], q = clamp((t - t0) / (t1 - t0)), f = b.e === 'in' ? q * q : b.e === 'out' ? 1 - (1 - q) ** 2 : q * q * (3 - 2 * q);
    const o = {}; for (const k in REST) o[k] = lerp(a[k] || REST[k], b[k] || REST[k], f); return o;
  }
  // Bones as { R, p }: a point drawn for the standing figure lands at R * point + p
  function solve(o) {
    const bone = (R, joint, at) => ({ R, p: sub(at, turn(R, joint)) }), at = (B, v) => add(turn(B.R, v), B.p);
    const hips = bone(euler(o.hip), [0, 0, HIP], o.root), chest = bone(mm(hips.R, euler(o.back)), [0, 0, 11], at(hips, [0, 0, 11])), head = bone(mm(chest.R, euler(o.neck)), [.8, 0, 18.6], at(chest, [.8, 0, 18.6]));
    return { hips, chest, head, at };
  }
  // Middle joint of a two-part limb, bent toward `pole`; the end is pulled in when it is out of reach
  function bend(a, b, l1, l2, pole) {
    let d = hypot(...sub(b, a)); const u = unit(sub(b, a)); if (d > l1 + l2 - .05) { d = l1 + l2 - .05; b = add(a, mul(u, d)); }
    const k = (l1 * l1 - l2 * l2 + d * d) / (2 * d), side = unit(sub(pole, mul(u, dot(pole, u)))); return [add(add(a, mul(u, k)), mul(side, Math.sqrt(max(0, l1 * l1 - k * k)))), b];
  }
  // A thing that slips off: it rides its bone until `off`, then tumbles in an arc to where it comes to rest
  function loose(m, t, n, what, joint, on) {
    const L = FALLS[n][what]; let B = solve(pose(min(t, L.off), n))[on], R = B.R, c = add(turn(R, joint), B.p);
    if (t > L.off) {
      const u = clamp((t - L.off) / (L.land - L.off)), v = clamp((t - L.land) / (1 - L.land));
      c = lerp(c, L.at, u); c[2] += L.hop * 4 * u * (1 - u) + 1.3 * Math.abs(sin(v * TAU)) * (1 - v) ** 2;
      R = mm(euler([(n ? -1 : 1) * TAU * (L.flip === 1 ? u : 0), 0, 0]), blend(R, euler(L.rest), u * u * (3 - 2 * u)));
      if (what === 'basket') R = mm(euler([0, .35 * sin(v * PI * 3) * (1 - v), 0]), R);   // rocks on its side
    }
    m.frame(R, sub(c, turn(R, joint)));
  }

  function draw(m, p) {
    const n = p.n, t = p.t, look = harvesterLook(p.female), { female, linen, width, skin } = look, o = pose(t, n), { hips, chest, head, at } = solve(o), ground = (v, z) => [v[0], v[1], max(z, v[2])];
    m.frame();
    for (const [side, foot] of [[1, o.rf], [-1, o.lf]]) {
      const [knee, ankle] = bend(at(hips, [0, 2.4 * side, HIP]), foot, 4.7, 4.7, turn(hips.R, [1, .25 * side, .15])), k = ground(knee, 2), hipAt = at(hips, [0, 2.4 * side, HIP]);
      m.limb(...hipAt, ...k, 2.4, 2.1, '#604938', 'n'); m.cyl(...k, ...ankle, 1.95, 1.65, '#ab8b60', 'l');
      // The toe hangs from the shin once the foot no longer carries weight
      const shin = unit(sub(ankle, k)), flat = clamp(-shin[2] * 1.6 - .4), toe = unit(lerp(add(mul(shin, .75), turn(hips.R, [.5, 0, 0])), [1, 0, 0], flat)), tip = ground(add(ankle, mul(toe, 2.4)), 1.5);
      m.limb(...ground(ankle, 1.7), ...tip, 1.85, 1.5, '#583928');
    }
    m.frame(hips.R, hips.p); harvesterHem(m, look, 0);
    m.frame(chest.R, chest.p); harvesterVest(m, look, 0);
    // Blood soaks outward through the weave, on the side that took the blow and where it came through
    const wet = clamp((t - .03) / .5);
    if (wet > 0) for (const [s, k] of [[1, n ? 1 : .8], [-1, n ? .6 : 1]]) {
      m.el(s * (width - .35), .7, 14.2, .75, (.9 + 1.7 * wet) * k, (1 + 1.9 * wet) * k, '#8f1219');
      m.el(s * (width - .3), 1.3, 12.6 - .8 * wet, .7, .8 * k, (.6 + 1.6 * wet) * k, '#7a0d14');
    }
    m.frame();
    for (const [side, hand] of [[1, o.r], [-1, o.l]]) {
      const shoulder = at(chest, [.6, (width + .45) * side, 17]), [elbow, wrist] = bend(shoulder, ground(at(chest, hand), 1.4), 5.2, 5.2, turn(chest.R, [-.7, .8 * side, -.4])), e = ground(elbow, 1.7);
      m.limb(...shoulder, ...e, female ? 2.05 : 2.4, 1.85, linen, 'n'); m.limb(...e, ...wrist, 1.5, 1.15, skin);
      m.el(...wrist, 1.55, 1.45, 1.6, female ? skin : '#72462c');
    }
    m.frame(head.R, head.p); harvesterHead(m, look, 1.8, 22.6, 0, 0);
    m.el(.95, 0, 24.3, 3.75, 3.75, 2.75, look.hair, 'n');   // the crown the hat was hiding
    loose(m, t, n, 'hat', [-.15, 0, 25.05], 'head'); harvesterHat(m, look, -.15, 25.05, 0);
    const bx = -width - 3.25; loose(m, t, n, 'basket', [bx, 0, 14], 'chest'); backBasket(m, bx, 9.3);
    m.frame();
  }
  return { FALLS, FALL_T, FRAMES, draw };
})();
