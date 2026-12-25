// Fire: looping flame animations made from flowing noise, plus smoke, embers, soot and light.
// Purely visual. It never reads or changes the simulation.
const Fire = (() => {
  const FW = 64, FH = 96, FN = 32, KINDS = 3, FPS = 22;
  const rnd = Math.random, lerp = (a, b, t) => a + (b - a) * t, sat = v => v < 0 ? 0 : v > 1 ? 1 : v, smooth = (a, b, v) => { v = sat((v - a) / (b - a)); return v * v * (3 - 2 * v); };
  const h2 = (a, b) => R3.hash3(a | 0, b | 0, 7);
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

  const bmp = c => R3.bitmap(c.getContext('2d').getImageData(0, 0, c.width, c.height)); // bitmaps stay on the GPU; canvases can be re-uploaded every frame

  // ---------- flame sheets. The noise tiles vertically, so scrolling it a whole number of tiles per loop repeats seamlessly
  const PX = 16, PY = 16, lat = Array.from({ length: PX * PY }, (_, i) => R3.hash3(i, 11, 3));
  function tile(x, y) { const X = Math.floor(x), Y = Math.floor(y); let a = x - X, b = y - Y; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); const i = X & 15, j = (X + 1) & 15, k = (Y & 15) * PX, l = ((Y + 1) & 15) * PX; return (lat[k + i] * (1 - a) + lat[k + j] * a) * (1 - b) + (lat[l + i] * (1 - a) + lat[l + j] * a) * b; }
  // temperature -> colour: smoky red edge, orange body, yellow, pale core
  const RAMP = [[0, 120, 22, 8, 0], [.1, 176, 34, 10, .62], [.26, 232, 76, 16, .92], [.48, 255, 138, 30, .97], [.72, 255, 204, 84, 1], [1, 255, 246, 200, 1]];
  const LUT = new Uint8ClampedArray(257 * 4); for (let i = 0; i <= 256; i++) { const t = i / 256; let k = 0; while (k < RAMP.length - 2 && t > RAMP[k + 1][0]) k++; const a = RAMP[k], b = RAMP[k + 1], f = (t - a[0]) / (b[0] - a[0]); for (let q = 0; q < 4; q++) LUT[i * 4 + q] = lerp(a[q + 1], b[q + 1], f) * (q === 3 ? 255 : 1); }
  const SHAPE = [{ w: .74, top: 1, warp: .5, fx: 2.3, fy: 3.6 }, { w: .98, top: .8, warp: .4, fx: 3.4, fy: 3.6 }, { w: .5, top: 1, warp: .6, fx: 2, fy: 3.2 }]; // tongue, broad bed, thin lick
  const sheets = [];
  function sheet(k) {
    if (sheets[k]) return sheets[k]; const S = SHAPE[k], c = canvas(FW * FN, FH), x = c.getContext('2d'), im = x.createImageData(FW, FH), d = im.data;
    for (let f = 0; f < FN; f++) { const t = f / FN;
      for (let py = 0; py < FH; py++) { const v = 1 - (py + .5) / FH, vy = v * S.fy, sway = (tile(k * 5 + .5, vy * .55 - t * PY) - .5) * S.warp * 2.4 * v;
        for (let px = 0; px < FW; px++) { const u = (px + .5) / FW * 2 - 1, o = (py * FW + px) * 4;
          let n = tile(u * S.fx + 7 + k * 3, vy - t * PY) * .55 + tile(u * S.fx * 2.1 + 2, vy * 2 - t * PY * 2) * .3 + tile(u * S.fx * 4 + 5, vy * 3.4 - t * PY * 3) * .15; n = (n - .5) * 1.75 + .5;
          const q = v / S.top, wide = S.w * Math.pow(sat(1 - q), .62) * (.4 + .6 * smooth(0, .26, v)) + .001;
          let heat = 1 - Math.abs(u + sway + (n - .5) * S.warp * v) / wide; heat = q >= 1 ? 0 : Math.min(.8, heat * 1.5) - (1 - n) * (.3 + 1.25 * q) + .3 - .3 * q; heat *= smooth(1, .8, Math.abs(u));
          const i = (sat(heat) * 256 | 0) * 4; d[o] = LUT[i]; d[o + 1] = LUT[i + 1]; d[o + 2] = LUT[i + 2]; d[o + 3] = LUT[i + 3] * smooth(.01, .09 + .16 * sat(n), v); } }
      x.putImageData(im, f * FW, 0); }
    return sheets[k] = bmp(c);
  }

  // ---------- soft sprites: billowing smoke (dark, mid, pale, fire-lit) and a round light
  let smokes = null, glowC = null;
  function soft() {
    if (smokes) return; const N = 64; smokes = [[38, 33, 36], [84, 78, 78], [138, 132, 128], [196, 92, 40], [255, 206, 104], [246, 122, 34]].map((col, tone) => [0, 1, 2].map(v => { const c = canvas(N, N), x = c.getContext('2d'), im = x.createImageData(N, N); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = (i + .5) / N * 2 - 1, b = (j + .5) / N * 2 - 1, r = Math.hypot(a, b), n = R3.noise3(a * 2.4 + v * 9 + 20, b * 2.4 + 20, 3) * .65 + R3.noise3(a * 5.5 + v * 9 + 20, b * 5.5 + 20, 9) * .35, o = (j * N + i) * 4, lit = 1 + (n - .5) * .5 - (a + b) * .16; im.data[o] = col[0] * lit; im.data[o + 1] = col[1] * lit; im.data[o + 2] = col[2] * lit; im.data[o + 3] = 255 * smooth(.02, .62, (1 - r) * (.55 + n * .95)) * smooth(1, .8, r); } return R3.bitmap(im); }));
    const gc = canvas(128, 128), x = gc.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); for (const [p, a] of [[0, 1], [.2, .66], [.45, .27], [.72, .07], [1, 0]]) g.addColorStop(p, `rgba(255,${120 + 50 * a | 0},${36 + 40 * a | 0},${a})`); x.fillStyle = g; x.fillRect(0, 0, 128, 128); glowC = bmp(gc);
  }
  const prep = () => [0, 1, 2].map(k => () => sheet(k)).concat(soft);

  // ---------- where a building burns: well-spread points on its solid pixels, and matching soot
  const maps = new WeakMap();
  function surface(s, size) {
    let m = maps.get(s); if (m) return m; const w = Math.round(s.w), h = Math.round(s.h), c = canvas(w, h), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(s.c, 0, 0, w, h); const d = x.getImageData(0, 0, w, h).data, P = [], R = size * 16;
    const solid = (i, j) => i >= 0 && j >= 0 && i < w && j < h && d[(j * w + i) * 4 + 3] > 250; let top = h;
    for (let j = 2; j < h; j += 3) for (let i = 2; i < w; i += 3) if (solid(i, j) && solid(i - 4, j) && solid(i + 4, j) && solid(i, j - 4) && solid(i, j + 3)) { if (j < top) top = j; const X = i + s.x, Y = j + s.y; if (Math.abs(X) < R * .95 && Y < R * .72) P.push([X, Y]); }
    const N = [0, 0, 6, 10, 15][size] || 8, at = []; if (P.length) { let b = P.reduce((q, p) => Math.hypot(p[0], p[1] + R * .4) < Math.hypot(q[0], q[1] + R * .4) ? p : q); const far = P.map(() => 1e9); while (at.length < N) { at.push(b); let best = -1, nx = b; P.forEach((p, i) => { far[i] = Math.min(far[i], Math.hypot(p[0] - b[0], (p[1] - b[1]) * 1.15)); const sc = far[i] * (.8 + .4 * h2(p[0] + 99, p[1] + 99)); if (sc > best) { best = sc; nx = p; } }); b = nx; } } else at.push([0, 0]);
    // soot is kept inside the building's own outline
    const soot = canvas(w, h), sx = soot.getContext('2d'); soft(); at.forEach(([X, Y], i) => { for (let k = 0; k < 4; k++) { const r = 11 + 9 * h2(i, k + 40); sx.globalAlpha = .62; sx.drawImage(smokes[0][k % 3], X - s.x - r + (h2(i, k) - .5) * 14, Y - s.y - r * 1.3 + (h2(i, k + 9) - .6) * 16, r * 2, r * 2.3); } }); sx.globalAlpha = 1; sx.globalCompositeOperation = 'destination-in'; sx.drawImage(s.c, 0, 0, w, h);
    m = { at, soot: bmp(soot) }; maps.set(s, m); return m;
  }

  // ---------- moving bits
  const smoke = [], embers = [], live = new Map(); let now = 0, dt = 0, wind = 0;
  const gust = t => .55 * Math.sin(t * .37) + .3 * Math.sin(t * .93 + 2) + .15 * Math.sin(t * 2.3 + 1);
  function addSmoke(x, y, z, s, l, hot, up = 26, sp = 5) { if (smoke.length < 260) smoke.push({ x: x + (rnd() - .5) * sp, y, z, vx: (rnd() - .5) * sp, up: up * (.75 + rnd() * .5), s: s * (.75 + rnd() * .5), l: l * (.8 + rnd() * .5), t: 0, a: rnd() * 6.28, w: (rnd() - .5) * 1.1, v: rnd() * 3 | 0, hot }); }
  function addEmber(x, y, z, sp = 12, up = 46, l = 1.5) { if (embers.length < 260) { const a = rnd() * 6.28, q = rnd() * sp; embers.push({ x, y, z, vx: Math.cos(a) * q, vy: Math.sin(a) * q * .6, vz: up * (.5 + rnd() * .8), l: l * (.5 + rnd()), t: 0, s: .7 + rnd() * .8, p: rnd() * 6.28, px: x, py: y - z }); } }
  function step(d) {
    dt = d; now += d; wind = gust(now);
    for (let i = smoke.length; i--;) { const p = smoke[i]; p.t += d; if (p.t > p.l) { smoke[i] = smoke[smoke.length - 1]; smoke.pop(); continue; } const q = p.t / p.l; p.z += p.up * (1 - .45 * q) * d; p.x += (p.vx + (7 + wind * 11) * q + Math.sin(p.t * 2.1 + p.a) * 3) * d; p.a += p.w * d; }
    for (let i = embers.length; i--;) { const p = embers[i]; p.t += d; if (p.t > p.l) { embers[i] = embers[embers.length - 1]; embers.pop(); continue; } p.px = p.x; p.py = p.y - p.z; const drag = Math.exp(-1.5 * d); p.vx = p.vx * drag + (wind * 16 + Math.sin(p.t * 7 + p.p) * 34) * d; p.vy *= drag; p.vz = p.vz * Math.exp(-.7 * d) + (p.z < 1 ? 0 : 6) * d; p.x += p.vx * d; p.y += p.vy * d; p.z = Math.max(0, p.z + p.vz * d); }
    for (const [id, f] of live) if (now - f.seen > 1.5) live.delete(id);
  }
  const flick = (t, s) => .84 + .09 * Math.sin(t * 8.3 + s) + .07 * Math.sin(t * 13.7 + s * 2.1) + .05 * Math.sin(t * 23 + s * 3.3);
  function light(c, x, y, r, a, sq = 1) { soft(); if (a <= .004) return; c.globalAlpha = Math.min(1, a); c.drawImage(glowC, x - r, y - r * sq, r * 2, r * 2 * sq); }
  function tongue(c, k, x, y, h, seed, a = 1, fat = 1) { // one flame, rooted at x,y and bent by the wind
    const w = h * fat * FW / FH * (1 + .1 * h2(seed, 4)), f = (Math.floor(now * FPS * (.85 + .3 * h2(seed, 1)) + h2(seed, 2) * FN)) % FN, lean = wind * .16 + .1 * Math.sin(now * 3.1 + seed), m = h2(seed, 3) > .5 ? -1 : 1;
    c.save(); c.globalAlpha = a; c.translate(x, y); c.transform(m, 0, -lean, 1, 0, 0); c.drawImage(sheet(k), f * FW, 0, FW, FH, -w / 2, -h * .95, w, h); c.restore();
  }
  // Draws a set of burning points. Each is {x, y, h: 0..1 strength, s: seed, i}
  function burn(c, pts, scale) {
    pts.sort((a, b) => a.y - b.y);
    for (const p of pts) { const h = p.h, H = scale * 1.1 * (.35 + .65 * h) * (.82 + .4 * h2(p.s, 5)); if (h < .03) continue; const a = Math.min(1, h * 5);
      tongue(c, 1, p.x, p.y + 4, H * .9, p.s + 1, a, 1.4); if (h > .3) tongue(c, 2, p.x + (h2(p.s, 8) - .5) * H * .5, p.y, H * .8 * h, p.s + 2, a * .95); tongue(c, 0, p.x, p.y + 1.5, H, p.s, a); }
    c.globalCompositeOperation = 'lighter'; for (const p of pts) light(c, p.x, p.y - scale * .22, scale * (.55 + .45 * p.h), .19 * p.h * flick(now, p.s)); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
  }

  // ---------- a burning building. sev: 0 = just caught, 1 = about to fall, below 0 = put out
  function building(c, s, x, y, size, id, sev) {
    const S = surface(s, size), n = S.at.length, R = size * 16; let f = live.get(id);
    if (!f) { if (sev <= 0) return; const a0 = S.at[Math.floor(h2(id, 1) * n)]; // spreads outward from one starting point
      f = { ord: S.at.map((p, i) => [Math.hypot(p[0] - a0[0], p[1] - a0[1]) * (.75 + .5 * h2(id, i + 20)), i]).sort((a, b) => a[0] - b[0]).map(q => q[1]), h: new Float32Array(n), soot: sev > .15 ? sev : 0, last: sev, flare: 0, sm: 0 }; if (sev > .15) f.fresh = true; live.set(id, f); }
    f.seen = now; if (sev > f.last) f.flare = Math.min(1, f.flare + (sev - f.last) * 7); f.last = sev; f.flare *= Math.exp(-1.6 * dt);
    const want = sev <= 0 ? 0 : 1 + (n - 1) * Math.pow(Math.min(1, sev), .85); let tot = 0; f.soot += (Math.max(0, sev > 0 ? .3 + .7 * sev : 0) - f.soot) * Math.min(1, dt * (sev > 0 ? .8 : .35));
    f.ord.forEach((i, k) => { const t = sat(want - k) * (.5 + .5 * sat(sev * 1.3)), up = t > f.h[i]; f.h[i] = f.fresh ? t : f.h[i] + (t - f.h[i]) * Math.min(1, dt * (up ? 1.5 : 1.1)); tot += f.h[i]; }); f.fresh = false;
    if (f.soot > .02) { c.globalAlpha = Math.min(.92, f.soot * 1.05); c.drawImage(S.soot, x + s.x, y + s.y, s.w, s.h); c.globalAlpha = 1; }
    if (tot < .02) { if (sev <= 0 && f.soot < .03) live.delete(id); return; }
    const pts = []; for (let i = 0; i < n; i++) if (f.h[i] > .02) pts.push({ x: x + S.at[i][0], y: y + S.at[i][1] + 4, h: Math.min(1.25, f.h[i] * (1 + f.flare * .45)), s: (id * 13 + i * 5) % 997 });
    if (!pts.length) return; const p01 = tot / n, fl = flick(now, id); c.globalCompositeOperation = 'lighter'; light(c, x, y + R * .55, R * (1.1 + .9 * p01), (.12 + .34 * p01) * fl, .62); light(c, x, y - R * .3, R * 1.5, (.06 + .2 * p01) * fl); c.globalCompositeOperation = 'source-over';
    burn(c, pts, 27 + size * 3);
    const pick = () => pts[rnd() * pts.length | 0]; f.sm += dt * (2 + tot * 1.15); while (f.sm > 1) { f.sm--; const p = pick(); addSmoke(p.x, p.y, 20 + 10 * p.h, 6 + 5 * p.h, 2.4 + p01, p.h); } if (rnd() < dt * (1.5 + tot * 1.9) * (1 + f.flare * 2)) { const p = pick(); addEmber(p.x, p.y, 8 + rnd() * 12); }
  }
  const has = id => live.has(id);

  // ---------- collapse: a rolling fireball, then rubble that burns down to embers
  const wrecks = new Map();
  function wreck(size, v) { const k = size * 10 + v; let s = wrecks.get(k); if (s) return s; const m = new R3.Model(), R = size * 16, r = i => h2(size * 31 + v * 7, i), col = ['#2a2324', '#3a3030', '#4a3b34', '#57504e'];
    for (let i = 0; i < 5 + size * 4; i++) { const a = r(i) * 6.28, q = Math.sqrt(r(i + 50)) * R * .72; m.el(Math.cos(a) * q, Math.sin(a) * q, 1, 4 + r(i + 90) * 5, 4 + r(i + 130) * 4, 2 + r(i + 170) * 4, col[i & 3], 'n'); }
    for (let i = 0; i < 3 + size * 2; i++) { const a = r(i + 200) * 6.28, q = r(i + 230) * R * .5, b = r(i + 260) * 6.28, L = 7 + r(i + 290) * 9, x = Math.cos(a) * q, y = Math.sin(a) * q; m.limb(x - Math.cos(b) * L, y - Math.sin(b) * L, 1.5, x + Math.cos(b) * L, y + Math.sin(b) * L, 3 + r(i + 320) * 11, 1.7, 1.3, i % 3 ? '#2b2220' : '#46342a'); }
    const h = R + 16, b = [-h, -h - 8, h + 10, h]; s = { c: R3.render(m, { box: b, scale: 2, team: TEAM_COLORS[0] }), x: b[0], y: b[1], w: b[2] - b[0], h: b[3] - b[1] }; wrecks.set(k, s); return s; }
  function ruin(c, r) {
    const q = r.t / r.l, R = r.size * 16, s = wreck(r.size, r.seed & 1), heat = smooth(0, .05, q) * (1 - smooth(.3, .92, q)), out = 1 - smooth(.86, 1, q); c.globalAlpha = out * Math.min(1, r.t * 5); c.drawImage(s.c, r.x + s.x, r.y + s.y, s.w, s.h); c.globalAlpha = 1;
    c.globalCompositeOperation = 'lighter'; light(c, r.x, r.y, R * (1 + .7 * heat), (.1 + .42 * heat) * out * flick(now, r.seed & 63), .7); for (let i = 0; i < 6 + r.size * 2; i++) { const a = h2(r.seed, i) * 6.28, d = Math.sqrt(h2(r.seed, i + 30)) * R * .7; light(c, r.x + Math.cos(a) * d, r.y + Math.sin(a) * d, 5 + 4 * h2(r.seed, i + 60), out * (1 - q * .6) * (.35 + .3 * Math.sin(now * (1.5 + h2(r.seed, i + 5) * 2) + i))); } c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
    const n = 4 + r.size * 2, pts = []; for (let i = 0; i < n; i++) { const a = h2(r.seed, i + 80) * 6.28, d = Math.sqrt(h2(r.seed, i + 100)) * R * .68, h = sat(heat * 1.5 - .5 * h2(r.seed, i + 120)); if (h > .03) pts.push({ x: r.x + Math.cos(a) * d, y: r.y + Math.sin(a) * d * .85 + 3, h, s: ((r.seed & 255) + i * 7) % 997 }); } if (pts.length) burn(c, pts, 25 + r.size * 3);
    r.sm = (r.sm || 0) + dt * (2.5 + 7 * heat) * out; while (r.sm > 1) { r.sm--; const a = rnd() * 6.28, d = rnd() * R * .5; addSmoke(r.x + Math.cos(a) * d, r.y + Math.sin(a) * d, 8 + 14 * heat, 7 + 4 * heat, 2.6, heat); } if (rnd() < dt * 9 * heat) addEmber(r.x + (rnd() - .5) * R, r.y + (rnd() - .5) * R * .7, 6);
  }
  const balls = [];
  function blast(x, y, size) { const R = size * 16; for (let i = 0; i < 6 + size * 7; i++) { const a = rnd() * 6.28, d = Math.sqrt(rnd()) * R * .8; balls.push({ x: x + Math.cos(a) * d, y: y + Math.sin(a) * d * .8, z: 6 + rnd() * 22, s: 12 + rnd() * 9 + size * 2, t: -rnd() * .3, l: .6 + rnd() * .45, seed: rnd() * 997 | 0 }); } for (let i = 0; i < 10 + size * 5; i++) addSmoke(x + (rnd() - .5) * R * 1.3, y + (rnd() - .5) * R, 10 + rnd() * 26, 12 + size * 2, 2.6, 1, 34, 22); for (let i = 0; i < 18 + size * 10; i++) addEmber(x + (rnd() - .5) * R, y + (rnd() - .5) * R * .8, 10 + rnd() * 20, 90, 95, 1.5); }

  // Smoke and sparks float above everything else on the ground
  function over(c, x0, y0, x1, y1) {
    soft(); for (const p of smoke) { const y = p.y - p.z * .75; if (p.x < x0 - 50 || p.x > x1 + 50 || y < y0 - 50 || y > y1 + 50) continue; const q = p.t / p.l, r = p.s * (.75 + 1.9 * Math.sqrt(q)), a = smooth(0, .1, q) * Math.pow(1 - q, 1.25) * .72, cs = Math.cos(p.a) * r, sn = Math.sin(p.a) * r, warm = p.hot * (1 - smooth(.02, .2, q)), pale = smooth(.25, .8, q); c.save(); c.transform(cs, sn, -sn, cs, p.x, y); c.globalAlpha = a * (1 - pale * .5); c.drawImage(smokes[q < .4 ? 0 : 1][p.v], -1, -1, 2, 2); if (warm > .03) { c.globalAlpha = a * warm; c.drawImage(smokes[3][p.v], -1, -1, 2, 2); } c.restore(); }
    for (let i = balls.length; i--;) { const b = balls[i]; b.t += dt; if (b.t > b.l) { balls.splice(i, 1); continue; } if (b.t < 0) continue; const q = b.t / b.l, r = b.s * (.6 + 1.3 * Math.sqrt(q)); const by = b.y - b.z * .75 - q * 20, puffAt = (tone, a, k) => { if (a > .01) { c.save(); c.translate(b.x, by); c.rotate(b.seed + q * 1.4); c.globalAlpha = a; c.drawImage(smokes[tone][b.seed % 3], -r * k, -r * k, r * 2 * k, r * 2 * k); c.restore(); } }; // white-hot, then orange, then rolling into soot
      puffAt(0, smooth(.3, .6, q) * (1 - smooth(.7, 1, q)) * .8, 1.25); puffAt(5, 1 - smooth(.45, .9, q), 1.12); puffAt(4, 1 - smooth(.12, .5, q), .85); c.globalCompositeOperation = 'lighter'; light(c, b.x, by, r * 1.7, .7 * (1 - q) * (1 - q)); c.globalCompositeOperation = 'source-over'; }
    c.globalCompositeOperation = 'lighter'; for (const p of embers) { const q = p.t / p.l, y = p.y - p.z; if (p.x < x0 || p.x > x1 || y < y0 || y > y1) continue; const a = (1 - q) * (.7 + .3 * Math.sin(p.t * 21 + p.p)), g = 215 - 150 * q | 0; light(c, p.x, y, p.s * 4.5, a * .5); c.globalAlpha = a; c.strokeStyle = `rgb(255,${g},${g * .45 | 0})`; c.lineWidth = p.s * 1.3; c.beginPath(); c.moveTo(p.px, p.py); c.lineTo(p.x + .3, y); c.stroke(); } c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; dt = 0; // nothing advances again until the next step, so pausing freezes the fire
  }
  function reset() { smoke.length = embers.length = balls.length = 0; live.clear(); }
  // A small tended fire, and the glow of a lamp: used by the living details of buildings
  function hearth(c, x, y, h, seed) { tongue(c, 1, x, y + 1, h * .8, seed + 1, .95, 1.4); tongue(c, 0, x, y, h, seed); c.globalCompositeOperation = 'lighter'; light(c, x, y - h * .2, h * 2.1, .34 * flick(now, seed), .8); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; if (rnd() < dt * 1.5) addSmoke(x, y, h * .8, 3.2, 2.2, 0, 17, 2); if (rnd() < dt * .9) addEmber(x, y, 4, 5, 26, 1); }
  function chimney(x, y, h) { if (rnd() < dt * 2.2) addSmoke(x, y, h, 3, 2.6, 0, 17, 2); }
  function lamp(c, x, y, r, a, seed) { c.globalCompositeOperation = 'lighter'; light(c, x, y, r, a * flick(now * .7, seed)); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; }
  return { prep, step, smoke: addSmoke, hearth, chimney, lamp, building, has, ruin, blast, over, reset, sheet, counts: () => [smoke.length, embers.length, live.size] };
})();
