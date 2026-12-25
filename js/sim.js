// Game simulation. No DOM in here: the UI, the AI and headless tests all drive
// it through the same order methods.
const DT = 1 / 30, SQ2 = Math.SQRT2;
const D8 = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
const LOAD = 10;

class Game {
  constructor(o) {
    this.o = o; this.n = o.size; this.map = makeMap(o.size, o.seed); this.rand = rng(o.seed + 77);
    const N = this.n * this.n; this.block = new Uint8Array(N); this.bld = new Int32Array(N); this.occG = new Int32Array(N); this.occA = new Int32Array(N);
    this.trees = this.map.trees; this.terr = this.map.terr; for (let i = 0; i < N; i++) this.block[i] = this.terr[i] >= 2 ? 1 : 0;
    this.ents = new Map(); this.units = []; this.blds = []; this.shots = []; this.clouds = []; this.events = []; this.nid = 1; this.time = 0; this.tick = 0; this.over = null;
    this.gS = new Float32Array(N); this.from = new Int32Array(N); this.stamp = new Int32Array(N); this.closed = new Int32Array(N); this.sid = 0; this.budget = 0;
    this.players = o.players.map((p, i) => ({ i, f: p.faction, ai: p.ai || null, color: p.color ?? i, res: [320, 220, 0], up: {}, sup: 0, cap: 0, tier: 1, dead: false, inc: p.ai ? DIFF[p.ai].income : 1, stat: { got: [0, 0, 0], made: 0, lost: 0, kills: 0, built: 0, razed: 0 } }));
    if (o.demo) return;
    for (const m of this.map.nodes) this.addB(m.type, -1, m.x, m.y, true).amount = m.amt;
    const slots = o.slots || (this.players.length === 2 ? [0, 2] : [0, 1, 2, 3]).sort(() => this.rand() - .5);
    this.players.forEach((p, i) => {
      const [sx, sy] = this.map.starts[slots[i]]; p.start = [sx, sy];
      this.addB('hall', i, sx - 2, sy - 2, true);
      const mine = this.nearestNode(sx, sy, 'mine');
      for (let k = 0; k < 5; k++) { const u = this.addU(FACTIONS[p.f].worker, i, sx + k - 2, sy + 3); if (mine && k < 4) this.order([u], { t: 'harvest', id: mine.id }); else { const t = this.nearestTree(sx, sy, 24); if (t >= 0) this.order([u], { t: 'harvest', i: t }); } }
      if (p.ai) p.brain = new Brain(this, p, DIFF[p.ai]);
    });
    this.recount();
  }
  ev(type, x, y, o) { if (this.events.length < 400) this.events.push(Object.assign({ type, x, y }, o)); }
  idx(x, y) { return y * this.n + x; }
  inb(x, y) { return x >= 0 && y >= 0 && x < this.n && y < this.n; }
  stat(i) { return this.block[i] || this.bld[i]; }            // statically blocked for ground
  get(id) { return this.ents.get(id); }

  // ---------- entities
  addU(type, owner, tx, ty) {
    // Alternate on actual spawns, independently of other units, queues and losses.
    const player = this.players[owner];
    const d = U[type], u = { id: this.nid++, k: 'u', type, d, owner, hp: d.hp, mhp: d.hp, mana: d.mana ? 50 : 0, dir: 2, order: null, queue: [], cd: this.rand() * .3, anim: 0, atk: -1, moving: false, path: null, tp: 0, wait: 0, blocked: 0, think: this.rand() * .4, buffs: {}, shield: 0, life: d.life || 0, carry: null, ghost: false, hidden: false, auto: 0, x: 0, y: 0 };
    this.ents.set(u.id, u); this.units.push(u); const f = this.freeNear(tx, ty, d.air); u.tx = f[0]; u.ty = f[1]; u.x = u.px = (f[0] + .5) * TILE; u.y = u.py = (f[1] + .5) * TILE; u.gx = u.tx; u.gy = u.ty; (d.air ? this.occA : this.occG)[this.idx(u.tx, u.ty)] = u.id;
    if (type === 'tinker') {
      u.female = player.nextFemale ?? false;
      player.nextFemale = !u.female;
    }
    return u;
  }
  addB(type, owner, tx, ty, done) {
    const d = B[type], b = { id: this.nid++, k: 'b', type, d, owner, tx, ty, size: d.size, x: (tx + d.size / 2) * TILE, y: (ty + d.size / 2) * TILE, mhp: d.hp, hp: done ? d.hp : d.hp * .1, done: !!done, prog: done ? 1 : 0, tier: 1, q: [], rally: null, amount: 0, inside: 0, cd: 0, think: 0, buffs: {}, shield: 0, anim: 0, born: this.time };
    this.ents.set(b.id, b); this.blds.push(b); for (let y = 0; y < d.size; y++) for (let x = 0; x < d.size; x++) this.bld[this.idx(tx + x, ty + y)] = b.id;
    if (type === 'siphon') { const v = this.blds.find(v => v.type === 'vent' && v.tx === tx && v.ty === ty); if (v) { b.vent = v.id; v.covered = b.id; b.amount = v.amount; } }
    for (const u of this.units) if (!u.d.air && !u.hidden && u.tx >= tx && u.ty >= ty && u.tx < tx + d.size && u.ty < ty + d.size) { if (u.ghost) { const f = this.freeNear(u.tx, u.ty); u.tx = f[0]; u.ty = f[1]; u.moving = true; u.path = null; } else this.settle(u, true); }
    return b;
  }
  freeNear(tx, ty, air, maxR = 14) {
    const occ = air ? this.occA : this.occG;
    for (let r = 0; r <= maxR; r++) { let best = null, bd = 1e9; for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { if (Math.max(Math.abs(x), Math.abs(y)) !== r) continue; const X = tx + x, Y = ty + y; if (!this.inb(X, Y)) continue; const i = this.idx(X, Y); if (occ[i] || (!air && this.stat(i))) continue; const d = Math.hypot(x, y); if (d < bd) { bd = d; best = [X, Y]; } } if (best) return best; }
    return [Math.max(0, Math.min(this.n - 1, tx)), Math.max(0, Math.min(this.n - 1, ty))];
  }
  release(u) { const o = u.d.air ? this.occA : this.occG, i = this.idx(u.tx, u.ty); if (o[i] === u.id) o[i] = 0; }
  goGhost(u) { if (!u.ghost) { this.release(u); u.ghost = true; } }
  settle(u, force) { // stop passing through others; claim a tile
    if (!u.ghost && !force) return; this.release(u); u.ghost = false; const f = this.freeNear(u.tx, u.ty, u.d.air);
    if (f[0] !== u.tx || f[1] !== u.ty) { u.tx = f[0]; u.ty = f[1]; u.moving = true; } u.path = null; (u.d.air ? this.occA : this.occG)[this.idx(u.tx, u.ty)] = u.id;
  }
  remove(e) {
    this.ents.delete(e.id);
    if (e.k === 'u') { if (!e.ghost) this.release(e); if (e.inside) { const m = this.get(e.inside); if (m && m.inside) m.inside--; } this.units.splice(this.units.indexOf(e), 1); }
    else {
      for (let y = 0; y < e.size; y++) for (let x = 0; x < e.size; x++) { const i = this.idx(e.tx + x, e.ty + y); if (this.bld[i] === e.id) this.bld[i] = 0; }
      if (e.vent) { const v = this.get(e.vent); if (v) { v.covered = 0; v.amount = e.amount; for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) this.bld[this.idx(v.tx + x, v.ty + y)] = v.id; } }
      this.blds.splice(this.blds.indexOf(e), 1);
      for (const u of this.units) if (u.hidden && u.inside === e.id) this.unhide(u, e);
    }
  }
  recount() {
    for (const p of this.players) { p.sup = 0; p.cap = 0; p.tier = 1; p.have = {}; }
    for (const u of this.units) this.players[u.owner].sup += u.d.sup;
    for (const b of this.blds) { if (b.owner < 0) continue; const p = this.players[b.owner]; if (b.done) { p.cap += b.d.sup; p.have[b.type] = (p.have[b.type] || 0) + 1; if (b.type === 'hall') p.tier = Math.max(p.tier, b.tier); } if (b.q[0] && b.q[0].k === 'u' && b.q[0].paidSup) p.sup += U[b.q[0].id].sup; }
    for (const p of this.players) p.cap = Math.min(p.cap, 120);
  }

  // ---------- rules
  can(p, cost) { return cost.every((c, i) => p.res[i] >= c); }
  pay(p, cost, s = 1) { cost.forEach((c, i) => p.res[i] -= c * s); }
  missing(p, req) { const m = []; if (req.tier && p.tier < req.tier) m.push(bname('hall', p.f, req.tier)); for (const b of req.b || []) if (!p.have[b]) m.push(bname(b, p.f)); if (req.up && !p.up[req.up]) { const r = UP[req.up]; if (!p.have[r.at]) m.push(bname(r.at, p.f)); m.push(r.name); } return m; }
  lvl(o, id) { return o < 0 ? 0 : this.players[o].up[id] || 0; }
  dmgOf(e) { const d = e.d; let v = d.dmg || 0; if (e.k === 'b') return v + 2 * this.lvl(e.owner, 'ranged'); if (['ranged', 'air'].includes(d.cls)) v += 2 * this.lvl(e.owner, 'ranged'); else if (['melee', 'cav', 'heavy', 'scout'].includes(d.cls)) v += 2 * this.lvl(e.owner, 'melee'); return v; }
  armOf(e) { return e.d.ar + (e.k === 'u' && e.d.cls !== 'worker' ? this.lvl(e.owner, 'armor') : 0); }
  rngOf(e) { return e.d.rng + ((e.type === 'crossbowman' || e.type === 'tower' || e.type === 'hall') && this.lvl(e.owner, 'range') ? 1 : 0); }
  hostile(a, b) { return b.owner >= 0 && a !== b.owner; }
  canHit(e, t) { return t.k === 'b' || !t.d.air || !!e.d.aa; }

  // distance in tiles from a tile to a goal rect
  gd(x, y, g) { const dx = Math.max(g.x0 - x, 0, x - g.x1), dy = Math.max(g.y0 - y, 0, y - g.y1); return Math.sqrt(dx * dx + dy * dy); }
  rect(e, r) { return e.k === 'b' ? { x0: e.tx, y0: e.ty, x1: e.tx + e.size - 1, y1: e.ty + e.size - 1, r } : { x0: e.tx, y0: e.ty, x1: e.tx, y1: e.ty, r }; }
  dist(u, t) { if (u.k === 'b') { const c = { tx: u.tx + (u.size - 1) / 2, ty: u.ty + (u.size - 1) / 2 }; return Math.max(0, this.gd(c.tx, c.ty, this.rect(t, 0)) - u.size / 2 + .5); } return this.gd(u.tx, u.ty, this.rect(t, 0)); }

  // ---------- pathfinding (A* over tiles)
  path(u, g, avoid) {
    const n = this.n, air = u.d.air, occ = air ? this.occA : this.occG, gS = this.gS, from = this.from, st = this.stamp, cl = this.closed, id = ++this.sid, s = this.idx(u.tx, u.ty);
    const hp = [], hk = []; // binary heap
    const push = (i, k) => { let c = hp.length; hp.push(i); hk.push(k); while (c) { const p = (c - 1) >> 1; if (hk[p] <= k) break; hp[c] = hp[p]; hk[c] = hk[p]; c = p; } hp[c] = i; hk[c] = k; };
    const pop = () => { const r = hp[0], i = hp.pop(), k = hk.pop(), L = hp.length; if (L) { let p = 0; for (;;) { let c = 2 * p + 1; if (c >= L) break; if (c + 1 < L && hk[c + 1] < hk[c]) c++; if (hk[c] >= k) break; hp[p] = hp[c]; hk[p] = hk[c]; p = c; } hp[p] = i; hk[p] = k; } return r; };
    const H = (x, y) => { const dx = Math.max(g.x0 - x, 0, x - g.x1), dy = Math.max(g.y0 - y, 0, y - g.y1); return Math.max(0, Math.max(dx, dy) + (SQ2 - 1) * Math.min(dx, dy) - g.r) * 1.001; };
    gS[s] = 0; st[s] = id; from[s] = -1; let best = s, bh = H(u.tx, u.ty), cnt = 0; push(s, bh);
    while (hp.length && cnt++ < 5000) {
      const c = pop(); if (cl[c] === id) continue; cl[c] = id; const cx = c % n, cy = c / n | 0;
      if (this.gd(cx, cy, g) <= g.r && (c === s || u.ghost || !occ[c])) { best = c; break; }
      const h = H(cx, cy); if (h < bh && (u.ghost || !occ[c] || c === s)) { bh = h; best = c; }
      for (let k = 0; k < 8; k++) {
        const dx = D8[k][0], dy = D8[k][1], x = cx + dx, y = cy + dy; if (x < 0 || y < 0 || x >= n || y >= n) continue; const i = y * n + x; if (cl[i] === id) continue;
        if (!air) { if (this.stat(i)) continue; if (dx && dy && (this.stat(cy * n + x) || this.stat(y * n + cx))) continue; }
        let w = dx && dy ? SQ2 : 1;
        if (!u.ghost && occ[i]) { const o = this.get(occ[i]); if (o && !o.moving) { if (avoid && Math.abs(x - u.tx) < 4 && Math.abs(y - u.ty) < 4) continue; w += 4; } else w += .6; }
        const G = gS[c] + w; if (st[i] !== id || G < gS[i]) { st[i] = id; gS[i] = G; from[i] = c; push(i, G + H(x, y)); }
      }
    }
    const out = []; for (let c = best; c !== s && c >= 0; c = from[c]) out.push(c); return out;
  }
  // Advance toward goal. 1 = arrived, 0 = on the way, 2 = cannot get closer
  go(u, g, dt) {
    let left = u.d.spd * TILE * dt * (u.buffs.slow ? .6 : 1);
    for (let it = 0; it < 3; it++) {
      if (u.moving) {
        const cx = (u.tx + .5) * TILE, cy = (u.ty + .5) * TILE, dx = cx - u.x, dy = cy - u.y, d = Math.hypot(dx, dy);
        if (d > .01) u.dir = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) & 7;
        if (d > left) { u.x += dx / d * left; u.y += dy / d * left; u.anim += left; return 0; }
        u.x = cx; u.y = cy; u.anim += d; left -= d; u.moving = false; u.wait = 0;
      }
      if (this.gd(u.tx, u.ty, g) <= g.r) { u.path = null; u.blocked = 0; return 1; }
      const key = g.x0 * 1e6 + g.y0 * 100 + g.r;
      if (!u.path || !u.path.length || (u.pk !== key && u.tp <= 0)) {
        if (u.tp > 0 && u.pk === key && u.path && !u.path.length) { if (u.partial > 3) { u.partial = 0; return 2; } }
        if (this.budget <= 0) return 0; this.budget--;
        u.path = this.path(u, g, u.blocked > 0); if (u.pk !== key) u.partial = 0; u.pk = key; u.tp = .45; u.partial = (u.partial || 0) + 1;
        if (!u.path.length) { u.path = null; u.partial = 0; u.blocked = 0; return 2; }
      }
      const nx = u.path[u.path.length - 1], air = u.d.air, occ = air ? this.occA : this.occG;
      if (!air && this.stat(nx)) { u.path = null; return 0; }
      if (!u.ghost && occ[nx] && occ[nx] !== u.id) {
        const o = this.get(occ[nx]), me = this.idx(u.tx, u.ty);
        if (o && o.owner === u.owner && !o.moving) {
          if (o.path && o.path.length && o.path[o.path.length - 1] === me) { o.path.pop(); u.path.pop();[o.tx, o.ty, u.tx, u.ty] = [u.tx, u.ty, o.tx, o.ty]; occ[nx] = u.id; occ[me] = o.id; o.moving = u.moving = true; continue; }
          if (!o.order && !o.auto && o.atk < 0 && u.order && u.order.t === 'move') this.nudge(o, nx, me);
        }
        u.wait += dt; if (u.wait > (o && o.moving ? .5 : .16)) { u.wait = 0; u.blocked = (u.blocked || 0) + 1; u.path = null; if (u.blocked > 5) { u.blocked = 0; return 2; } }
        return 0;
      }
      u.path.pop(); if (!u.ghost) { this.release(u); occ[nx] = u.id; } u.tx = nx % this.n; u.ty = nx / this.n | 0; u.moving = true; u.partial = 0;
    }
    return 0;
  }
  nudge(o, at, avoid) { const x = at % this.n, y = at / this.n | 0, occ = o.d.air ? this.occA : this.occG; for (let k = 0; k < 8; k++) { const q = (k * 3 + o.id) & 7, X = x + D8[q][0], Y = y + D8[q][1]; if (!this.inb(X, Y)) continue; const i = this.idx(X, Y); if (i === avoid || occ[i] || (!o.d.air && this.stat(i))) continue; occ[at] = 0; occ[i] = o.id; o.tx = X; o.ty = Y; o.moving = true; o.gx = X; o.gy = Y; return; } }

  // ---------- orders
  order(us, o, append) {
    us = us.filter(u => u.k === 'u' && this.get(u.id)); if (!us.length) return;
    // keep a loose formation for point orders
    const pt = ['move', 'amove', 'patrol'].includes(o.t) && us.length > 1; let spots = null;
    if (pt) { spots = this.spread(us, o.x, o.y); }
    us.forEach((u) => {
      let q = Object.assign({}, o); if (pt) { const s = spots.get(u.id); q.x = s[0]; q.y = s[1]; }
      if (append && (u.order || u.queue.length)) { u.queue.push(q); return; }
      u.queue = []; this.begin(u, q);
    });
  }
  spread(us, x, y) {
    const res = new Map(), used = new Set(); const cx = us.reduce((a, u) => a + u.tx, 0) / us.length, cy = us.reduce((a, u) => a + u.ty, 0) / us.length;
    const sorted = [...us].sort((a, b) => Math.hypot(a.tx - cx, a.ty - cy) - Math.hypot(b.tx - cx, b.ty - cy)); const R = Math.ceil(Math.sqrt(us.length)) + 5;
    for (const u of sorted) {
      let ox = u.tx - cx, oy = u.ty - cy; const m = Math.hypot(ox, oy), lim = Math.sqrt(us.length) * .62; if (m > lim) { ox *= lim / m; oy *= lim / m; }
      const wx = x + ox, wy = y + oy; let best = [x, y], bd = 1e9;
      for (let Y = Math.floor(y - R); Y <= y + R; Y++) for (let X = Math.floor(x - R); X <= x + R; X++) { if (!this.inb(X, Y)) continue; const i = this.idx(X, Y), key = i * 2 + (u.d.air ? 1 : 0); if (used.has(key) || (!u.d.air && this.stat(i))) continue; const d = Math.hypot(X - wx, Y - wy) + Math.hypot(X - x, Y - y) * .3; if (d < bd) { bd = d; best = [X, Y]; } }
      used.add(this.idx(best[0], best[1]) * 2 + (u.d.air ? 1 : 0)); res.set(u.id, best);
    }
    return res;
  }
  begin(u, o) {
    if (u.hidden) { u.next = o; return; }                 // finish mining first
    // builders remember the job they were pulled from
    const pv = u.order; if (o && ['build', 'construct', 'repair'].includes(o.t) && pv) o.back = pv.t === 'harvest' ? { t: 'harvest', i: pv.i, id: pv.id, kind: pv.kind } : pv.back;
    u.order = o; u.auto = 0; u.path = null; u.blocked = 0; u.partial = 0; u.work = 0; u.atk = u.atk > .5 && u.d.cls !== 'worker' ? u.atk : -1; u.pend = null;
    if (o && ['harvest', 'build', 'construct', 'repair'].includes(o.t)) { if (u.d.cls !== 'worker') { u.order = null; return; } this.goGhost(u); } else this.settle(u);
    if (o && o.t === 'patrol') { o.ax = u.tx; o.ay = u.ty; }
    if (o && o.x !== undefined && o.t !== 'cast') { u.gx = o.x; u.gy = o.y; } else { u.gx = u.tx; u.gy = u.ty; }
  }
  finish(u) { const o = u.queue.shift() || null; if (o) this.begin(u, o); else { u.order = null; u.path = null; this.settle(u); u.gx = u.tx; u.gy = u.ty; } }
  stop(us) { for (const u of us) { u.queue = []; if (u.hidden) { u.next = { t: 'stop' }; continue; } u.order = null; u.auto = 0; u.path = null; u.pend = null; this.settle(u); u.gx = u.tx; u.gy = u.ty; } }

  // ---------- economy
  nearestNode(tx, ty, type, maxR = 999, owner) { let b = null, bd = maxR; for (const m of this.blds) { if (m.type !== type || m.amount <= 0 || !m.done || (owner !== undefined && m.owner !== owner)) continue; const d = this.gd(tx, ty, this.rect(m, 0)); if (d < bd) { bd = d; b = m; } } return b; }
  nearestDrop(u, r) { let b = null, bd = 1e9; for (const m of this.blds) { if (m.owner !== u.owner || !m.done || !m.d.drop || (m.d.drop !== 'all' && m.d.drop !== RES[r])) continue; const d = this.gd(u.tx, u.ty, this.rect(m, 0)); if (d < bd) { bd = d; b = m; } } return b; }
  nearestTree(tx, ty, R = 16, spread = 0) {
    let best = -1, bd = 1e9; for (let y = Math.max(0, ty - R); y <= Math.min(this.n - 1, ty + R); y++) for (let x = Math.max(0, tx - R); x <= Math.min(this.n - 1, tx + R); x++) {
      const i = this.idx(x, y); if (this.trees[i] <= 0) continue; const d = Math.hypot(x - tx, y - ty) + (spread ? this.rand() * spread : 0); if (d >= bd) continue; let ok = false; for (let k = 0; k < 8 && !ok; k += 2) { const X = x + D8[k][0], Y = y + D8[k][1]; ok = this.inb(X, Y) && !this.stat(this.idx(X, Y)); } if (ok) { bd = d; best = i; }
    } return best;
  }
  harvest(u, o, dt) {
    if (u.carry && (o.ret || u.carry.n >= LOAD)) {
      const d = this.nearestDrop(u, u.carry.r); if (!d) { u.order = null; this.settle(u); return; }
      const r = this.go(u, this.rect(d, 1.5), dt);
      if (r === 1) { const p = this.players[u.owner], n = Math.round(u.carry.n * p.inc); p.res[u.carry.r] += n; p.stat.got[u.carry.r] += n; this.ev('drop', u.x, u.y, { owner: u.owner, r: u.carry.r, n }); u.carry = null; o.ret = false; if (u.queue.length || o.once) this.finish(u); } else if (r === 2) { u.order = null; this.settle(u); }
      return;
    }
    if (o.i !== undefined) {
      if (this.trees[o.i] <= 0) { const x = o.i % this.n, y = o.i / this.n | 0, t = this.nearestTree(x, y, 14, 2); u.work = 0; if (t < 0) { if (u.carry) { o.ret = true; return; } return this.finish(u); } o.i = t; u.path = null; }
      const x = o.i % this.n, y = o.i / this.n | 0, r = this.go(u, { x0: x, y0: y, x1: x, y1: y, r: 1.5 }, dt);
      if (r === 2) { o.bad = (o.bad || 0) + 1; if (o.bad > 6) return this.finish(u); const t = this.nearestTree(u.tx, u.ty, 18, 4); if (t < 0) return this.finish(u); o.i = t; return; }
      if (r === 1) { this.face(u, (x + .5) * TILE, (y + .5) * TILE); u.work = (u.work || 0) + dt; const c = (u.work % .9) / .9; if (u.chop > c) this.ev('chop', (x + .5) * TILE, (y + .5) * TILE, { u: u.id }); u.chop = c; u.atk = c; if (u.work >= 3.6) { u.work = 0; u.atk = -1; o.bad = 0; u.carry = { r: 1, n: LOAD }; this.trees[o.i] -= LOAD; if (this.trees[o.i] <= 0) this.fell(o.i); } }
      return;
    }
    let m = this.get(o.id); if (m && m.type === 'vent') m = m.covered ? this.get(m.covered) : null;
    if (!m || m.amount <= 0 || !m.done || (m.type === 'siphon' && m.owner !== u.owner)) { const ty = o.kind || 'mine', k = this.nearestNode(u.tx, u.ty, ty, 14, ty === 'siphon' ? u.owner : undefined); if (!k) { return this.finish(u); } o.id = k.id; return; }
    o.kind = m.type; const r = this.go(u, this.rect(m, 1.5), dt);
    if (r === 1) { if (m.inside < (m.type === 'mine' ? 5 : 3)) { m.inside++; u.hidden = true; u.inside = m.id; u.work = m.type === 'mine' ? 2.4 : 3.6; } else u.atk = -1; } else if (r === 2) { o.bad = (o.bad || 0) + 1; if (o.bad > 5) this.finish(u); }
  }
  fell(i) { this.trees[i] = 0; this.block[i] = 0; this.terr[i] = TERR.GRASS; this.ev('fell', (i % this.n + .5) * TILE, ((i / this.n | 0) + .5) * TILE, { i }); this.mapDirty = true; }
  unhide(u, b) { u.hidden = false; u.inside = 0; if (this.stat(this.idx(u.tx, u.ty))) { const f = this.freeNear(u.tx, u.ty); u.tx = f[0]; u.ty = f[1]; } u.x = u.px = (u.tx + .5) * TILE; u.y = u.py = (u.ty + .5) * TILE; u.moving = false; u.path = null; if (u.next) { const n = u.next; u.next = null; if (n.t === 'stop') this.stop([u]); else this.begin(u, n); } }

  canPlace(type, tx, ty, owner, ignore) {
    const d = B[type]; if (type === 'siphon') { const v = this.blds.find(v => v.type === 'vent' && v.tx === tx && v.ty === ty); return !!v && !v.covered; }
    for (let y = 0; y < d.size; y++) for (let x = 0; x < d.size; x++) { const X = tx + x, Y = ty + y; if (!this.inb(X, Y)) return false; const i = this.idx(X, Y); if (this.stat(i) || (this.occG[i] && this.occG[i] !== ignore)) return false; }
    if (type === 'hall') for (const m of this.blds) if (m.d.neutral && Math.max(m.tx - tx - 4, tx - m.tx - 3, m.ty - ty - 4, ty - m.ty - 3) < 2) return false;
    return true;
  }
  msg(owner, text, x, y) { this.ev('msg', x, y, { owner, text }); }
  resume(u, next) { u.atk = -1; if (u.queue.length) return this.finish(u); const o = next || (u.order && u.order.back); if (o) this.begin(u, o); else this.finish(u); }
  updateBuildOrder(u, o, dt) {
    // someone in the crew has already broken ground here: join in
    const at = this.get(this.bld[this.idx(o.x, o.y)]); if (at && at.type === o.b && at.owner === u.owner) return at.done ? this.resume(u) : this.begin(u, { t: 'construct', id: at.id });
    const d = B[o.b], g = { x0: o.x, y0: o.y, x1: o.x + d.size - 1, y1: o.y + d.size - 1, r: 1.5 }, r = this.go(u, g, dt), p = this.players[u.owner];
    if (r === 2) { this.msg(u.owner, 'Cannot reach the site', u.x, u.y); return this.finish(u); } if (r !== 1) return;
    if (!this.canPlace(o.b, o.x, o.y, u.owner, u.id)) { this.msg(u.owner, 'Site is blocked', u.x, u.y); return this.finish(u); }
    if (!this.can(p, d.cost)) { this.msg(u.owner, 'Not enough ' + RES_NAME[d.cost.findIndex((c, i) => p.res[i] < c)].toLowerCase(), u.x, u.y); return this.finish(u); }
    this.pay(p, d.cost); const b = this.addB(o.b, u.owner, o.x, o.y, false); this.ev('place', b.x, b.y, { owner: u.owner });
    b.grow = !!FACTIONS[p.f].grows;
    // a lone Gloamroot worker plants and leaves; a crew stays to tend the site
    const crew = this.units.some(w => w !== u && w.owner === u.owner && w.order && w.order.t === 'build' && w.order.b === o.b && w.order.x === o.x && w.order.y === o.y);
    if (b.grow && !crew) this.resume(u, o.back || this.afterBuild(u, b, true)); else this.begin(u, { t: 'construct', id: b.id });
  }
  // Pick a free spot round the site so a crew spreads out
  slot(u, b) {
    const used = new Set(); for (const w of this.units) if (w !== u && w.order && w.order.t === 'construct' && w.order.id === b.id) used.add(w.order.slot); let best = -1, bd = 1e9;
    for (let y = b.ty - 1; y <= b.ty + b.size; y++) for (let x = b.tx - 1; x <= b.tx + b.size; x++) { if (!this.inb(x, y)) continue; const i = this.idx(x, y); if (used.has(i) || this.stat(i)) continue; const d = Math.hypot(x - u.tx, y - u.ty); if (d < bd) { bd = d; best = i; } } return best;
  }
  construct(u, o, dt) {
    const b = this.get(o.id); if (!b || b.done || b.owner !== u.owner) return this.resume(u); if (o.slot === undefined) o.slot = this.slot(u, b);
    const sx = o.slot % this.n, sy = o.slot / this.n | 0, r = this.go(u, o.slot >= 0 ? { x0: sx, y0: sy, x1: sx, y1: sy, r: .1 } : this.rect(b, 1.5), dt);
    if (r === 2) { if (this.gd(u.tx, u.ty, this.rect(b, 0)) <= 1.5) o.slot = this.idx(u.tx, u.ty); else if (o.slot >= 0) o.slot = -1; else { this.msg(u.owner, 'Cannot reach the site', u.x, u.y); this.resume(u); } return; } if (r !== 1) return;
    b.hands = (b.hands || 0) + 1; const x = Math.max(b.tx, Math.min(b.tx + b.size - 1, u.tx)), y = Math.max(b.ty, Math.min(b.ty + b.size - 1, u.ty)); this.face(u, (x + .5) * TILE, (y + .5) * TILE);
    u.work = (u.work || 0) + dt; const c = (u.work % .8) / .8; if (u.atk > c) this.ev('chop', (u.x + (x + .5) * TILE) / 2, (u.y + (y + .5) * TILE) / 2); u.atk = c;
  }
  afterBuild(u, b, early) { // workers find something sensible to do next
    if (!early && b.type === 'siphon') return { t: 'harvest', id: b.id };
    if (b.type === 'hall' && !early) { const m = this.nearestNode(b.tx, b.ty, 'mine', 14); if (m) return { t: 'harvest', id: m.id }; }
    if (b.type !== 'mill' && u.order && u.order.back) return u.order.back; const t = this.nearestTree(u.tx, u.ty, 14); if (t >= 0) return { t: 'harvest', i: t }; return null;
  }
  complete(b) {
    b.done = true; b.prog = 1; const p = this.players[b.owner]; p.stat.built++; this.recount(); this.ev('built', b.x, b.y, { owner: b.owner, name: bname(b.type, p.f), id: b.id });
    for (const u of this.units) if (u.order && u.order.t === 'construct' && u.order.id === b.id) this.resume(u, this.afterBuild(u, b));
    if (b.grow && b.type === 'siphon') { const w = this.units.find(u => u.owner === b.owner && u.d.cls === 'worker' && !u.order); if (w) this.order([w], { t: 'harvest', id: b.id }); }
  }

  // ---------- production
  enqueue(b, k, id) {
    const p = this.players[b.owner]; if (!b.done || b.q.length >= 6) return 'Queue is full';
    let cost, time, req = {};
    if (k === 'u') { const d = U[id]; cost = d.cost; time = d.time; req = d.req; }
    else if (k === 'r') { const r = UP[id], l = (p.up[id] || 0); if (!r || r.at !== b.type || (r.f && r.f !== p.f)) return 'Cannot research here'; if (l >= r.max || this.blds.some(x => x.owner === b.owner && x.q.some(q => q.k === 'r' && q.id === id))) return 'Already researched'; cost = r.cost[l]; time = r.time * (1 + l * .4); req = r.req || (l ? { tier: 2 } : {}); }
    else { const t = tierUp(b, p.f); if (!t) return 'Cannot be upgraded further'; if (b.q.some(q => q.k === 't')) return 'Already upgrading'; cost = t.cost; time = t.time; req = b.type !== 'hall' ? {} : b.tier === 1 ? { b: ['barracks'] } : { b: ['smithy'] }; }
    const miss = this.missing(p, req); if (miss.length) return 'Requires ' + miss.join(', ');
    const i = cost.findIndex((c, i) => p.res[i] < c); if (i >= 0) return 'Not enough ' + RES_NAME[i].toLowerCase();
    this.pay(p, cost); b.q.push({ k, id, t: 0, total: time, cost }); return null;
  }
  cancel(b, i) { if (!b.done) { this.pay(this.players[b.owner], b.d.cost, -.75); this.ev('collapse', b.x, b.y, { size: b.size }); this.remove(b); this.recount(); return; } const q = b.q[i]; if (!q) return; this.pay(this.players[b.owner], q.cost, -1); b.q.splice(i, 1); this.recount(); }
  updateB(b, dt) {
    if (b.owner < 0) return; const p = this.players[b.owner];
    if (!b.done) { b.crew = b.hands || 0; b.hands = 0; b.rate = crewRate(b.crew, b.grow); b.active = b.rate > 0; if (b.active) { const s = dt / b.d.time * b.rate; b.prog += s; b.hp = Math.min(b.mhp, b.hp + b.mhp * .9 * s); if (b.prog >= 1) this.complete(b); } return; }
    const inc = bldIncome(b, p); // passive resource yield (Market Granary ore, Timber Maw timber)
    if (inc) { b.sold = (b.sold || 0) + dt; if (b.sold + 1e-6 >= inc.every) { b.sold = Math.max(0, b.sold - inc.every); const n = Math.round(inc.n * p.inc); p.res[inc.r] += n; p.stat.got[inc.r] += n; this.ev('income', b.x, b.y, { owner: b.owner, r: inc.r, n }); } }
    const q = b.q[0];
    if (q) {
      if (q.k === 'u' && !q.paidSup) { if (p.sup + U[q.id].sup > p.cap) { if (!b.warned) { b.warned = true; this.msg(b.owner, p.cap >= 120 ? 'Supply limit reached' : `Need more supply: build a ${bname('farm', p.f)}`, b.x, b.y); } p.capped = this.time; return; } b.warned = false; q.paidSup = true; p.sup += U[q.id].sup; }
      q.t += dt; if (q.t >= q.total) {
        b.q.shift();
        if (q.k === 'u') {
          const r = b.rally, sx = b.tx + (r ? Math.max(0, Math.min(b.size - 1, Math.floor(r.x) - b.tx)) : b.size >> 1), sy = r && r.y < b.ty ? b.ty - 1 : b.ty + b.size; const u = this.addU(q.id, b.owner, sx, Math.min(this.n - 1, sy)); p.stat.made++; this.ev('ready', u.x, u.y, { owner: b.owner, unit: q.id });
          if (r) { const e = r.id && this.get(r.id); if (u.d.cls === 'worker' && e && (e.d.neutral || e.type === 'siphon')) this.order([u], { t: 'harvest', id: e.id }); else if (u.d.cls === 'worker' && r.tree !== undefined) this.order([u], { t: 'harvest', i: r.tree }); else this.order([u], { t: 'move', x: r.x, y: r.y }); }
        } else if (q.k === 'r') { p.up[q.id] = (p.up[q.id] || 0) + 1; const extra = q.id === 'armor' && p.f === 'wick' && p.up[q.id] === 1 ? ' — Swordsmen unlocked' : ''; this.ev('research', b.x, b.y, { owner: b.owner, name: UP[q.id].name + extra }); }
        else {
          const t = b.d.tiers[b.tier]; b.tier++; b.hp += t.hp - b.mhp; b.mhp = t.hp;
          // Only this tower gains the new weapon. The shared definition also serves Spit Spires.
          if (t.volley) b.d = { ...b.d, hp: t.hp, dmg: t.dmg, volley: t.volley };
          this.ev('research', b.x, b.y, { owner: b.owner, name: bname(b.type, p.f, b.tier) });
        }
        this.recount();
      }
    }
    if (b.d.dmg) { b.cd -= dt; b.think -= dt; let t = b.tgt && this.get(b.tgt); if (t && (t.hidden || this.dist(b, t) > this.rngOf(b))) t = null; if (!t && b.think <= 0) { b.think = .3; t = this.acquire(b, this.rngOf(b)); } b.tgt = t ? t.id : 0; if (t && b.cd <= 0) { b.cd = b.d.cd; this.shoot(b, t); } }
  }

  // ---------- combat
  acquire(e, R) {
    let best = null, bs = 1e9; const c = e.k === 'b' ? { tx: e.tx + e.size / 2, ty: e.ty + e.size / 2 } : e; const slack = R + 3;
    for (const t of this.units) { if (t.owner === e.owner || t.hidden || Math.abs(t.tx - c.tx) > slack || Math.abs(t.ty - c.ty) > slack || !this.canHit(e, t)) continue; const d = this.dist(e, t); if (d > R || (e.d.minr && d < e.d.minr)) continue; const s = d + (t.d.cls === 'worker' ? 2.5 : 0) + (e.d.bonus && this.soft(t) ? -2 : 0) + (e.d.rng > 2 ? t.hp / t.mhp : 0); if (s < bs) { bs = s; best = t; } }
    if (best && e.d.cls !== 'bomb' && e.d.cls !== 'siege') return best; let bb = best, bbs = best ? bs - (e.d.cls === 'bomb' ? 0 : 2) : 1e9;
    for (const t of this.blds) { if (t.owner < 0 || t.owner === e.owner) continue; const d = this.dist(e, t); if (d > R) continue; const s = d + (t.d.dmg ? 0 : 2); if (s < bbs) { bbs = s; bb = t; } }
    return bb;
  }
  soft(t) { return t.k === 'u' && ['ranged', 'caster', 'siege'].includes(t.d.cls); }
  face(u, x, y) { if (Math.hypot(x - u.x, y - u.y) > 1) u.dir = Math.round(Math.atan2(y - u.y, x - u.x) / (Math.PI / 4)) & 7; }
  // 1 attacking, 0 closing in, 2 cannot
  fight(u, t, dt, chase = true) {
    const R = this.rngOf(u), d = this.dist(u, t); if (u.d.minr && d < u.d.minr) return 2;
    if (d <= R && !u.moving) { u.path = null; if (u.atk < 0) this.face(u, t.x, t.y); if (u.cd <= 0 && u.atk < 0) { u.cd = u.d.cd / (u.buffs.frenzy ? 1.5 : 1); u.atk = 0; u.landed = u.spelled = false; u.pend = t.id; if (u.d.moves) { u.combo = (u.combo ?? u.id * 3) + 1; u.vsB = t.k === 'b'; u.vsAir = !!t.d.air; if (!u.d.proj) this.ev('swing', u.x, u.y); } } return 1; }
    if (u.atk >= 0 && !u.moving) return 1;
    if (!chase) return u.moving ? (this.go(u, this.rect(t, R), dt), 0) : 2; const r = this.go(u, this.rect(t, R), dt); return r === 2 ? 2 : 0;
  }
  strike(u, t) {
    const d = u.d; if (d.cls === 'bomb') { this.burst(u.x, u.y, d.splash, d.dmg, u, false, 3); this.ev('burst', u.x, u.y); u.hp = 0; this.kill(u, null); return; }
    if (d.proj) return this.shoot(u, t);
    this.ev('hit', (u.x + t.x) / 2, (u.y + t.y) / 2 - 8, { heavy: d.cls === 'heavy' || d.cls === 'cav' || (u.type === 'swordsman' && (u.vsB ? u.combo % 5 & 1 : u.combo % 5 === 4)) });
    let v = this.dmgOf(u); if (d.bonus && this.soft(t)) v += 6; this.hurt(t, v, u);
    if (d.splash) for (const o of [...this.units]) if (o !== t && this.hostile(u.owner, o) && !o.hidden && !o.d.air && Math.hypot(o.x - t.x, o.y - t.y) < d.splash * TILE * 1.4) this.hurt(o, v * .5, u);
  }
  shoot(e, t) {
    const d = e.d, sp = { bolt: 480, quill: 400, shell: 230, bile: 210, spark: 330, thorn: 300, spore: 300, arc: 700, dust: 260 }[d.proj]; const z = e.k === 'b' ? 46 : d.air ? 44 : 14;
    const shot = { x: e.x, y: e.y, z0: z, sx: e.x, sy: e.y, tx: t.x, ty: t.y, tid: d.splash ? 0 : t.id, tz: t.k === 'b' ? 14 : t.d.air ? 40 : 10, src: e.id, owner: e.owner, dmg: this.dmgOf(e), splash: d.splash, poison: d.poison, kind: d.proj === 'bolt' && e.k === 'b' && this.players[e.owner].f === 'gloam' ? 'bile' : d.proj, sp, t: 0, cls: d.cls, T: Math.max(.08, Math.hypot(t.x - e.x, t.y - e.y) / sp) };
    // Keep the firing direction even if the crew turns or dies while the round is airborne.
    if (d.proj === 'shell' || d.proj === 'arc') shot.dir = e.dir;
    if (d.volley) for (let i = 0; i < d.volley; i++) this.shots.push({ ...shot, bow: i });
    else this.shots.push(shot);
    this.ev('shot', e.x, e.y, { kind: d.proj, dir: e.dir });
  }
  updateShot(s, dt) {
    s.t += dt; const t = s.tid && this.get(s.tid); if (t) { s.tx = t.x; s.ty = t.y; } const f = Math.min(1, s.t / s.T); s.x = s.sx + (s.tx - s.sx) * f; s.y = s.sy + (s.ty - s.sy) * f; if (f < 1) return true; const src = this.get(s.src);
    if (s.splash) { this.burst(s.tx, s.ty, s.splash, s.dmg, src || { owner: s.owner }, true, 1.7); this.ev(s.kind === 'bile' ? 'splat' : 'boom', s.tx, s.ty); if (s.poison) this.clouds.push({ x: s.tx, y: s.ty, r: s.splash * .9, dps: s.poison / 2.5, t: 2.5, owner: s.owner, src: s.src, kind: 'acid' }); }
    else if (t) { let v = s.dmg; if (t.k === 'b') v *= s.cls === 'air' ? .8 : .45; this.hurt(t, v, src || { owner: s.owner }); this.ev('tick', s.tx, s.ty, { kind: s.kind }); }
    return false;
  }
  burst(x, y, r, dmg, src, fall, vsB = 1) {
    for (const u of [...this.units]) if (this.hostile(src.owner, u) && !u.hidden && !u.d.air) { const d = Math.hypot(u.x - x, u.y - y) / TILE; if (d <= r + .3) this.hurt(u, dmg * (fall ? 1 - .5 * d / (r + .3) : 1), src, .5); }
    for (const b of [...this.blds]) if (this.hostile(src.owner, b) && this.gd(x / TILE - .5, y / TILE - .5, this.rect(b, 0)) <= r) this.hurt(b, dmg * vsB, src, .5);
  }
  hurt(t, v, src, pierce = 1, flat) {
    if (t.hp <= 0 || t.owner < 0) return; if (!flat) { v *= .85 + this.rand() * .3; v = Math.max(v * .25, v - this.armOf(t) * pierce); }
    if (t.shield > 0) { const a = Math.min(t.shield, v); t.shield -= a; v -= a; }
    t.hp -= v; t.hitT = this.time; const p = this.players[t.owner]; if (t.k === 'b' || t.d.cls === 'worker' || !p.ai) if (!p.hitAt || this.time - p.hitAt > 6) this.ev('alarm', t.x, t.y, { owner: t.owner, b: t.k === 'b' });
    p.hitAt = this.time; if (t.k === 'b' || t.d.cls === 'worker') { p.raid = { x: t.x / TILE | 0, y: t.y / TILE | 0, t: this.time }; }
    if (t.hp <= 0) { if (src && src.owner !== undefined && src.owner !== t.owner) { const s = this.players[src.owner].stat; t.k === 'b' ? s.razed++ : s.kills++; } this.kill(t, src); return; }
    if (t.k === 'u' && src && src.k && src.hp > 0 && t.d.cls !== 'worker') { if (!t.order && !t.auto && this.canHit(t, src)) t.auto = src.id; for (const o of this.units) if (o.owner === t.owner && !o.order && !o.auto && o.d.cls !== 'worker' && Math.abs(o.tx - t.tx) < 6 && Math.abs(o.ty - t.ty) < 6 && this.canHit(o, src)) o.auto = src.id; }
  }
  kill(e, src) {
    if (!this.get(e.id)) return; if (e.k === 'u') { this.players[e.owner].stat.lost++; this.ev('die', e.x, e.y, { unit: e.type, female: e.female, dir: e.dir, owner: e.owner, air: e.d.air, load: e.carry?.r, from: src && src.x !== undefined ? Math.atan2(e.y - src.y, e.x - src.x) : undefined }); } else this.ev('collapse', e.x, e.y, { size: e.size, owner: e.owner }); this.remove(e);
    this.recount();
  }

  // ---------- spells
  spellReady(u, s) { const S = SP[s]; return !S.need || this.lvl(u.owner, S.need); }
  cast(u, S, o) {
    if (u.mana < S.mana) return; u.mana -= S.mana; u.atk = 0; u.pend = null; u.cd = Math.max(u.cd, u.d.moves ? u.d.cd : .8); if (u.d.moves) { u.combo = (u.combo ?? u.id * 3) + 1; u.landed = u.spelled = true; } const t = o.id && this.get(o.id); const x = t ? t.x : (o.x + .5) * TILE, y = t ? t.y : (o.y + .5) * TILE; this.face(u, x, y); this.ev('spell', x, y, { s: S.id, r: S.r || 0, fx: u.x, fy: u.y });
    if (S.id === 'aegis') { t.shield = 50; t.buffs.aegis = 14; } if (S.id === 'frenzy') t.buffs.frenzy = 10;
    if (S.id === 'flare') { for (const e of [...this.units]) if (this.hostile(u.owner, e) && !e.hidden && Math.hypot(e.x - x, e.y - y) < (S.r + .3) * TILE) this.hurt(e, 45, u, 0); }
    if (S.id === 'rot') this.clouds.push({ x, y, r: S.r, dps: 9, t: 6, owner: u.owner, src: u.id, kind: 'rot' });
    if (S.id === 'raise') for (let i = 0; i < 2; i++) { const th = this.addU('thrall', u.owner, x / TILE | 0, y / TILE | 0); this.ev('spell', th.x, th.y, { s: 'raise', r: .6 }); }
  }
  // A healing aura marks everyone near its owner. Several healers overlap without adding up.
  mendAround(u, dt) {
    if ((u.auraT = (u.auraT || 0) - dt) > 0) return; const { r, hps } = u.d.aura; u.auraT = .25; u.mending = false;
    for (const o of this.units) if (o.owner === u.owner && !o.hidden && Math.hypot(o.x - u.x, o.y - u.y) <= r * TILE) { o.mendT = this.time + .35; o.mendBy = hps; if (o.hp < o.mhp) u.mending = true; }
  }
  autocast(u) {
    const ai = this.players[u.owner].ai, near = R => this.units.filter(o => o.owner === u.owner && !o.hidden && o !== u && Math.abs(o.tx - u.tx) <= R && Math.abs(o.ty - u.ty) <= R);
    const foes = R => this.units.filter(o => o.owner !== u.owner && !o.hidden && Math.abs(o.tx - u.tx) <= R && Math.abs(o.ty - u.ty) <= R);
    if (ai) for (const s of u.d.spells) { const S = SP[s]; if (S.auto || u.mana < S.mana || !this.spellReady(u, s)) continue; const F = foes(7); if (F.length < 3 && s !== 'aegis') continue;
      if (S.tgt === 'area') { let b = null, bc = s === 'raise' ? 0 : 2; for (const f of F) { const c = F.filter(o => Math.hypot(o.tx - f.tx, o.ty - f.ty) <= S.r).length; if (c > bc) { bc = c; b = f; } } if (b) { this.cast(u, S, s === 'raise' ? { x: u.tx, y: u.ty } : { x: b.tx, y: b.ty }); return true; } }
      else { const t = near(5).find(o => !o.shield && this.time - (o.hitT || -9) < 1.5 && o.d.cls !== 'worker'); if (t) { this.cast(u, S, { id: t.id }); return true; } } }
    const S = SP[u.d.spells.find(s => SP[s].auto)]; if (!S || u.mana < S.mana) return false;
    const t = near(5).find(o => o.atk >= 0 && !o.buffs.frenzy && o.d.cls !== 'worker' && o.d.cls !== 'bomb'); if (t) { this.cast(u, S, { id: t.id }); return true; }
    return false;
  }

  // ---------- unit brain
  updateU(u, dt) {
    u.px = u.x; u.py = u.y; u.cd -= dt; u.tp -= dt; u.think -= dt; if (u.d.mana && u.mana < 100) u.mana = Math.min(100, u.mana + 1.1 * dt);
    if (u.life) { u.life -= dt; if (u.life <= 0) { this.kill(u); return; } }
    for (const k in u.buffs) { u.buffs[k] -= dt; if (u.buffs[k] <= 0) { delete u.buffs[k]; if (k === 'aegis') u.shield = 0; } }
    if (u.d.aura && !u.hidden) this.mendAround(u, dt);
    const rg = (u.d.regen || 0) + (this.lvl(u.owner, 'regen') ? 1.3 : 0) + (u.mendT > this.time ? u.mendBy : 0); if (rg && u.hp < u.mhp) u.hp = Math.min(u.mhp, u.hp + rg * dt);
    if (u.hidden) {
      u.work -= dt;
      if (u.work <= 0) { const m = this.get(u.inside); if (m) { m.inside--; const n = Math.min(LOAD, m.amount); m.amount -= n; if (n > 0) u.carry = { r: m.d.node, n }; if (m.amount <= 0) { if (m.type === 'mine') { this.ev('collapse', m.x, m.y, { size: 3 }); this.remove(m); } else if (n > 0) this.msg(u.owner, 'An aether vent has run dry', m.x, m.y); } } if (u.hidden) this.unhide(u, m); if (u.order && u.order.t === 'harvest') u.order.ret = !!u.carry; }
      return;
    }
    const o = u.order;
    if (u.atk >= 0 && !(o && ['harvest', 'repair', 'construct'].includes(o.t))) { const was = u.atk; u.atk += dt / swingOf(u.d); if (was < .5 && u.atk >= .5 && u.pend) { const t = this.get(u.pend); u.pend = null; u.landed = true; if (t && !t.hidden && this.dist(u, t) <= this.rngOf(u) + 1.6) this.strike(u, t); if (u.hp <= 0) return; } if (u.atk >= 1) u.atk = -1; }
    if (u.d.spells && u.think <= 0 && u.atk < 0 && !u.moving && (!o || o.t !== 'cast') && this.autocast(u)) { u.think = .5; return; }
    if (!o) return this.idle(u, dt);
    switch (o.t) {
      case 'move': { const r = this.go(u, { x0: o.x, y0: o.y, x1: o.x, y1: o.y, r: .1 }, dt); if (r) this.finish(u); break; }
      case 'amove': case 'patrol': {
        let t = u.auto && this.get(u.auto); if (t && (t.hidden || this.dist(u, t) > u.d.sight + 3)) t = null;
        if (u.think <= 0) { u.think = .35 + this.rand() * .15; if (!t || t.k === 'b' || (this.dist(u, t) > this.rngOf(u) && u.atk < 0)) { const a = this.acquire(u, Math.max(this.rngOf(u), u.d.sight - 1)); if (a && (!t || a !== t)) { t = a; u.path = u.moving ? u.path : null; } } }
        u.auto = t ? t.id : 0;
        if (t) { const r = this.fight(u, t, dt); if (r === 2) { u.auto = 0; u.think = .6; if (u.d.minr && this.dist(u, t) < u.d.minr) { u.think = .2; } } }
        else { const r = this.go(u, { x0: o.x, y0: o.y, x1: o.x, y1: o.y, r: .1 }, dt); if (r === 1 || r === 2) { if (o.t === 'patrol') { [o.x, o.y, o.ax, o.ay] = [o.ax, o.ay, o.x, o.y]; } else this.finish(u); } }
        break;
      }
      case 'attack': { const t = this.get(o.id); if (!t || t.hp <= 0 || !this.canHit(u, t)) { this.finish(u); break; } if (t.hidden) break; const r = this.fight(u, t, dt); if (r === 2) { u.bad = (u.bad || 0) + 1; if (u.bad > 40) { u.bad = 0; this.finish(u); } } else u.bad = 0; break; }
      case 'hold': { if (u.moving) { this.go(u, { x0: u.tx, y0: u.ty, x1: u.tx, y1: u.ty, r: .1 }, dt); break; } let t = u.auto && this.get(u.auto); if (!t || t.hidden || this.dist(u, t) > this.rngOf(u)) t = u.think <= 0 ? (u.think = .3, this.acquire(u, this.rngOf(u))) : null; u.auto = t ? t.id : 0; if (t) this.fight(u, t, dt, false); break; }
      case 'harvest': this.harvest(u, o, dt); break;
      case 'build': this.updateBuildOrder(u, o, dt); break;
      case 'construct': this.construct(u, o, dt); break;
      case 'repair': {
        const t = this.get(o.id); if (!t || t.owner !== u.owner || (t.done && t.hp >= t.mhp)) { u.atk = -1; this.finish(u); break; } if (!t.done) { this.begin(u, { t: 'construct', id: t.id }); break; } const r = this.go(u, this.rect(t, 1.5), dt); if (r === 2) { this.finish(u); break; } if (r !== 1) break;
        this.face(u, t.x, t.y); u.work = (u.work || 0) + dt; u.atk = (u.work % .8) / .8; const p = this.players[u.owner], h = 14 * dt; u.debt = (u.debt || 0) + h * .12; if (u.debt >= 1) { if (p.res[1] < 1) { this.finish(u); break; } p.res[1]--; u.debt--; this.ev('chop', u.x, u.y); } t.hp = Math.min(t.mhp, t.hp + h); break;
      }
      case 'cast': { const S = SP[o.s], t = o.id && this.get(o.id); if ((o.id && !t) || u.mana < S.mana) { this.finish(u); break; } const g = t ? this.rect(t, S.rng) : { x0: o.x, y0: o.y, x1: o.x, y1: o.y, r: S.rng }; const r = this.go(u, g, dt); if (r === 1) { this.cast(u, S, o); this.finish(u); } else if (r === 2) this.finish(u); break; }
    }
  }
  idle(u, dt) {
    if (u.moving) { this.go(u, { x0: u.tx, y0: u.ty, x1: u.tx, y1: u.ty, r: .1 }, dt); return; }
    if (u.d.cls === 'worker') return; let t = u.auto && this.get(u.auto);
    if (t && (t.hidden || Math.hypot(u.tx - u.gx, u.ty - u.gy) > 10 || !this.canHit(u, t))) t = null;
    if (u.think <= 0) { u.think = .4 + this.rand() * .2; if (!t || this.dist(u, t) > this.rngOf(u)) { const a = this.acquire(u, Math.max(this.rngOf(u), u.d.cls === 'bomb' ? 4 : 6)); if (a && !(a.k === 'b' && !a.d.dmg && u.d.cls === 'bomb')) t = a; } }
    if (t) { u.auto = t.id; if (this.fight(u, t, dt) === 2) { u.auto = 0; u.think = .6; } }
    else { u.auto = 0; if (Math.hypot(u.tx - u.gx, u.ty - u.gy) > 2.5) { if (this.go(u, { x0: u.gx, y0: u.gy, x1: u.gx, y1: u.gy, r: 1.5 }, dt) === 2) { u.gx = u.tx; u.gy = u.ty; } } else u.path = null; }
  }

  step() {
    const dt = DT; this.time += dt; this.tick++; this.budget = 14;
    // rotate the update order so the path budget is shared fairly
    const us = [...this.units], off = us.length ? (this.tick * 7) % us.length : 0; for (let i = 0; i < us.length; i++) { const u = us[(i + off) % us.length]; if (u.hp > 0 && this.ents.has(u.id)) this.updateU(u, dt); }
    for (const b of [...this.blds]) if (this.ents.has(b.id)) this.updateB(b, dt);
    this.shots = this.shots.filter(s => this.updateShot(s, dt));
    this.clouds = this.clouds.filter(c => { c.t -= dt; c.a = (c.a || 0) + dt; if (c.a >= .5) { c.a -= .5; for (const u of [...this.units]) if (this.hostile(c.owner, u) && !u.hidden && !u.d.air && Math.hypot(u.x - c.x, u.y - c.y) < (c.r + .3) * TILE) this.hurt(u, c.dps * .5, this.get(c.src) || { owner: c.owner }, 0, true); } return c.t > 0; });
    if (this.o.demo) return;
    for (const p of this.players) if (p.brain && !p.dead) p.brain.update(dt);
    if (this.tick % 30 === 0) {
      for (const p of this.players) if (!p.dead && !this.blds.some(b => b.owner === p.i)) { p.dead = true; this.ev('defeat', 0, 0, { owner: p.i }); for (const u of this.units.filter(u => u.owner === p.i)) this.kill(u); }
      const live = this.players.filter(p => !p.dead); if (!this.over && live.length <= 1) this.over = { winner: live[0] ? live[0].i : -1 };
    }
  }
}
