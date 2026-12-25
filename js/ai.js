// Computer opponent. Uses the same orders and pays the same prices as the
// player; only Ruthless gets a stated +25% on deliveries.
class Brain {
  constructor(g, p, d) { this.g = g; this.p = p; this.d = d; this.t = g.rand(); this.wave = d.wave; this.next = d.first; this.attacking = null; this.stay = 0; this.scouted = 0; }
  update(dt) { this.t -= dt; if (this.t > 0) return; this.t = this.d.think * (.9 + this.g.rand() * .2); this.run(); }
  run() {
    const g = this.g, p = this.p, me = p.i; const mine = g.units.filter(u => u.owner === me); this.W = mine.filter(u => u.d.cls === 'worker'); this.A = mine.filter(u => u.d.cls !== 'worker' && !u.life); this.Bs = g.blds.filter(b => b.owner === me);
    this.hall = this.Bs.find(b => b.type === 'hall' && b.done) || this.Bs[0]; if (!this.hall) return;
    this.reserve = [0, 0, 0]; this.eco(); this.build(); this.train(); this.war();
  }
  cnt(t, done) { return this.Bs.filter(b => b.type === t && (!done || b.done)).length + (done ? 0 : this.W.filter(u => u.order && u.order.t === 'build' && u.order.b === t).length); }
  eco() {
    const g = this.g, h = this.hall; const jobs = { mine: [], tree: [], siphon: [] }, idle = [];
    for (const u of this.W) { const o = u.order; if (!o) idle.push(u); else if (o.t === 'harvest') { if (o.i !== undefined) jobs.tree.push(u); else { const m = g.get(o.id); (m && (m.type === 'siphon') ? jobs.siphon : jobs.mine).push(u); } } }
    const siph = this.Bs.find(b => b.type === 'siphon' && b.done && b.amount > 0), W = this.W.length; const R = this.p.res, wantS = siph && R[2] < 350 ? (W > 10 ? 3 : 2) : 0, wantM = Math.min(16, Math.ceil((W - wantS) * (R[1] > 450 ? .85 : R[1] > 220 ? .7 : .56)));
    let mine = null, bd = 1e9; for (const m of g.blds) if (m.type === 'mine' && m.amount > 0) for (const H of this.Bs) if (H.type === 'hall' && H.done) { const d = Math.hypot(H.x - m.x, H.y - m.y) / TILE + m.inside * .5; if (d < bd) { bd = d; mine = m; } } this.mineD = bd; this.low = !mine || bd > 14 || mine.amount < 2600;
    const send = (u, k) => { if (k === 'mine' && !mine) k = 'tree'; if (k === 'siphon') g.order([u], { t: 'harvest', id: siph.id }); else if (k === 'mine') g.order([u], { t: 'harvest', id: mine.id }); else { const near = this.Bs.filter(b => b.done && b.d.drop); const b = near[u.id % near.length] || h; const t = g.nearestTree(b.tx + 1, b.ty + 1, 24, 2); if (t >= 0) g.order([u], { t: 'harvest', i: t }); else if (mine) g.order([u], { t: 'harvest', id: mine.id }); } };
    const useM = !!mine;
    for (const u of idle) { if (jobs.siphon.length < wantS) { jobs.siphon.push(u); send(u, 'siphon'); } else if (useM && jobs.mine.length < wantM) { jobs.mine.push(u); send(u, 'mine'); } else { jobs.tree.push(u); send(u, 'tree'); } }
    const free = a => a.find(u => !u.carry && !u.hidden);
    if (jobs.siphon.length < wantS) { const u = free(jobs.tree.length > 3 ? jobs.tree : jobs.mine); if (u) send(u, 'siphon'); } else if (useM && jobs.mine.length < wantM - 1 && jobs.tree.length > 2) { const u = free(jobs.tree); if (u) send(u, 'mine'); } else if (siph && !wantS && jobs.siphon.length) { const u = free(jobs.siphon); if (u) send(u, 'mine'); } else if (jobs.mine.length > wantM + 1) { const u = free(jobs.mine); if (u) send(u, 'tree'); }
    // crews: replace lost builders, and double up on the big structures
    for (const b of this.Bs) { if (b.done) continue; const n = this.W.filter(u => u.order && ((u.order.t === 'construct' && u.order.id === b.id) || (u.order.t === 'build' && u.order.b === b.type))).length, want = this.d.up && W > 10 && ['hall', 'barracks', 'stable'].includes(b.type) ? 2 : b.grow ? 0 : 1; if (n < want) { const u = free(jobs.tree) || free(jobs.mine); if (u) g.order([u], { t: 'construct', id: b.id }); break; } }
    // repairs
    const hurt = this.Bs.find(b => b.done && b.hp < b.mhp * .75); if (hurt && this.W.filter(u => u.order && u.order.t === 'repair').length < 2) { const u = free(jobs.tree) || free(jobs.mine); if (u) g.order([u], { t: 'repair', id: hurt.id }); }
  }
  spot(type) {
    const g = this.g, s = B[type].size, h = this.hall;
    if (type === 'siphon') { const v = g.blds.filter(b => b.type === 'vent' && !b.covered).sort((a, b) => Math.hypot(a.x - h.x, a.y - h.y) - Math.hypot(b.x - h.x, b.y - h.y))[0]; return v && Math.hypot(v.x - h.x, v.y - h.y) < 26 * TILE ? [v.tx, v.ty] : null; }
    let cx = h.tx + 2, cy = h.ty + 2, r0 = 4;
    if (type === 'hall') { const ms = g.blds.filter(m => m.type === 'mine' && m.amount > 1500 && !g.blds.some(b => b.type === 'hall' && Math.hypot(b.x - m.x, b.y - m.y) < 11 * TILE)).sort((a, b) => Math.hypot(a.x - h.x, a.y - h.y) - Math.hypot(b.x - h.x, b.y - h.y)); if (!ms[0]) return null; cx = ms[0].tx + 1; cy = ms[0].ty + 1; }
    if (type === 'mill') { const t = g.nearestTree(cx, cy, 24); if (t >= 0) { cx = Math.round(cx * .3 + (t % g.n) * .7); cy = Math.round(cy * .3 + (t / g.n | 0) * .7); r0 = 0; } }
    const c = g.n / 2, dx = Math.sign(c - cx), dy = Math.sign(c - cy); if (type === 'tower') { cx += dx * 6; cy += dy * 6; r0 = 0; }
    let best = null, bd = 1e9; const gap = type === 'farm' || type === 'tower' ? 1 : 1;
    for (let y = cy - 15; y <= cy + 15; y++) for (let x = cx - 15; x <= cx + 15; x++) {
      const d = Math.hypot(x + s / 2 - cx, y + s / 2 - cy) + g.rand() * 1.5 + (type === 'farm' ? (Math.sign(x - cx) === dx ? 2 : 0) + (Math.sign(y - cy) === dy ? 2 : 0) : 0); if (d < r0 + s / 2 || d >= bd || !g.canPlace(type, x, y, this.p.i)) continue;
      let ok = true; for (let j = -gap; j < s + gap && ok; j++) for (let i = -gap; i < s + gap; i++) { if (!g.inb(x + i, y + j)) { ok = false; break; } const b = g.bld[g.idx(x + i, y + j)]; if (b) { ok = false; break; } }
      if (ok) for (const m of g.blds) if (m.d.neutral || m.type === 'siphon') { const d1 = Math.hypot(m.x - h.x, m.y - h.y), px = (x + s / 2) * TILE, py = (y + s / 2) * TILE; if (d1 < 14 * TILE && type !== 'hall' && Math.hypot(px - h.x, py - h.y) + Math.hypot(px - m.x, py - m.y) < d1 * 1.12) { ok = false; break; } }
      if (ok) { bd = d; best = [x, y]; }
    }
    return best;
  }
  want() {
    const c = t => this.cnt(t), p = this.p, W = this.W.length, L = [], T = this.g.time, hard = this.d.think < 1; const q = this.Bs.reduce((a, b) => a + b.q.filter(x => x.k === 'u').length, 0);
    if (!c('hall')) return ['hall'];
    const pend = this.Bs.filter(b => b.type === 'farm' && !b.done).length + this.W.filter(u => u.order && u.order.b === 'farm').length; if (p.cap + pend * 8 < 120 && p.cap + pend * 8 - p.sup - q < 4 + this.cnt('barracks', 1) * 2 + (p.tier > 1 ? 4 : 0)) L.push('farm');
    if (W >= 7 && !c('barracks')) L.push('barracks'); if (c('barracks') && !c('mill')) L.push('mill'); if (c('mill') && W >= 9 && !c('smithy')) L.push('smithy'); if (c('smithy') && !c('siphon')) L.push('siphon');
    if (c('smithy') && c('barracks') < 2 && T > 200) L.push('barracks'); if (T > 260 && c('tower') < (hard ? 2 : 1) && p.have.mill) L.push('tower');
    if (p.tier >= 2) { if (!c('stable')) L.push('stable'); if (!c('sanctum') && c('siphon')) L.push('sanctum'); } if (p.tier >= 3 && !c('aviary')) L.push('aviary');
    if ((this.low || T > 560) && c('hall') < (this.d.workers > 12 ? 2 : 1) + (this.low ? 1 : 0) && !this.Bs.some(b => b.type === 'hall' && !b.done)) L.unshift('hall');
    if (T > 800 && p.res[0] > 600 && c('barracks') < 3) L.push('barracks'); return L;
  }
  build() {
    const g = this.g, p = this.p, going = this.W.filter(u => u.order && u.order.t === 'build');
    // keep the price of buildings whose worker is still walking there
    for (const u of going) B[u.order.b].cost.forEach((c, i) => this.reserve[i] += c); if (going.length >= 2) return;
    for (const t of this.want().slice(0, 2)) {
      if (g.missing(p, B[t].req).length) continue; const cost = B[t].cost; if (!this.ok(cost)) { cost.forEach((c, i) => this.reserve[i] = Math.max(this.reserve[i], c)); break; }
      const s = this.spot(t); if (!s) continue; const u = this.W.filter(u => !u.hidden && (!u.order || u.order.t === 'harvest')).sort((a, b) => Math.hypot(a.tx - s[0], a.ty - s[1]) + (a.carry ? 6 : 0) - Math.hypot(b.tx - s[0], b.ty - s[1]) - (b.carry ? 6 : 0))[0]; if (u) g.order([u], { t: 'build', b: t, x: s[0], y: s[1] }); break;
    }
    // Concord: put spare ore into one granary at a time. It pays back slowly, so buying early costs matches
    if (this.d.up && p.tier >= 2 && g.time > 420 && p.res[0] > 500 && !this.Bs.some(b => b.type === 'farm' && b.q.length)) { const b = this.Bs.find(b => b.type === 'farm' && b.done && tierUp(b, p.f)); if (b && this.ok(tierUp(b, p.f).cost)) g.enqueue(b, 't'); }
    if (this.d.up && p.tier >= 2 && p.res[0] > 400 && !this.Bs.some(b => b.type === 'tower' && b.q.length)) {
      const tower = this.Bs.find(b => b.type === 'tower' && b.done && tierUp(b, p.f));
      if (tower && this.ok(tierUp(tower, p.f).cost)) g.enqueue(tower, 't');
    }
    const h = this.hall; if (h.type !== 'hall' || h.q.some(q => q.k === 't')) return; const T = B.hall.tiers[h.tier];
    if (T && this.W.length >= 11 && p.have.smithy && this.A.length >= 4 && (h.tier === 1 || (p.have.siphon && g.time > 420))) { if (g.enqueue(h, 't')) T.cost.forEach((c, i) => this.reserve[i] = Math.max(this.reserve[i], c)); }
  }
  ok(cost, tight) { return cost.every((c, i) => !c || this.p.res[i] - c >= (tight ? 0 : this.reserve[i])); }
  train() {
    const g = this.g, p = this.p, F = FACTIONS[p.f], T = g.time; const danger = p.raid && T - p.raid.t < 15, broke = this.mineD > 14 && this.reserve[0] > 0, weak = !broke && (danger || this.A.length < 3);
    for (const h of this.Bs) if (h.type === 'hall' && h.done && !h.q.length) { const queued = this.Bs.reduce((a, b) => a + b.q.filter(q => q.id === F.worker).length, 0); if (this.W.length + queued < this.d.workers + (this.cnt('hall', 1) > 1 ? 4 : 0) && this.ok(U[F.worker].cost, this.W.length < 14)) g.enqueue(h, 'u', F.worker); }
    const by = {}; for (const u of this.A) by[u.d.cls] = (by[u.d.cls] || 0) + 1; const goal = { melee: 5, ranged: 5, scout: T < 240 ? 1 : 0, bomb: T > 300 ? 1 : 0, cav: 4, siege: 2, caster: 2, air: 2.5, heavy: 2 };
    for (const b of this.Bs) { if (!b.done || b.q.length > (p.res[0] > 700 ? 1 : 0)) continue; const opts = F.units.map(i => U[i]).filter(d => d.from === b.type && d.cls !== 'worker' && !g.missing(p, d.req).length && goal[d.cls]).sort((x, y) => (by[x.cls] || 0) / goal[x.cls] - (by[y.cls] || 0) / goal[y.cls] || (weak ? x.cost[0] - y.cost[0] : y.dmg - x.dmg)); for (const d of opts.slice(0, 2)) if (this.ok(d.cost, weak)) { if (!g.enqueue(b, 'u', d.id)) by[d.cls] = (by[d.cls] || 0) + 1; break; } }
    if (this.d.up && this.A.length > 6) for (const b of this.Bs) if (b.done && ['smithy', 'mill', 'sanctum'].includes(b.type) && !b.q.length) for (const r of Object.values(UP)) { if (r.at !== b.type || (r.f && r.f !== p.f)) continue; const l = p.up[r.id] || 0; if (l < r.max && this.ok(r.cost[l]) && !g.enqueue(b, 'r', r.id)) break; }
  }
  war() {
    const g = this.g, p = this.p, h = this.hall, T = g.time, c = g.n / 2; const dx = c - h.tx, dy = c - h.ty, L = Math.hypot(dx, dy) || 1, gx = Math.round(h.tx + 2 + dx / L * 9), gy = Math.round(h.ty + 2 + dy / L * 9); const val = a => a.reduce((s, u) => s + u.d.sup, 0);
    const scout = this.A.find(u => u.d.cls === 'scout'); if (scout && !scout.order && this.scouted < 3) { this.scouted++; const m = g.map.starts[(this.scouted + p.i) % 4]; g.order([scout], { t: 'move', x: m[0] + 6, y: m[1] + 6 }); }
    if (p.raid && T - p.raid.t < 4 && Math.hypot(p.raid.x - h.tx, p.raid.y - h.ty) < 26) { const d = this.A.filter(u => (!this.attacking || Math.hypot(u.tx - h.tx, u.ty - h.ty) < 24) && !u.auto && !(u.order && u.order.def)); if (d.length) g.order(d, { t: 'amove', x: p.raid.x, y: p.raid.y, def: 1 }); if (!this.attacking) return; }
    const keepHome = Math.floor(this.A.length * this.d.homeFraction);
    if (this.attacking) {
      const team = this.A.filter(u => this.team.has(u.id)); if (!team.length || (this.d.up && val(team) < this.start * .3)) { this.attacking = null; if (team.length) g.order(team, { t: 'move', x: gx, y: gy }); this.next = T + this.d.regroup; return; }
      // regroup if strung out, otherwise push on to the next building
      const idle = team.filter(u => !u.order && !u.auto); if (idle.length > team.length * .4) { const t = this.target(team[0]); if (t) g.order(idle, { t: 'amove', x: t[0], y: t[1] }); }
      const reinforcements = this.A.filter(u => !this.team.has(u.id)).slice(keepHome);
      if (val(reinforcements) >= 8) for (const u of reinforcements) if (!u.order) { this.team.add(u.id); g.order([u], { t: 'amove', x: team[0].tx, y: team[0].ty }); }
      return;
    }
    if (T > this.next && val(this.A) >= Math.min(this.wave, 60) || p.sup > 112) { const team = this.A.filter(u => u.d.cls !== 'scout').slice(keepHome); const t = team[0] && this.target(team[0]); if (t) { this.attacking = true; this.team = new Set(team.map(u => u.id)); this.start = val(team); this.wave += this.d.grow; g.order(team, { t: 'amove', x: t[0], y: t[1] }); } return; }
    const stray = this.A.filter(u => !u.order && !u.auto && Math.hypot(u.tx - gx, u.ty - gy) > 7); if (stray.length) g.order(stray, { t: 'move', x: gx, y: gy });
  }
  target(u) { let b = null, bd = 1e9; for (const t of this.g.blds) if (t.owner >= 0 && t.owner !== this.p.i) { const d = this.g.gd(u.tx, u.ty, this.g.rect(t, 0)) + (t.type === 'hall' ? -3 : 0); if (d < bd) { bd = d; b = t; } } if (!b) return null; const f = this.g.freeNear(b.tx + (b.size >> 1), b.ty + b.size); return f; }
}
