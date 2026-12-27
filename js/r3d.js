// Tiny software ray tracer. Every unit, building, tree and icon in the game is
// modelled from simple solids and rendered here to a sprite (oblique camera,
// one sun, cast shadows, ink outlines). No image files are used.
const R3 = (() => {
  const K = 0.75;                       // screen rise per unit of height
  const L = (() => { const v = [-0.62, 0.30, 0.78], n = Math.hypot(...v); return v.map(a => a / n); })();

  const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const hcache = {};
  const col = h => hcache[h] || (hcache[h] = hex(h));

  function hash3(x, y, z) { let h = (x * 374761393 + y * 668265263 + z * 1274126177) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
  function noise3(x, y, z) {
    const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z); let xf = x - xi, yf = y - yi, zf = z - zi;
    xf = xf * xf * (3 - 2 * xf); yf = yf * yf * (3 - 2 * yf); zf = zf * zf * (3 - 2 * zf);
    const m = (a, b, t) => a + (b - a) * t;
    return m(m(m(hash3(xi, yi, zi), hash3(xi + 1, yi, zi), xf), m(hash3(xi, yi + 1, zi), hash3(xi + 1, yi + 1, zi), xf), yf),
      m(m(hash3(xi, yi, zi + 1), hash3(xi + 1, yi, zi + 1), xf), m(hash3(xi, yi + 1, zi + 1), hash3(xi + 1, yi + 1, zi + 1), xf), yf), zf);
  }

  // Surface finishes: '' plain, n mottled, p planks, b brick, s shingles, m metal, g glowing, c spotted cap,
  // w basket weave (round), v basket weave (flat disc facing x), k knitted mail, f fur,
  // r split-reed weave (round), d split-reed weave (dome round z), h plaited straw hat, t twisted rope ring, o oak grain along x,
  // a thatch, x rubble stone (flagstones on top), j lattice, e furrowed bark along z, moss over bark, i mushroom gills round z
  class Model {
    constructor() { this.p = []; this.xf = null; }
    // Optional pose transform for whatever is added next: lean (shear by height), twist about z, then shift
    _pt(x, y, z) { const f = this.xf; if (!f) return [x, y, z]; if (f.R) { const R = f.R, p = f.p; return [R[0] * x + R[1] * y + R[2] * z + p[0], R[3] * x + R[4] * y + R[5] * z + p[1], R[6] * x + R[7] * y + R[8] * z + p[2]]; } x += f.lean * (z - 8) / 10; return [x * f.c - y * f.s + f.dx, x * f.s + y * f.c, z + f.dz]; }
    pose(twist = 0, lean = 0, dx = 0, dz = 0) { this.xf = { c: Math.cos(twist), s: Math.sin(twist), lean, dx, dz }; return this; }
    // Bone transform: any rotation R (row-major 3x3) and origin p. Surface patterns stick to the bone.
    frame(R, p) { this.xf = R ? { R, p } : null; return this; }
    _add(o, c, tx) { if (this.xf && this.xf.R) o.f = this.xf; o.c = c; o.tx = tx || ''; this.p.push(o); return this; }
    el(x, y, z, rx, ry, rz, c, tx) { [x, y, z] = this._pt(x, y, z); const f = this.xf, tw = f && f.R ? { R: f.R } : f && f.s ? { ca: f.c, sa: f.s } : null; return this._add({ ...tw, k: 0, x, y, z, rx, ry: ry ?? rx, rz: rz ?? rx, bx: x, by: y, bz: z, br: Math.max(rx, ry ?? rx, rz ?? rx) }, c, tx); }
    cyl(x1, y1, z1, x2, y2, z2, r1, r2, c, tx) {
      [x1, y1, z1] = this._pt(x1, y1, z1); [x2, y2, z2] = this._pt(x2, y2, z2);
      let vx = x2 - x1, vy = y2 - y1, vz = z2 - z1; const h = Math.hypot(vx, vy, vz) || 1e-3; vx /= h; vy /= h; vz /= h;
      return this._add({ k: 1, x: x1, y: y1, z: z1, vx, vy, vz, h, r1, r2, s: (r2 - r1) / h, bx: (x1 + x2) / 2, by: (y1 + y2) / 2, bz: (z1 + z2) / 2, br: Math.hypot(h / 2, Math.max(r1, r2)) }, c, tx);
    }
    limb(x1, y1, z1, x2, y2, z2, r1, r2, c, tx) { this.cyl(x1, y1, z1, x2, y2, z2, r1, r2, c, tx); this.el(x1, y1, z1, r1, r1, r1, c, tx); return this.el(x2, y2, z2, r2, r2, r2, c, tx); }
    // Vertical shorthand
    post(x, y, z, h, r1, r2, c, tx) { return this.cyl(x, y, z, x, y, z + h, r1, r2, c, tx); }
    hull(cx, cy, cz, br, planes, c, tx) { const f = this.xf; [cx, cy, cz] = this._pt(cx, cy, cz); if (f && f.R) { const R = f.R; planes = planes.map(p => [R[0] * p[0] + R[1] * p[1] + R[2] * p[2], R[3] * p[0] + R[4] * p[1] + R[5] * p[2], R[6] * p[0] + R[7] * p[1] + R[8] * p[2], p[3]]); } else if (f && f.s) planes = planes.map(p => [p[0] * f.c - p[1] * f.s, p[0] * f.s + p[1] * f.c, p[2], p[3]]); return this._add({ k: 2, pl: planes, x: cx, y: cy, z: cz, bx: cx, by: cy, bz: cz, br }, c, tx); }
    box(x, y, z, hx, hy, hz, c, tx, pitch = 0, yaw = 0) {
      const cp = Math.cos(pitch), sp = Math.sin(pitch), cy = Math.cos(yaw), sy = Math.sin(yaw);
      const a = [cp * cy, cp * sy, sp], b = [-sy, cy, 0], n = [-sp * cy, -sp * sy, cp];
      const pl = []; [[a, hx], [b, hy], [n, hz]].forEach(([v, h]) => { pl.push([v[0], v[1], v[2], h], [-v[0], -v[1], -v[2], h]); });
      return this.hull(x, y, z, Math.hypot(hx, hy, hz), pl, c, tx);
    }
    // z is the base. Ridge runs along x unless alongY.
    gable(x, y, z, hx, hy, h, c, tx, alongY) {
      const w = alongY ? hx : hy, n = Math.hypot(h, w), a = h / n, b = w / n;
      const pl = alongY ? [[a, 0, b, h * b], [-a, 0, b, h * b], [0, 1, 0, hy], [0, -1, 0, hy], [0, 0, -1, 0]] : [[0, a, b, h * b], [0, -a, b, h * b], [1, 0, 0, hx], [-1, 0, 0, hx], [0, 0, -1, 0]];
      return this.hull(x, y, z, Math.hypot(hx, hy, h), pl, c, tx);
    }
    pyr(x, y, z, hx, hy, h, c, tx) {
      const nx = Math.hypot(h, hx), ny = Math.hypot(h, hy);
      return this.hull(x, y, z, Math.hypot(hx, hy, h), [[h / nx, 0, hx / nx, h * hx / nx], [-h / nx, 0, hx / nx, h * hx / nx], [0, h / ny, hy / ny, h * hy / ny], [0, -h / ny, hy / ny, h * hy / ny], [0, 0, -1, 0]], c, tx);
    }
  }

  let N = [0, 0, 1];
  // Nearest hit along o + t d; returns t or 1e9. Fills N when wantN.
  function hit(q, ox, oy, oz, dx, dy, dz, wantN) {
    if (q.k === 0) {
      if (q.R) {
        const R = q.R, ax = ox - q.x, ay = oy - q.y, az = oz - q.z, i = 1 / q.rx, j = 1 / q.ry, k = 1 / q.rz;
        const a1 = (R[0] * ax + R[3] * ay + R[6] * az) * i, b1 = (R[1] * ax + R[4] * ay + R[7] * az) * j, c1 = (R[2] * ax + R[5] * ay + R[8] * az) * k;
        const a2 = (R[0] * dx + R[3] * dy + R[6] * dz) * i, b2 = (R[1] * dx + R[4] * dy + R[7] * dz) * j, c2 = (R[2] * dx + R[5] * dy + R[8] * dz) * k;
        const A = a2 * a2 + b2 * b2 + c2 * c2, B = a1 * a2 + b1 * b2 + c1 * c2, D = B * B - A * (a1 * a1 + b1 * b1 + c1 * c1 - 1);
        if (D < 0) return 1e9; const t = (-B - Math.sqrt(D)) / A; if (t < 1e-3) return 1e9;
        if (wantN) { const x = (a1 + t * a2) * i, y = (b1 + t * b2) * j, z = (c1 + t * c2) * k, n = Math.hypot(x, y, z); N = [(R[0] * x + R[1] * y + R[2] * z) / n, (R[3] * x + R[4] * y + R[5] * z) / n, (R[6] * x + R[7] * y + R[8] * z) / n]; }
        return t;
      }
      if (q.ca !== undefined) { const ax = ox - q.x, ay = oy - q.y; ox = q.x + ax * q.ca + ay * q.sa; oy = q.y - ax * q.sa + ay * q.ca; const bx = dx; dx = bx * q.ca + dy * q.sa; dy = -bx * q.sa + dy * q.ca; }
      const a1 = (ox - q.x) / q.rx, b1 = (oy - q.y) / q.ry, c1 = (oz - q.z) / q.rz, a2 = dx / q.rx, b2 = dy / q.ry, c2 = dz / q.rz;
      const A = a2 * a2 + b2 * b2 + c2 * c2, B = a1 * a2 + b1 * b2 + c1 * c2, C = a1 * a1 + b1 * b1 + c1 * c1 - 1, D = B * B - A * C;
      if (D < 0) return 1e9; const t = (-B - Math.sqrt(D)) / A; if (t < 1e-3) return 1e9;
      if (wantN) { const nx = (a1 + t * a2) / q.rx, ny = (b1 + t * b2) / q.ry, nz = (c1 + t * c2) / q.rz, n = Math.hypot(nx, ny, nz); N = q.ca === undefined ? [nx / n, ny / n, nz / n] : [(nx * q.ca - ny * q.sa) / n, (nx * q.sa + ny * q.ca) / n, nz / n]; }
      return t;
    }
    if (q.k === 1) {
      const mx = ox - q.x, my = oy - q.y, mz = oz - q.z, dv = dx * q.vx + dy * q.vy + dz * q.vz, mv = mx * q.vx + my * q.vy + mz * q.vz, r0 = q.r1 + q.s * mv;
      const A = 1 - dv * dv - q.s * q.s * dv * dv, B = mx * dx + my * dy + mz * dz - mv * dv - q.s * dv * r0, C = mx * mx + my * my + mz * mz - mv * mv - r0 * r0, D = B * B - A * C;
      let best = 1e9, side = 0;
      if (D >= 0 && Math.abs(A) > 1e-6) { const s = Math.sqrt(D); for (const t of [(-B - s) / A, (-B + s) / A]) { const w = mv + t * dv; if (t > 1e-3 && t < best && w >= 0 && w <= q.h && q.r1 + q.s * w >= 0) best = t; } }
      if (Math.abs(dv) > 1e-6) {
        let t = -mv / dv, x = mx + t * dx, y = my + t * dy, z = mz + t * dz; if (t > 1e-3 && t < best && x * x + y * y + z * z <= q.r1 * q.r1) { best = t; side = -1; }
        t = (q.h - mv) / dv; x = mx + t * dx - q.vx * q.h; y = my + t * dy - q.vy * q.h; z = mz + t * dz - q.vz * q.h; if (t > 1e-3 && t < best && x * x + y * y + z * z <= q.r2 * q.r2) { best = t; side = 1; }
      }
      if (best < 1e9 && wantN) {
        if (side) N = [q.vx * side, q.vy * side, q.vz * side];
        else { const w = mv + best * dv; let nx = mx + best * dx - q.vx * w, ny = my + best * dy - q.vy * w, nz = mz + best * dz - q.vz * w; let n = Math.hypot(nx, ny, nz) || 1; nx = nx / n - q.s * q.vx; ny = ny / n - q.s * q.vy; nz = nz / n - q.s * q.vz; n = Math.hypot(nx, ny, nz); N = [nx / n, ny / n, nz / n]; }
      }
      return best;
    }
    let t0 = 1e-3, t1 = 1e9, ni = null; const mx = ox - q.x, my = oy - q.y, mz = oz - q.z;
    for (const p of q.pl) {
      const nd = p[0] * dx + p[1] * dy + p[2] * dz, no = p[3] - (p[0] * mx + p[1] * my + p[2] * mz);
      if (Math.abs(nd) < 1e-7) { if (no < 0) return 1e9; continue; }
      const t = no / nd; if (nd < 0) { if (t > t0) { t0 = t; ni = p; } } else if (t < t1) t1 = t;
      if (t0 > t1) return 1e9;
    }
    if (!ni) return 1e9;
    if (q.map) { const R = q.f.R, x = mx + dx * t0, y = my + dy * t0, z = mz + dz * t0; if (!q.map.at(q.mu + R[1] * x + R[4] * y + R[7] * z, q.mv + R[2] * x + R[5] * y + R[8] * z)) return 1e9; }
    if (wantN) N = ni; return t0;
  }
  let lastQ = null; // neighbouring pixels are usually shaded by the same solid, so try it first
  function occluded(ps, ox, oy, oz, dx, dy, dz, cloth) { // cloth does not shadow itself: its folds are shaded by tone instead
    for (let i = -1; i < ps.length; i++) {
      const q = i < 0 ? lastQ : ps[i]; if (!q || (cloth && q.sn) || (i >= 0 && q === lastQ)) continue;
      const mx = q.bx - ox, my = q.by - oy, mz = q.bz - oz, b = mx * dx + my * dy + mz * dz; if (b < -q.br) continue;
      if (mx * mx + my * my + mz * mz - b * b > q.br * q.br) continue;
      if (hit(q, ox, oy, oz, dx, dy, dz, false) < 1e8) { lastQ = q; return true; }
    }
    return false;
  }

  // Painted sheets: a flat box may carry `map`, a picture over its own y and z offset by mu, mv. Where the picture is
  // empty the box is not there at all, so one panel can have a scalloped, torn outline (see the Duskmoth's wings).

  // Cloth: blend the normals given at a panel's corners (or a seam's ends) so many flat pieces shade as one sheet
  let tone = 1;
  function softNormal(q, x, y, z, n) {
    const s = q.sn; let u = 0, v; x -= q.x; y -= q.y; z -= q.z;
    if (q.k === 1) v = (x * q.vx + y * q.vy + z * q.vz) / q.h; else { const R = q.f.R; u = (R[1] * x + R[4] * y + R[7] * z) / (2 * q.hw) + .5; v = .5 - (R[2] * x + R[5] * y + R[8] * z) / (2 * q.hh); }
    u = u < 0 ? 0 : u > 1 ? 1 : u; v = v < 0 ? 0 : v > 1 ? 1 : v; const o = [0, 0, 0]; for (let i = 0; i < 3; i++) o[i] = (s[0][i] * (1 - u) + s[1][i] * u) * (1 - v) + (s[2][i] * (1 - u) + s[3][i] * u) * v;
    const w = q.tone; tone = (w[0] * (1 - u) + w[1] * u) * (1 - v) + (w[2] * (1 - u) + w[3] * u) * v;
    const l = (Math.hypot(...o) || 1) * (o[0] * n[0] + o[1] * n[1] + o[2] * n[2] < 0 ? -1 : 1); return [o[0] / l, o[1] / l, o[2] / l];
  }
  // Jittered cell centres for bark, repeating every 64 cells: two values each
  const BARK = Float32Array.from({ length: 64 * 64 * 2 }, (_, i) => hash3((i >> 1) & 63, i >> 7, 31 + (i & 1)));
  function surface(tx, r, g, b, x, y, z, n) {
    let f = 1, u = Math.abs(n[0]) > Math.abs(n[1]) ? y : x;
    switch (tx) {
      case 'n': f = 0.78 + 0.44 * noise3(x * .35 + 9, y * .35 + 9, z * .35 + 9); break;
      case 'w': { const row = Math.floor(z / 1.7 + 50), a = Math.atan2(n[1], n[0]) * 4.2 + 60 + (row & 1) * .5, c = a % 1, e = (z / 1.7 + 50) % 1; f = (.62 + .52 * Math.sin(c * 3.14)) * (e < .24 ? .66 : 1); break; } // basket weave
      case 'v': { const a = y / 1.9 + 50, b = z / 1.5 + 50, over = (Math.floor(a) + Math.floor(b)) & 1, c = (over ? b : a) % 1, e = (over ? a : b) % 1; f = (.6 + .55 * Math.sin(c * 3.14)) * (e < .14 || e > .86 ? .72 : 1); break; }
      case 'k': { const row = Math.floor(z / 1.35 + 50), a = Math.atan2(n[1], n[0]) * 4.5 + 60 + (row & 1) * .5, v = (z / 1.35 + 50) % 1, c = Math.abs(a % 1 - .5) * 2; f = v < .5 * c + .12 ? .6 : 1.02 + .2 * v; break; }
      case 'f': f = .62 + .5 * noise3(x * 1.1 + 40, y * 1.5 + 40, z * .6 + 40) + .22 * noise3(x * 2.4 + 9, y * 2.6 + 70, z * 1.2 + 9); break;
      case 'y': f = .74 + .3 * noise3(x * 1.3 + 40, y * 1.3 + 40, z * 1.3 + 40) + .2 * noise3(x * .5 + 9, y * 2.2 + 70, z * .6 + 9); break; // straw
      case 'r': case 'd': { // staggered strips; on a dome the rows run out from the pole
        const v = (tx === 'r' ? z / 1.3 : Math.acos(Math.max(-1, Math.min(1, n[2]))) * 3.1) + 50, row = Math.floor(v), a = Math.atan2(n[1], n[0]) * 2.55 + 60 + (row & 1) * .5, c = a % 1, e = v % 1;
        f = (.74 + .4 * Math.sin(c * 3.14)) * (.88 + .24 * hash3(Math.floor(a), row, 3)) * (e < .22 ? .55 : e > .8 ? .86 : 1); break; }
      case 'h': { const q = Math.hypot(x, y), v = (Math.abs(n[2]) > .6 ? q : z + 9) / .82 + 50, row = Math.floor(v), a = Math.atan2(y, x) * 7 + 60 + (row & 1) * .5; f = (.8 + .3 * hash3(Math.floor(a * 2), row, 9)) * (v % 1 < .24 ? .7 : 1) * (a % 1 < .16 ? .86 : 1); break; }
      case 't': { const a = Math.atan2(y, x) * 4.8 + z * .9 + 60; f = .62 + .5 * Math.sin((a % 1) * 3.14); break; }
      case 'o': f = .76 + .3 * noise3(x * .3 + 20, y * 2.6 + 20, z * 2.6 + 20) + .16 * noise3(x * .9 + 5, y * 5 + 40, z * 5 + 40); break;
      case 'a': { // thatch: fine streaks down the slope, ragged courses, moss in patches
        const k = noise3(u * 1.7 + 30, z * .22 + 30, 4), v = (z + 1.2 * noise3(u * .45 + 9, 3, 7)) / 6.5 + 50, e = v % 1, w = noise3(x * .085 + 60, y * .085 + 60, z * .11 + 60);
        f = (.68 + .5 * k + .16 * noise3(u * 3.4 + 7, z * .5 + 80, 9)) * (e < .13 ? .74 : e > .8 ? 1.06 : 1); if (w > .62) { const q = Math.min(.62, (w - .62) * 6) * (.6 + .8 * k); r += (104 - r) * q; g += (122 - g) * q; b += (52 - b) * q; } break; }
      case 'x': { // rubble or flagstones: irregular cells with dark joints
        const top = Math.abs(n[2]) > .7, k = top ? 4.6 : 3.3, p = (top ? x : u) / k + 90, q = (top ? y : z * 1.35) / k + 90, i = Math.floor(p), j = Math.floor(q); let d1 = 9, d2 = 9, id = 0;
        for (let X = i - 1; X <= i + 1; X++) for (let Y = j - 1; Y <= j + 1; Y++) { const h = hash3(X, Y, 21), D = Math.hypot(X + .15 + .7 * h - p, Y + .15 + .7 * hash3(X, Y, 22) - q); if (D < d1) { d2 = d1; d1 = D; id = h; } else if (D < d2) d2 = D; }
        f = (.78 + .38 * id) * (d2 - d1 < .13 ? .6 : 1); break; }
      case 'moss': { // Coarse patches of moss follow the grain, finer flecks break up the edges.
        const patch = noise3(x * .18, y * .18, z * .1), fleck = noise3(x * 1.2, y * 1.2, z * 1.2);
        const cover = Math.min(1, Math.max(0, (patch + .42 * fleck - .52) * 3.6));
        const light = .55 + fleck * .86;
        r = 114 + (r * light - 114) * cover;
        g = 76 + (g * light - 76) * cover;
        b = 47 + (b * light - 47) * cover;
        // fall through to the underlying bark
      }
      case 'e': { // bark: long uneven scales parted by dark furrows, with fine grain running up them
        const p = (u + 1.1 * noise3(u * .3 + 5, z * .3 + 5, 8)) / 2.5 + 90, q = z / 5.4 + 90, i = Math.floor(p), j = Math.floor(q); let d1 = 9, d2 = 9, id = 0;
        for (let X = i - 1; X <= i + 1; X++) for (let Y = j - 1; Y <= j + 1; Y++) { const k = ((Y & 63) << 6 | X & 63) << 1, h = BARK[k], D = (X + .15 + .7 * h - p) ** 2 + (Y + .15 + .7 * BARK[k + 1] - q) ** 2; if (D < d1) { d2 = d1; d1 = D; id = h; } else if (D < d2) d2 = D; }
        const e = Math.sqrt(d2) - Math.sqrt(d1); f = (.84 + .34 * id) * (e < .13 ? .46 : e < .24 ? .8 : 1.04) * (.84 + .32 * noise3(x * 1.5 + 20, y * 1.5 + 20, z * .34 + 20)); break; }
      case 'i': f = .62 + .5 * Math.abs(Math.sin(Math.atan2(y, x) * 11)); break;
      case 'j': { const a = ((u + z) / 2.7 + 90) % 1, c = ((u - z) / 2.7 + 90) % 1; f = a < .4 || c < .4 ? (a < .4 ? 1.06 : .9) : .36; break; } // open lattice
      case 'p': { const s = Math.floor(u / 4 + 100); f = 0.86 + 0.22 * hash3(s, 3, 1); if (((u / 4 + 100) % 1) < 0.16) f *= 0.66; break; }
      case 'l': { const s = Math.floor(z / 4 + 100); f = 0.86 + 0.22 * hash3(s, 3, 1); if (((z / 4 + 100) % 1) < 0.18) f *= 0.62; break; }
      case 'b': { const row = Math.floor(z / 4 + 50), q = u / 7 + 50 + (row & 1) * .5; f = 0.84 + 0.26 * hash3(Math.floor(q), row, 5); if (((z / 4 + 50) % 1) < 0.18 || (q % 1) < 0.1) f *= 0.68; if (n[2] > .8) f = 0.95 + .1 * noise3(x * .3, y * .3, 0); break; }
      case 's': { const v = z / 3.2 + 50, row = Math.floor(v), q = u / 4.5 + 50 + (row & 1) * .5; f = 0.82 + 0.3 * hash3(Math.floor(q), row, 7); if ((v % 1) < 0.22) f *= 0.64; else if ((q % 1) < 0.12) f *= 0.8; break; }
      case 'c': { const h = noise3(x * .42 + 40, y * .42 + 40, z * .42 + 40); if (h > .68) { r = r * .3 + 170; g = g * .3 + 160; b = b * .3 + 135; } else f = 0.86 + .3 * h; break; }
    }
    return [r * f, g * f, b * f];
  }

  // opts: yaw, team [main, dark] hex, scale px per unit, box [x0,y0,x1,y1] in units round the anchor, shadow
  function render(model, o) {
    const S = o.scale || 2, [x0, y0, x1, y1] = o.box, W = Math.round((x1 - x0) * S), H = Math.round((y1 - y0) * S);
    const ca = Math.cos(o.yaw || 0), sa = Math.sin(o.yaw || 0), ps = model.p;
    // into model space: rotate by -yaw
    const rx = (x, y) => x * ca + y * sa, ry = (x, y) => -x * sa + y * ca;
    // Portraits can lower the camera without stretching faces or changing the map projection.
    const rise = o.portrait ? .95 : K, depth = o.portrait ? .33 : 1;
    const norm = Math.hypot(rise, depth), tx = rx(0, rise / norm), ty = ry(0, rise / norm), tz = depth / norm;
    const dx = -tx, dy = -ty, dz = -tz, lx = rx(L[0], L[1]), ly = ry(L[0], L[1]), lz = L[2], T = 400;
    lastQ = null; const Z = new Float32Array(W * H).fill(1e9), ID = new Int16Array(W * H).fill(-1);
    // Where a solid can possibly land on screen: a slanted capsule for cylinders, an oval for the rest.
    // near() rejects most pixels of the surrounding rectangle before the costly ray test.
    let ax, ay, ux, uy, uu, hw; const span = (q, sx, sy, k, ky, pad) => {
      const X = (x, y, z) => x * ca - y * sa + sx * z, Y = (x, y, z) => (x * sa + y * ca) * ky + sy * z; let r;
      if (q.k === 1) { const x2 = q.x + q.vx * q.h, y2 = q.y + q.vy * q.h, z2 = q.z + q.vz * q.h; ax = X(q.x, q.y, q.z); ay = Y(q.x, q.y, q.z); ux = X(x2, y2, z2) - ax; uy = Y(x2, y2, z2) - ay; r = Math.max(q.r1, q.r2); } else { ax = X(q.bx, q.by, q.bz); ay = Y(q.bx, q.by, q.bz); ux = uy = 0; r = q.br; }
      uu = ux * ux + uy * uy; hw = r * k + pad;
      return [Math.max(0, Math.floor((Math.min(ax, ax + ux) - hw - x0) * S)), Math.min(W - 1, Math.ceil((Math.max(ax, ax + ux) + hw - x0) * S)), Math.max(0, Math.floor((Math.min(ay, ay + uy) - hw - y0) * S)), Math.min(H - 1, Math.ceil((Math.max(ay, ay + uy) + hw - y0) * S))];
    };
    const near = (px, py) => { let x = x0 + (px + .5) / S - ax, y = y0 + (py + .5) / S - ay; if (uu > 1e-9) { let t = (x * ux + y * uy) / uu; t = t < 0 ? 0 : t > 1 ? 1 : t; x -= ux * t; y -= uy * t; } return x * x + y * y <= hw * hw; };
    ps.forEach((q, i) => {
      const [px0, px1, py0, py1] = span(q, 0, -rise, norm, depth, .3);
      for (let py = py0; py <= py1; py++) for (let px = px0; px <= px1; px++) {
        if (!near(px, py)) continue; const X = x0 + (px + .5) / S, Y = (y0 + (py + .5) / S) / depth, ox = rx(X, Y) + tx * T, oy = ry(X, Y) + ty * T, oz = tz * T;
        const t = hit(q, ox, oy, oz, dx, dy, dz, false), k = py * W + px; if (t < Z[k]) { Z[k] = t; ID[k] = i; }
      }
    });
    // Ground shadow: each solid only darkens the patch its bounding sphere projects to
    const SH = new Uint8Array(W * H); if (!o.portrait && o.shadow !== false) for (const q of ps) {
      if (q.bz + q.br < 0) continue; const [px0, px1, py0, py1] = span(q, -L[0] / L[2], -L[1] / L[2], 1 / L[2], 1, .3);
      for (let py = py0; py <= py1; py++) for (let px = px0; px <= px1; px++) { const k = py * W + px; if (SH[k] || (ID[k] >= 0 && Z[k] <= T + .3) || !near(px, py)) continue; const X = x0 + (px + .5) / S, Y = y0 + (py + .5) / S; if (hit(q, rx(X, Y), ry(X, Y), .05, lx, ly, lz, false) < 1e8) SH[k] = 1; }
    }
    // Solids sorted into columns running along the light, so each shadow test only meets the few in its own column
    const eh = Math.hypot(lx, ly) || 1, ex = -ly / eh, ey = lx / eh, fx = -lz * ey, fy = lz * ex, fz = lx * ey - ly * ex, CELL = 3; let g0 = 1e9, h0 = 1e9, g1 = -1e9, h1 = -1e9;
    const lit = ps.map(q => { const g = q.bx * ex + q.by * ey, h = q.bx * fx + q.by * fy + q.bz * fz, R = q.br + .2; g0 = Math.min(g0, g - R); g1 = Math.max(g1, g + R); h0 = Math.min(h0, h - R); h1 = Math.max(h1, h + R); return [g, h, R]; });
    const GW = ps.length ? Math.ceil((g1 - g0) / CELL) + 1 : 1, GH = ps.length ? Math.ceil((h1 - h0) / CELL) + 1 : 1, bins = Array.from({ length: GW * GH }, () => []);
    lit.forEach(([g, h, R], i) => { for (let v = Math.floor((h - R - h0) / CELL); v <= (h + R - h0) / CELL; v++) for (let u = Math.floor((g - R - g0) / CELL); u <= (g + R - g0) / CELL; u++) bins[v * GW + u].push(ps[i]); });
    const column = (x, y, z) => bins[Math.max(0, Math.min(GH - 1, Math.floor((x * fx + y * fy + z * fz - h0) / CELL))) * GW + Math.max(0, Math.min(GW - 1, Math.floor((x * ex + y * ey - g0) / CELL)))];
    const img = new ImageData(W, H), d = img.data, team = o.team || ['#c8452f', '#7d2417'];
    for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) {
      const k = py * W + px, X = x0 + (px + .5) / S, Y = (y0 + (py + .5) / S) / depth; const gx = rx(X, Y), gy = ry(X, Y); let i = ID[k];
      // Below-ground hits are treated as ground
      if (i < 0 || Z[k] > T + .3) {
        if (SH[k]) { d[k * 4] = 14; d[k * 4 + 1] = 12; d[k * 4 + 2] = 26; d[k * 4 + 3] = 105; }
        ID[k] = -1; continue;
      }
      const q = ps[i], t = Z[k], ox = gx + tx * T, oy = gy + ty * T, oz = tz * T; hit(q, ox, oy, oz, dx, dy, dz, true); const gn = N; let n = N;
      const hx = ox + dx * t, hy = oy + dy * t, hz = oz + dz * t;
      if (q.sn) n = softNormal(q, hx, hy, hz, n);
      let c = col(q.c === 'T' ? team[0] : q.c === 'D' ? team[1] : q.c);
      if (q.map) { const R = q.f.R, x = hx - q.x, y = hy - q.y, z = hz - q.z; c = q.map.color(q.mu + R[1] * x + R[4] * y + R[7] * z, q.mv + R[2] * x + R[5] * y + R[8] * z, team.map(col)); }
      let r = c[0], g = c[1], b = c[2];
      if (q.f && q.tx && q.tx !== 'm' && q.tx !== 'g') { const R = q.f.R, p = q.f.p, x = hx - p[0], y = hy - p[1], z = hz - p[2]; [r, g, b] = surface(q.tx, r, g, b, R[0] * x + R[3] * y + R[6] * z, R[1] * x + R[4] * y + R[7] * z, R[2] * x + R[5] * y + R[8] * z, [R[0] * n[0] + R[3] * n[1] + R[6] * n[2], R[1] * n[0] + R[4] * n[1] + R[7] * n[2], R[2] * n[0] + R[5] * n[1] + R[8] * n[2]]); }
      else if (q.tx && q.tx !== 'm' && q.tx !== 'g') [r, g, b] = surface(q.tx, r, g, b, hx, hy, hz, n);
      if (q.sn) { r *= tone; g *= tone; b *= tone; }
      if (q.tx !== 'g') {
        let df = Math.max(0, n[0] * lx + n[1] * ly + n[2] * lz);
        if (df > 0) { const sx = hx + gn[0] * .12, sy = hy + gn[1] * .12, sz = hz + gn[2] * .12; if (occluded(column(sx, sy, sz), sx, sy, sz, lx, ly, lz, !!q.sn)) df *= 0.12; }
        if (o.portrait) df = .62 * df + .52 * Math.max(0, n[0] * tx + n[1] * ty + n[2] * tz);
        const sky = .5 + .5 * n[2], ao = Math.min(1, .7 + hz * .03);
        r *= (.26 + .16 * sky) * ao + df * .86; g *= (.27 + .18 * sky) * ao + df * .80; b *= (.36 + .24 * sky) * ao + df * .68;
        const rf = 2 * (n[0] * lx + n[1] * ly + n[2] * lz), sp = Math.max(0, (n[0] * rf - lx) * tx + (n[1] * rf - ly) * ty + (n[2] * rf - lz) * tz);
        const s = q.tx === 'm' ? 190 * Math.pow(sp, 9) : 26 * Math.pow(sp, 5); r += s; g += s * .94; b += s * .78;
      } else { const e = Math.max(0, n[0] * tx + n[1] * ty + n[2] * tz); r += 70 * e * e; g += 70 * e * e; b += 55 * e * e; }
      d[k * 4] = Math.min(255, r); d[k * 4 + 1] = Math.min(255, g); d[k * 4 + 2] = Math.min(255, b); d[k * 4 + 3] = 255;
    }
    // ink lines: strong round the silhouette, soft at depth steps
    if (o.ink !== false) {
      const src = new Uint8ClampedArray(d);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const k = y * W + x, me = ID[k] >= 0; let edge = 0, step = 0;
        for (const [ax, ay] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + ax, Y = y + ay; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const j = Y * W + X, him = ID[j] >= 0; if (me !== him) edge = 1; else if (me && Z[k] - Z[j] > 2.4) step = 1; }
        if (edge && !me) { d[k * 4] = 22; d[k * 4 + 1] = 16; d[k * 4 + 2] = 24; d[k * 4 + 3] = 215; }
        else if (me && step) { d[k * 4] = src[k * 4] * .5; d[k * 4 + 1] = src[k * 4 + 1] * .47; d[k * 4 + 2] = src[k * 4 + 2] * .55; }
      }
    }
    if (o.canvas) { const cv = document.createElement('canvas'); cv.width = W; cv.height = H; cv.getContext('2d').putImageData(img, 0, 0); return cv; }
    if (o.crop) { // trim empty margins: large poses would otherwise waste a lot of memory
      let a = W, b = H, e = 0, f = 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3]) { if (x < a) a = x; if (x > e) e = x; if (y < b) b = y; if (y > f) f = y; } if (e < a) { a = b = 0; e = f = 1; }
      const w = e - a + 1, h = f - b + 1, im = new ImageData(w, h); for (let y = 0; y < h; y++) im.data.set(d.subarray(((y + b) * W + a) * 4, ((y + b) * W + a + w) * 4), y * w * 4); return { c: bitmap(im), px: a, py: b, w, h };
    }
    return bitmap(img);
  }
  // Keep the source pixels in system memory. A GPU reset can leave transferred
  // GPU-backed bitmaps permanently transparent even after the world canvas recovers.
  function bitmap(img) {
    const offscreen = typeof OffscreenCanvas !== 'undefined';
    const c = offscreen ? new OffscreenCanvas(img.width, img.height) : document.createElement('canvas');
    if (!offscreen) { c.width = img.width; c.height = img.height; }
    c.getContext('2d', { willReadFrequently: true }).putImageData(img, 0, 0);
    return offscreen ? c.transferToImageBitmap() : c;
  }
  return { Model, render, bitmap, noise3, hash3, K };
})();
