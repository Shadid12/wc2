// Sculptures for every unit, building and prop. x = forward, y = side, z = up.
// Colour 'T'/'D' are the owner's main and dark tones.
const M = {};
const PAL = { brass: '#c99a3c', bras2: '#8f6526', steel: '#8c9aa0', iron: '#4d575e', skin: '#d9a47c', cream: '#e6d9b8', leather: '#7a4e2f', dark: '#33292a', lamp: '#ffd978', bark: '#6e4d36', bark2: '#4b3427', moss: '#6f8a3a', pale: '#d8c9a3', bone: '#e8dfc4', bile: '#b4d43c', aether: '#5fe0cf', flesh: '#a9704f' };
const P = PAL;
const swing = a => a < 0 ? 0 : a < .5 ? -Math.sin(a * Math.PI) : Math.max(0, 1 - (a - .5) * 2.2);
const sackCol = ['#e58a3a', '#9a6b3f', '#5fe0cf'];

// Shared biped: returns hand positions so weapons can be attached.
function biped(m, p, o) {
  const s = o.s || 1, hip = o.hip * s, sh = o.sh * s, w = o.w * s, sw = p.w * 4.2 * s, bob = Math.abs(p.w) * 1.1 * s, lean = (o.lean || 0) * s + Math.max(0, swing(p.a)) * 2;
  m.limb(0, w * .5, hip + bob, sw, w * .55, 2 * s, o.leg * s, o.leg * .85 * s, o.legs); m.limb(0, -w * .5, hip + bob, -sw, -w * .55, 2 * s, o.leg * s, o.leg * .85 * s, o.legs);
  m.el(sw + 1.4 * s, w * .55, 1.6 * s, 3.1 * s, 2.2 * s, 1.7 * s, o.boot); m.el(-sw + 1.4 * s, -w * .55, 1.6 * s, 3.1 * s, 2.2 * s, 1.7 * s, o.boot);
  m.cyl(0, 0, hip - 1.5 * s + bob, lean, 0, sh + bob, o.bw * s, w * 1.02, o.body, o.btx); m.el(lean, 0, sh + bob, w * .98, w * 1.05, w * .6, o.body2 || o.body, o.btx);
  const st = swing(p.a), ang = -.5 + (st < 0 ? -st * 2.3 : st * -.35), al = o.arm * s;
  const R = { x: lean + Math.cos(ang) * al, y: w * 1.18, z: sh + bob + Math.sin(ang) * al, a: ang };
  m.limb(lean, w * 1.08, sh + bob, R.x, R.y, R.z, o.aw * s, o.aw * .85 * s, o.sleeve); m.el(R.x, R.y, R.z, o.aw * 1.05 * s, undefined, undefined, o.hand);
  const Lh = { x: lean + al * .72 - p.w * 1.5, y: -w * 1.2, z: sh + bob - al * .55 }; m.limb(lean, -w * 1.08, sh + bob, Lh.x, Lh.y, Lh.z, o.aw * s, o.aw * .85 * s, o.sleeve); m.el(Lh.x, Lh.y, Lh.z, o.aw * 1.05 * s, undefined, undefined, o.hand);
  return { R, L: Lh, hx: lean + .8 * s, hz: sh + bob + o.neck * s, bob, s };
}
const CON = { hip: 9, sh: 17, w: 5, leg: 2.2, arm: 7, aw: 1.9, bw: 4.4, neck: 5.6, legs: P.leather, boot: P.dark, body: 'T', body2: 'T', sleeve: P.cream, hand: P.skin };
const GLO = { hip: 9, sh: 17, w: 5.6, leg: 2.6, arm: 8, aw: 2.2, bw: 4.6, neck: 4.6, lean: 2, legs: P.bark2, boot: P.bark2, body: P.bark, body2: P.bark, btx: 'n', sleeve: P.bark, hand: P.flesh };
function cap(m, x, y, z, r, c = 'T', h = .55) { m.el(x, y, z, r, r, r * h, c, 'c'); m.cyl(x, y, z - r * .28, x, y, z, r * .5, r * .94, P.pale); }
function eyes(m, x, z, d, r, c) { m.el(x, d, z, r, r, r, c, 'g'); m.el(x, -d, z, r, r, r, c, 'g'); }
function load(m, p, x, z) { if (p.carry == null) return; const c = sackCol[p.carry]; if (p.carry === 1) for (let i = 0; i < 3; i++) m.cyl(x, -7, z + (i === 2 ? 3 : 0) + 1, x, 7, z + (i === 2 ? 3 : 0) + 1, 1.8, 1.8, c, 'n'), x -= i === 0 ? 3.4 : -1.7; else { m.el(x - 2, 0, z, 4.4, 5.2, 4.6, P.leather, 'n'); m.el(x - 2, 2, z + 3.4, 2.6, 2.4, 2.4, c, 'g'); m.el(x - 2, -2, z + 3, 2.2, 2.2, 2.2, c, 'g'); } }

// ---- Harvester stroke rig. (The Warrior has a full skeleton of its own in warrior.js.)
// Each move is a list of key poses in the torso's own frame: tw twist, ln lean, st lunge, up hop,
// r tool hand, h handle direction, v direction the blade faces, l other hand
const unit3 = v => { const n = Math.hypot(...v) || 1; return v.map(q => q / n); };
function rigPose(rest, K, t = -1) {
  const o = JSON.parse(JSON.stringify(rest)); if (K && t >= 0) { let i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++; const [t0, a] = K[i], [t1, b] = K[i + 1]; let f = Math.max(0, Math.min(1, (t - t0) / (t1 - t0)));
    f = t1 === .5 ? f * f : t0 === .5 ? 1 - (1 - f) * (1 - f) : f * f * (3 - 2 * f);   // blows accelerate in, then brake hard
    const A = { ...rest, ...a }, B = { ...rest, ...b }, mix = (x, y) => Array.isArray(x) ? x.map((q, k) => q + (y[k] - q) * f) : x + (y - x) * f; for (const k in o) o[k] = mix(A[k], B[k]);
  }
  o.h = unit3(o.h); const d = o.v[0] * o.h[0] + o.v[1] * o.h[1] + o.v[2] * o.h[2]; o.v = unit3(o.v.map((q, k) => q - d * o.h[k])); return o;
}
// ---- Harvester: straw hat, wicker chest guard and a back-basket that shows what is being hauled.
// Tools: 0 felling axe (trees), 1 mallet (building, mending), 2 sickle (fighting). Blows land at .5
const HREST = { tw: 0, ln: .6, st: 0, up: 0, r: [2, 6.4, 10], h: [.9, .12, .42], v: [.42, 0, -.9], l: [2, -6.4, 10] };
// g is where the upper hand grips: it slides down the handle as the axe falls
const HAXE = { ...HREST, tw: .08, ln: 1.3, r: [8, 1, 13.5], h: [.8, .24, .55], v: [.55, 0, -.8], g: 3 };
const HMALL = { ...HREST, ln: 1.4, r: [5.4, 6.8, 13.4], h: [.66, 0, .75], v: [.75, 0, -.66], l: [7.6, -3.6, 9.6] };
const HMOVES = [
  [HAXE, [
    [0, {}],
    [.18, { tw: .1, ln: -.4, st: -.6, r: [8.8, 2.8, 19], h: [.26, .27, .93], v: [.93, 0, -.26], g: 4 }],
    [.32, { tw: .13, ln: -1.5, st: -1, up: .7, r: [8.3, 4.9, 24.8], h: [-.34, .45, .82], v: [.82, 0, .34], g: 2.4 }],
    [.41, { tw: .08, ln: .2, st: .2, up: .35, r: [9.5, 3, 22], h: [.42, .12, .9], v: [.9, 0, -.42], g: 1.7 }],
    [.5, { tw: 0, ln: 3.5, st: 1.4, up: -.55, r: [7.6, 0, 14], h: [.99, 0, -.14], v: [-.14, 0, -.99], g: .6 }],
    [.58, { tw: 0, ln: 3.9, st: 1.6, up: -.8, r: [7.7, 0, 13], h: [.98, 0, -.2], v: [-.2, 0, -.98], g: .6 }],
    [.78, { tw: .04, ln: 2.3, st: .7, r: [8.6, .5, 13.6], h: [.97, .1, .2], v: [.2, 0, -.97], g: 1.7 }],
    [1, {}]
  ]],
  [HMALL, [[0, {}], [.27, { tw: .3, ln: -.6, up: .3, r: [0, 7.6, 21], h: [-.45, 0, .89], v: [.89, 0, .45] }], [.36, { tw: .36, ln: -.9, up: .5, r: [-.8, 7.4, 21.8], h: [-.62, 0, .78], v: [.78, 0, .62] }], [.5, { tw: -.2, ln: 3.4, st: 1.2, r: [7.6, 3.4, 13], h: [.96, -.12, -.24], v: [-.24, 0, -.96] }], [.6, { tw: -.12, ln: 2.6, st: 1, r: [7, 4, 15], h: [.96, -.05, .26], v: [.26, 0, -.96] }], [1, {}]]],
  [HREST, [[0, {}], [.27, { tw: .8, ln: -.4, st: -1.2, r: [-1.4, 9.6, 15.6], h: [-.35, .92, .2], v: [.92, .35, 0] }], [.36, { tw: .92, ln: -.6, st: -1.4, r: [-2.2, 9.6, 16], h: [-.5, .84, .2], v: [.84, .5, 0] }], [.5, { tw: -.1, ln: 2.6, st: 3.6, r: [8.4, 5, 13.6], h: [.97, .2, 0], v: [.2, -.97, 0] }], [.64, { tw: -.8, ln: 2.2, st: 3.8, r: [7.4, -1, 12.6], h: [.42, -.9, 0], v: [-.9, -.42, 0] }], [.78, { tw: -.6, ln: 1.6, st: 2.4, r: [7, 1, 12.2], h: [.6, -.78, .1], v: [-.78, -.6, 0] }], [1, {}]]],
];
const STRAW = '#e7c378', WICK = '#be8749';
function backBasket(m, x, z, carry) {
  // z is the base. Leave the mouth empty until the worker has a load.
  m.cyl(x + .65, 0, z, x, 0, z + 8.6, 3.3, 4.25, WICK, 'w');
  m.post(x, 0, z + 8.2, 1.1, 4.55, 4.5, '#bd8a4d', 'y');
  m.post(x, 0, z + 9.2, .16, 3.65, 3.65, '#49301f');
  const top = z + 9.3;
  if (carry === 0) {
    for (const [dx, y, h] of [[1.4, 1.3, .7], [-1.5, 1, .9], [0, -1.5, 1], [0, 0, 2.9]])
      m.el(x + dx, y, top + h, 2, 1.9, 1.7, h > 1 ? '#ffc56b' : '#ee923c', 'g');
  } else if (carry === 1) {
    for (const [dx, y, h] of [[-1.7, 0, 5.8], [1, 1.6, 4.6], [1, -1.6, 6.6]]) {
      const end = [x + dx * 1.5, y * 1.35, top + h];
      m.cyl(x + dx, y, top - 1, ...end, 1.7, 1.6, '#845232', 'l');
      m.post(...end, .3, 1.4, 1.35, '#f1c889');
    }
  } else if (carry === 2) {
    m.el(x, 0, top, 3.5, 3.5, 1.5, '#31beaf', 'g');
    for (const [dx, y, h] of [[-1.5, 0, 7], [1, 1.7, 4.3], [1, -1.7, 5.1]])
      m.cyl(x + dx, y, top, x + dx * 1.6, y * 1.6, top + h, 1.8, .2, '#80f6e5', 'g');
  }
}
// The splitting block. s: 0 log standing, 1..4 halves toppling to either side
function choppingBlock(m, s) {
  m.post(0, 0, 0, 5.2, 5.6, 5, '#6a4a30', 'l'); for (let i = 0; i < 5; i++) { const a = i * 1.257 + .4; m.limb(Math.cos(a) * 4, Math.sin(a) * 4, 2, Math.cos(a) * 6.8, Math.sin(a) * 6.8, .6, 1.6, .8, '#5d402a', 'n'); } m.post(0, 0, 5.1, .5, 4.7, 4.6, '#d3a870', 'n'); m.post(0, 0, 5.5, .2, 2.6, 2.5, '#bd8f58');
  if (!s) { m.post(0, 0, 5.6, 7, 2.7, 2.5, '#7a5233', 'l'); m.post(0, 0, 12.5, .35, 2.2, 2.1, '#e6c18b'); return; }
  const t = [0, .24, .75, 1.35, 1.57][s], off = [0, 1.7, 3.6, 6.4, 8][s], z = [0, 5.6, 5, 2.6, 1.7][s]; for (const y of [1, -1]) { const a = t * y, dy = Math.sin(a) * 7, dz = Math.cos(a) * 7, ny = -Math.cos(a) * y * .75, nz = Math.sin(Math.abs(a)) * .75; m.cyl(y * 1.2 * (s > 2), off * y, z, y * 1.2, off * y + dy, z + dz, 1.75, 1.7, '#7a5233', 'l'); m.cyl(y * 1.2 * (s > 2), off * y + ny, z + nz, y * 1.2, off * y + dy + ny, z + dz + nz, 1.45, 1.4, '#e6c18b'); }
}
function woodPile(m, n) { const L = [[-2.2, 0, 1.8], [2.2, .4, 1.8], [0, .2, 5]]; for (let i = 0; i < n; i++) { const [x, y, z] = L[i]; m.cyl(x, y - 5.4, z, x + .3, y + 5.4, z, 2.1, 2.1, i & 1 ? '#7a5233' : '#6d482d', 'n'); m.cyl(x + .3, y + 5.3, z, x + .3, y + 5.7, z, 1.75, 1.7, '#e6c18b'); m.cyl(x, y - 5.7, z, x, y - 5.3, z, 1.7, 1.75, '#e6c18b'); } }
M.tinker = (m, p) => {
  const female = p.female, full = p.carry != null, tool = p.tool ?? -1;
  const linen = female ? '#ead7ac' : '#d5bd94', hair = female ? '#8d4524' : '#574031';
  const width = female ? 4.25 : 4.95, skin = female ? '#f1b58a' : '#d89969';
  const o = tool >= 0 ? rigPose(...HMOVES[tool], p.a) : rigPose(HREST);
  const step = p.w, lift = p.lift || 0, breath = p.breath || 0;
  const b = .75 * lift * lift + breath * .36;
  if (tool < 0) {
    o.tw = .13 * step + .035 * breath;
    o.ln += full ? 1.9 : .3 * lift * lift;
    for (const [hand, side] of [[o.r, 1], [o.l, -1]]) {
      hand[0] += (full ? 1.1 : 0) - side * step * (full ? 1.5 : 3.4);
      hand[1] = (width + 1.7) * side;
      hand[2] += .8 * step * step + (full ? 1.6 : 0);
    }
  }
  // The planted foot travels back at ground speed while the other knee comes through.
  for (const side of [-1, 1]) {
    const rise = Math.max(0, lift * side) * 2.1, y = (tool === 0 ? 4 : female ? 2.65 : 3) * side;
    const fx = step * 5.2 * side + (tool === 0 ? -2.3 * side : o.st * (.5 - side * .65));
    const knee = [(o.st + fx) / 2 + 1.1 + rise * .8, y, 5.8 + (b + rise + o.up) * .5];
    m.limb(o.st, 2.4 * side, 9.6 + b + o.up, ...knee, 2.4, 2.1, '#604938', 'n');
    m.cyl(...knee, fx, y, 1.9 + rise, 1.95, 1.65, '#ab8b60', 'l');
    m.el(fx + 1.2, y, 1.55 + rise, 3.1, 2, 1.65, '#583928');
  }
  // Flared linen hem, leather belt, woven vest and a narrow team-coloured collar.
  m.pose(o.tw * .45, o.ln * .5, o.st, o.up);
  m.post(0, 0, 6.5 + b, 4.5, 5.45, width - .2, linen, 'n');
  m.post(0, 0, 10.2 + b, 1.25, width + .25, width + .1, '#67442b');
  m.box(width, 0, 10.8 + b, .5, 1, .7, P.brass, 'm');
  m.pose(o.tw, o.ln, o.st, o.up);
  m.post(.25, 0, 11 + b, 6.5, width - .35, width + .2, WICK, 'w');
  m.el(0, 0, 18 + b, width + .15, width + .75, 1.75, 'T');
  if (tool !== 0) {
    for (const side of [-1, 1]) m.limb(-4.5, 3 * side, 16 + b, 2.8, (width - 1) * side, 18 + b, .7, .7, P.leather);
    backBasket(m, -width - 3.25, 9.3 + b + .32 * step, p.carry);
  }
  // Both hands and the tool share a rigid handle; only the torso bends.
  const lean = z => o.ln * (z - 8) / 10;
  m.pose(o.tw, 0, o.st, o.up);
  const at = (u, v) => o.r.map((q, i) => q + (i === 0 ? lean(o.r[2] + b) : i === 2 ? b : 0) + o.h[i] * u + o.v[i] * v);
  const right = at(tool === 0 ? o.g : 0, 0);
  const left = tool === 0 ? at(-3.1, 0) : [o.l[0] + lean(o.l[2] + b), o.l[1], o.l[2] + b];
  for (const [hand, side] of [[right, 1], [left, -1]]) {
    const shoulder = [lean(17 + b), (width + .45) * side, 17 + b];
    const elbow = [(shoulder[0] + hand[0]) * .5 - 1.15, (shoulder[1] + hand[1]) * .5 + 1.45 * side, (shoulder[2] + hand[2]) * .5 - .9];
    m.limb(...shoulder, ...elbow, female ? 2.05 : 2.4, 1.85, linen, 'n');
    m.limb(...elbow, ...hand, 1.5, 1.15, skin);
    m.el(...hand, 1.55, 1.45, 1.7, female ? skin : '#72462c');
  }
  // Keep the face forward through the swing. The braids follow a half step behind.
  const hx = 1.8, hz = 22.6 + b + breath * .2;
  m.pose(o.tw * .35, 0, o.st + lean(hz) * Math.cos(o.tw), o.up);
  m.el(hx, 0, hz, 3.7, 3.55, 4, skin);
  m.el(hx - 1.65, 0, hz - .6, 3.25, 3.96, 4.25, hair, 'n');
  m.el(hx + 3.65, 0, hz - .45, female ? .68 : 1, .8, .95, skin);
  for (const side of [-1, 1]) {
    m.el(hx + 3.3, 1.55 * side, hz + .4, .53, .55, .67, '#382523');
    m.el(hx + 3.05, 1.65 * side, hz + 1.38, .5, .94, .28, hair);
    if (female) {
      const sway = .6 * lift * side + .3 * o.ln;
      m.limb(hx - .5, 3.2 * side, hz + .7, hx + 1.4, 4.1 * side, hz - 3.6, 1.6, 1.28, hair, 'n');
      for (let i = 0; i < 4; i++) {
        const x = hx + 1.8 + i * .5 + sway * i / 3, y = (4.25 - .18 * i) * side;
        m.el(x, y, hz - 4.6 - 1.25 * i, 1.24 - i * .09, 1.1, 1.28, i === 3 ? 'T' : i === 1 ? '#ad5c2b' : hair, 'n');
      }
    } else {
      m.limb(hx + .4, 3.1 * side, hz, hx + 2.6, 2.2 * side, hz - 3.4, 1.25, 1.5, hair, 'n');
      m.limb(hx + 3.85, .4 * side, hz - 1.6, hx + 3.35, 2.3 * side, hz - 2.45, .78, .68, '#68513d');
    }
  }
  if (female) m.el(hx + 3.2, 0, hz - 1.9, .42, 1.02, .26, '#9e4c3a');
  else m.el(hx + 2.75, 0, hz - 3.6, 2.55, 3.17, 2.65, '#604835', 'n');
  // Tipped-back straw brim and a single ribbon, visible even at map scale.
  const cx = hx - 1.95, cz = hz + 2.45, brim = female ? 6.1 : 6.55;
  const hat = (z, h, r1, r2, c) => m.cyl(cx - z * .22, 0, cz + z, cx - (z + h) * .22, 0, cz + z + h, r1, r2, c, 'y');
  hat(-.45, .55, brim, brim, '#a57237');
  hat(0, .92, brim, 4.25, STRAW);
  hat(.8, female ? 2.75 : 3.4, 4.05, 3.35, STRAW);
  hat(.85, 1.3, 4.23, 4, 'T');
  if (female) m.limb(cx, 4, cz + 1.3, cx - 3.8 + .5 * lift, 5.75, cz - 2.1, .83, .56, 'T');
  if (tool < 0) return;
  m.pose(o.tw, 0, o.st, o.up);
  const wood = '#865634', steel = '#9daab0';
  if (tool === 0) {
    const blade = (a0, a1, c, t) => {
      const f = .55, q = Math.hypot(1, f);
      const n = [o.h[1] * o.v[2] - o.h[2] * o.v[1], o.h[2] * o.v[0] - o.h[0] * o.v[2], o.h[0] * o.v[1] - o.h[1] * o.v[0]];
      m.hull(...at(6.8, 0), 6, [[...o.v, a1], [...o.v.map(k => -k), -a0],
        [...o.h.map((k, i) => (k - f * o.v[i]) / q), 1.3 / q], [...o.h.map((k, i) => (-k - f * o.v[i]) / q), 1.3 / q],
        [...n, t], [...n.map(k => -k), t]], c, 'm');
    };
    m.cyl(...at(-4.6, 0), ...at(8.5, 0), .8, .76, wood);
    blade(-1.3, 3.55, steel, .85);
    blade(3.5, 4.5, '#eef5f4', .64);
  } else if (tool === 1) {
    m.cyl(...at(-2.3, 0), ...at(6.7, 0), .78, .78, wood);
    m.cyl(...at(5.7, -2.65), ...at(5.7, 2.65), 1.95, 1.95, '#bb8751', 'n');
    m.cyl(...at(5.7, -.6), ...at(5.7, .6), 2.08, 2.08, P.iron, 'm');
  } else {
    m.cyl(...at(-1.9, 0), ...at(2.6, 0), .8, .8, wood);
    let last = at(2.5, 0);
    for (let i = 1; i <= 7; i++) {
      const angle = (-126 + i * 32) * Math.PI / 180;
      const q = at(4.6 + 3.3 * Math.cos(angle), 2.7 + 3.3 * Math.sin(angle));
      m.limb(...last, ...q, 1 - i * .1, .9 - i * .1, i > 4 ? '#e7eded' : steel, 'm');
      last = q;
    }
  }
};
M.bolter = (m, p) => { const k = p.a >= .5 ? (1 - p.a) * 3 : 0, { hx, hz, L } = biped(m, { ...p, a: -1 }, { ...CON, legs: 'D' }); m.el(hx, 0, hz, 3.9, 3.7, 4, P.skin); m.cyl(hx, 0, hz + 1.6, hx, 0, hz + 2.4, 7.4, 7, P.leather); m.post(hx, 0, hz + 2.2, 3, 4, 3.2, P.leather); m.limb(hx - 2, 3, hz + 4, hx - 7, 4, hz + 8, .9, .5, 'T'); m.box(-4.6, 2, 16, 1.8, 2.2, 5, P.leather, '', -.2); for (let i = 0; i < 3; i++) m.cyl(-5.4, i * 1.4 + .6, 20, -6, i * 1.4 + .6, 25, .5, .5, P.cream); m.cyl(1 - k, 1.5, 17, 15 - k, 1.5, 17, 1.6, 1.2, P.leather); m.limb(12 - k, 1.5, 17, 8.5 - k, 10, 17, .9, .7, P.steel, 'm'); m.limb(12 - k, 1.5, 17, 8.5 - k, -7, 17, .9, .7, P.steel, 'm'); m.cyl(9 - k, 1.5, 19.6, 12.5 - k, 1.5, 19.6, 1.5, 1.5, P.lamp, 'g'); };
M.hound = (m, p) => { const w = p.w * 4, j = swing(p.a) * 4; for (const [x, y, s] of [[7, 3.4, 1], [7, -3.4, -1], [-7, 3.4, -1], [-7, -3.4, 1]]) { m.limb(x + j * .4, y, 10, x + s * w * .5 - 1.5, y, 6, 1.7, 1.3, P.bras2, 'm'); m.limb(x + s * w * .5 - 1.5, y, 6, x + s * w, y, 1.2, 1.3, 1.1, P.iron, 'm'); } m.cyl(-8, 0, 11, 8 + j * .5, 0, 12.5, 3.7, 4.5, P.brass, 'm'); m.el(-8, 0, 11, 3.7, 3.7, 3.7, 'T'); m.el(8 + j * .5, 0, 12.5, 4.6, 4.6, 4.6, 'T'); m.limb(10 + j, 0, 15, 13 + j, 0, 18, 2.2, 2.6, P.bras2, 'm'); m.box(16 + j, 0, 18, 4, 2.4, 2.1, P.brass, 'm', -.15); eyes(m, 16.5 + j, 19.4, 1.9, .9, P.lamp); m.limb(12 + j, 2, 20, 10.5 + j, 2.6, 24, 1.1, .5, P.steel, 'm'); m.limb(12 + j, -2, 20, 10.5 + j, -2.6, 24, 1.1, .5, P.steel, 'm'); m.cyl(-4, 0, 14, -4, 0, 19, .8, .8, P.iron); m.box(-4, 0, 19.5, .7, 4 * Math.abs(Math.cos(p.t * 6.3)) + .8, 1.4, P.steel, 'm'); m.limb(-11, 0, 12, -16, 0, 17, .9, .6, P.steel, 'm'); };
function rider(m, o, z, x = 0) { m.limb(x, 5.4, z, x + 2, 7.4, z - 6, 2, 1.8, o.legs); m.limb(x, -5.4, z, x + 2, -7.4, z - 6, 2, 1.8, o.legs); m.cyl(x, 0, z - 1, x + 1, 0, z + 8, 3.8, 4.6, o.body, o.btx); m.el(x + 1, 0, z + 8, 4.4, 5, 2.8, o.body2 || o.body, o.btx); m.el(x + 2, 0, z + 13, 3.8, 3.7, 4, o.head, o.htx); }
M.ramrider = (m, p) => { const w = p.w * 5, b = Math.abs(p.w) * 1.6, s = swing(p.a) * 6; for (const [x, y, q] of [[9, 4, 1], [9, -4, -1], [-9, 4, -1], [-9, -4, 1]]) { m.limb(x, y, 11 + b, x + q * w, y, 2, 2.4, 1.5, '#cfc3a5'); m.el(x + q * w, y, 1.4, 2, 1.8, 1.6, P.dark); } m.el(0, 0, 14 + b, 14, 7.2, 7, '#ded3b6', 'n'); m.el(8, 0, 16 + b, 7, 6.6, 7, '#e9dfc6', 'n'); m.cyl(-7, 0, 14 + b, 4, 0, 14 + b, 7.9, 8, 'T'); m.limb(12, 0, 19 + b, 17, 0, 22 + b, 3.8, 3.2, '#ded3b6'); m.el(19.5, 0, 21 + b, 4.6, 3, 3.2, '#a8906c'); for (const y of [1, -1]) { m.limb(17, 2.6 * y, 24 + b, 13, 6.5 * y, 25 + b, 1.9, 1.7, P.brass, 'm'); m.limb(13, 6.5 * y, 25 + b, 12, 7.5 * y, 20 + b, 1.7, 1.4, P.brass, 'm'); m.limb(12, 7.5 * y, 20 + b, 17, 8 * y, 18 + b, 1.4, .8, P.brass, 'm'); m.el(21, 1.8 * y, 22.5 + b, .8, .8, .8, P.dark); } rider(m, { legs: P.iron, body: P.steel, btx: 'm', body2: 'T', head: P.brass, htx: 'm' }, 22 + b, -2); m.limb(-1, 0, 38 + b, -8, 0, 42 + b, 1.6, .7, 'T'); m.cyl(-10 + s, 8.5, 27 + b, 30 + s, 8.5, 25 + b, 1, .9, P.leather); m.cyl(28 + s, 8.5, 25.1 + b, 35 + s, 8.5, 24.8 + b, 2, .1, P.steel, 'm'); m.limb(0, 5, 30 + b, 4 + s * .4, 8.5, 26 + b, 1.8, 1.6, P.steel); };
M.thumper = (m, p) => { const w = p.w * 4, k = p.a >= .5 ? (1 - p.a) * 9 : 0; for (const [x, y, q] of [[9, 9, 1], [9, -9, -1], [-9, 9, -1], [-9, -9, 1]]) { m.limb(x * .7, y * .7, 11, x + q * w * .5 + Math.sign(x) * 2, y * 1.25, 13, 2, 1.8, P.iron, 'm'); m.limb(x + q * w * .5 + Math.sign(x) * 2, y * 1.25, 13, x + q * w + Math.sign(x) * 3, y * 1.35, 1.5, 1.8, 1.2, P.bras2, 'm'); m.post(x + q * w + Math.sign(x) * 3, y * 1.35, 0, 1.6, 3, 2.4, P.iron); } m.box(0, 0, 11, 11, 7.5, 3.4, P.leather, 'p'); m.box(0, 0, 14.6, 11.6, 8, .9, 'T'); m.post(-4, 0, 14, 4, 6.4, 5.4, P.bras2, 'm'); m.cyl(-7 - k * .5, 0, 17 - k * .4, 10 - k * .5, 0, 31 - k * .4, 6.2, 5.2, P.brass, 'm'); m.cyl(8.6 - k * .5, 0, 29.8 - k * .4, 11 - k * .5, 0, 31.8 - k * .4, 6.4, 6.4, 'T'); m.cyl(10.9 - k * .5, 0, 31.7 - k * .4, 11.2 - k * .5, 0, 32 - k * .4, 4, 4, '#1c1618'); m.el(-10, 5, 18, 2.4, 2.4, 2.4, P.iron); m.el(-10, 0, 18, 2.4, 2.4, 2.4, P.iron); m.cyl(-9, -6, 14, -9, -6, 24, 1.4, 1.1, P.iron); };
M.mender = (m, p) => { const { R, hx, hz } = biped(m, p, { ...CON, s: 1, body: P.cream, body2: 'T', sleeve: P.cream, legs: P.cream, bw: 5.4 }); m.cyl(0, 0, 1.5, .5, 0, 13, 7.4, 4.8, P.cream); m.cyl(0, 0, 1.4, 0, 0, 3.4, 7.6, 7.2, 'T'); m.el(hx, 0, hz, 3.8, 3.7, 4, P.skin); m.el(hx - 1.4, 0, hz + .8, 4.5, 4.6, 4.8, 'T'); m.cyl(hx - 2, 0, hz + 3, hx - 6, 0, hz + 8, 3.4, .4, 'T'); const g = p.a >= 0 ? 1 + Math.sin(p.a * 3.14) * .6 : 1; m.cyl(R.x + 1, R.y + 1, 2, R.x + 1, R.y + 1, 31, .9, .9, P.bras2, 'm'); m.limb(R.x + 1, R.y + 1, 31, R.x + 6, R.y + 1, 33, .8, .8, P.bras2, 'm'); m.el(R.x + 6, R.y + 1, 28.5, 2.8 * g, 2.8 * g, 3.3 * g, P.lamp, 'g'); m.post(R.x + 6, R.y + 1, 31, 1.4, 3.2, 1, P.brass, 'm'); m.post(R.x + 6, R.y + 1, 24.8, 1.2, 2.4, 2.8, P.brass, 'm'); };
M.kite = (m, p) => { const f = Math.sin(p.t * 6.28) * 1.6, tri = (y, c, z) => { const q = Math.sign(y), n = Math.hypot(.34, .94); m.hull(0, 0, z, 34, [[0, -q * .16, .987, .7], [0, q * .16, -.987, .7], [.76, q * .65, 0, 17], [-.55, q * .835, 0, 13.6], [0, -q, 0, 0]], c); }; tri(1, 'T', 17); tri(-1, 'T', 17); m.hull(0, 0, 18, 24, [[0, 0, 1, .8], [0, 0, -1, .8], [.7, .714, 0, 7], [.7, -.714, 0, 7], [-.55, .835, 0, 6], [-.55, -.835, 0, 6]], P.cream); m.limb(-18, 0, 17, 23, 0, 18, 1.1, .8, P.leather); m.limb(1, -23, 14 + f, 1, 0, 18.5, .7, 1, P.brass, 'm'); m.limb(1, 23, 14 + f, 1, 0, 18.5, .7, 1, P.brass, 'm'); m.el(2, 0, 9, 8, 3.8, 3.8, P.leather, 'n'); m.limb(-3, 0, 10, -5, 0, 17, .8, .8, P.iron); m.limb(6, 0, 10, 8, 0, 17, .8, .8, P.iron); m.el(5, 0, 21, 3, 3, 3, P.brass, 'm'); m.el(13, 0, 9, 3.2, 3.2, 3.2, P.aether, 'g'); m.limb(-18, 0, 17, -26, f * 2, 14, .6, .5, P.cream); m.el(-26, f * 2, 14, 2.6, 2.6, 1.2, P.brass, 'm'); m.limb(-26, f * 2, 14, -34, -f * 2, 12, .6, .4, P.cream); m.el(-34, -f * 2, 12, 2.2, 2.2, 1, 'T'); };
M.kiln = (m, p) => { const w = p.w * 5, st = swing(p.a), b = Math.abs(p.w) * 1.5; for (const [y, q] of [[7.5, 1], [-7.5, -1]]) { m.limb(0, y, 17 + b, q * w * .4 + 2, y * 1.05, 10, 4, 3.4, P.iron, 'm'); m.limb(q * w * .4 + 2, y * 1.05, 10, q * w, y * 1.1, 4, 3.6, 4, P.bras2, 'm'); m.box(q * w + 1.5, y * 1.1, 2.4, 6, 4.4, 2.4, P.iron, 'm'); } m.post(0, 0, 15 + b, 5, 9, 12.6, P.iron, 'm'); m.post(0, 0, 20 + b, 14, 12.8, 12.2, 'T'); m.post(0, 0, 20.6 + b, 1.8, 13.6, 13.6, P.brass, 'm'); m.post(0, 0, 32 + b, 1.8, 13.2, 13.2, P.brass, 'm'); m.el(0, 0, 33.5 + b, 12.6, 12.6, 6.5, P.brass, 'm'); m.cyl(9, 0, 26 + b, 13.4, 0, 26 + b, 6, 5.2, P.iron, 'm'); m.cyl(13.2, 0, 26 + b, 13.8, 0, 26 + b, 4.2, 4, '#ff9b3d', 'g'); for (const y of [-2, 0, 2]) m.box(14.2, y, 26 + b, .5, .5, 4.4, P.iron); eyes(m, 11, 36 + b, 3.4, 1.5, P.lamp); m.post(-7, 5, 36 + b, 10, 2.6, 2.2, P.iron, 'm'); m.post(-7, -5, 36 + b, 8, 2.6, 2.2, P.iron, 'm'); for (const [y, s] of [[1, st], [-1, st * .5]]) { const a = -.7 + (s < 0 ? -s * 2 : s * -.1), ex = Math.cos(a) * 11, ez = Math.sin(a) * 11; m.el(0, 14 * y, 31 + b, 5.6, 5.2, 5.4, P.brass, 'm'); m.limb(0, 15.5 * y, 30 + b, ex, 18 * y, 30 + b + ez, 3.2, 3, P.iron, 'm'); m.limb(ex, 18 * y, 30 + b + ez, ex + Math.cos(a + .7) * 9, 17 * y, 30 + b + ez + Math.sin(a + .7) * 9, 4.4, 5.6, P.bras2, 'm'); } };

M.grubber = (m, p) => { const { R, hx, hz } = biped(m, p, { ...GLO, s: .9, body: P.flesh, sleeve: P.flesh, legs: P.bark }); m.el(hx, 0, hz - .5, 4.4, 4.4, 4, P.pale); eyes(m, hx + 3.6, hz - .4, 1.8, 1, P.dark); cap(m, hx - .5, 0, hz + 3, 7.6); if (p.carry == null) { const c = Math.cos(R.a + 1.1), s = Math.sin(R.a + 1.1); m.limb(R.x - c * 3, R.y, R.z - s * 3, R.x + c * 8, R.y, R.z + s * 8, 1, 1.1, P.bark2); m.limb(R.x + c * 8, R.y, R.z + s * 8, R.x + c * 8 + s * 6, R.y, R.z + s * 8 - c * 6, 1.7, .5, P.bone); } load(m, p, -5.5, 17); };
M.barkhide = (m, p) => { const { R, hx, hz } = biped(m, p, { ...GLO, s: 1.16, w: 6.4, leg: 3 }); m.el(-1, 5.5, 22, 5, 5.4, 4, P.moss, 'n'); m.el(-1, -5.5, 22, 5, 5.4, 4, P.moss, 'n'); m.el(hx + 1.6, 0, hz - 1, 4.8, 4.6, 5, P.bark, 'n'); eyes(m, hx + 5.6, hz - .2, 1.9, 1, P.bile); for (const y of [1, -1]) { m.limb(hx, 3 * y, hz + 3, hx - 1, 8 * y, hz + 9, 1.4, 1, P.bone); m.limb(hx - .6, 6 * y, hz + 6.5, hx + 4, 8.5 * y, hz + 9, 1, .5, P.bone); } cap(m, -3.5, 0, 24.5, 5.4); m.cyl(1.5, 0, 9, 2.4, 0, 14, 6, 6.4, 'T'); const c = Math.cos(R.a + 1), s = Math.sin(R.a + 1); m.limb(R.x - c * 3, R.y, R.z - s * 3, R.x + c * 13, R.y, R.z + s * 13, 1.4, 3.4, P.bark2, 'n'); for (const q of [-1, 1]) m.cyl(R.x + c * 12, R.y + q * 2, R.z + s * 12, R.x + c * 13, R.y + q * 6, R.z + s * 13 + 1, 1.2, .1, P.bone); };
M.quillback = (m, p) => { const { R, hx, hz } = biped(m, p, { ...GLO, s: 1, lean: 3.4, body: P.flesh, sleeve: P.flesh, legs: P.bark }); m.el(-2, 0, 15, 6.6, 6.4, 7.4, P.bark, 'n'); for (let i = 0; i < 4; i++) for (let j = -2; j <= 2; j++) m.cyl(-4 + i * .8, j * 2.2, 11 + i * 3.6, -13 + i * 2.2, j * 4.2, 15 + i * 5.4, .9, .08, j & 1 ? P.bone : 'T'); m.el(hx + 2, 0, hz - 2, 4.4, 3.8, 3.8, P.flesh); m.cyl(hx + 4, 0, hz - 2.4, hx + 9.5, 0, hz - 3, 2.6, 1.2, P.pale); m.el(hx + 9.6, 0, hz - 2.8, 1.3, 1.3, 1.1, P.dark); eyes(m, hx + 5, hz - .2, 2, .9, P.dark); m.cyl(2.5, 0, 9.5, 3.4, 0, 13, 5.4, 6, 'T'); if (p.a < .5) m.cyl(R.x - 7, R.y, R.z, R.x + 9, R.y, R.z + 2, .9, .1, P.bone); };
M.puffling = (m, p) => { const q = p.a >= 0 ? 1 + p.a * .7 : 1, b = Math.abs(p.w) * 2.4; m.limb(0, 3, 6, p.w * 4, 3.4, 1.4, 1.7, 1.6, P.pale); m.limb(0, -3, 6, -p.w * 4, -3.4, 1.4, 1.7, 1.6, P.pale); m.el(0, 0, 12 + b, 9 * q, 9 * q, 8.4 * q, 'T', 'c'); m.cyl(0, 0, 4.5 + b, 0, 0, 9 + b, 4, 7, P.pale); eyes(m, 7.6 * q, 12.6 + b, 2.7, 1.5, '#fff6d8'); eyes(m, 8.9 * q, 12.6 + b, 2.7, .8, P.dark); m.post(-1, 0, 18.4 + b, 3.4, 2.2, 3, P.bile, 'g'); };
M.strider = (m, p) => { const w = p.w * 7, b = Math.abs(p.w) * 1.4, s = swing(p.a) * 6; for (const [x, y, q] of [[6, 6, 1], [6, -6, -1], [-7, 6, -1], [-7, -6, 1]]) { m.limb(x * .6, y * .6, 20 + b, x + q * w * .3 + Math.sign(x) * 5, y * 1.5, 24 + b, 2, 1.7, '#557a72', 'n'); m.limb(x + q * w * .3 + Math.sign(x) * 5, y * 1.5, 24 + b, x + q * w + Math.sign(x) * 6, y * 1.7, 1.2, 1.7, 1, '#456259'); m.el(x + q * w + Math.sign(x) * 6 + 1, y * 1.7, 1, 2.4, 2, 1, '#37504a'); } m.el(-1, 0, 20 + b, 12, 6.8, 6, '#557a72', 'n'); m.el(-1, 0, 23.5 + b, 8.5, 6.6, 3.8, 'T'); m.limb(9, 0, 22 + b, 16, 0, 27 + b, 3.2, 2.6, '#557a72', 'n'); m.el(19, 0, 27 + b, 5.6, 3.8, 3.2, '#6b948a', 'n'); m.cyl(21, 0, 26 + b, 28 + s * .4, 0, 24 + b, 2, .4, P.bone); eyes(m, 20, 29.4 + b, 2.8, 1.3, P.bile); m.limb(-11, 0, 20 + b, -20, 0, 25 + b, 2.2, .6, '#557a72'); rider(m, { legs: P.bark, body: P.bark, btx: 'n', body2: P.moss, head: P.pale }, 27 + b, -3); cap(m, -1.5, 0, 43 + b, 6.6); eyes(m, 2.6, 40 + b, 1.6, .8, P.dark); m.limb(-12 + s, 9, 33 + b, 27 + s, 9, 27 + b, .9, 1, P.bark2); m.cyl(25 + s, 9, 27.3 + b, 34 + s, 9, 26 + b, 2.2, .1, P.bone); m.limb(-1, 5, 35 + b, 3, 9, 31 + b, 1.8, 1.6, P.bark); };
M.bilecap = (m, p) => { const k = p.a < 0 ? 1 : p.a < .5 ? 1 + p.a * .5 : 1.25 - (p.a - .5) * .5; for (let i = 0; i < 6; i++) { const a = i * 1.047 + .5, q = i & 1 ? 1 : -1; m.limb(Math.cos(a) * 7, Math.sin(a) * 7, 7, Math.cos(a) * 14 + q * p.w * 3, Math.sin(a) * 13, 6 + Math.max(0, q * p.w) * 3, 2.7, 2.2, P.bark2, 'n'); m.limb(Math.cos(a) * 14 + q * p.w * 3, Math.sin(a) * 13, 6, Math.cos(a) * 17 + q * p.w * 3, Math.sin(a) * 16, 1, 2.2, .9, P.bark2, 'n'); } m.post(0, 0, 5, 11, 8.6, 7, P.pale, 'n'); m.el(0, 0, 18, 14 * (2 - k), 14 * (2 - k), 9, 'T', 'c'); m.post(1.5, 0, 22, 7 * k, 5.4, 6.8, P.pale); m.post(1.5, 0, 22 + 6.8 * k, .8, 5.6, 5.4, P.bile, 'g'); eyes(m, 7.8, 12, 3.2, 1.6, P.bile); for (const [x, y, z] of [[-10, 5, 22], [-8, -8, 21], [6, 10, 21]]) m.el(x, y, z, 2.4, 2.4, 2.4, P.bile, 'g'); };
M.seer = (m, p) => { const { R, hx, hz } = biped(m, p, { ...GLO, s: 1, lean: 1.5, body: '#5a3d52', body2: '#5a3d52', sleeve: '#5a3d52', legs: P.bark2 }); m.cyl(0, 0, 1.5, 1, 0, 14, 8, 4.8, '#5a3d52', 'n'); for (let i = 0; i < 6; i++) { const a = i * 1.05; m.cyl(Math.cos(a) * 6.6, Math.sin(a) * 6.6, 5, Math.cos(a) * 8.6, Math.sin(a) * 8.6, .5, 1.8, .2, 'T'); } m.el(hx + .5, 0, hz - .5, 4, 3.8, 4.4, P.bone); eyes(m, hx + 4, hz, 1.6, 1.1, P.dark); cap(m, hx - 1, 0, hz + 3.4, 10.4, 'T', .42); m.cyl(hx - 1, 0, hz + 7, hx - 3, 0, hz + 13, 4, .3, 'T', 'c'); for (const y of [7, -7]) m.cyl(hx, y, hz + 2.6, hx, y, hz - 3, .4, .7, P.bile, 'g'); const g = p.a >= 0 ? 1 + Math.sin(p.a * 3.14) * .7 : 1; m.limb(R.x + 1, R.y + 1, 1, R.x + 1, R.y + 2, 27, 1.1, 1.3, P.bark2, 'n'); m.limb(R.x + 1, R.y + 2, 27, R.x + 4, R.y + 5, 33, 1.2, .5, P.bark2); m.limb(R.x + 1, R.y + 2, 27, R.x + 3, R.y - 2, 33, 1.2, .5, P.bark2); m.el(R.x + 3, R.y + 1.5, 32, 2.6 * g, 2.6 * g, 2.6 * g, '#e36bd0', 'g'); };
M.moth = (m, p) => { const f = Math.sin(p.t * 6.28) * .55; for (const y of [1, -1]) { const c = Math.cos(f), s = Math.sin(f); const wing = (x, d, rx, ry, col, z = 0) => { m.el(x, y * d * c, 15 + z + d * s, rx, ry, 1.5, col, 'n'); m.el(x + 1, y * (d + ry * .52) * c, 15.2 + z + (d + ry * .52) * s, rx * .8, ry * .5, 1.5, col, 'n'); }; wing(6, 13, 10.5, 13, 'T'); wing(-9, 10, 8.5, 10.5, 'D', -.8); m.el(-9, y * 12 * c, 14.9 + 12 * s, 3.6, 3.6, 1.2, P.pale); m.el(6, y * 17 * c, 16 + 17 * s, 4.6, 4.2, 1.1, P.bone); m.el(6, y * 17 * c, 16.6 + 17 * s, 2.3, 2.1, 1.1, P.dark); m.limb(15, y * 2, 17, 23, y * 7, 21, .8, .5, P.pale); } m.el(8, 0, 14, 6.4, 5, 5.2, P.pale, 'n'); m.cyl(4, 0, 14, -16, 0, 11, 4.8, 1.6, P.flesh, 'l'); m.el(14, 0, 14, 3.8, 3.6, 3.6, P.flesh, 'n'); eyes(m, 16.4, 15, 2.6, 1.6, P.bile); };
M.elder = (m, p) => { const w = p.w * 5, st = swing(p.a), b = Math.abs(p.w) * 1.4; for (const [y, q] of [[8, 1], [-8, -1]]) { m.limb(0, y * .8, 17 + b, q * w, y * 1.1, 4, 5, 4.6, P.bark2, 'n'); for (const t of [-.7, 0, .7]) m.limb(q * w, y * 1.1, 3, q * w + Math.cos(t) * 8, y * 1.1 + Math.sin(t) * 7, 1, 2.6, 1, P.bark2, 'n'); } m.cyl(0, 0, 13 + b, 1, 0, 37 + b, 11.5, 10, P.bark, 'n'); m.cyl(1, 0, 37 + b, 1, 0, 37.6 + b, 9.4, 9, '#c79a63'); for (const [a, h, r] of [[2.4, 12, 3], [3.9, 10, 3], [.4, 7, 2.4], [5.4, 8, 2.6]]) { const x = 1 + Math.cos(a) * 9, y = Math.sin(a) * 9; m.limb(x, y, 35 + b, x + Math.cos(a) * 4, y + Math.sin(a) * 4, 35 + h + b, r, 1.2, P.bark, 'n'); m.el(x + Math.cos(a) * 4, y + Math.sin(a) * 4, 36 + h + b, 5, 5, 3.6, P.moss, 'n'); } eyes(m, 10.4, 30 + b, 3.6, 2, P.bile); m.box(10.6, 0, 23.5 + b, 1.2, 4.6, 1.2, P.dark); m.cyl(0, 0, 15 + b, 0, 0, 20 + b, 12.4, 12, 'T'); cap(m, -8, 8, 30 + b, 6); cap(m, -9, -6, 25 + b, 7); for (const [y, s] of [[1, st], [-1, st * .4]]) { const a = -.8 + (s < 0 ? -s * 2.2 : 0), ex = Math.cos(a) * 12, ez = Math.sin(a) * 12; m.limb(1, 11 * y, 31 + b, ex, 17 * y, 30 + b + ez, 4, 3.6, P.bark, 'n'); m.limb(ex, 17 * y, 30 + b + ez, ex + Math.cos(a + .6) * 11, 17 * y, 30 + b + ez + Math.sin(a + .6) * 11, 4, 5.8, P.bark2, 'n'); } };
M.thrall = (m, p) => { const { hx, hz } = biped(m, p, { ...GLO, s: .82, body: '#7f8f4a', sleeve: '#7f8f4a', legs: '#5d6b36', hand: P.bone }); m.el(hx, 0, hz, 4, 4, 4, P.bone); eyes(m, hx + 3.4, hz, 1.7, 1.2, P.bile); cap(m, hx - .5, 0, hz + 3.4, 6, 'D'); };

// ---- Buildings. Local frame equals screen: x right, y toward the viewer, z up.
const BM = { wick: {}, gloam: {}, any: {} };
const banner = (m, x, y, z, h = 14) => { m.post(x, y, z, h, .8, .7, P.leather); m.box(x + 4.4, y, z + h - 3.6, 4, .4, 3, 'T'); m.el(x, y, z + h, 1.2, 1.2, 1.2, P.brass, 'm'); };
const lampPost = (m, x, y, z, r = 3) => { m.post(x, y, z, 1.4, r * 1.1, r, P.brass, 'm'); m.el(x, y, z + r + 1.4, r, r, r * 1.2, P.lamp, 'g'); m.post(x, y, z + r * 2.1 + 1, r * .9, r * 1.2, .3, P.brass, 'm'); };
const win = (m, x, y, z, w = 2.4, h = 3.4) => { m.box(x, y, z, w, .8, h, P.lamp, 'g'); m.box(x, y + .5, z, .4, .6, h, P.dark); };
const SLATE = '#5d6f75';
const roof = (m, x, y, z, hx, hy, h, ay) => { m.gable(x, y, z, hx, hy, h, SLATE, 's', ay); m.gable(x, y, z + h * .56, ay ? hx * .44 + .9 : hx + .8, ay ? hy + .8 : hy * .44 + .9, h * .44 + 1, 'T', 's', ay); };
const STONE = '#9a8f86', STONE2 = '#7d7470', PLASTER = '#d9cba6', TILE1 = 'T';
{
  const W = BM.wick;
  W.hall = (m, t) => { m.box(0, 2, 5, 58, 54, 5, STONE, 'b'); m.box(0, 0, 22, 42, 36, 16, PLASTER, 'n'); for (const x of [-42, 42]) for (const y of [-34, 36]) { m.post(x, y, 0, t > 1 ? 42 : 34, 10, 9, STONE, 'b'); m.post(x, y, t > 1 ? 42 : 34, 12, 11.5, .6, 'T', 's'); if (t > 2) lampPost(m, x, y, 53, 2.6); } roof(m, 0, 0, 36, 46, 41, 22); m.box(0, 37, 12, 9, 3, 12, P.leather, 'p'); m.post(0, 38, 24, .1, 9, 9, STONE2); m.box(0, 39, 25, 11, 2.4, 2, P.brass, 'm'); win(m, -24, 36.5, 22, 4, 5); win(m, 24, 36.5, 22, 4, 5); const H = [58, 74, 92][t - 1]; m.post(0, -4, 34, H - 34, 14, 11, PLASTER, 'b'); m.post(0, -4, H, 3, 14.5, 14.5, P.brass, 'm'); m.post(0, -4, H + 3, 13, 8.6, 8.6, P.lamp, 'g'); for (let i = 0; i < 6; i++) { const a = i * 1.047 + .5; m.post(Math.cos(a) * 11, -4 + Math.sin(a) * 11, H + 3, 13, 1.1, 1.1, P.brass, 'm'); } m.post(0, -4, H + 16, 14, 14.5, .8, 'T', 's'); m.el(0, -4, H + 31, 2.4, 2.4, 2.4, P.brass, 'm'); if (t > 1) { m.box(0, 44, 5, 24, 10, 6, STONE2, 'b'); m.post(-22, 50, 0, 18, 4, 3.4, STONE, 'b'); m.post(22, 50, 0, 18, 4, 3.4, STONE, 'b'); lampPost(m, -22, 50, 18); lampPost(m, 22, 50, 18); } if (t > 2) for (const x of [-30, 30]) { m.post(x, -2, 40, 30, 6, 5, PLASTER, 'b'); m.post(x, -2, 70, 13, 8, .5, P.brass, 'm'); } };
  W.farm = m => { m.post(-8, -6, 0, 24, 15, 14, PLASTER, 'p'); m.post(-8, -6, 24, 1.6, 16, 16, P.brass, 'm'); m.post(-8, -6, 25.5, 15, 17, 1, 'T', 's'); m.box(-8, 9, 7, 4, 1.4, 7, P.leather, 'p'); m.box(15, 10, 6, 11, 12, 6, P.leather, 'p'); m.gable(15, 10, 12, 13, 14, 8, 'T', 's'); for (const [x, y] of [[-20, 20], [-11, 23], [-3, 21]]) { m.el(x, y, 4.4, 4.4, 4.4, 5, '#d8bd72', 'n'); } m.el(9, 24, 3, 3.4, 3.4, 3, '#d9762e', 'n'); };
  W.barracks = m => { m.box(-14, -8, 14, 30, 26, 14, PLASTER, 'n'); m.box(-14, -8, 4, 31, 27, 4, STONE, 'b'); for (const x of [-42, -24, -4, 14]) m.box(x, 18.5, 17, 1.4, 1, 12, P.leather); roof(m, -14, -8, 28, 34, 31, 19); m.box(-14, 19, 9, 7, 1.6, 9, P.leather, 'p'); win(m, -33, 18.6, 18); win(m, 5, 18.6, 18); m.post(31, -20, 0, 44, 12, 11, STONE, 'b'); m.post(31, -20, 44, 3, 13.4, 13.4, STONE2, 'b'); for (let i = 0; i < 6; i++) { const a = i * 1.047; m.box(31 + Math.cos(a) * 11.5, -20 + Math.sin(a) * 11.5, 49, 2.6, 2.6, 2.6, STONE2); } banner(m, 31, -20, 46, 20); m.box(22, 26, 1, 24, 18, 1, '#a88c62', 'n'); for (const x of [10, 24, 38]) { m.post(x, 24, 0, 13, 1.4, 1.2, P.leather); m.el(x, 24, 12, 3.4, 3.4, 5, '#d8bd72', 'n'); } m.box(24, 40, 8, 16, .8, .8, P.leather); for (const x of [12, 20, 28, 36]) m.cyl(x, 41, 0, x, 39.4, 17, .6, .5, P.steel, 'm'); };
  W.mill = m => { m.box(-10, -10, 13, 28, 24, 13, P.leather, 'l'); m.box(-10, -10, 3, 30, 26, 3, STONE, 'b'); roof(m, -10, -10, 26, 33, 29, 18, true); m.box(-10, 15, 9, 9, 1, 9, P.dark); m.cyl(24, -8, 21, 30, -8, 21, 19, 19, P.bras2, 'm'); m.cyl(30, -8, 21, 31, -8, 21, 12, 12, P.leather); for (let i = 0; i < 12; i++) { const a = i * .5236; m.box(27, -8 + Math.cos(a) * 20, 21 + Math.sin(a) * 20, 2.6, 1.6, 1.6, P.brass, 'm'); } m.box(8, 34, 5, 32, 7, 1.4, P.leather, 'p'); m.cyl(10, 34, 8, 13, 34, 8, 9.5, 9.5, P.steel, 'm'); m.cyl(-18, 34, 9, 7, 34, 9, 3.6, 3.6, '#a87a4a', 'n'); for (const [x, z] of [[-36, 4], [-28, 4], [-32, 10.6]]) m.cyl(x, 24, z, x, 44, z, 4, 4, '#a87a4a', 'n'); };
  W.smithy = m => { m.box(4, -6, 15, 34, 28, 15, STONE, 'b'); m.pyr(4, -6, 30, 38, 32, 17, SLATE, 's'); m.pyr(4, -6, 39, 19, 16.4, 9, 'T', 's'); m.post(-28, -18, 0, 60, 11, 7.5, '#8b5a48', 'b'); m.post(-28, -18, 60, 3, 9, 9, P.iron, 'm'); m.el(-28, -18, 62.5, 6, 6, 2, '#ff8a35', 'g'); m.box(6, 22.5, 10, 11, 1, 10, P.iron); m.box(6, 23.3, 8, 8, 1, 7, '#ff9b3d', 'g'); m.box(32, 34, 3, 6, 5, 3, P.leather); m.box(32, 34, 9, 7, 3.4, 2, P.iron, 'm'); m.box(32, 34, 6.5, 3, 2.4, 1.6, P.iron, 'm'); m.post(-26, 32, 0, 9, 8, 8.6, P.leather, 'p'); m.post(-26, 32, 8.8, .4, 7.4, 7.4, P.aether, 'g'); m.post(26, -8, 40, 12, 3, 3, P.brass, 'm'); };
  W.tower = m => { m.post(0, 0, 0, 7, 17, 15, STONE2, 'b'); m.post(0, 0, 6, 40, 12.5, 10.5, STONE, 'b'); m.post(0, 0, 45, 5, 11, 15.5, P.leather, 'p'); m.post(0, 0, 50, 3, 16, 16, 'T'); for (let i = 0; i < 5; i++) { const a = i * 1.2566 + .3; m.post(Math.cos(a) * 12, Math.sin(a) * 12, 53, 13, 1.2, 1.2, P.leather); } m.post(0, 0, 53, 2, 5, 5, P.brass, 'm'); m.cyl(-7, 2, 58, 13, 7, 58, 1.6, 1.3, P.leather); m.limb(9, 6, 58, 1, 15, 58, 1.1, .9, P.steel, 'm'); m.limb(9, 6, 58, 13, -4, 58, 1.1, .9, P.steel, 'm'); m.post(0, 0, 66, 15, 17.5, .8, 'T', 's'); win(m, 0, 12, 26, 1.6, 4); };
  W.siphon = m => { m.post(0, 2, 0, 6, 36, 34, STONE, 'b'); m.post(0, 2, 6, 2, 20, 20, P.aether, 'g'); for (const [x, y] of [[-26, -18], [26, -18], [-26, 24], [26, 24]]) m.limb(x, y, 4, x * .2, y * .2, 52, 3, 2.2, P.bras2, 'm'); m.post(0, 0, 14, 26, 13, 13, P.brass, 'm'); m.post(0, 0, 20, 4, 14, 14, 'T'); m.post(0, 0, 33, 4, 14, 14, 'T'); m.el(0, 0, 40, 13, 13, 8, P.brass, 'm'); m.post(0, 0, 48, 14, 3, 3, P.iron, 'm'); m.el(0, 0, 64, 5.4, 5.4, 5.4, P.aether, 'g'); m.limb(13, 6, 18, 31, 14, 18, 3.4, 3.4, P.bras2, 'm'); m.limb(31, 14, 18, 31, 14, 4, 3.4, 3.4, P.bras2, 'm'); m.cyl(-10, 13, 26, -10, 15.4, 26, 5, 5, P.cream); };
  W.stable = m => { m.box(-6, -16, 11, 38, 20, 11, P.leather, 'p'); roof(m, -6, -16, 22, 42, 25, 17); for (const x of [-32, -6, 20]) { m.box(x, 4.6, 8, 8, 1, 8, P.dark); m.box(x, 5.4, 4.5, 8, .8, 4.5, PLASTER, 'p'); } for (let i = 0; i < 8; i++) { m.post(-42 + i * 12, 42, 0, 10, 1.4, 1.4, P.leather); } m.box(0, 42, 7, 43, .8, 1, P.leather); m.box(0, 42, 3.4, 43, .8, 1, P.leather); for (const y of [12, 22, 32]) { m.post(-43, y, 0, 10, 1.4, 1.4, P.leather); m.post(42, y, 0, 10, 1.4, 1.4, P.leather); } m.box(-12, 28, 3, 12, 4, 3, STONE2, 'b'); m.box(-12, 28, 6, 10, 2.6, .5, '#5fa0b8', 'g'); m.el(24, 24, 5, 8, 7, 6, '#d8bd72', 'n'); banner(m, 34, -20, 24, 24); };
  W.sanctum = m => { m.post(0, 0, 0, 6, 42, 40, STONE, 'b'); m.post(0, -4, 6, 24, 27, 26, PLASTER, 'n'); for (let i = 0; i < 8; i++) { const a = i * .785 + .39; m.post(Math.cos(a) * 33, -4 + Math.sin(a) * 33, 6, 24, 2.8, 2.4, P.cream); } m.post(0, -4, 30, 4, 37, 36, STONE, 'b'); m.el(0, -4, 34, 32, 32, 22, 'T', 's'); m.post(0, -4, 54, 5, 8, 8, P.brass, 'm'); m.cyl(-3, -2, 70, 3, 2, 70, 12.5, 12.5, P.brass, 'm'); m.cyl(-4, -2.6, 70, 4, 2.6, 70, 10.4, 10.4, P.lamp, 'g'); m.box(0, 23.5, 15, 7, 1.6, 9, P.leather, 'p'); win(m, -15, 21, 19, 2.4, 6); win(m, 15, 21, 19, 2.4, 6); };
  W.aviary = m => { m.box(-10, -4, 12, 26, 24, 12, STONE, 'b'); m.box(-10, -4, 32, 23, 21, 10, P.leather, 'p'); roof(m, -10, -4, 42, 28, 26, 16, true); m.box(-10, 17.5, 32, 10, 1, 8, P.dark); m.box(-10, 28, 24, 14, 12, 1.4, P.leather, 'p'); for (const x of [-22, 2]) m.post(x, 38, 0, 24, 1.6, 1.4, P.leather); m.post(32, 4, 0, 62, 2.4, 1.6, P.leather); m.hull(32, 4, 66, 26, [[0, .5, .86, 1], [0, -.5, -.86, 1], [.7, 0, .7, 11], [-.7, 0, .7, 11], [.8, .3, -.5, 14], [-.8, .3, -.5, 14]], 'T'); m.limb(32, 6, 54, 38, 14, 40, .7, .5, P.cream); m.el(38, 14, 40, 2.4, 1.2, 1.6, P.brass, 'm'); m.limb(38, 14, 40, 33, 20, 28, .7, .5, P.cream); win(m, -28, 20.4, 13); win(m, 8, 20.4, 13); };

  const G = BM.gloam; const roots = (m, r, n, z = 6, w = 4, off = 0) => { for (let i = 0; i < n; i++) { const a = i * 6.283 / n + off; m.limb(Math.cos(a) * r * .55, Math.sin(a) * r * .55, z, Math.cos(a) * r, Math.sin(a) * r * .95, 1, w, w * .35, P.bark2, 'n'); } };
  const shroom = (m, x, y, z, h, r, c = 'T', q = .55) => { m.post(x, y, z, h, r * .34, r * .28, P.pale, 'n'); cap(m, x, y, z + h, r, c, q); }; const glowEye = (m, x, y, z, r = 3) => { m.el(x, y, z, r, 1.4, r * 1.2, P.bile, 'g'); };
  G.hall = (m, t) => { roots(m, 60, 9, 12, 8, .2); m.post(0, 0, 0, 34, 42, 27, P.bark, 'n'); m.post(0, 0, 34, [18, 34, 50][t - 1], 27, 19, P.bark, 'n'); m.el(0, 40, 12, 11, 6, 15, '#1f1518'); for (const x of [-12, 12]) m.limb(x, 41, 0, x * .5, 39, 27, 4, 3, P.bark2, 'n'); glowEye(m, -17, 29, 30, 3.6); glowEye(m, 17, 29, 30, 3.6); const H = 34 + [18, 34, 50][t - 1]; cap(m, 0, 0, H + 2, 46, 'T', .34); shroom(m, -42, 26, 0, 20, 14); shroom(m, 42, 30, 0, 14, 12); shroom(m, 44, -14, 0, 26, 15, 'D'); if (t > 1) { cap(m, -27, 12, 40, 19, 'D', .4); cap(m, 27, 6, 48, 20, 'T', .4); for (let i = 0; i < 7; i++) { const x = -33 + i * 11; m.cyl(x, 22, H + 2, x, 22, H - 9 - (i % 3) * 4, .7, 1.3, P.bile, 'g'); } } if (t > 2) { m.post(0, 0, H + 20, 22, 7, 5, P.pale, 'n'); cap(m, 0, 0, H + 44, 23, 'D', .6); for (const [x, y] of [[-16, 6], [16, 8], [0, 14]]) m.el(x, y, H + 24, 3.4, 3.4, 3.4, P.bile, 'g'); } };
  G.farm = m => { m.box(0, 0, 1.6, 28, 28, 1.6, '#4d3626', 'n'); for (const y of [-18, 0, 18]) m.limb(-25, y + 6, 2, 25, y + 6, 2, 2.6, 2.6, '#5d4330', 'n'); shroom(m, -14, -14, 2, 20, 14); shroom(m, 14, -10, 2, 13, 11, 'D'); shroom(m, -4, 10, 2, 10, 10); shroom(m, 17, 16, 2, 8, 8); shroom(m, -20, 17, 2, 7, 7, 'D'); };
  G.barracks = m => { roots(m, 46, 8, 8, 6); m.el(-4, -6, 4, 38, 32, 33, P.bark, 'n'); m.el(-4, 22, 8, 13, 8, 15, '#1f1518'); for (let i = 0; i < 9; i++) { const a = i * .698; m.cyl(-4 + Math.cos(a) * 27, -6 + Math.sin(a) * 23, 22, -4 + Math.cos(a) * 44, -6 + Math.sin(a) * 37, 48 - Math.sin(a) * 5, 4.4, .2, i & 1 ? P.bone : 'T', 'n'); } cap(m, -4, -8, 38, 20, 'T', .5); for (const x of [-15, 7]) m.cyl(x, 26, 18, x * .8, 31, 5, 2.6, .2, P.bone); shroom(m, 36, 30, 0, 12, 10); m.post(-38, 34, 0, 20, 1.6, 1.2, P.bark2); m.el(-38, 34, 22, 4.4, 4, 4.6, P.bone); eyes(m, -38, 22, 0, .1, P.dark); };
  G.mill = m => { roots(m, 42, 7, 6, 5, .4); m.cyl(-8, -30, 15, -8, 10, 19, 22, 25, P.bark, 'n'); m.el(-8, -28, 15, 22, 14, 22, P.bark, 'n'); m.cyl(-8, 9, 19, -8, 11, 19, 21, 21, '#2a1719'); for (let i = 0; i < 10; i++) { const a = i * .628; m.cyl(-8 + Math.cos(a) * 21, 11, 19 + Math.sin(a) * 21, -8 + Math.cos(a) * 10, 18, 19 + Math.sin(a) * 10, 3, .2, P.bone); } glowEye(m, -22, 9, 43, 3.4); glowEye(m, 6, 9, 43, 3.4); cap(m, -8, -18, 40, 22, 'T', .45); for (const [x, z] of [[26, 4], [35, 4], [30.5, 11]]) m.cyl(x, -4, z, x, 30, z, 4.2, 4.2, '#a87a4a', 'n'); shroom(m, 34, -26, 0, 24, 12, 'D'); shroom(m, -36, 34, 0, 9, 8); };
  G.smithy = m => { roots(m, 44, 8, 7, 5); m.post(0, -4, 0, 30, 32, 20, '#7a5442', 'n'); m.post(0, -4, 30, 16, 20, 11, '#7a5442', 'n'); m.el(0, -4, 46, 9.5, 9.5, 5, '#ffae42', 'g'); m.el(0, 24, 10, 11, 5, 11, '#ff9b3d', 'g'); m.limb(-13, 25, 0, -8, 24, 22, 3.6, 3, P.bark2, 'n'); m.limb(13, 25, 0, 8, 24, 22, 3.6, 3, P.bark2, 'n'); for (const [x, y, z, r] of [[-22, 14, 14, 5], [20, 12, 20, 5], [-12, 14, 28, 4]]) m.el(x, y, z, r, r, r * 1.2, '#f2a03a', 'g'); cap(m, -25, -14, 32, 14, 'T', .5); cap(m, 25, -10, 26, 15, 'T', .5); m.post(34, 32, 0, 7, 6, 7, P.bark2, 'n'); m.box(34, 32, 9, 8, 4, 2, P.bone, 'n'); };
  G.tower = m => { roots(m, 26, 6, 6, 4); m.limb(0, 0, 0, 4, -2, 26, 11, 8, P.bark, 'n'); m.limb(4, -2, 26, -1, 0, 50, 8, 7, P.bark, 'n'); cap(m, 5, 4, 24, 13, 'D', .35); cap(m, -1, 0, 50, 17, 'T', .45); m.el(-1, 1, 62, 9, 9, 10, P.moss, 'n'); m.cyl(-1, 6, 64, 1, 17, 66, 5.4, 4, P.moss, 'n'); m.cyl(1, 16.8, 66, 1, 17.4, 66, 3, 3, P.bile, 'g'); m.el(-6, 7, 68, 2, 2, 2, P.bile, 'g'); m.el(5, 7, 68, 2, 2, 2, P.bile, 'g'); };
  G.siphon = m => { roots(m, 46, 10, 6, 5); m.post(0, 0, 0, 12, 34, 27, P.bark, 'n'); m.post(0, 0, 11, 2, 22, 22, P.aether, 'g'); for (let i = 0; i < 7; i++) { const a = i * .897 + .4; m.limb(Math.cos(a) * 28, Math.sin(a) * 26, 8, Math.cos(a) * 24, Math.sin(a) * 22, 38, 4, 2.6, P.bark2, 'n'); m.limb(Math.cos(a) * 24, Math.sin(a) * 22, 38, Math.cos(a) * 6, Math.sin(a) * 6, 52, 2.6, 1.6, P.bark2, 'n'); } m.el(0, 0, 32, 13, 13, 15, P.aether, 'g'); for (const x of [-9, 0, 9]) m.limb(x, 12, 20, x * .8, 11, 44, 1.6, 1.4, 'T'); cap(m, 0, 0, 54, 18, 'T', .5); };
  G.stable = m => { for (let i = 0; i < 14; i++) { const a = i * .449; m.el(Math.cos(a) * 38, 6 + Math.sin(a) * 34, 3, 8, 7, 5 + (i % 3), P.bark2, 'n'); } m.post(0, 6, 0, 2.4, 34, 34, '#3f8a80', 'g'); for (const [x, y] of [[-14, 14], [10, 4], [16, 22]]) { m.post(x, y, 2.4, .6, 6, 6, '#7fae4a'); } m.limb(-34, -24, 0, -22, -20, 44, 6, 4, P.bark, 'n'); m.limb(34, -24, 0, 22, -20, 44, 6, 4, P.bark, 'n'); m.limb(-22, -20, 44, 22, -20, 44, 4, 4, P.bark, 'n'); cap(m, 0, -20, 48, 27, 'T', .45); cap(m, -28, -20, 38, 13, 'D', .45); for (const x of [-12, -4, 4, 12]) m.cyl(x, -18, 42, x, -17, 28 - Math.abs(x) * .3, .8, 1.4, P.bile, 'g'); m.limb(38, 30, 0, 40, 28, 22, 1.6, 1.2, P.bark2); m.el(40, 28, 24, 3.4, 3.4, 4, P.bone); };
  G.sanctum = m => { m.post(0, 0, 0, 5, 42, 38, '#5d5048', 'n'); for (let i = 0; i < 7; i++) { const a = i * .897 + .45, x = Math.cos(a) * 33, y = Math.sin(a) * 31; m.box(x, y, 17, 5, 3.4, 15, '#75675c', 'n', 0, a + 1.57); m.el(x, y + 2, 25, 1.6, 2.6, 2, '#e36bd0', 'g'); } m.limb(0, -4, 4, -5, -4, 34, 9, 6, P.bark, 'n'); m.limb(-5, -4, 34, 4, -4, 58, 6, 4, P.bark, 'n'); for (const [x, y, z] of [[-24, 0, 52], [22, -8, 60], [10, 8, 66], [-14, -10, 70]]) { m.limb(0, -4, 46, x, y, z, 3, 1.4, P.bark, 'n'); cap(m, x, y, z, 11, 'T', .5); m.cyl(x, y + 4, z - 2, x, y + 4, z - 13, .5, 1.6, '#e36bd0', 'g'); } m.post(0, 20, 5, 5, 8, 9, '#75675c', 'n'); m.post(0, 20, 10, .5, 7.4, 7.4, '#e36bd0', 'g'); };
  G.aviary = m => { roots(m, 42, 8, 6, 5); m.limb(-30, -10, 0, -20, -8, 58, 8, 5, P.bark, 'n'); m.limb(-20, -8, 58, 10, -4, 72, 5, 3.4, P.bark, 'n'); m.limb(10, -4, 72, 24, 2, 64, 3.4, 1.6, P.bark, 'n'); m.cyl(8, 0, 70, 8, 2, 58, 1.4, 4, P.pale); m.el(8, 4, 36, 19, 17, 25, P.pale, 'l'); m.el(8, 20.5, 32, 6, 3, 13, P.bile, 'g'); for (const s of [-1, 1]) m.limb(8 + s * 6, 19, 14, 8 + s * 6, 20, 48, 2, 1.6, P.flesh, 'n'); cap(m, -21, -8, 60, 21, 'T', .45); cap(m, -30, 2, 28, 13, 'D', .4); shroom(m, 34, 26, 0, 12, 10); m.el(27, 8, 60, 4, 4, 6, P.pale, 'l'); };

  BM.any.mine = m => { const q = '#8a7568'; m.el(-4, -8, 6, 42, 34, 30, q, 'n'); m.el(20, -14, 8, 24, 24, 36, '#7a665b', 'n'); m.el(-28, 4, 4, 20, 24, 20, '#9a8475', 'n'); m.el(30, 20, 2, 16, 14, 13, q, 'n'); m.el(0, 26, 8, 13, 7, 14, '#1c1416'); m.box(-13, 32, 11, 2, 2, 11, P.leather); m.box(13, 32, 11, 2, 2, 11, P.leather); m.box(0, 32, 23, 17, 2.4, 2, P.leather); for (const [x, y, z, r] of [[-22, 20, 18, 5], [-14, 8, 30, 6], [22, 8, 32, 6], [32, 26, 13, 4.5], [6, -2, 36, 5], [-34, 22, 12, 4]]) { m.pyr(x, y, z, r, r, r * 2, '#ff9d42', 'g'); m.pyr(x + r, y + 2, z - 2, r * .6, r * .6, r * 1.4, '#e0702a', 'g'); } };
  BM.any.vent = m => { for (let i = 0; i < 12; i++) { const a = i * .5236; m.el(Math.cos(a) * 34, Math.sin(a) * 32, 3, 10, 9, 7 + (i * 7 % 5), '#5e6a70', 'n'); } m.post(0, 0, 0, 2, 30, 30, P.aether, 'g'); m.post(0, 0, 0, 13, 15, 8, '#4c575e', 'n'); m.post(0, 0, 13, .6, 6, 6, '#c8fff5', 'g'); for (const [x, y] of [[-18, 12], [17, 14], [14, -16]]) m.pyr(x, y, 1, 4, 4, 17, P.aether, 'g'); };
  BM.any.site = (m, s) => { const h = s * 16 - 3; m.box(0, 0, 1.5, h, h, 1.5, '#8a6a48', 'n'); for (const x of [-h + 4, h - 4]) for (const y of [-h + 4, h - 4]) m.post(x, y, 0, 24, 1.8, 1.5, P.leather); m.box(0, h - 4, 21, h - 2, 1, 1, P.leather); m.box(-h + 4, 0, 21, 1, h - 2, 1, P.leather); m.box(h * .3, 0, 5, h * .3, h * .25, 3, '#a87a4a', 'p'); m.el(-h * .4, h * .2, 4, h * .22, h * .2, 5, '#a89a88', 'n'); };
  BM.any.sprout = (m, s) => { const h = s * 16 - 3; m.el(0, 0, 0, h, h, 6, '#4d3626', 'n'); roots(m, h, 7, 8, 4); for (const [x, y, r] of [[-.4, -.2, .26], [.35, -.3, .2], [.1, .3, .3], [-.35, .4, .16]]) m.el(x * h, y * h, 8, r * h, r * h, r * h * 1.2, 'T', 'c'); };
}
// ---- Scenery: three themes
const THEMES = {
  heath: { name: 'Lowmarsh', grass: ['#6c8a3c', '#53722f'], dirt: ['#94754b', '#7a5d3a'], water: ['#2f7f86', '#1c5a68'], shore: '#c2a56c', rock: ['#8b8278', '#6d655e'], leaf: ['#4f7a34', '#3d6530', '#6d8f3a'], trunk: '#5b4130' },
  rust: { name: 'Rustwood', grass: ['#a8863f', '#86692f'], dirt: ['#85603f', '#6b4a31'], water: ['#3b6f7d', '#25505f'], shore: '#c79f63', rock: ['#8a7468', '#6b584f'], leaf: ['#c4622b', '#b0432a', '#d99634'], trunk: '#4d372c' },
  frost: { name: 'Frostfen', grass: ['#d3dcdc', '#b3c4c9'], dirt: ['#9c958c', '#81796f'], water: ['#4f93ab', '#2f6c88'], shore: '#dfe9ea', rock: ['#7f8b95', '#626d78'], leaf: ['#4d7a72', '#3c665f', '#d8e4e4'], trunk: '#54453c' },
};
const SCN = {
  tree: (m, t, v) => { const T = THEMES[t], L = T.leaf, r = i => R3.hash3(v, i, 3); if (t === 'frost' || (t === 'heath' && v % 3 === 2)) { m.post(0, 0, 0, 12, 2.6, 2, T.trunk); const h = 40 + r(1) * 10; for (let i = 0; i < 4; i++) { m.cyl(r(i) * 2 - 1, r(i + 5) * 2 - 1, 7 + i * h * .19, 0, 0, 20 + i * h * .23, 13.5 - i * 2.8, .6, L[i & 1], 'n'); if (t === 'frost') m.cyl(-1, 0, 11.5 + i * h * .195, 0, 0, 20.6 + i * h * .23, 8 - i * 1.7, .4, L[2]); } } else { const h = 14 + r(2) * 7; m.limb(0, 0, 0, r(1) * 4 - 2, 0, h, 3, 2.2, T.trunk, 'n'); for (let i = 0; i < 7; i++) { const a = i * 1.05 + r(9) * 6, d = i === 6 ? 0 : 7.5; m.el(Math.cos(a) * d, Math.sin(a) * d * .8, h + 6 + (i === 6 ? 8 : r(i) * 5), 8.5 + r(i + 3) * 2.5, 8 + r(i + 4) * 2, 7.4, L[(i + v) % (t === 'rust' ? 3 : 2)], 'n'); } } },
  rock: (m, t, v) => { const c = THEMES[t].rock, r = i => R3.hash3(v, i, 11); for (let i = 0; i < 5; i++) { const s = 8 + r(i) * 7; m.box((r(i + 5) - .5) * 18, (r(i + 9) - .5) * 16, s * .5, s * .9, s * .75, s * (.6 + r(i + 20) * .7), c[i & 1], 'n', (r(i + 12) - .5) * .7, r(i + 15) * 3); } if (t === 'frost') m.el(0, -2, 13, 8, 7, 4, '#e6eff0'); },
  stump: (m, t) => { m.post(0, 0, 0, 5, 4, 3.2, THEMES[t].trunk, 'n'); m.post(0, 0, 5, .4, 2.8, 2.8, '#c79a63'); },
};
