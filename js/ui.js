{ // Input, HUD and the main loop
const $ = i => document.getElementById(i), cv = $('world'), ctx = cv.getContext('2d'), esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
let G = null, demo = null, me = 0, sel = [], cam = { x: 0, y: 0, z: 1.4, d: 1 }, W = 0, H = 0, mode = null, sub = null, hover = 0, paused = false, speed = 1, acc = 0, lastT = 0, clock = 0, hudT = 0, sightT = 0, groups = {}, pings = [], lastAlert = null, keys = {}, mouse = { x: -1, y: -1, in: false }, drag = null, lastClick = { t: 0, id: 0 }, cfg = { f: 'wick' }, ended = false, sig = '', isig = '', cmds = [], last = null;
try { Object.assign(cfg, JSON.parse(localStorage.getItem('gloamwick') || '{}')); } catch (e) { }
const save = () => { try { localStorage.setItem('gloamwick', JSON.stringify(cfg)); } catch (e) { } };
const P = () => G.players[me], alive = () => sel = sel.filter(e => G.get(e.id) && !(e.hidden && e.owner !== me)), mine = () => sel.filter(e => e.owner === me), units = () => mine().filter(e => e.k === 'u');
const barH = () => $('hud').hidden ? 0 : $('bar').offsetHeight, topH = () => $('hud').hidden ? 0 : $('top').offsetHeight;
function resize() { if (W) { cam.x += (W - innerWidth) / 2 / cam.z; cam.y += (H - innerHeight) / 2 / cam.z; } W = innerWidth; H = innerHeight; cam.d = Math.min(2, devicePixelRatio || 1); cv.width = W * cam.d; cv.height = H * cam.d; clampCam(); }
function clampCam() { const g = G || demo; if (!g) return; const m = g.n * TILE, vw = W / cam.z, vh = H / cam.z, t = topH() / cam.z, b = barH() / cam.z; cam.x = vw > m ? (m - vw) / 2 : Math.max(0, Math.min(m - vw, cam.x)); cam.y = Math.max(-t, Math.min(Math.max(-t, m - vh + b), cam.y)); }
const look = (x, y) => { cam.x = x - W / 2 / cam.z; cam.y = y - (topH() + (H - topH() - barH()) / 2) / cam.z; clampCam(); };
const toW = (x, y) => [cam.x + x / cam.z, cam.y + y / cam.z];
addEventListener('resize', resize);

// ---------- full screen (the whole page, so panels and dialogs come along)
const root = document.documentElement, fsOn = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
const fsLabel = t => { for (const b of document.querySelectorAll('[data-fs]')) { b.hidden = !(root.requestFullscreen || root.webkitRequestFullscreen); (b.querySelector('span') || b).textContent = t || (fsOn() ? 'Exit full screen' : 'Full screen'); } };
async function toggleFs() {
  try {
    if (fsOn()) { await (document.exitFullscreen || document.webkitExitFullscreen).call(document); return; }
    await (root.requestFullscreen ? root.requestFullscreen({ navigationUI: 'hide' }) : root.webkitRequestFullscreen());
    // Where supported, a tap of Esc stays a game key and holding it leaves full screen
    try { await navigator.keyboard.lock(['Escape']); } catch (e) { }
  } catch (e) { fsLabel(/Mac/.test(navigator.platform) ? 'Refused: try Ctrl+Cmd+F' : 'Refused: try F11'); setTimeout(() => fsLabel(), 4000); }
}
document.addEventListener('click', e => { const b = e.target.closest('[data-fs]'); if (b) { b.blur(); toggleFs(); } });
for (const t of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(t, () => { if (!fsOn() && navigator.keyboard && navigator.keyboard.unlock) navigator.keyboard.unlock(); keys = {}; drag = null; fsLabel(); resize(); });

// ---------- log and alerts
function say(t, bad) { const l = $('log'); if (l.lastChild && l.lastChild.textContent === t) { l.lastChild.born = clock; return; } const d = document.createElement('div'); d.textContent = t; d.born = clock; if (bad) d.style.color = 'var(--hot)'; l.append(d); while (l.children.length > 5) l.firstChild.remove(); }
function fail(t) { say(t, true); Snd.play('error'); }

// ---------- commands
const G1 = { move: 'M4 12h15M13 6l6 6-6 6', stop: 'M6 6h12v12H6z', attack: 'M5 19L18 6l2-3-3 1L5 16zM4 14l6 6', hold: 'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z', patrol: 'M4 9h13l-4-4M20 15H7l4 4', build: 'M4 20l9-9M11 5l8 8M13 3l8 8-3 3-8-8z', repair: 'M4 20l9-9M20 5l-4 4-2-2 4-4a5 5 0 0 0-5 8M13 11a5 5 0 0 0 7-6', gather: 'M4 20L15 9M8 5c5-2 10 1 12 7-4-4-8-6-12-7z', cancel: 'M6 6l12 12M18 6L6 18', back: 'M10 6l-6 6 6 6M4 12h16', up: 'M12 20V5M6 11l6-6 6 6M5 21h14', rally: 'M6 21V4l12 4-12 4', drop: 'M12 3v12M7 10l5 5 5-5M4 20h16', mend: 'M12 5v14M5 12h14', aegis: 'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6zM12 8v8M8 12h8', flare: 'M12 8a4 4 0 1 0 .1 0M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M5 19l2-2', frenzy: 'M13 2L5 14h6l-1 8 9-13h-6z', rot: 'M7 17a4 4 0 0 1 0-8 5 5 0 0 1 10 0 4 4 0 0 1 0 8zM9 20v1M13 20v2M16 20v1', raise: 'M12 21V10M6 10a6 5 0 0 1 12 0zM4 21c1-4 3-4 4-4M20 21c-1-4-3-4-4-4', melee: 'M5 19L18 6l2-3-3 1L5 16zM4 14l6 6', armor: 'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z', ranged: 'M4 20L20 4M14 4h6v6M4 15v5h5', range: 'M3 12c4-7 14-7 18 0-4 7-14 7-18 0zM12 9a3 3 0 1 0 .1 0', regen: 'M12 20C4 15 3 10 6 7c3-2 5 0 6 2 1-2 3-4 6-2 3 3 2 8-6 13z', maw: 'M6 5.5a6 2.5 0 1 0 12 0 6 2.5 0 1 0-12 0M6 5.5v8.5c0 1.5 2.7 2.5 6 2.5s6-1 6-2.5V5.5M8.5 16.2L5 21M12 16.5V21M15.5 16.2L19 21' };
const svg = k => `<svg viewBox="0 0 24 24"><path d="${G1[k] || G1.up}"/></svg>`;
const img = (k, id, tier, female) => `<img alt="" src="${View.icon(k, id, P().f, P().color, tier, female)}">`;
const buildEmblems = {
  barracks: `<path fill="#a83e32" d="M3 5L12 2l9 3v6q0 7-9 11-9-4-9-11z"/>
    <path fill="#fff3d2" stroke="none" d="M10.5 13V7L12 4l1.5 3v6h3v2h-3v3h-3v-3h-3v-2z"/>`,
  stable: `<path fill="#ffcd6b" stroke="none" d="M3 22c1-6 5-9 6-14L7 3l5 2 3-3 1 5 6 8-1 3-4 1-5-4c0 3 2 5 4 7z"/>
    <path fill="#241a18" stroke="none" d="M13 9l4 2-3 1zM18 15l2 1-2 1z"/>`
};
function buildIcon(id) {
  const art = img('b', id);
  const emblem = P().f === 'wick' && buildEmblems[id];
  return emblem ? `${art}<svg class="emblem" viewBox="0 0 24 24" aria-hidden="true">${emblem}</svg>` : art;
}
// Preview in completion order across halls. A cancellation can change the next portrait.
function harvesterPreview(hall) {
  const p = P(), jobs = [];
  for (const b of G.blds) {
    if (b.owner !== me || b.type !== 'hall') continue;
    let remaining = 0;
    for (const q of b.q) {
      remaining += q.total - q.t;
      if (q.id === 'tinker') jobs.push({ q, remaining });
    }
    if (b === hall) jobs.push({ q: null, remaining: remaining + U.tinker.time });
  }
  jobs.sort((a, b) => a.remaining - b.remaining);
  return new Map(jobs.map(({ q }, i) => [q, !!p.nextFemale !== !!(i % 2)]));
}
function setMode(m) { mode = m; cv.classList.toggle('aim', !!m); $('hint').textContent = m ? m.hint || '' : ''; sig = ''; }
function buildCmds() {
  alive(); const ms = mine(), us = units(), L = []; const add = o => L.push(o); if (!ms.length) return L; const p = P();
  if (sub === 'build') {
    for (const id of BUILD_MENU) { const d = B[id], miss = G.missing(p, d.req); add({ k: d.key, ic: buildIcon(id), name: bname(id, p.f), desc: (p.f === 'wick' && d.wdesc) || (p.f === 'gloam' && d.gdesc) || d.desc, cost: d.cost, miss, fn: () => { if (miss.length) return fail('Requires ' + miss.join(', ')); const i = d.cost.findIndex((c, i) => p.res[i] < c); if (i >= 0) return fail('Not enough ' + RES_NAME[i].toLowerCase()); sub = null; setMode({ t: 'place', b: id, hint: `Place ${bname(id, p.f)}. ${us.filter(u => u.d.cls === 'worker').length > 1 ? 'All selected workers will build it. ' : ''}Shift keeps placing, right-click cancels.` }); } }); }
    add({ k: 'Escape', kl: 'Esc', ic: svg('back'), name: 'Back', fn: () => { sub = null; } }); return L;
  }
  if (us.length) {
    const w = us.filter(u => u.d.cls === 'worker'), fight = us.length > w.length; const tm = (t, hint) => () => setMode({ t, hint });
    add({ k: 'M', ic: svg('move'), name: 'Move', desc: 'Go there and ignore enemies.', fn: tm('move', 'Choose where to move') }); add({ k: 'F', ic: svg('attack'), name: 'Attack-move', desc: 'Advance and fight anything met on the way. Click an enemy to focus it.', fn: tm('amove', 'Choose a target or a place to attack') }); add({ k: 'X', ic: svg('stop'), name: 'Stop', fn: () => { G.stop(us); ack(); } });
    if (fight) { add({ k: 'H', ic: svg('hold'), name: 'Hold ground', desc: 'Stand still and only fight what comes in range.', fn: () => { G.order(us, { t: 'hold' }); ack(null, 'hold'); } }); add({ k: 'P', ic: svg('patrol'), name: 'Patrol', desc: 'Walk back and forth, attacking on sight.', fn: tm('patrol', 'Choose the far end of the patrol') }); }
    if (w.length) { add({ k: 'B', ic: svg('build'), name: 'Build', desc: 'Open the building list. Select several workers and they all build it together, faster.', fn: () => { sub = 'build'; } }); add({ k: 'R', ic: svg('repair'), name: 'Repair', desc: 'Restore a damaged structure for a little timber, or join the crew on an unfinished one.', fn: tm('repair', 'Choose a structure to repair') }); add({ k: 'G', ic: svg('gather'), name: 'Gather', desc: 'Work an ore seam, a tree or an aether structure.', fn: tm('gather', 'Choose something to gather') }); if (w.some(u => u.carry)) add({ k: 'C', ic: svg('drop'), name: 'Return cargo', fn: () => { const crew = w.filter(u => u.carry); G.order(crew, { t: 'harvest', ret: true, once: true }); ack(crew); } }); }
    const c = us.filter(u => u.d.spells); if (c.length) for (const s of c[0].d.spells) { const S = SP[s], rd = G.spellReady(c[0], s); add({ k: S.key, ic: svg(s), name: S.name, desc: S.desc + ` Costs ${S.mana} mana.`, miss: rd ? [] : [`research at ${bname('sanctum', p.f)}`], low: !c.some(u => u.mana >= S.mana), fn: () => { if (!rd) return fail(`Research it at the ${bname('sanctum', p.f)} first`); if (!c.some(u => u.mana >= S.mana)) return fail('Not enough mana'); setMode({ t: 'spell', s, hint: S.tgt === 'ally' ? `${S.name}: choose an ally` : `${S.name}: choose an area` }); } }); }
    return L;
  }
  const b = ms[0], bs = ms.filter(x => x.type === b.type);
  if (!b.done) { add({ k: 'Escape', kl: 'Esc', ic: svg('cancel'), name: 'Cancel construction', desc: 'Returns 75% of the cost.', fn: () => { G.cancel(b); sel = []; } }); return L; }
  const best = () => bs.filter(x => x.done).sort((x, y) => x.q.length - y.q.length)[0], go = (k, id) => { const e = G.enqueue(k === 't' ? b : best(), k, id); e ? fail(e) : Snd.play('click'); };
  for (const id of FACTIONS[p.f].units) {
    const d = U[id]; if (d.from !== b.type) continue;
    const female = id === 'tinker' && harvesterPreview(best()).get(null);
    add({ k: d.key, ic: img('u', id, 1, female), female, name: d.name, desc: d.desc + ` Supply ${d.sup}.`, cost: d.cost, miss: G.missing(p, d.req), fn: () => go('u', id) });
  }
  for (const r of Object.values(UP)) { if (r.at !== b.type || (r.f && r.f !== p.f)) continue; const l = p.up[r.id] || 0; if (l >= r.max) continue; add({ k: r.key, ic: svg(r.id), name: r.name + (r.max > 1 ? ` ${l + 1}` : ''), desc: (p.f === 'wick' && !l && r.wdesc) || (p.f === 'gloam' && !l && r.gdesc) || r.desc, cost: r.cost[l], miss: G.missing(p, r.req || (l ? { tier: 2 } : {})), fn: () => go('r', r.id) }); }
  if (b.type === 'hall' && B.hall.tiers[b.tier]) add({ k: 'U', ic: img('b', 'hall', b.tier + 1), name: `Raise to ${bname('hall', p.f, b.tier + 1)}`, desc: b.tier === 1 ? 'Unlocks cavalry, casters and siege engines.' : 'Unlocks flyers and heavies.', cost: B.hall.tiers[b.tier].cost, miss: G.missing(p, b.tier === 1 ? { b: ['barracks'] } : { b: ['smithy'] }), fn: () => go('t') });
  if (b.type === 'farm' || b.type === 'tower') { // with several selected, each press upgrades the next one
    const next = bs.find(x => x.done && tierUp(x, p.f) && !x.q.length), t = next && tierUp(next, p.f);
    if (t) {
      const desc = next.type === 'tower' ? `Raises maximum health to ${t.hp}. Fires ${t.volley} arrows at one target for ${t.dmg} base damage each. Takes ${t.time} seconds.` : `Sells spare grain: +${t.ore} ore every ${t.every} seconds, with no workers needed.`;
      add({ k: 'U', ic: img('b', next.type, next.tier + 1), name: `Upgrade to ${bname(next.type, p.f, next.tier + 1)}`, desc, cost: t.cost, fn: () => { const e = G.enqueue(next, 't'); e ? fail(e) : Snd.play('click'); } });
    }
  }
  if (FACTIONS[p.f].units.some(i => U[i].from === b.type)) add({ k: 'Y', ic: svg('rally'), name: 'Rally point', desc: 'New troops gather there. Right-clicking the ground does the same.', fn: () => setMode({ t: 'rally', hint: 'Choose a rally point' }) });
  if (b.q.length) add({ k: 'Escape', kl: 'Esc', ic: svg('cancel'), name: 'Cancel last in queue', desc: 'Full refund.', fn: () => G.cancel(b, b.q.length - 1) }); return L;
}
// Workers answer for their own jobs (crew); otherwise the lead unit answers 'move', 'attack' or 'hold'.
function ack(crew, task) {
  const lead = crew?.length ? crew[0].type : !crew && units()[0]?.type;
  const moment = crew?.length ? task || 'move' : task;
  if (lead === 'tinker' && crew?.length) Snd.harvester(task, crew);
  else if (lead && moment && Snd.hasVoice(lead, moment)) Snd.troop(lead, moment);
  else Snd.play('ack_' + P().f);
}

function renderCard() {
  cmds = buildCmds(); const p = P(), s = cmds.map(c => c.name + (c.female ? 'f' : '') + (c.miss && c.miss.length ? 1 : 0) + (c.cost && !G.can(p, c.cost) ? 'p' : '') + (c.low ? 'l' : '')).join('|') + (mode ? mode.t + (mode.s || '') : ''); if (s === sig) return; sig = s;
  $('card').innerHTML = cmds.map((c, i) => `<button data-i="${i}" aria-label="${esc(c.name)}" class="${c.miss && c.miss.length ? 'no' : (c.cost && !G.can(p, c.cost)) || c.low ? 'poor' : ''}">${c.ic}<kbd>${c.kl || c.k}</kbd></button>`).join(''); if (tipI >= 0) tip(tipI);
}
let tipI = -1;
function tip(i) { tipI = i; const c = cmds[i], t = $('tip'); if (!c) { t.hidden = true; tipI = -1; return; } t.hidden = false; const g = ['ore', 'timber', 'aether']; t.innerHTML = `<h3>${esc(c.name)}</h3>${c.cost ? `<div class="cost">${c.cost.map((v, k) => v ? `<span class="${P().res[k] < v ? 'bad' : ''}"><i class="gem ${g[k]}"></i>${v}</span>` : '').join('')}</div>` : ''}${c.desc ? `<p>${esc(c.desc)}</p>` : ''}${c.miss && c.miss.length ? `<p class="bad">Requires ${esc(c.miss.join(', '))}</p>` : ''}`; }
$('card').addEventListener('pointerover', e => { const b = e.target.closest('button'); if (b && e.pointerType !== 'touch') tip(+b.dataset.i); }); $('card').addEventListener('pointerleave', () => tip(-1));
$('card').addEventListener('click', e => { const b = e.target.closest('button'); if (b && cmds[b.dataset.i]) { Snd.play('click'); cmds[b.dataset.i].fn(); sig = ''; renderCard(); b.blur && document.activeElement && document.activeElement.blur(); } });

function renderInfo() {
  alive(); const el = $('info'), p = P(); const one = sel.length === 1 ? sel[0] : null;
  const previews = one && one.owner === me && one.q?.some(q => q.id === 'tinker') ? harvesterPreview() : null;
  const key = one ? 'o' + one.id + (one.q ? one.q.map(q => q.k + q.id + (previews?.get(q) ? ':f' : '')).join() : '') + one.tier + one.done : 'g' + sel.map(e => e.id + ':' + e.tier).join();
  if (key !== isig) {
    isig = key; if (!sel.length) { el.innerHTML = '<p style="margin:auto;color:var(--dim);text-align:center">Drag a box to select troops. Right-click to move, attack or gather.</p>'; return; }
    if (one) { const o = one, f = o.owner >= 0 ? G.players[o.owner] : null; const name = o.k === 'u' ? o.d.name : bname(o.type, f ? f.f : 'wick', o.tier); el.innerHTML = `<div class="face"><img alt="" src="${View.icon(o.k, o.type, f ? f.f : '', f ? f.color : 0, o.tier || 1, o.female)}"></div><div class="grow"><h2>${esc(name)}</h2><div class="live"></div>${o.owner === me && o.q && o.q.length ? `<div class="q">${o.q.map((q, i) => `<button data-q="${i}" title="Click to cancel">${q.k === 'u' ? img('u', q.id, 1, previews?.get(q)) : q.k === 't' ? img('b', o.type, o.tier + 1) : `<svg viewBox="0 0 24 24" style="padding:8px;fill:none;stroke:var(--ink);stroke-width:2"><path d="${G1[q.id]}"/></svg>`}</button>`).join('')}</div>` : ''}</div>`; }
    else el.innerHTML = `<div class="group">${sel.map((e, i) => `<button data-s="${i}" title="${esc(e.k === 'u' ? e.d.name : bname(e.type, P().f, e.tier))}"><img alt="" src="${View.icon(e.k, e.type, P().f, P().color, e.tier || 1, e.female)}"><i></i></button>`).join('')}</div>`;
  }
  if (one) {
    const o = one, l = el.querySelector('.live'); if (!l) return; let h = ''; const m = (v, c = '') => `<div class="meter ${c}"><i style="width:${Math.max(0, Math.min(100, v * 100)).toFixed(1)}%"></i></div>`;
    if (o.d.neutral) h = `<div class="stats"><span><b>${o.amount}</b> ${o.type === 'mine' ? 'ore' : 'aether'} left</span><span>${esc(o.d.desc)}</span></div>`;
    else { h = m(o.hp / o.mhp) + `<div class="stats"><span>Health <b>${Math.ceil(o.hp)} / ${o.mhp}</b></span>`; if (o.d.mana) h = h.replace('<div class="stats">', m(o.mana / 100, 'mana') + '<div class="stats">') + `<span>Mana <b>${o.mana | 0}</b></span>`; const plus = v => v > 0 ? ` <em>+${v}</em>` : ''; h += `<span>Armor <b>${o.d.ar}</b>${plus(G.armOf(o) - o.d.ar)}</span>`;
      if (o.d.dmg) {
        const damage = o.d.volley ? `<b>${o.d.volley} × ${G.dmgOf(o)}</b>` : `<b>${o.d.dmg}</b>${plus(G.dmgOf(o) - o.d.dmg)}`;
        h += `<span>Damage ${damage}</span><span>Range <b>${o.d.rng < 2 ? 'melee' : o.d.rng}</b>${o.d.rng < 2 ? '' : plus(G.rngOf(o) - o.d.rng)}</span>`;
      }
      if (o.d.aura) h += `<span>Heals nearby <b>${o.d.aura.hps}/s</b></span>`; if (o.k === 'u') h += `<span>Speed <b>${o.d.spd}</b></span>`; if (o.type === 'siphon' && o.done) h += `<span>Aether left <b>${o.amount}</b></span>`; if (o.k === 'b' && o.d.sup) h += `<span>Supply <b>+${o.d.sup}</b></span>`; const inc = o.k === 'b' && o.done && o.owner === me && bldIncome(o, p); if (inc) h += `<span>${RES_NAME[inc.r]} <b>+${inc.n}</b> in <b>${Math.max(1, Math.ceil(inc.every - (o.sold || 0)))}s</b></span>`; if (o.carry) h += `<span>Carrying <b>${o.carry.n} ${RES[o.carry.r]}</b></span>`; h += '</div>';
      if (o.k === 'b' && !o.done) h += `<div class="stats"><span>${o.owner !== me ? 'Under construction' : !o.active ? 'Waiting for builders: right-click it with workers' : o.crew ? `Builders <b>${Math.min(o.crew, CREW.max)}</b>${o.crew >= CREW.max ? ' (full crew)' : ''}</span><span>Speed <b>${o.rate.toFixed(1)}×</b>` : 'Growing on its own. Right-click it with workers to speed it up'}</span></div>` + m(o.prog, 'prog'); else if (o.q && o.q[0] && o.owner === me) { const q = o.q[0]; h += `<div class="stats">${q.k === 'u' && !q.paidSup ? 'Waiting for supply' : q.k === 'u' ? 'Training ' + U[q.id].name : q.k === 'r' ? 'Researching ' + UP[q.id].name : (o.type === 'hall' ? 'Raising ' : 'Upgrading to ') + bname(o.type, p.f, o.tier + 1)}</div>` + m(q.t / q.total, 'prog'); } }
    l.innerHTML = h;
  } else el.querySelectorAll('[data-s] i').forEach((i, k) => { const e = sel[k]; if (e) { const f = e.hp / e.mhp; i.style.width = f * 90 + '%'; i.style.background = f > .6 ? '#8fd14f' : f > .3 ? '#f0b83a' : '#e8533a'; } });
}
$('info').addEventListener('click', e => { const q = e.target.closest('[data-q]'), s = e.target.closest('[data-s]'); if (q && sel[0]) { G.cancel(sel[0], +q.dataset.q); isig = ''; } if (s) { const u = sel[+s.dataset.s]; if (u) setSel(e.shiftKey ? sel.filter(x => x !== u) : [u]); } });
function hud() { const p = P(); for (let i = 0; i < 3; i++) $('r' + i).lastElementChild.textContent = p.res[i]; $('rs').lastElementChild.textContent = p.sup + '/' + p.cap; $('rs').classList.toggle('bad', p.sup >= p.cap); const idle = G.units.filter(u => u.owner === me && u.d.cls === 'worker' && !u.order).length; $('idle').lastElementChild.textContent = idle; $('idle').classList.toggle('none', !idle); const t = G.time | 0; $('clock').textContent = `${t / 60 | 0}:${String(t % 60).padStart(2, '0')}`; renderCard(); renderInfo(); for (const d of [...$('log').children]) if (clock - d.born > 6) d.remove(); else if (clock - d.born > 5) d.style.opacity = 0; View.drawMini($('mini'), cam, W, H, me, ended, pings); }

// ---------- selection
function setSel(a, quiet) { sel = a; sub = null; if (mode) setMode(null); isig = sig = ''; if (a.length && !quiet && a[0].owner === me) Snd.hasVoice(a[0].type, 'select') ? Snd.troop(a[0].type, 'select') : Snd.play('sel_' + P().f); hudT = 0; }
function pick(x, y) {
  let b = null, bd = 1e9; for (const u of G.units) { if (u.hidden || !View.seesU(u, me) || u.vx === undefined) continue; const big = ['heavy', 'siege', 'cav', 'air'].includes(u.d.cls), cy = u.vy - (u.d.air ? 48 : big ? 18 : 11), d = Math.hypot(x - u.vx, (y - cy) * .85); if (d < (u.d.air ? 30 : big ? 25 : 17) && d < bd) { bd = d; b = u; } } if (b) return b;
  for (const b of G.blds) {
    if (b.covered || !View.seesB(b, me) || !(b.vis || b.owner === me || b.seen)) continue;
    if (x >= b.tx * TILE && x < (b.tx + b.size) * TILE && y >= b.ty * TILE - 12 && y < (b.ty + b.size) * TILE) return b;
    if (b.done && b.type === 'hall' && G.players[b.owner]?.f === 'gloam' && GloamHall.hitCrown(x - b.x, y - b.y, b.tier)) return b;
  }
  return null;
}
function box(a, b, c, d, add) { const x0 = Math.min(a, c), x1 = Math.max(a, c), y0 = Math.min(b, d), y1 = Math.max(b, d); let us = G.units.filter(u => {
  const y = u.vy - (u.d.air ? 48 : 9);
  return u.owner === me && !u.hidden && u.vx >= x0 - 8 && u.vx <= x1 + 8 && y >= y0 - 9 && y <= y1 + 9;
}); const army = us.filter(u => u.d.cls !== 'worker'); if (army.length && us.length > army.length) us = army; if (!us.length) { const bs = G.blds.filter(q => q.owner === me && q.x >= x0 && q.x <= x1 && q.y >= y0 && q.y <= y1); us = bs.length ? bs.filter(q => q.type === bs[0].type) : []; } setSel(add ? [...new Set([...units(), ...us.filter(u => u.k === 'u')])] : us); }
const sameType = u => { const [x1, y1] = toW(W, H); return (u.k === 'u' ? G.units : G.blds).filter(o => o.owner === me && o.type === u.type && !o.hidden && o.x > cam.x && o.x < x1 && o.y > cam.y && o.y < y1); };

const tileAt = (wx, wy) => [Math.max(0, Math.min(G.n - 1, wx / TILE | 0)), Math.max(0, Math.min(G.n - 1, wy / TILE | 0))];
const mark = (x, y, c) => View.fx.push({ k: 'ring', x, y, t: 0, l: .4, r: 20, c });
function smart(wx, wy, add) { // right click
  const us = units(), [x, y] = tileAt(wx, wy), i = y * G.n + x, t = pick(wx, wy), tree = G.trees[i] > 0 && View.isExpl(i);
  if (!us.length) { const bs = mine().filter(b => b.done && FACTIONS[P().f].units.some(q => U[q].from === b.type)); for (const b of bs) b.rally = t && t.k === 'b' && t.owner < 0 ? { x: t.tx + 1, y: t.ty + 3, id: t.id } : t && t.type === 'siphon' && t.owner === me ? { x: t.tx + 1, y: t.ty + 3, id: t.id } : tree ? { x, y, tree: i } : { x, y }; if (bs.length) { mark(wx, wy, '255,240,180'); Snd.play('click'); } return; }
  const w = us.filter(u => u.d.cls === 'worker'), rest = us.filter(u => u.d.cls !== 'worker'); const move = a => a.length && G.order(a, { t: 'move', x, y }, add);
  if (t && t.owner >= 0 && t.owner !== me) { const can = us.filter(u => G.canHit(u, t)), not = us.filter(u => !G.canHit(u, t)); if (can.length) G.order(can, { t: 'attack', id: t.id }, add); if (not.length) G.order(not, { t: 'amove', x, y }, add); mark(t.x, t.y, '255,90,60'); return ack(null, 'attack'); }
  if (t && t.k === 'b' && (t.type === 'mine' || (t.type === 'siphon' && t.owner === me && t.done))) { if (w.length) G.order(w, { t: 'harvest', id: t.id, ret: false }, add); move(rest); mark(t.x, t.y, '255,220,120'); return w.length ? ack(w, t.type === 'mine' ? 'mine' : 'aether') : ack(null, 'move'); }
  if (t && t.type === 'vent' && w.length) { fail(`Build an ${bname('siphon', P().f)} on the vent first`); return; }
  if (t && t.k === 'b' && t.owner === me && w.length) {
    const c = w.filter(u => u.carry && t.done && (t.d.drop === 'all' || t.d.drop === RES[u.carry.r]));
    for (const u of c) {
      const o = u.order && u.order.t === 'harvest' ? { ...u.order, ret: true } : { t: 'harvest', ret: true, once: true };
      G.order([u], o, add);
    }
    const r = w.filter(u => !c.includes(u)), repair = r.length && (t.hp < t.mhp || !t.done);
    if (repair) G.order(r, { t: 'repair', id: t.id }, add); else move(r);
    move(rest); mark(t.x, t.y, '200,255,160');
    return ack(repair ? r : c.length ? c : null, !t.done ? 'build' : repair ? 'mend' : c.length ? null : 'move');
  }
  if (tree && w.length) { G.order(w, { t: 'harvest', i }, add); move(rest); mark(wx, wy, '200,255,160'); return ack(w, 'wood'); }
  move(us); mark(wx, wy, '190,255,150'); ack(null, 'move');
}
function placeAt(wx, wy) { const s = B[mode.b].size; if (mode.b === 'siphon') { const v = G.blds.find(v => v.type === 'vent' && !v.covered && Math.abs(v.x - wx) < 60 && Math.abs(v.y - wy) < 60); if (v) return [v.tx, v.ty]; } return [Math.round(wx / TILE - s / 2), Math.round(wy / TILE - s / 2)]; }
const seenSite = (b, x, y) => { for (let j = 0; j < B[b].size; j++) for (let i = 0; i < B[b].size; i++) if (!G.inb(x + i, y + j) || !View.isExpl((y + j) * G.n + x + i)) return false; return true; };
function useMode(wx, wy, shift) {
  const m = mode, [x, y] = tileAt(wx, wy), t = pick(wx, wy), us = units(), done = () => { if (!shift) setMode(null); };
  if (m.t === 'place') { const [bx, by] = placeAt(wx, wy); const w = us.filter(u => u.d.cls === 'worker'); if (!w.length) return setMode(null); if (!seenSite(m.b, bx, by)) return fail('Explore that ground first'); const bd = w.sort((a, b) => Math.hypot(a.x - wx, a.y - wy) - Math.hypot(b.x - wx, b.y - wy))[0]; if (!G.canPlace(m.b, bx, by, me, bd.id)) return fail(m.b === 'siphon' ? 'Must sit on an aether vent' : 'Cannot build there'); for (const u of w) G.order([u], { t: 'build', b: m.b, x: bx, y: by }, shift && u.order && ['build', 'construct'].includes(u.order.t)); ack(w, 'build'); return done(); }
  if (m.t === 'rally') { for (const b of mine()) b.rally = { x, y }; mark(wx, wy, '255,240,180'); return done(); }
  if (m.t === 'spell') { const S = SP[m.s]; if (S.tgt === 'ally' && (!t || t.owner !== me || t.k !== 'u')) return fail('Choose one of your troops'); const c = us.filter(u => u.d.spells && u.d.spells.includes(m.s) && u.mana >= S.mana && u !== t).sort((a, b) => Math.hypot(a.x - wx, a.y - wy) - Math.hypot(b.x - wx, b.y - wy))[0]; if (!c) { fail('Not enough mana'); return setMode(null); } G.order([c], S.tgt === 'ally' ? { t: 'cast', s: m.s, id: t.id } : { t: 'cast', s: m.s, x, y }); ack(); return done(); }
  if (m.t === 'repair') { if (!t || t.k !== 'b' || t.owner !== me) return fail('Choose one of your structures'); const crew = us.filter(u => u.d.cls === 'worker'); G.order(crew, { t: 'repair', id: t.id }, shift); ack(t.done && t.hp >= t.mhp ? null : crew, !t.done ? 'build' : t.hp < t.mhp ? 'mend' : null); return setMode(null); }
  if (m.t === 'gather') { setMode(null); return smart(wx, wy, shift); }
  if (m.t === 'amove' && t && t.owner !== me && t.owner >= 0) { G.order(us.filter(u => G.canHit(u, t)), { t: 'attack', id: t.id }, shift); mark(t.x, t.y, '255,90,60'); } else { G.order(us, { t: m.t, x, y }, shift); mark(wx, wy, m.t === 'amove' ? '255,90,60' : '190,255,150'); } ack(null, m.t === 'amove' ? 'attack' : 'move'); setMode(null);
}

// ---------- pointer
const touches = new Map(); let pinch = 0;
cv.addEventListener('contextmenu', e => e.preventDefault()); $('mini').addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('pointerdown', e => { if (!G || paused) return; try { cv.setPointerCapture(e.pointerId); } catch (x) { } const [wx, wy] = toW(e.clientX, e.clientY); if (e.pointerType === 'touch') { touches.set(e.pointerId, [e.clientX, e.clientY]); drag = { touch: true, x: e.clientX, y: e.clientY, cx: cam.x, cy: cam.y, far: false }; pinch = 0; return; } if (e.button === 1) { drag = { pan: true, x: e.clientX, y: e.clientY, cx: cam.x, cy: cam.y }; e.preventDefault(); return; } if (e.button === 2) { if (mode) { setMode(null); return; } smart(wx, wy, e.shiftKey); return; } if (mode) { useMode(wx, wy, e.shiftKey); return; } drag = { sx: e.clientX, sy: e.clientY, wx, wy, x: e.clientX, y: e.clientY }; });
cv.addEventListener('pointermove', e => { mouse.x = e.clientX; mouse.y = e.clientY; mouse.in = e.pointerType !== 'touch'; if (!drag) return; if (drag.touch) { touches.set(e.pointerId, [e.clientX, e.clientY]); if (touches.size > 1) { const [a, b] = [...touches.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoom(d / pinch, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); pinch = d; drag.far = true; return; } if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 9) drag.far = true; if (drag.far) { cam.x = drag.cx - (e.clientX - drag.x) / cam.z; cam.y = drag.cy - (e.clientY - drag.y) / cam.z; clampCam(); } return; } if (drag.pan) { cam.x = drag.cx - (e.clientX - drag.x) / cam.z; cam.y = drag.cy - (e.clientY - drag.y) / cam.z; clampCam(); } else { drag.x = e.clientX; drag.y = e.clientY; } });
const upFn = e => {
  touches.delete(e.pointerId); if (!drag || !G) return; const d = drag; drag = null; const [wx, wy] = toW(e.clientX, e.clientY); if (d.pan || e.type === 'pointercancel') return;
  if (d.touch) { if (d.far) return; if (mode) return useMode(wx, wy, false); const t = pick(wx, wy); if (units().length && !(t && t.owner === me && t.k === 'u')) return smart(wx, wy, false); return setSel(t ? [t] : []); }
  if (Math.hypot(d.sx - e.clientX, d.sy - e.clientY) > 6) return box(d.wx, d.wy, wx, wy, e.shiftKey); const t = pick(wx, wy);
  if (!t) { if (!e.shiftKey) setSel([]); return; } const dbl = clock - lastClick.t < .35 && lastClick.id === t.id; lastClick = { t: clock, id: t.id }; if (t.owner === me && (dbl || e.ctrlKey || e.metaKey)) return setSel(sameType(t)); if (e.shiftKey && t.owner === me && t.k === 'u') return setSel(sel.includes(t) ? sel.filter(x => x !== t) : [...units(), t]); setSel([t]);
}; cv.addEventListener('pointerup', upFn); cv.addEventListener('pointercancel', upFn);
document.addEventListener('pointerleave', () => { mouse.in = false; }); document.addEventListener('pointermove', e => { if (e.target !== cv) { mouse.x = e.clientX; mouse.y = e.clientY; } });
function zoom(f, x, y) { const [wx, wy] = toW(x, y); cam.z = Math.max(.8, Math.min(2.6, cam.z * f)); cam.x = wx - x / cam.z; cam.y = wy - y / cam.z; clampCam(); }
cv.addEventListener('wheel', e => { e.preventDefault(); if (G && !paused) zoom(Math.exp(-Math.max(-60, Math.min(60, e.deltaY)) * .004), e.clientX, e.clientY); }, { passive: false });
let mdrag = false; const mpos = e => { const r = $('mini').getBoundingClientRect(), k = G.n * TILE / r.width; return [(e.clientX - r.left) * k, (e.clientY - r.top) * k]; };
$('mini').addEventListener('pointerdown', e => { const [x, y] = mpos(e); if (e.button === 2) { if (units().length) { const [tx, ty] = tileAt(x, y); G.order(units(), { t: 'move', x: tx, y: ty }, e.shiftKey); ack(null, 'move'); } return; } if (mode && ['move', 'amove', 'patrol'].includes(mode.t)) { const [tx, ty] = tileAt(x, y); G.order(units(), { t: mode.t, x: tx, y: ty }, e.shiftKey); const task = mode.t === 'amove' ? 'attack' : 'move'; setMode(null); return ack(null, task); } mdrag = true; $('mini').setPointerCapture(e.pointerId); look(x, y); }); $('mini').addEventListener('pointermove', e => { if (mdrag) look(...mpos(e)); }); $('mini').addEventListener('pointerup', () => { mdrag = false; });

// ---------- keyboard
function nextIdle() { const l = G.units.filter(u => u.owner === me && u.d.cls === 'worker' && !u.order); if (!l.length) return; const i = l.indexOf(sel[0]); const u = l[(i + 1) % l.length]; setSel([u]); look(u.x, u.y); }
const setSpeed = v => { speed = Math.max(.5, Math.min(3, v)); $('speed').textContent = speed + '×'; };
addEventListener('keydown', e => {
  if (!G && e.key === 'Escape') {
    if (!$('modal').hidden) closeMenuSheet();
    else if ($('loading').hidden && $('menu').dataset.screen !== 'home') menuScreen('home');
    return;
  }
  if ((e.key === 'z' || e.key === 'Z') && !e.ctrlKey && !e.metaKey && !e.altKey && !e.repeat && !(e.target.closest && e.target.closest('select,input'))) { toggleFs(); return; } if (!G) return; const cam4 = /^[wasd]$/i.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey; if (cam4 || e.key.startsWith('Arrow')) keys[e.key.toLowerCase()] = true; if (e.key === 'F10' || (e.key === 'Escape' && !$('modal').hidden)) { e.preventDefault(); if (ended) return; return paused ? resume() : menuModal(); } if (paused || (e.target.closest && e.target.closest('select,input'))) return;
  if (cam4) return; if (e.key.startsWith('Arrow') || e.key === ' ' || e.key === 'Tab') e.preventDefault(); const dg = /^Digit([0-9])$/.exec(e.code || ''); if (dg) { const n = dg[1]; if (e.ctrlKey || e.metaKey || e.altKey) { groups[n] = mine().map(u => u.id); if (groups[n].length) say(`Group ${n} set`); e.preventDefault(); } else { const a = (groups[n] || []).map(i => G.get(i)).filter(Boolean); if (a.length) { const same = a.length === sel.length && a.every(x => sel.includes(x)); setSel(a); if (same) look(a.reduce((s, u) => s + u.x, 0) / a.length, a.reduce((s, u) => s + u.y, 0) / a.length); } } return; }
  if (e.ctrlKey || e.metaKey) return; if (e.key === '.') return nextIdle(); if (e.key === '+' || e.key === '=') return setSpeed(speed + .5); if (e.key === '-') return setSpeed(speed - .5); if (e.key === ' ') { if (lastAlert) look(lastAlert.x, lastAlert.y); else { const h = G.blds.find(b => b.owner === me && b.type === 'hall'); if (h) look(h.x, h.y); } return; }
  if (e.key === 'Escape' && mode) return setMode(null); cmds = buildCmds(); const k = e.key.length === 1 ? e.key.toUpperCase() : e.key, c = cmds.find(c => c.k === k); if (c) { c.fn(); sig = ''; renderCard(); } else if (e.key === 'Escape') { if (sel.length) setSel([]); else menuModal(); }
}); addEventListener('keyup', e => { delete keys[e.key.toLowerCase()]; }); addEventListener('blur', () => { keys = {}; mouse.in = false; });
$('idle').onclick = nextIdle; $('slower').onclick = () => setSpeed(speed - .5); $('faster').onclick = () => setSpeed(speed + .5); $('menuBtn').onclick = () => menuModal(); for (const b of document.querySelectorAll('#top button')) b.addEventListener('click', () => b.blur());

// ---------- dialogs
const KEYS = [['Select', 'Left-click or drag'], ['Move, attack, gather, repair', 'Right-click'], ['Queue several orders', 'Hold Shift'], ['Select all of a type on screen', 'Double-click'], ['Attack-move', 'F, then click'], ['Hold / Patrol / Stop', 'H / P / X'], ['Build menu', 'B with workers'], ['Build faster', 'Send up to 5 workers to one site'], ['Set group / recall group', 'Ctrl+1–9 / 1–9'], ['Next idle worker', '.'], ['Jump to last alert', 'Space'], ['Scroll the map', 'WASD, arrows, edges, middle-drag'], ['Zoom', 'Mouse wheel'], ['Set rally point', 'Right-click with a building'], ['Full screen', 'Z (hold Esc to leave)'], ['Game speed / menu', '+ and − / F10']];
const sheet = h => {
  $('sheet').innerHTML = h;
  $('sheet').querySelector('h2').id = 'sheetTitle';
  $('modal').hidden = false;
}, resume = () => { $('modal').hidden = true; paused = false; };
const howHtml = `<h2>How to play</h2><p>Destroy every enemy structure. Keep workers on ore and timber, add a ${bname('farm', 'wick')} or ${bname('farm', 'gloam')} whenever supply runs short, and scout early.</p><p>A steady opening: train workers without a pause, then farm, barracks, mill, smithy. Build on the aether vent near your base before raising your hall. Upgraded halls unlock cavalry, casters, siege, flyers and heavies.</p><p>In a fight: melee in front, ranged behind, cavalry onto archers and engines, siege against towers and clumps. Only ranged troops, casters, flyers, towers and town halls can hit flyers.</p><div class="keys">${KEYS.map(k => `<div><span>${k[0]}</span><b>${k[1]}</b></div>`).join('')}</div>`;
function menuModal() { paused = true; sheet(`<h2>Paused</h2><div class="row"><button class="big" id="mR">Resume</button><button id="mH">How to play</button><button id="mS">Sound: ${Snd.on ? 'on' : 'off'}</button><button id="mM">Music: ${Snd.music ? 'on' : 'off'}</button><button id="mK">Screen shake: ${shakeOn() ? 'on' : 'off'}</button><button data-fs>Full screen</button><button id="mN">Restart map</button><button id="mQ">Leave battle</button></div>`); fsLabel(); $('mK').onclick = () => { cfg.shake = !shakeOn(); save(); menuModal(); }; $('mR').onclick = resume; $('mH').onclick = () => { sheet(howHtml + '<div class="row"><button class="big" id="hB">Back</button></div>'); $('hB').onclick = menuModal; }; $('mS').onclick = () => { Snd.on = !Snd.on; cfg.snd = Snd.on; save(); menuModal(); }; $('mM').onclick = () => { Snd.music = !Snd.music; cfg.mus = Snd.music; save(); menuModal(); }; $('mN').onclick = () => begin(last); $('mQ').onclick = quit; }
let sheetOrigin;
function closeMenuSheet() {
  $('modal').hidden = true;
  $('menu').inert = false;
  sheetOrigin?.focus({ preventScroll: true });
}
function menuSheet(origin, content) {
  sheetOrigin = origin;
  $('menu').inert = true;
  sheet(content + '<div class="row"><button id="hB">Close</button></div>');
  $('hB').onclick = closeMenuSheet;
  ($('sheet').querySelector('[tabindex="-1"]') || $('hB')).focus({ preventScroll: true });
  $('sheet').scrollTop = 0;
}
const LORE_CAST = {
  wick: [
    ['u', 'tinker', 'wick', 0, 1, 'Harvester'],
    ['u', 'warrior', 'wick', 0, 1, 'Warrior'],
    ['u', 'swordsman', 'wick', 0, 1, 'Swordsman'],
    ['u', 'knight', 'wick', 0, 1, 'Mounted Knight'],
    ['u', 'weaver', 'wick', 0, 1, 'Mage Basket Maker'],
    ['u', 'hound', 'wick', 0, 1, 'Clockhound'],
    ['u', 'giant', 'wick', 0, 1, 'Wicker Giant'],
  ],
  gloam: [
    ['u', 'grubber', 'gloam', 3, 1, 'Grubber'],
    ['u', 'barkhide', 'gloam', 3, 1, 'Barkhide'],
    ['u', 'puffling', 'gloam', 3, 1, 'Puffling'],
    ['u', 'seer', 'gloam', 3, 1, 'Mire Seer'],
    ['u', 'moth', 'gloam', 3, 1, 'Duskmoth'],
    ['u', 'elder', 'gloam', 3, 1, 'Elderstump'],
  ],
  marsh: [
    ['b', 'hall', 'wick', 0, 3, 'Grand Pharos'],
    ['b', 'hall', 'gloam', 3, 3, 'Worldroot'],
    ['b', 'mine', '', 0, 1, 'Ore Seam'],
    ['b', 'vent', '', 0, 1, 'Aether Vent'],
  ],
};
function openLore(origin, tab = cfg.f || 'wick') {
  const tpl = { wick: 'wickTale', gloam: 'gloamTale', marsh: 'marshTale' };
  const tabs = [['wick', 'lamp', 'Wicker Concord'], ['gloam', 'tree', 'Gloamroot'], ['marsh', 'eye', 'The Three Fens']];
  menuSheet(origin, `<h2 tabindex="-1">Chronicles of Lowmarsh</h2>
    <div class="loreTabs" role="tablist" aria-label="Lore chapters">
      ${tabs.map(([k, ic, label]) => `<button type="button" role="tab" data-ltab="${k}" aria-selected="${k === tab}"><svg aria-hidden="true"><use href="#${ic}"/></svg>${label}</button>`).join('')}
    </div>
    <div id="loreBody"></div>`);
  const renderTab = k => {
    for (const b of $('sheet').querySelectorAll('[data-ltab]')) b.setAttribute('aria-selected', String(b.dataset.ltab === k));
    const cast = LORE_CAST[k].map(([kind, id, f, col, tier, label]) =>
      `<figure class="portrait" data-f="${f || 'marsh'}"><img alt="" src="${View.icon(kind, id, f, col, tier)}"><figcaption>${label}</figcaption></figure>`
    ).join('');
    const story = $(tpl[k]).innerHTML.replace(/<h2[^>]*>([\s\S]*?)<\/h2>/, '<h3>$1</h3>');
    $('loreBody').innerHTML = `<div class="loreCast">${cast}</div>${story}`;
  };
  renderTab(tab);
  $('sheet').querySelector('.loreTabs').onclick = e => {
    const b = e.target.closest('[data-ltab]');
    if (b) { Snd.play('click'); renderTab(b.dataset.ltab); }
  };
}
$('lore').onclick = () => openLore($('lore'), cfg.f);
$('wickLore').onclick = () => openLore($('wickLore'), cfg.f);
$('how').onclick = () => menuSheet($('how'), howHtml);
$('credits').onclick = () => menuSheet($('credits'), `<h2>Credits</h2>
  <p><strong>Menu tableau</strong><br><em>Twilight on the Spillway</em> — live Lowmarsh painting and raytraced sculptures of the Wicker Concord and the Gloamroot.</p>
  <p><strong>Wicker Concord music</strong><br>March of the Wicker Kin<br>Where the Willow Bends</p>
  <p><strong>Gloamroot music</strong><br>The Breathing Gloam Root<br>The Mossy Jig</p>
  <p><strong>Typography</strong><br>Grenze Gotisch &amp; Grenze by Omnibus-Type, SIL Open Font License.</p>`);
function finishGame(win) { ended = true; paused = true; Snd.play(win ? 'win' : 'lose'); const t = G.time | 0; sheet(`<h2>${win ? 'Victory' : 'Defeat'}</h2><p>${win ? 'The last enemy structure has fallen' : 'Your last structure has fallen'} after ${t / 60 | 0} min ${t % 60} s.</p><table><tr><th>Side</th><th>Trained</th><th>Killed</th><th>Lost</th><th>Razed</th><th>Gathered</th></tr>${G.players.map((p, i) => `<tr><td><i class="gem" style="background:${TEAM_COLORS[p.color][0]}"></i> ${FACTIONS[p.f].name}${i === me ? ' (you)' : ''}</td><td>${p.stat.made}</td><td>${p.stat.kills}</td><td>${p.stat.lost}</td><td>${p.stat.razed}</td><td>${p.stat.got.reduce((a, b) => a + b)}</td></tr>`).join('')}</table><div class="row"><button class="big" id="eN">New battle</button><button id="eR">Play this map again</button><button id="eL">Look around</button></div>`); $('eN').onclick = quit; $('eR').onclick = () => begin(last); $('eL').onclick = () => { $('modal').hidden = true; paused = false; say('The fog is lifted. Use Menu to leave.'); }; }

// ---------- start and stop
function sides() {
  document.body.dataset.side = cfg.f;
  const loreSpan = $('wickLore')?.querySelector('span');
  if (loreSpan) loreSpan.textContent = `${FACTIONS[cfg.f].name} lore`;
  if (!$('sides').children.length) $('sides').innerHTML = Object.entries(FACTIONS).map(([k, f]) => `
    <button type="button" data-f="${k}">
      <span class="crest"><svg aria-hidden="true" viewBox="0 0 100 110"><use href="#${k === 'wick' ? 'lamp' : 'tree'}"/></svg></span>
      <strong>${f.name}</strong><span class="blurb">${f.blurb}</span>
    </button>`).join('');
  for (const b of $('sides').children) b.setAttribute('aria-pressed', String(b.dataset.f === cfg.f));
}
$('sides').onclick = e => { const b = e.target.closest('button'); if (b) { cfg.f = b.dataset.f; save(); sides(); } };
const OPT = { oN: 'n', oD: 'd', oT: 't', oS: 's', oC: 'c' }; for (const i in OPT) { if (cfg[OPT[i]] !== undefined) $(i).value = cfg[OPT[i]]; $(i).onchange = () => { cfg[OPT[i]] = $(i).value; save(); }; }
if (cfg.snd === false) Snd.on = false; if (cfg.mus === false) Snd.music = false;
function optionLabels() {
  for (const [id, enabled] of [['battleMusic', Snd.music], ['effects', Snd.on], ['motion', shakeOn()]])
    $(id).setAttribute('aria-pressed', String(enabled));
}
$('battleMusic').onclick = () => { Snd.music = !Snd.music; cfg.mus = Snd.music; save(); optionLabels(); };
$('effects').onclick = () => { Snd.on = !Snd.on; cfg.snd = Snd.on; save(); optionLabels(); };
$('motion').onclick = () => { cfg.shake = !shakeOn(); save(); optionLabels(); };
const screens = { home: 'home', setup: 'setup', watch: 'endWatch', options: 'preferences', loading: 'loading' };
function menuScreen(screen, focus = true) {
  const previous = $('menu').dataset.screen;
  $('menu').dataset.screen = screen;
  for (const [name, id] of Object.entries(screens)) $(id).hidden = name !== screen;
  $('menu').scrollTop = 0;
  if (screen === 'options') optionLabels();
  if (screen === 'watch') initDemo();
  else demo = null;
  if (!focus) return;
  const target = screen === 'home' ? $(previous === 'watch' || previous === 'options' ? previous : 'skirmish')
    : screen === 'watch' ? $('endWatch') : screen === 'setup' ? $('sides').querySelector('[aria-pressed=true]') : $('battleMusic');
  target?.focus({ preventScroll: true });
}
$('skirmish').onclick = () => menuScreen('setup');
$('watch').onclick = () => menuScreen('watch');
$('options').onclick = () => menuScreen('options');
for (const id of ['back', 'endWatch', 'closeOptions']) $(id).onclick = () => menuScreen('home');
function mainMenu() {
  G = null; Snd.stopMusic(); sides(); menuScreen('home', false);
}
function initDemo() {
  G = null; demo = new Game({ size: 72, seed: 4242, demo: true, players: [{ faction: 'wick', color: 0 }, { faction: 'gloam', color: 1 }] }); demo.recount(); View.init(demo, $('oT').value === 'frost' ? 'frost' : 'rust'); demo.spawn = 0;
}
function demoSpawn(first) { const c = 36; for (const o of [0, 1]) { const n = demo.units.filter(u => u.owner === o).length; if (n > 8 && !first) continue; const L = o ? ['barkhide', 'quillback', 'barkhide', 'strider', 'quillback', 'elder', 'seer', 'bilecap', 'barkhide', 'moth'] : ['warrior', 'crossbowman', 'swordsman', 'knight', 'crossbowman', 'giant', 'weaver', 'thumper', 'swordsman', 'kite']; L.forEach((t, i) => { const u = demo.addU(t, o, c + (o ? 1 : -1) * ((first ? 4 : 13) + (i > 4 ? 3 : 0)), c - 7 + (i % 5) * 2); demo.order([u], { t: 'amove', x: c + (o ? -3 : 3), y: c - 7 + (i % 5) * 2 }); }); } }
let loadJob = 0;
function begin(o) {
  menuScreen('loading', false);
  Snd.start(o.players[me].faction);
  last = o; const id = ++loadJob; $('modal').hidden = true; $('hud').hidden = true; $('menu').hidden = false; document.body.dataset.side = o.players[0].faction; const g = new Game({ ...o, players: o.players.map((p, i) => ({ ...p, ai: i ? o.diff : null })) }); const jobs = View.prewarm(g), n = jobs.length, bar = document.querySelector('#loading i');
  (function run() { if (id !== loadJob) return; const t = performance.now(); while (jobs.length && performance.now() - t < 120) jobs.shift()(); bar.style.width = 100 * (1 - jobs.length / n) + '%'; if (jobs.length) return setTimeout(run, 0); G = g; View.init(G, o.theme); sel = []; groups = {}; pings = []; lastAlert = null; mode = sub = null; paused = ended = false; acc = 0; sig = isig = ''; $('log').textContent = ''; $('menu').hidden = true; $('hud').hidden = false; $('loading').hidden = true; setMode(null); setSpeed(1); cam.z = W < 900 ? 1.1 : 1.4; View.sight(me); const h = G.blds.find(b => b.owner === me); look(h.x, h.y + 20); fresh = true; setSel(G.units.filter(u => u.owner === me), true); hud(); say('Your workers are already gathering. Select the hall and train more.'); })();
}
let fresh = false;
$('play').onclick = () => { const f = cfg.f, c = +$('oC').value, n = +$('oN').value, cols = [0, 1, 2, 3].filter(x => x !== c), foe = f === 'wick' ? 'gloam' : 'wick'; begin({ size: +$('oS').value, seed: (Math.random() * 1e9 | 0) + 1, theme: $('oT').value, diff: $('oD').value, players: [{ faction: f, color: c }, ...Array.from({ length: n }, (_, i) => ({ faction: i % 2 ? f : foe, color: cols[i] }))] }); };
function quit() { loadJob++; $('modal').hidden = true; $('hud').hidden = true; $('menu').hidden = false; paused = ended = false; mainMenu(); }

// ---------- screen shake. Heavier events push harder; ordinary blows only add a light tremble
let shk = 0; const shakeOn = () => cfg.shake ?? !matchMedia('(prefers-reduced-motion: reduce)').matches;
const SHAKE = { hit: [.05, .3], hitHeavy: [.13, .45], boom: [.32, .75], splat: [.24, .6], burst: [.34, .75], die: [.06, .35], collapse: [.8, 1] }; // [added, ceiling]
function shake(e, v) { const s = SHAKE[e.type === 'hit' && e.heavy ? 'hitHeavy' : e.type]; if (!s || v <= 0 || (e.type === 'collapse' && e.owner === undefined)) return; const cap = s[1] * v; if (shk < cap) shk = Math.min(cap, shk + s[0] * v * (e.type === 'collapse' ? e.size / 3 : 1)); }
function shaken(dt) { if (!shakeOn() || paused) { shk = 0; return cam; } shk = Math.max(0, shk - dt * 1.3); if (shk < .02) return cam; const a = 13 * Math.pow(shk, 1.4) / cam.z, t = clock; return { x: cam.x + a * (Math.sin(t * 61) * .6 + Math.sin(t * 97 + 1) * .4), y: cam.y + a * (Math.sin(t * 71 + 2) * .6 + Math.sin(t * 109 + 4) * .4), z: cam.z, d: cam.d }; }

// ---------- events from the simulation
const SFX = { swing: 'swing', hit: 'hit', chop: 'chop', fell: 'fell', boom: 'boom', splat: 'splat', burst: 'splat', die: 'die', collapse: 'collapse', spell: 'spell', place: 'place' };
function events() { for (const e of G.events) { const mineE = e.owner === me, i = (e.y / TILE | 0) * G.n + (e.x / TILE | 0), vis = View.isVis(i) || mineE; if (vis) { View.event(e); const [cx, cy] = [cam.x + W / 2 / cam.z, cam.y + H / 2 / cam.z], v = Math.max(0, 1 - Math.hypot(e.x - cx, e.y - cy) / 1000); shake(e, Math.min(1, v * 1.25)); if (SFX[e.type]) Snd.play(SFX[e.type], v); if (e.type === 'shot') Snd.play(e.kind === 'shell' || e.kind === 'bile' ? 'cannon' : e.kind === 'arc' ? 'arc' : 'shot', v); if (e.type === 'drop' && mineE) Snd.play('drop', v); if (e.type === 'income' && mineE) { View.fx.push({ txt: '+' + e.n, r: e.r || 0, x: e.x + 4, y: e.y - 66, t: 0, l: 1.7 }); Snd.play('drop', v * .5); } }
  if (e.type === 'defeat') { say(`${FACTIONS[G.players[e.owner].f].name} ${e.owner === me ? '(you) ' : ''}defeated`); } if (!mineE) continue;
  if (e.type === 'msg') fail(e.text); if (e.type === 'alarm') { const [x1, y1] = toW(W, H); lastAlert = e; pings.push({ x: e.x, y: e.y, t: 0 }); if (e.x < cam.x || e.y < cam.y || e.x > x1 || e.y > y1) { say(e.b ? 'Your base is under attack' : 'Your forces are under attack', true); Snd.play('alarm'); } } if (e.type === 'built') { say(`${e.name} complete`); Snd.play('built'); } if (e.type === 'ready') { Snd.play('ready'); if (Snd.hasVoice(e.unit, 'ready')) Snd.troop(e.unit, 'ready'); } if (e.type === 'research') { say(`${e.name} complete`); Snd.play('research'); } } G.events.length = 0; }

// ---------- main loop
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(.1, (now - lastT) / 1000 || 0); lastT = now; clock += dt;
  if (!$('loading').hidden) return;
  if (demo) {
    acc += dt; let k = 0; if (!demo.units.length) demoSpawn(true);
    while (acc >= DT && k++ < 4) { acc -= DT; demo.step(); for (const e of demo.events) View.event(e); demo.events.length = 0; }
    if ((demo.spawn += dt) > 3) { demo.spawn = 0; demoSpawn(); }
    cam.z = Math.max(.7, Math.min(W / 640, H / 440));
    cam.x = 36 * TILE + Math.sin(clock * .1) * 28 - W / 2 / cam.z;
    cam.y = 33 * TILE - H * .5 / cam.z;
    View.stepFx(dt); View.sight(0, true);
    View.draw(ctx, cam, W, H, acc / DT, { me: 0, sel: new Set(), reveal: true, demo: true, time: clock }); return;
  }
  if (!G) return;
  if (!paused) {
    const v = 620 * dt / cam.z * 1.2; let dx = 0, dy = 0; if (keys.arrowleft || keys.a) dx--; if (keys.arrowright || keys.d) dx++; if (keys.arrowup || keys.w) dy--; if (keys.arrowdown || keys.s) dy++; if (mouse.in && !drag && !mdrag) { if (mouse.x <= 3) dx--; if (mouse.x >= W - 4) dx++; if (mouse.y <= 3) dy--; if (mouse.y >= H - 4) dy++; } if (dx || dy) { cam.x += dx * v; cam.y += dy * v; clampCam(); }
    acc += dt * speed; let k = 0; while (acc >= DT && k++ < 10) { acc -= DT; G.step(); events(); } if (acc > DT) acc = 0; View.stepFx(dt * speed); for (const p of pings) p.t += dt; pings = pings.filter(p => p.t < 3);
    if ((sightT -= dt) <= 0) { sightT = .15; View.sight(me, ended); } if (!ended && (G.over || P().dead)) finishGame(!P().dead); View.trickle(4);
  }
  View.fogStep(fresh ? 1 : dt); const S = { me, sel: new Set(sel.map(e => e.id)), hover: 0, reveal: ended, time: clock, load: fresh }; fresh = false; if (mouse.in && !drag && document.querySelector('#world:hover')) { const [wx, wy] = toW(mouse.x, mouse.y), t = pick(wx, wy); if (t) S.hover = t.id; } View.draw(ctx, shaken(dt), W, H, paused ? 1 : Math.min(1, acc / DT), S); overlay();
  if ((hudT -= dt) <= 0) { hudT = .1; hud(); if (!paused && Math.random() < .5) { const [x1, y1] = toW(W, H), b = G.blds.find(b => b.owner >= 0 && b.done && b.hp < b.mhp * .7 && (b.vis || b.owner === me) && b.x > cam.x && b.y > cam.y && b.x < x1 && b.y < y1); if (b) Snd.play('crackle', 1.2 - b.hp / b.mhp); } }
}
function overlay() {
  const one = mine()[0]; if (one && one.k === 'b' && one.rally) { const x = (one.rally.x + .5) * TILE, y = (one.rally.y + .5) * TILE; ctx.strokeStyle = 'rgba(255,240,180,.6)'; ctx.lineWidth = 1.5; ctx.setLineDash([6, 5]); ctx.beginPath(); ctx.moveTo(one.x, one.y); ctx.lineTo(x, y); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = TEAM_COLORS[P().color][0]; ctx.strokeStyle = '#20141c'; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 24); ctx.lineTo(x + 14, y - 18); ctx.lineTo(x, y - 12); ctx.fill(); ctx.stroke(); }
  for (const u of units()) { const l = [u.order, ...u.queue].filter(Boolean); for (const o of l) if (o.t === 'build') { const s = B[o.b].size * TILE; ctx.strokeStyle = 'rgba(217,255,176,.8)'; ctx.lineWidth = 1.5; ctx.setLineDash([5, 4]); ctx.strokeRect(o.x * TILE, o.y * TILE, s, s); ctx.setLineDash([]); } }
  if (mode && mouse.x >= 0 && mode.t === 'place') { const [wx, wy] = toW(mouse.x, mouse.y), [x, y] = placeAt(wx, wy), d = B[mode.b], w = units().find(u => u.d.cls === 'worker'), ok = w && seenSite(mode.b, x, y) && G.canPlace(mode.b, x, y, me, w.id), s = View.bldSprite(mode.b, P().f, P().color); for (let j = 0; j < d.size; j++) for (let i = 0; i < d.size; i++) { const q = G.inb(x + i, y + j) && !G.stat(G.idx(x + i, y + j)) && View.isExpl(G.idx(x + i, y + j)); ctx.fillStyle = ok || (q && mode.b !== 'siphon') ? 'rgba(150,230,90,.35)' : 'rgba(240,70,50,.45)'; ctx.fillRect((x + i) * TILE + 1, (y + j) * TILE + 1, TILE - 2, TILE - 2); } ctx.globalAlpha = .7; const cx = (x + d.size / 2) * TILE, cy = (y + d.size / 2) * TILE; ctx.drawImage(s.c, cx + s.x, cy + s.y, s.w, s.h);
    const town = View.townFor(P().f, mode.b);
    if (town) View.townLife(ctx, town, cx, cy, 1, P().color, 0, false);
    ctx.globalAlpha = 1; if (d.rng) { ctx.strokeStyle = 'rgba(255,240,180,.6)'; ctx.beginPath(); ctx.arc(cx, cy, (d.rng + d.size / 2) * TILE, 0, 7); ctx.stroke(); } }
  if (mode && mode.t === 'spell' && SP[mode.s].r > 1) { const [wx, wy] = toW(mouse.x, mouse.y); ctx.strokeStyle = 'rgba(255,240,180,.9)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(wx, wy, SP[mode.s].r * TILE, 0, 7); ctx.stroke(); }
  if (drag && drag.sx !== undefined) { const [ax, ay] = [drag.wx, drag.wy], [bx, by] = toW(drag.x, drag.y); ctx.fillStyle = 'rgba(190,255,150,.12)'; ctx.strokeStyle = '#d9ffb0'; ctx.lineWidth = 1.2; ctx.fillRect(ax, ay, bx - ax, by - ay); ctx.strokeRect(ax, ay, bx - ax, by - ay); }
}
window.GW = { get shake() { return shk; }, get G() { return G; }, get cam() { return cam; }, look, setSel, get sel() { return sel; }, begin }; // handy in the console
fsLabel(); resize(); mainMenu(); requestAnimationFrame(frame);
}
