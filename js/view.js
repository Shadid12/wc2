// Everything that turns game state into pixels: sprite cache, terrain chunks,
// fog, particles and the world renderer.
const View = (() => {
  const SS = 2, icons = new Map(); let queue = [], theme = 'heath';
  // Limit both the number of image resources and their raw RGBA storage. Large
  // poses can exhaust memory well before the browser runs out of image handles.
  const MAX_SPRITES = 4096, MAX_BYTES = 192 * 1024 * 1024;
  const pixels = c => c.width * c.height * 4;
  const sprites = {
    entries: new Map(), bytes: 0,
    get size() { return this.entries.size; },
    get(key) {
      const s = this.entries.get(key);
      if (s && s.used !== stamp) {
        s.used = stamp;
        this.entries.delete(key);
        this.entries.set(key, s);
      }
      return s;
    },
    set(key, s) {
      s.used = stamp;
      s.bytes = pixels(s.c) + (s.mask ? pixels(s.mask) : 0);
      this.bytes += s.bytes;
      this.entries.set(key, s);
    },
    full() { return this.size >= MAX_SPRITES || this.bytes >= MAX_BYTES; },
    trim() {
      // Wait until the sorted draw list has been painted before closing images.
      if (!this.full()) return;
      queue.length = 0;
      for (const [key, s] of this.entries) {
        if (this.size <= MAX_SPRITES && this.bytes <= MAX_BYTES) break;
        this.entries.delete(key);
        this.bytes -= s.bytes;
        s.c.close?.();
        s.mask?.close?.();
      }
    },
  };
  const big = d => d.cls === 'heavy' || d.cls === 'air' || d.cls === 'siege';
  const grow = d => ['worker', 'melee', 'ranged', 'caster', 'bomb', 'scout'].includes(d.cls) ? 1.26 : d.cls === 'cav' ? 1.06 : d.id === 'giant' ? 1.16 : d.cls === 'heavy' ? 1.1 : 1;
  const W6 = [0, .87, .87, 0, -.87, -.87];
  // Skeletal fighter frames: i idle, w march, k + move for blows, d + way of falling; the last character is the frame: 0-9, a-z, then A-Z.
  // Combos flow from one move into the next; against walls they favour heavy chops and cleaves
  const WF = { i: 30, w: 12, k: 16, d: 16 }, FALL_T = [1.3, 1.1], LIE = 7, b36 = n => n < 36 ? n.toString(36) : String.fromCharCode(29 + n), un36 = c => c >= 'A' && c <= 'Z' ? c.charCodeAt(0) - 29 : parseInt(c, 36);
  const COMBO = [0, 1, 2, 3, 1, 2, 0, 3, 0, 2], COMBO_B = [0, 0, 1, 0, 2];
  const rigOf = type => type === 'kite' ? StormKite : type === 'swordsman' ? Swordsman : type === 'crossbowman' ? Crossbowman : type === 'knight' ? Knight : type === 'thumper' ? Thumper : type === 'giant' ? WickerGiant : type === 'elder' ? Elderstump : type === 'weaver' ? BasketMage : type === 'tinker' ? HarvesterFall : type === 'barkhide' ? Barkhide : type === 'grubber' ? Grubber : type === 'quillback' ? Quillback : type === 'moth' ? Duskmoth : type === 'strider' ? MantisRaider : Warrior, fallT = co => (rigOf(co.type).FALL_T || FALL_T)[co.n], wfOf = type => rigOf(type).FRAMES || WF;
  const moveOf = u => { const R = rigOf(u.type), cb = R.COMBO_B || COMBO_B, c = R.COMBO || COMBO; if (u.spelled && R.CAST) return R.CAST; if (u.vsAir && R.COMBO_A) return R.COMBO_A[u.combo % R.COMBO_A.length]; return u.vsB ? cb[u.combo % cb.length] : c[u.combo % c.length]; };
  // The simulation frees a fighter soon after the blow lands. Spread the follow-through over the whole
  // cooldown instead, so the weapon is drawn back under its own weight rather than freezing between blows.
  function blowPhase(u) {
    if (u.moving || u.combo === undefined) return -1; const cd = u.d.cd / (u.buffs.frenzy ? 1.5 : 1), T = swingOf(u.d), e = cd - u.cd;
    if (u.atk >= 0 && u.atk < .5) return u.atk; if (!u.landed || u.cd <= 0) return -1; const q = Math.max(0, Math.min(1, (e - T / 2) / Math.max(.1, cd * .97 - T / 2))); return q >= 1 ? -1 : .5 + .5 * Math.pow(q, .8);
  }
  // A rig may spend fewer frames before the blow than after it (F.pre), as a crossbow reloads slower than it shoots
  const blowFrame = (F, a) => { const p = F.pre || F.k / 2; return Math.min(F.k - 1, a < .5 ? a * 2 * p | 0 : p + (a - .5) * 2 * (F.k - p) | 0); };
  const blowTime = (F, n) => { const p = F.pre || F.k / 2; return n < p ? (n + .5) / p / 2 : .5 + (n - p + .5) / (F.k - p) / 2; };
  function warriorFrame(u, time) {
    const F = wfOf(u.type), R = rigOf(u.type), a = blowPhase(u);
    if (F.p) {
      // Play the packing steps backwards on arrival, even if the crew immediately fires.
      const dt = G.time - (u.haulTime ?? G.time); u.haulTime = G.time;
      u.haul = Math.max(0, Math.min(1, (u.haul ?? +u.moving) + dt * (u.moving ? 2.8 : a >= 0 ? -5.8 : -3.1)));
      if (u.moving) u.packedAfter = u.combo;
      if (u.haul > 0 && u.haul < 1) return 'p' + b36(Math.round(u.haul * (F.p - 1)));
    }
    if (a >= 0 && (!F.p || u.packedAfter !== u.combo)) return 'k' + moveOf(u) + b36(blowFrame(F, a));
    if (u.moving) return 'w' + b36(Math.floor((u.anim / (R.STRIDE * 4 * grow(u.d)) + u.id * .37) * F.w) % F.w);
    if (F.c && u.mending) return 'c' + b36(Math.floor((time / R.HEAL_T + u.id * .37) * F.c) % F.c);
    if (R.idleFrame) return 'i' + b36(R.idleFrame((time / R.IDLE_T + u.id * .37) % 1)); // frames of uneven length
    return 'i' + b36(Math.floor((time / (R.IDLE_T || (u.type === 'swordsman' ? 4.8 : 4.2)) + u.id * .37) * F.i) % F.i);
  }
  // Work contacts land at the simulation cycle boundary. The first stroke starts at rest.
  const HF = [18, 14, 12], strides = 10, breaths = [0, 1, 2, 1, 0, 3, 4, 3];
  const toolOf = u => { const t = u.order && u.order.t; return t === 'harvest' ? 0 : t === 'construct' || t === 'repair' ? 1 : 2; };
  const grubberJob = u => { const t = u.order && u.order.t; return t === 'harvest' ? 0 : t === 'construct' ? 1 : t === 'repair' ? 3 : 2; };
  function strokeAt(u) {
    const timber = toolOf(u) === 0;
    if (timber && u.type === 'grubber') {
      // Spend the extra time on the first lift, keeping the downswing at full speed.
      if (u.work < .9) return u.atk * u.atk * .5;
      // The last chop switches directly to hauling. Land the axe on the final work tick.
      if (u.work >= 3.6 - DT) return .5;
    }
    return u.work < (timber ? .9 : .8) ? u.atk * .5 : (u.atk + .5) % 1;
  }
  function harvesterFrame(u, time, cargo) {
    if (u.atk >= 0 && !u.moving) {
      const tool = toolOf(u), phase = tool === 2 ? u.atk : strokeAt(u);
      return 'h' + tool + Math.floor(phase * HF[tool]).toString(36);
    }
    if (u.moving) return 'w' + (Math.floor(u.anim / 28 * strides) % strides) + cargo;
    return 'i' + breaths[Math.floor(time * 2.7 + u.id * 3) % breaths.length] + cargo;
  }
  function grubberFrame(u, time, cargo) {
    const F = Grubber.FRAMES;
    if (u.atk >= 0 && !u.moving) {
      const job = grubberJob(u), phase = job === 2 ? u.atk : strokeAt(u);
      return 'k' + job + b36(Math.min(F.k - 1, phase * F.k | 0));
    }
    if (u.moving) return 'w' + cargo + b36(Math.floor((u.anim / (Grubber.STRIDE * 4 * grow(u.d)) + u.id * .37) * F.w) % F.w);
    return 'i' + cargo + b36(Math.floor((time / Grubber.IDLE_T + u.id * .37) * F.i) % F.i);
  }
  function poseOf(f, d, dir) {
    if (d.id === 'grubber') {
      const F = Grubber.FRAMES, n = parseInt(f[f.length - 1], 36);
      if (f[0] === 'k') return { act: 'work', n: +f[1], t: n / F.k, carry: null, reverse: dir >= 3 && dir <= 5 };
      if (f[0] === 'd') return { act: 'fall', n: +f[1], t: n / (F.d - 1), carry: null };
      return { act: f[0] === 'w' ? 'walk' : 'idle', t: n / F[f[0]], carry: f.length > 2 ? +f[1] : null };
    }
    if (f[0] === 'p') return { act: 'pack', t: parseInt(f[1], 36) / (wfOf(d.id).p - 1) };
    if (f[0] === 'h') return { w: 0, tool: +f[1], a: parseInt(f[2], 36) / HF[f[1]], t: 0, carry: null };
    if (d.tools && f[0] === 'd') return { act: 'fall', n: +f[1], t: parseInt(f[2], 36) / (wfOf(d.id).d - 1) };
    if (d.moves) { const F = wfOf(d.id), n = un36(f[f.length - 1]), t = n / F[f[0]]; return f[0] === 'k' ? { act: 'blow', n: +f[1], t: blowTime(F, n) } : f[0] === 'd' ? { act: 'fall', n: +f[1], t: n / (F.d - 1) } : { act: f[0] === 'w' ? 'walk' : f[0] === 'c' ? 'heal' : 'idle', t }; }
    const n = +f[1] || 0, carry = f[2] ? +f[2] : null;
    if (d.tools) {
      if (f[0] === 'i') return { w: 0, breath: [0, .65, 1, -.65, -1][n], carry };
      const phase = n / strides;
      return { w: 1 - 4 * Math.abs(phase - .5), lift: Math.sin(phase * 2 * Math.PI), carry };
    }
    return { w: f[0] === 'w' ? W6[n] : 0, a: f[0] === 'a' ? (n + .5) / 6 : -1, t: n / 6, carry };
  }
  const unitKey = (type, color, dir, female) => type + (female ? ':f' : '') + color + dir;
  function unitSprite(type, color, dir, frame, female = false) {
    const k = unitKey(type, color, dir, female) + frame; let s = sprites.get(k); if (s) return s; const d = U[type], g = grow(d), b = type === 'weaver' ? (frame[0] === 'd' ? [-56, -54, 62, 48] : [-38, -48, 52, 36]) : type === 'giant' ? (frame[0] === 'd' ? [-78, -90, 104, 88] : frame[0] === 'k' ? [-66, -98, 102, 72] : [-52, -72, 90, 56]) : big(d) ? [-50, -70, 78, 40] : type === 'knight' ? (frame[0] === 'd' ? [-72, -84, 92, 62] : [-52, -82, 84, 48]) : type === 'strider' ? (frame[0] === 'd' ? [-80, -90, 84, 80] : [-64, -86, 100, 62]) : d.cls === 'cav' ? [-46, -64, 70, 40] : type === 'swordsman' ? [-56, -64, 74, 50] : type === 'crossbowman' ? [-56, -56, 66, 52] : type === 'barkhide' ? (frame[0] === 'd' ? [-62, -66, 76, 62] : [-48, -56, 66, 48]) : type === 'quillback' ? (frame[0] === 'd' ? [-60, -58, 68, 54] : [-46, -60, 60, 44]) : type === 'grubber' ? (frame[0] === 'd' ? [-58, -58, 68, 54] : [-44, -54, 62, 42]) : d.moves ? [-46, -56, 64, 46] : d.tools && frame[0] === 'd' ? [-54, -56, 64, 48] : [-40, -52, 60, 38];
    const m = new R3.Model(), pose = M[type](m, { ...poseOf(frame, d, dir), female });
    const box = type === 'elder' ? (frame[0] === 'd' ? [-64, -90, 92, 62] : [-54, -82, 86, 48]) : type === 'kite' ? (frame[0] === 'd' ? [-62, -105, 62, 57] : [-50, -68, 50, 43]) : type === 'moth' ? (frame[0] === 'd' ? [-62, -112, 62, 56] : [-54, -74, 54, 50]) : b;
    const yaw = dir * Math.PI / 4, c = R3.render(m, { yaw, box, scale: SS * g, team: TEAM_COLORS[color], shadow: !d.air, crop: true });
    s = { c: c.c, x: box[0] * g + c.px / SS, y: box[1] * g + c.py / SS, w: c.w / SS, h: c.h / SS };
    if (type === 'elder' && pose.light > .1) {
      const [x, y, z] = pose.crown;
      s.crown = [(x * Math.cos(yaw) - y * Math.sin(yaw)) * g, (x * Math.sin(yaw) + y * Math.cos(yaw) - z * R3.K) * g, pose.light];
    }
    if (d.air) {
      // Cache a low-resolution silhouette with each pose, so the wings and
      // streamers cast a moving shadow without tracing the model twice.
      const mask = document.createElement('canvas'); mask.width = Math.ceil(s.w); mask.height = Math.ceil(s.h);
      const ctx = mask.getContext('2d', { willReadFrequently: true }); ctx.drawImage(s.c, 0, 0, s.w, s.h);
      ctx.globalCompositeOperation = 'source-in'; ctx.fillStyle = 'rgba(14,12,26,.32)'; ctx.fillRect(0, 0, mask.width, mask.height);
      const [dx, dy, z] = pose.lamp || pose.world([3.4, 0, 3.6]), at = [dx * Math.cos(yaw) - dy * Math.sin(yaw), dy * Math.cos(yaw) + dx * Math.sin(yaw) - z * R3.K];
      if (pose.lamp) s.lamp = [...at, pose.glow, pose.phase, color]; else s.core = [...at, pose.charge, pose.phase];
      s.mask = R3.bitmap(ctx.getImageData(0, 0, mask.width, mask.height)); s.rise = (pose.height ?? pose.origin[2]) * R3.K;
    }
    sprites.set(k, s); return s;
  }
  function bldSprite(type, f, color, tier = 1, stage) {
    const k = 'b' + type + f + color + tier + (stage === undefined ? '' : ':stage' + stage);
    let s = sprites.get(k); if (s) return s;
    const m = new R3.Model(), any = BM.any[type], size = B[type] ? B[type].size : tier;
    if (any) any(m, tier); else BM[f][type](m, tier, true, stage);
    const h = size * 16, town = townFor(f, type), b = town?.box || [-h - 14, -h - 64, h + (town ? (type === 'barracks' ? 76 : 58) : 34), h + 10];
    const c = R3.render(m, { box: b, scale: SS, team: TEAM_COLORS[color] || TEAM_COLORS[0] }); s = { c, x: b[0], y: b[1], w: b[2] - b[0], h: b[3] - b[1] }; sprites.set(k, s); return s;
  }
  // Moving pieces of buildings: small looping sprites laid over the still building
  const townFor = (f, type) => {
    if (f === 'wick') return WickTown[type];
    if (f === 'gloam' && type === 'hall') return GloamHall;
    if (f === 'gloam' && type === 'barracks') return ThornDen;
    return null;
  };
  function partSprite(p, tier, color, n) {
    const k = 'a' + (p.of ? p.of + p.id : p.id + tier) + ':' + color + ':' + n; let s = sprites.get(k); if (s) return s; const m = new R3.Model(), b = p.box(tier); p.build(m, tier, n / p.n);
    const c = R3.render(m, { box: b, scale: SS, team: TEAM_COLORS[color], shadow: !!p.shadow, crop: true }); s = { c: c.c, x: b[0] + c.px / SS, y: b[1] + c.py / SS, w: c.w / SS, h: c.h / SS }; sprites.set(k, s); return s;
  }
  // Fires and lamps are out while a building is only remembered through the fog
  function townLife(c, W, x, y, tier, color, time, lit, busy = false, seed = 0, building) {
    for (const p of W.parts(tier)) {
      const frame = !lit || (p.busy && !busy) ? 0 : p.frame ? p.frame(building, time, busy) : Math.floor(time * p.fps) % p.n;
      const s = partSprite(p, tier, color, frame);
      c.drawImage(s.c, x + s.x, y + s.y, s.w, s.h);
    }
    if (!lit) return;
    if (W.effects) W.effects(c, x, y, time, tier, busy, building);
    const fires = W.fires ? W.fires(tier) : W.FIRES;
    fires.forEach(([fx, fy, h = 10, boost = 0], i) => Fire.hearth(c, x + fx, y + fy - .5, h + (busy ? boost : 0), i * 7 + 3 + seed));
    W.LANTERNS.forEach(([lx, ly, lz], i) => Fire.lamp(c, x + lx, y + ly - lz * .75, 13, .5, i * 5 + 1 + seed));
    // Fire.over projects each particle's world height when drawing it.
    for (const [sx, sy, sz] of W.SMOKE || []) Fire.chimney(x + sx, y + sy, sz);
  }
  function scenery(kind, v) { const k = kind + theme + v; let s = sprites.get(k); if (s) return s; const m = new R3.Model(); SCN[kind](m, theme, v); const b = [-22, -54, 40, 20]; s = { c: R3.render(m, { box: b, scale: SS }), x: b[0], y: b[1], w: 62, h: 74 }; sprites.set(k, s); return s; }
  // Things a harvester sets out to split logs: block, growing wood pile, and the basket taken off their back
  function prop(kind, v = 0, dir = 0) { const k = 'p' + kind + v + dir; let s = sprites.get(k); if (s) return s; const m = new R3.Model(); if (kind === 'block') choppingBlock(m, v); else if (kind === 'pile') woodPile(m, v); else backBasket(m, 0, 0, null); const g = 1.26, b = [-18, -34, 30, 18], c = R3.render(m, { yaw: dir * Math.PI / 4, box: b, scale: SS * g, crop: true }); s = { c: c.c, x: b[0] * g + c.px / SS, y: b[1] * g + c.py / SS, w: c.w / SS, h: c.h / SS }; sprites.set(k, s); return s; }
  const blocks = new Map(), chips = [];
  // Splitting happens beside the tree, on open ground turned toward the viewer, so the block is not lost under leaves
  const openAt = (x, y) => x >= 0 && y >= 0 && x < G.n && y < G.n && G.terr[y * G.n + x] < 2;
  function splitDir(u) { for (const d of [1, 3, 0, 4, 2]) { const a = d * Math.PI / 4, x = (u.x + Math.cos(a) * 24) / TILE | 0, y = (u.y + Math.sin(a) * 24) / TILE | 0; if (openAt(x, y) && openAt(x, y + 1) && !G.blds.some(b => x >= b.tx && y >= b.ty && x < b.tx + b.size && y < b.ty + b.size)) return d; } return u.dir; }
  const splitsLogs = u => u.d.tools || u.type === 'grubber';
  function blockAt(u, dir = splitDir(u)) {
    const a = dir * Math.PI / 4, reach = u.type === 'grubber' ? 24 : 20;
    return [u.x + Math.cos(a) * reach, u.y + Math.sin(a) * reach];
  }
  function setOut(u, dir) {
    const [x, y] = blockAt(u, dir), a = dir * Math.PI / 4;
    blocks.set(u.id, { x, y, ux: u.x, uy: u.y, ca: Math.cos(a), sa: Math.sin(a), dir, ph: strokeAt(u), n: Math.max(0, Math.min(3, ((u.work || 0) - .45) / .9 | 0)), basket: !!u.d.tools, t: 0 });
  }
  function putBlocks(L, on) {
    for (const [id, q] of blocks) { if (!on(q.x, q.y)) continue; let ph = q.ph; if (q.t > .05) ph = ph > .38 ? Math.min(.99, Math.max(ph, .5) + q.t / .9) : 0; const st = ph < .5 ? 0 : ph < .57 ? 1 : ph < .66 ? 2 : ph < .77 ? 3 : 4, al = Math.min(1, (2 - q.t) / .8); L.push({ s: prop('block', st, q.dir), x: q.x, y: q.y, k: q.y, al });
      if (q.t < .05) { const px = q.ux + q.ca * 12 - q.sa * 25, py = q.uy + q.sa * 12 + q.ca * 25, bx = q.ux - q.ca * 5 + q.sa * 21, by = q.uy - q.sa * 5 - q.ca * 21; if (q.n) L.push({ s: prop('pile', q.n), x: px, y: py, k: py }); if (q.basket) L.push({ s: prop('basket'), x: bx, y: by, k: by }); } }
  }
  function splinter(x, y) { for (let i = 0; i < 9 && chips.length < 260; i++) { const a = Math.random() * 6.28, v = 24 + Math.random() * 46; chips.push({ x, y, z: 11 + Math.random() * 5, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .8, vz: 40 + Math.random() * 70, a: Math.random() * 6.28, w: (Math.random() - .5) * 22, l: 1.1 + Math.random() * 2, h: .45 + Math.random() * .5, t: 0, c: ['#e9c891', '#d3a466', '#8a5e3a'][Math.random() * 3 | 0] }); } }
  function stepChips(dt) { for (const [id, q] of blocks) if ((q.t += dt) > 2) blocks.delete(id); for (let i = chips.length; i--;) { const p = chips[i]; p.t += dt; if (p.t > 5) { chips[i] = chips[chips.length - 1]; chips.pop(); continue; } if (p.z <= 0 && p.vz <= 0) continue; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vz -= 330 * dt; p.a += p.w * dt; if (p.z <= 0) { p.z = 0; if (p.vz < -60) { p.vz *= -.28; p.vx *= .4; p.vy *= .4; p.w *= .4; } else p.vz = 0; } } }
  function drawChips(c, air) { for (const p of chips) { if (p.z > 0 !== air) continue; c.globalAlpha = Math.min(1, (5 - p.t) / 1.2); c.save(); c.translate(p.x, p.y - p.z * .75); c.rotate(p.a); c.fillStyle = 'rgba(40,26,16,.55)'; c.fillRect(-p.l - .35, -p.h - .35, p.l * 2 + .7, p.h * 2 + .7); c.fillStyle = p.c; c.fillRect(-p.l, -p.h, p.l * 2, p.h * 2); c.restore(); } c.globalAlpha = 1; }
  // Close-up portrait used for buttons and the info panel
  function icon(kind, id, f, color, tier = 1, female = false) {
    const k = kind + id + f + color + tier + (female ? ':f' : ''); if (icons.has(k)) return icons.get(k);
    const m = new R3.Model(); let o;
    if (kind === 'u') {
      M[id](m, { w: 0, a: -1, t: .2, carry: null, female });
      const c = U[id].cls, r = big(U[id]) ? 27 : c === 'cav' ? 25 : c === 'scout' || c === 'bomb' ? 14 : 15;
      const y = big(U[id]) ? -14 : c === 'cav' ? -20 : c === 'scout' || c === 'bomb' ? -10 : -14;
      o = id === 'weaver' ? { portrait: true, yaw: 1.2, box: [-14, -38, 14, -10] } : id === 'giant' ? { portrait: true, yaw: 1.2, box: [-24, -74, 24, -26] } : id === 'thumper' ? { portrait: true, yaw: 1.16, box: [-28, -43, 26, 11] } : U[id].tools ? { portrait: true, yaw: 1.19, box: [-9, -29, 11, -9] } : id === 'swordsman' ? { portrait: true, yaw: 1.02, box: [-15.5, -39, 13.5, -11.5] } : id === 'knight' ? { portrait: true, yaw: .72, box: [-21, -58, 27, -10] } : id === 'strider' ? { portrait: true, yaw: 1.25, box: [-15, -56, 29, -12] } : id === 'crossbowman' ? { portrait: true, yaw: 1.05, box: [-9.5, -34, 9.5, -15] } : id === 'barkhide' ? { portrait: true, yaw: 1.32, box: [-13, -37, 15, -9] } : id === 'quillback' ? { portrait: true, yaw: 1.02, box: [-13.5, -33.5, 11.5, -8.5] } : id === 'grubber' ? { portrait: true, yaw: 1.08, box: [-13.8, -33.8, 13.8, -6.2] } : U[id].moves ? { portrait: true, yaw: 1.12, box: [-12, -35, 14, -9] } : { yaw: .75, box: [-r + 1, y - r, r + 1, y + r] };
    } else { (BM.any[id] || BM[f][id])(m, tier); const h = B[id].size * 16 + 8, up = id === 'tower' ? 18 : id === 'hall' ? 30 : 14; o = { box: townFor(f, id)?.iconBox || [-h, -h - up, h + 2, h - up + 2] }; }
    if (id === 'moth') o = { portrait: true, yaw: 1.22, box: [-25, -57, 23, -9] };
    if (id === 'elder') o = { portrait: true, yaw: 1.56, box: [-20, -57, 20, -17] };
    if (id === 'kite') o = { yaw: .99, box: [-39, -56, 37, 20] };
    o.scale = 88 / (o.box[2] - o.box[0]); o.team = TEAM_COLORS[color] || TEAM_COLORS[0]; o.shadow = false; o.canvas = true; const url = R3.render(m, o).toDataURL(); icons.set(k, url); return url;
  }
  function prewarm(g) { // most needed sprites first; the rest trickle in while you play
    theme = g.o?.theme || theme;
    const must = Fire.prep(), later = []; const seen = new Set();
    for (const p of g.players) { const key = p.f + p.color; if (seen.has(key)) continue; seen.add(key); const F = FACTIONS[p.f]; for (const b of Object.keys(BM[p.f])) must.push(() => bldSprite(b, p.f, p.color)); if (p.f === 'wick') later.push(() => bldSprite('farm', p.f, p.color, 2)); later.push(() => bldSprite('hall', p.f, p.color, 2), () => bldSprite('hall', p.f, p.color, 3));
      for (const t of [1, 2, 3]) for (const q of townFor(p.f, 'hall').parts(t)) {
        if (q.of && t > 1) continue; // shared by every tier
        for (let i = 0; i < q.n; i++) (t === 1 ? must : later).push(() => partSprite(q, t, p.color, i));
      }
      if (p.f === 'gloam') {
        for (const q of ThornDen.parts()) for (let i = 0; i < q.n; i++) later.push(() => partSprite(q, 1, p.color, i));
      }
      if (p.f === 'wick') {
        later.push(() => bldSprite('tower', p.f, p.color, 2));
        const hoists = new Set();
        for (const w of ['farm', 'barracks', 'mill', 'smithy', 'stable', 'tower', 'aviary']) {
          const T = WickTown[w], parts = new Set([...T.parts(1), ...T.parts(2)]);
          for (const q of parts) for (let i = 0; i < q.n; i++) later.push(() => partSprite(q, 1, p.color, i));
          T.buildHeights.forEach((_, st) => {
            later.push(() => bldSprite(w, p.f, p.color, 1, st));
            if (T.hoist && !hoists.has(T.hoist) && st >= (T.hoistFrom ?? 2)) {
              for (let i = 0; i < T.hoist.n; i++) later.push(() => partSprite(T.hoist, st, p.color, i));
            }
          });
          if (T.hoist) hoists.add(T.hoist);
        }
      }
      for (const s of [2, 3, 4]) must.push(() => bldSprite(F.grows ? 'sprout' : 'site', p.f, p.color, s));
      F.units.concat(p.f === 'gloam' ? ['thrall'] : []).forEach((id, i) => {
        const d = U[id], grub = id === 'grubber', Fw = d.moves || grub ? wfOf(id) : WF, walk = Array.from({ length: d.moves || grub ? Fw.w : d.tools ? strides : 6 }, (_, n) => 'w' + b36(n));
        // Generate combat and other uncommon poses only when they appear on screen.
        const cargo = d.tools || grub ? [0, 1, 2].flatMap(c => walk.map(w => grub ? 'w' + c + w.slice(1) : w + c)) : [];
        for (const fr of ['i0', ...walk, ...cargo]) for (let dir = 0; dir < 8; dir++) {
          const jobs = i === 0 && (fr === 'i0' || walk.includes(fr)) ? must : later;
          jobs.push(() => unitSprite(id, p.color, dir, fr));
          if (d.tools) jobs.push(() => unitSprite(id, p.color, dir, fr, true));
        }
      });
      if (p.i === 0) { for (const id of F.units) later.unshift(() => icon('u', id, p.f, p.color)); for (const b of BUILD_MENU) later.unshift(() => icon('b', b, p.f, p.color)); } }
    for (let v = 0; v < 6; v++) must.push(() => scenery('tree', v), () => scenery('rock', v)); must.push(() => scenery('stump', 0), () => bldSprite('mine', '', 0), () => bldSprite('vent', '', 0)); for (let d = 0; d < 8; d++) for (let q = 0; q < 5; q++) later.unshift(() => prop('block', q, d)); for (let q = 1; q < 4; q++) later.unshift(() => prop('pile', q)); must.push(() => prop('basket')); queue = later; return must;
  }
  let busy = false; // skip background work on frames that already had to draw something new
  let rested = 0; // and leave a gap between sprites so the frame rate stays up
  function trickle(ms) {
    if (busy) { busy = false; return; }
    const t = performance.now(); if (t < rested) return;
    while (queue.length && performance.now() - t < ms) {
      // Speculative work should never evict frames needed by the current battle.
      if (sprites.full()) { queue.length = 0; break; }
      queue.shift()();
    }
    rested = performance.now() + 26;
  }

  // ---------- terrain
  const NS = 256; let N1, N2;
  function makeNoise(seed) { const R = rng(seed), out = new Float32Array(NS * NS); let amp = .5; for (const c of [8, 16, 32, 64, 128]) { const l = Float32Array.from({ length: c * c }, R); for (let y = 0; y < NS; y++) for (let x = 0; x < NS; x++) { const X = x * c / NS, Y = y * c / NS, xi = X | 0, yi = Y | 0; let a = X - xi, b = Y - yi; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); const x1 = (xi + 1) % c, y1 = (yi + 1) % c; out[y * NS + x] += amp * ((l[yi * c + xi] * (1 - a) + l[yi * c + x1] * a) * (1 - b) + (l[y1 * c + xi] * (1 - a) + l[y1 * c + x1] * a) * b); } amp *= .5; } return out; }
  const CT = 8, CPX = CT * TILE * SS, chunks = new Map(); let masks = null, G = null, fogC, fogX, fogI, fogA, vis, expl, mini, miniX, stamp = 0;
  const hx = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  function init(g, th) {
    for (const q of chunks.values()) q.c.close?.();
    chunks.clear();
    G = g; theme = th; N1 = N1 || makeNoise(5); N2 = N2 || makeNoise(91); const n = g.n, N = n * n; masks = { w: new Float32Array(N), d: new Float32Array(N), f: new Float32Array(N), r: new Float32Array(N) };
    for (let i = 0; i < N; i++) { const t = g.terr[i]; masks.w[i] = +(t === 2); masks.d[i] = +(t === 1); masks.r[i] = +(t === 3); masks.f[i] = +(t === 4); }
    vis = new Uint8Array(N); expl = new Uint8Array(N); fogA = new Float32Array(N).fill(255); fogC = document.createElement('canvas'); fogC.width = fogC.height = n; fogX = fogC.getContext('2d', { willReadFrequently: true }); fogI = fogX.createImageData(n, n); for (let i = 0; i < N; i++) { fogI.data[i * 4] = 17; fogI.data[i * 4 + 1] = 13; fogI.data[i * 4 + 2] = 22; }
    mini = document.createElement('canvas'); mini.width = mini.height = n; miniX = mini.getContext('2d', { willReadFrequently: true });
    // Unlike fog, the terrain layer isn't repainted each frame. Restored 2D
    // canvases start empty, even when their backing store was in system memory.
    mini.addEventListener('contextrestored', miniTerrain);
    miniTerrain(); parts.length = 0; corpses.length = 0; stains.length = 0; fx.length = 0; ruins.length = 0; drops.length = gore.length = 0; Fire.reset(); blocks.clear(); chips.length = sparks.length = 0; stumps.clear();
  }
  function miniTerrain() { const T = THEMES[theme], c = [T.grass[0], T.dirt[0], T.water[0], T.rock[1], T.leaf[1]].map(hx), im = miniX.createImageData(G.n, G.n); for (let i = 0; i < G.n * G.n; i++) { const q = c[G.terr[i]], f = .86 + .2 * N2[(i * 7) % (NS * NS)]; im.data.set([q[0] * f, q[1] * f, q[2] * f, 255], i * 4); } miniX.putImageData(im, 0, 0); G.mapDirty = false; }
  function makeChunk(cx, cy) {
    const im = new ImageData(CPX, CPX), d = im.data, n = G.n, T = THEMES[theme], g0 = hx(T.grass[0]), g1 = hx(T.grass[1]), d0 = hx(T.dirt[0]), d1 = hx(T.dirt[1]), w0 = hx(T.water[0]), w1 = hx(T.water[1]), sh = hx(T.shore), rk = hx(T.rock[1]), lf = hx(T.trunk); const { w, d: dm, f, r } = masks;
    for (let py = 0; py < CPX; py++) for (let px = 0; px < CPX; px++) {
      const X = cx * CT * TILE + px / SS, Y = cy * CT * TILE + py / SS, gx = Math.floor(X * SS), gy = Math.floor(Y * SS), a1 = N1[((gy >> 1) & 255) * NS + ((gx >> 1) & 255)], a2 = N2[((gy >> 1) + 90 & 255) * NS + ((gx >> 1) + 37 & 255)], hi = N2[(gy * 3 & 255) * NS + (gx * 3 & 255)], lo = N1[((gy >> 3) & 255) * NS + ((gx >> 3) & 255)];
      const u = Math.max(0, Math.min(n - 1.001, (X + (a1 - .48) * 34) / TILE - .5)), v = Math.max(0, Math.min(n - 1.001, (Y + (a2 - .48) * 34) / TILE - .5)), xi = u | 0, yi = v | 0, fa = u - xi, fb = v - yi, i = yi * n + xi, k0 = (1 - fa) * (1 - fb), k1 = fa * (1 - fb), k2 = (1 - fa) * fb, k3 = fa * fb;
      const mw = w[i] * k0 + w[i + 1] * k1 + w[i + n] * k2 + w[i + n + 1] * k3, md = dm[i] * k0 + dm[i + 1] * k1 + dm[i + n] * k2 + dm[i + n + 1] * k3, mr = r[i] * k0 + r[i + 1] * k1 + r[i + n] * k2 + r[i + n + 1] * k3, mf = f[i] * k0 + f[i + 1] * k1 + f[i + n] * k2 + f[i + n + 1] * k3;
      let R, Gc, Bc; const t = Math.max(0, Math.min(1, lo * 1.7 - .35)), gr = .84 + hi * .34;
      R = (g0[0] * (1 - t) + g1[0] * t) * gr; Gc = (g0[1] * (1 - t) + g1[1] * t) * gr; Bc = (g0[2] * (1 - t) + g1[2] * t) * gr;
      const mix = (c, q, s) => { R += (c[0] * s - R) * q; Gc += (c[1] * s - Gc) * q; Bc += (c[2] * s - Bc) * q; }; const st = (e0, e1, z) => { z = (z - e0) / (e1 - e0); z = z < 0 ? 0 : z > 1 ? 1 : z; return z * z * (3 - 2 * z); };
      const dd = st(.36, .62, md + (hi - .5) * .35); if (dd) mix(a1 > .5 ? d0 : d1, dd, .82 + hi * .36); if (mf > .1) mix(lf, st(.2, .8, mf + (hi - .5) * .4) * .5, .7 + hi * .4); if (mr > .1) mix(rk, st(.3, .6, mr + (hi - .5) * .3), .72 + hi * .5);
      if (mw > .26) { const s = st(.28, .4, mw + (hi - .5) * .1); mix(sh, s, .82 + hi * .3); const q = st(.46, .5, mw); if (q) { const dp = st(.5, .95, mw); const wv = .92 + .16 * a2; mix([w0[0] * (1 - dp) + w1[0] * dp, w0[1] * (1 - dp) + w1[1] * dp, w0[2] * (1 - dp) + w1[2] * dp], q, wv); if (mw < .56) mix([235, 240, 230], .5 * (1 - Math.abs(mw - .51) / .05) * (hi > .42 ? 1 : .3), 1); } }
      else if (md < .3 && mf < .3 && mr < .2) { const h = (Math.imul(gx >> 1, 73856093) ^ Math.imul(gy >> 1, 19349663)) >>> 0; if (h % 997 === 0) mix(theme === 'frost' ? [240, 250, 255] : h & 1024 ? [240, 226, 170] : [226, 150, 150], .85, 1); }
      const o = (py * CPX + px) * 4; d[o] = R; d[o + 1] = Gc; d[o + 2] = Bc; d[o + 3] = 255;
    }
    return R3.bitmap(im);
  }
  function chunk(cx, cy, budget) {
    const k = cy * 100 + cx, cached = chunks.get(k);
    if (cached) { cached.u = stamp; return cached.c; }
    if (budget.n <= 0) return null;
    budget.n--;
    if (chunks.size >= 90) {
      let oldest, key;
      for (const [id, q] of chunks) if (!oldest || q.u < oldest.u) { oldest = q; key = id; }
      chunks.delete(key);
      oldest.c.close?.();
    }
    const c = makeChunk(cx, cy);
    chunks.set(k, { c, u: stamp });
    return c;
  }

  // ---------- fog
  function sight(me, reveal) {
    const n = G.n; if (reveal) { vis.fill(1); expl.fill(1); } else { vis.fill(0); const see = (cx, cy, r) => { const r2 = (r + .4) * (r + .4); for (let y = Math.max(0, Math.ceil(cy - r)); y <= Math.min(n - 1, cy + r); y++) for (let x = Math.max(0, Math.ceil(cx - r)); x <= Math.min(n - 1, cx + r); x++) if ((x - cx) ** 2 + (y - cy) ** 2 <= r2) { const i = y * n + x; vis[i] = 1; expl[i] = 1; } }; for (const u of G.units) if (u.owner === me && !u.hidden) see(u.tx, u.ty, u.d.sight); for (const b of G.blds) if (b.owner === me) see(b.tx + b.size / 2 - .5, b.ty + b.size / 2 - .5, b.done ? b.d.sight : 3); for (const f of fx) if (f.see) see(f.x / TILE, f.y / TILE, f.see); }
    for (const b of G.blds) if (!b.seen || b.owner !== me) { b.vis = false; for (let y = 0; y < b.size && !b.vis; y++) for (let x = 0; x < b.size; x++) if (vis[(b.ty + y) * n + b.tx + x]) { b.vis = b.seen = true; break; } }
  }
  function fogStep(dt) { const n = G.n * G.n, k = Math.min(1, dt * 6); for (let i = 0; i < n; i++) { const t = vis[i] ? 0 : expl[i] ? 112 : 255; fogA[i] += (t - fogA[i]) * k; fogI.data[i * 4 + 3] = fogA[i]; } fogX.putImageData(fogI, 0, 0); }
  const seesU = (u, me) => u.owner === me || vis[u.ty * G.n + u.tx]; const seesB = (b, me) => b.owner === me || b.seen;

  // ---------- effects
  const parts = [], corpses = [], stains = [], fx = [], stumps = new Set(), drops = [], gore = [];
  const puff = (x, y, z, n, col, sp, life, size, up = 30, grav = 60) => { if (parts.length > 700) return; for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, s = Math.random() * sp; parts.push({ x, y, z, vx: Math.cos(a) * s, vy: Math.sin(a) * s * .7, vz: up * (.4 + Math.random()), l: life * (.6 + Math.random() * .7), t: 0, c: Array.isArray(col) ? col[Math.random() * col.length | 0] : col, s: size * (.6 + Math.random() * .8), g: grav }); } };
  // ---------- blood. Drops fly from the wound and each leaves its own spot; a pool then spreads under the body
  const GORE = 20;
  function bleed(x, y, z, way, n, force, g) {
    for (let i = 0; i < n && drops.length < 260; i++) {
      const a = way + (Math.random() - .5) * (i % 4 ? 1.1 : 3.2), v = force * (.25 + Math.random());
      drops.push({ x, y, z: z + Math.random() * 5 - 2, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .8, vz: 18 + Math.random() * 62, r: .6 + Math.random() ** 2 * 1.5, g });
    }
  }
  const BLOOD = [142, 14, 20, 88, 18, 18], SAP = [214, 130, 26, 104, 62, 22]; // fresh, then dried
  function wound(x, y, z, way, pool, delay, ink = BLOOD) {
    // Uneven lobes, so no two pools share an outline
    const g = { t: 0, ink, spots: [], x: pool[0], y: pool[1], delay, r: (ink === SAP ? 21 : 12) + Math.random() * 4, rim: Array.from({ length: 11 }, (_, i) => .72 + .2 * (i & 1) + Math.random() * .3) };
    if (gore.length > 40) gore.shift(); gore.push(g); bleed(x, y, z, way, 24, 56, g); bleed(x, y, z, way + Math.PI, 5, 34, g); return g;
  }
  function stepGore(dt) {
    for (let i = drops.length; i--;) {
      const p = drops[i]; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vz -= 230 * dt; if (p.z > 0) continue;
      const v = Math.hypot(p.vx, p.vy); p.g.spots.push([p.x, p.y, p.r * (.9 + Math.random() * .4), Math.atan2(p.vy, p.vx), 1 + Math.min(1.1, v / 70)]); drops[i] = drops[drops.length - 1]; drops.pop();
    }
    for (let i = gore.length; i--;) if ((gore[i].t += dt) > GORE) gore.splice(i, 1);
  }
  function drawGore(c, x0, y0, x1, y1) {
    for (const g of gore) {
      if (g.x < x0 - 80 || g.x > x1 + 80 || g.y < y0 - 80 || g.y > y1 + 80) continue;
      const dry = Math.min(1, g.t / 9); c.globalAlpha = Math.min(1, (GORE - g.t) / 5) * .88;
      const ink = k => `rgb(${[0, 1, 2].map(i => (g.ink[i] + (g.ink[i + 3] - g.ink[i]) * dry) * k | 0)})`; c.fillStyle = ink(1); c.beginPath();
      for (const [x, y, r, a, k] of g.spots) { c.moveTo(x + Math.cos(a) * r * k, y + Math.sin(a) * r * k); c.ellipse(x, y, r * k, r * .8, a, 0, 7); }
      c.fill();
      const q = Math.max(0, Math.min(1, (g.t - g.delay) / 3.6)), s = g.r * (1 - (1 - q) ** 2.4); if (s < .5) { c.globalAlpha = 1; continue; }
      const blob = (k, dx, dy) => { const n = g.rim.length, at = i => { const a = i % n / n * 2 * Math.PI, r = s * k * g.rim[i % n]; return [g.x + dx + Math.cos(a) * r, g.y + dy + Math.sin(a) * r * .78]; }; c.beginPath(); for (let i = 0; i <= n; i++) { const [ax, ay] = at(i), [bx, by] = at(i + 1), mx = (ax + bx) / 2, my = (ay + by) / 2; i ? c.quadraticCurveTo(ax, ay, mx, my) : c.moveTo(mx, my); } c.closePath(); c.fill(); };
      c.fillStyle = ink(.52); blob(1.06, 0, .5); c.fillStyle = ink(.93); blob(.95, 0, 0);
      c.globalAlpha *= .3 * (1 - dry); c.fillStyle = g.ink === SAP ? '#ffe2a0' : '#ff8f86'; c.beginPath(); c.ellipse(g.x - s * .42, g.y - s * .4, s * .26, s * .09, -.4, 0, 7); c.fill(); c.globalAlpha = 1;
    }
  }
  const drawDrops = c => { c.lineCap = 'round'; for (const p of drops) { const y = p.y - p.z * .75; c.strokeStyle = p.g.ink === SAP ? (p.r > 1.2 ? '#c97a18' : '#f0a531') : p.r > 1.2 ? '#8e1018' : '#b51a22'; c.lineWidth = p.r * 1.5; c.beginPath(); c.moveTo(p.x, y); c.lineTo(p.x - p.vx * .022, y - (p.vy - p.vz * .75) * .022); c.stroke(); } };
  // A Harvester is thrown the way the blow was going: onto the face if it came from behind, else onto the back
  function harvesterDies(e) {
    const { x, y } = e, a = e.dir * Math.PI / 4, way = e.from ?? a + (Math.random() < .5 ? 0 : Math.PI), n = Math.cos(way - a) > 0 ? 0 : 1, color = G.players[e.owner].color, co = { n, key: unitKey(e.unit, color, e.dir, e.female), type: e.unit, female: e.female, color, dir: e.dir, x, y, t: 0, life: LIE };
    const F = HarvesterFall.FALLS[n], gr = grow(U[e.unit]), [f, s] = F.pool, ca = Math.cos(a), sa = Math.sin(a), T = fallT(co);
    co.gore = wound(x, y, 17, way, [x + (f * ca - s * sa) * gr, y + (f * sa + s * ca) * gr], T * F.thud); corpses.push(co);
    puff(x, y, 18, 6, ['#c99a3c', '#e7c378'], 44, .5, 1.3);
    if (e.load !== undefined) puff(x - ca * 9, y - sa * 9, 20, 10, [['#ee923c', '#ffc56b'], ['#845232', '#f1c889'], ['#31beaf', '#80f6e5']][e.load], 48, .8, 2.4, 44, 110);
  }
  // A Warrior bleeds as a Harvester does, and falls the way the blow was going; a few sparks jump from the mail
  function warriorDies(e) {
    const { x, y } = e, a = e.dir * Math.PI / 4, way = e.from ?? a + (Math.random() < .5 ? 0 : Math.PI), n = Math.cos(way - a) > 0 ? 0 : 1, color = G.players[e.owner].color, F = Warrior.FALLS[n], gr = grow(U[e.unit]), [f, s] = F.pool, ca = Math.cos(a), sa = Math.sin(a), co = { n, key: unitKey(e.unit, color, e.dir), type: e.unit, color, dir: e.dir, x, y, t: 0, life: LIE };
    co.gore = wound(x, y, 17, way, [x + (f * ca - s * sa) * gr, y + (f * sa + s * ca) * gr], fallT(co) * F.thud); co.gore.r *= 1.4; corpses.push(co); // his bulk would hide a Harvester-sized pool
    puff(x, y, 18, 5, ['#fff1c4', '#c99a3c'], 60, .3, 1.6);
  }
  // A Barkhide bleeds amber sap and sheds bark and spores
  function barkhideDies(e) {
    const { x, y } = e, a = e.dir * Math.PI / 4, way = e.from ?? a + (Math.random() < .5 ? 0 : Math.PI), n = Math.cos(way - a) > 0 ? 0 : 1, color = G.players[e.owner].color, F = Barkhide.FALLS[n], gr = grow(U[e.unit]), [f, s] = F.pool, ca = Math.cos(a), sa = Math.sin(a), co = { n, key: unitKey(e.unit, color, e.dir), type: e.unit, color, dir: e.dir, x, y, t: 0, life: LIE };
    co.gore = wound(x, y, 22, way, [x + (f * ca - s * sa) * gr, y + (f * sa + s * ca) * gr], fallT(co) * F.thud, SAP); corpses.push(co);
    puff(x, y, 24, 12, ['#8b6c50', '#5a4333', '#9a7b5b'], 66, .7, 2, 44, 120); puff(x, y, 34, 8, ['#cfd98a', '#eadfc2'], 26, 1.5, 1.1, 20, 6);
  }
  function grubberDies(e) {
    const { x, y } = e, a = e.dir * Math.PI / 4, way = e.from ?? a + (Math.random() < .5 ? 0 : Math.PI), n = Math.cos(way - a) > 0 ? 0 : 1, color = G.players[e.owner].color, F = Grubber.FALLS[n], gr = grow(U[e.unit]), [f, s] = F.pool, ca = Math.cos(a), sa = Math.sin(a), co = { n, key: unitKey(e.unit, color, e.dir), type: e.unit, color, dir: e.dir, x, y, t: 0, life: LIE };
    co.gore = wound(x, y, 16, way, [x + (f * ca - s * sa) * gr, y + (f * sa + s * ca) * gr], fallT(co) * F.thud, SAP); corpses.push(co);
    puff(x, y, 22, 11, [TEAM_COLORS[color][0], '#faecc2', '#cfd98a'], 54, 1.1, 1.5, 28, 12);
    if (e.load !== undefined) puff(x - ca * 9, y - sa * 9, 20, 10, [['#ea7725', '#ffb534'], ['#8e5733', '#ffd290'], ['#31beaf', '#4ae4ce']][e.load], 48, .8, 2.4, 44, 110);
  }
  // A Quillback bleeds, and sheds broken quills, moss and spores
  function quillbackDies(e) {
    const { x, y } = e, a = e.dir * Math.PI / 4, way = e.from ?? a + (Math.random() < .5 ? 0 : Math.PI), n = Math.cos(way - a) > 0 ? 0 : 1, color = G.players[e.owner].color, F = Quillback.FALLS[n], gr = grow(U[e.unit]), [f, s] = F.pool, ca = Math.cos(a), sa = Math.sin(a), co = { n, key: unitKey(e.unit, color, e.dir), type: e.unit, color, dir: e.dir, x, y, t: 0, life: LIE };
    co.gore = wound(x, y, 16, way, [x + (f * ca - s * sa) * gr, y + (f * sa + s * ca) * gr], fallT(co) * F.thud); corpses.push(co);
    puff(x, y, 22, 12, ['#8d6c47', '#dfcda4', '#6f5236'], 72, .65, 1.5, 50, 140); puff(x, y, 28, 7, [TEAM_COLORS[color][0], '#7c9034', '#eadfc2'], 34, 1.2, 1.3, 24, 10);
  }
  // A Bogstrider's mount bleeds amber sap; bits of wing drift down after it
  function striderDies(e) {
    const { x, y } = e, a = e.dir * Math.PI / 4, way = e.from ?? a + (Math.random() < .5 ? 0 : Math.PI), n = Math.cos(way - a) > 0 ? 0 : 1, color = G.players[e.owner].color, F = MantisRaider.FALLS[n], gr = grow(U[e.unit]), [f, s] = F.pool, ca = Math.cos(a), sa = Math.sin(a), co = { n, key: unitKey(e.unit, color, e.dir), type: e.unit, color, dir: e.dir, x, y, t: 0, life: LIE };
    co.gore = wound(x, y, 20, way, [x + (f * ca - s * sa) * gr, y + (f * sa + s * ca) * gr], fallT(co) * F.thud, SAP); corpses.push(co);
    puff(x, y, 24, 10, ['#86a340', '#557030', '#cbb668'], 62, .7, 1.7, 46, 120); puff(x, y, 34, 9, [TEAM_COLORS[color][0], '#d6c98c', '#ffd98a'], 30, 1.5, 1.2, 20, 5);
  }
  // A Duskmoth leaves the scales of its wings hanging in the air. Struck from behind it spirals down, else it swoons backward
  const DUST = ['#d8c284', '#f2e2ae', '#b98f45'];
  function mothDies(e) {
    const { x, y } = e, a = e.dir * Math.PI / 4, way = e.from ?? a + (Math.random() < .5 ? 0 : Math.PI), n = Math.cos(way - a) > 0 ? 0 : 1, color = G.players[e.owner].color;
    corpses.push({ n, key: unitKey(e.unit, color, e.dir), type: e.unit, color, dir: e.dir, x, y, t: 0, life: LIE });
    puff(x, y, 66, 26, [...DUST, TEAM_COLORS[color][0]], 58, 1.5, 1.4, 14, 16); fx.push({ k: 'ring', x, y: y - 48, t: 0, l: .4, r: 26, c: '242,226,174' });
  }
  function event(e) {
    const x = e.x, y = e.y; switch (e.type) {
      case 'hit': puff(x, y, 14, e.heavy ? 8 : 4, ['#fff1c4', '#e8c27a'], 60, .25, 1.8); break; case 'tick': if (e.kind === 'thorn') { puff(x, y, 14, 7, ['#ffb14a', '#ffe39a', '#8a5e3a', '#6f9440'], 62, .36, 1.7, 34, 90); fx.push({ k: 'ring', x, y: y - 10, t: 0, l: .22, r: 14, c: '255,190,90' }); break; } if (e.kind === 'dust') { const u = G.units.find(o => o.d.air && Math.hypot(o.x - x, o.y - y) < 3), h = u ? 50 : 14; puff(x, y, h, 13, DUST, 46, .8, 1.6, 22, 10); fx.push({ k: 'ring', x, y: y - h * .75, t: 0, l: .3, r: 17, c: '236,214,150' }); break; } if (e.kind === 'quill') { puff(x, y, 13, 6, ['#dfcda4', '#8d6c47', '#fff6dc'], 58, .3, 1.4, 30, 110); break; } puff(x, y, 12, 3, '#efe2c0', 40, .22, 1.5); break;
      case 'chop': {
        const w = e.u && G.get(e.u);
        if (w && splitsLogs(w)) splinter(...blockAt(w));
        else puff(x, y, 12, 3, ['#b98a55', '#7a5a38'], 34, .45, 1.8);
        break;
      }
      case 'fell': stumps.add(e.i); puff(x, y, 20, 16, THEMES[theme].leaf, 50, .8, 3); break;
      case 'boom': fx.push({ k: 'ring', x, y, t: 0, l: .35, r: 44, c: '255,214,140' }); puff(x, y, 8, 18, ['#ffb14a', '#ff7a2e', '#fff0b8'], 110, .4, 3.4, 60, 90); puff(x, y, 10, 10, ['#5a5452', '#3c3738'], 40, 1, 5, 34, -6); stains.push({ x, y, r: 22, c: '30,22,20', t: 0 }); break;
      case 'splat': case 'burst': fx.push({ k: 'ring', x, y, t: 0, l: .4, r: 56, c: '200,226,90' }); puff(x, y, 10, 24, ['#b4d43c', '#dcec7a', '#7d9a2c'], 110, .6, 3.4, 60, 100); stains.push({ x, y, r: 26, c: '92,112,30', t: 0 }); break;
      case 'die': { if (!vis[(y / TILE | 0) * G.n + (x / TILE | 0)]) break; if (U[e.unit].tools) { harvesterDies(e); break; } if (e.unit === 'warrior') { warriorDies(e); break; } if (e.unit === 'grubber') { grubberDies(e); break; } if (e.unit === 'barkhide') { barkhideDies(e); break; } if (e.unit === 'quillback') { quillbackDies(e); break; } if (e.unit === 'moth') { mothDies(e); break; } if (e.unit === 'strider') { striderDies(e); break; } if (U[e.unit].moves) { const n = Math.random() < .5 ? 1 : 0; corpses.push({ n, key: unitKey(e.unit, G.players[e.owner].color, e.dir), type: e.unit, color: G.players[e.owner].color, dir: e.dir, x, y, t: 0, life: LIE }); if (e.unit === 'giant') { puff(x, y, 36, 16, ['#ffb14a', '#ff7a2e', '#fff0b8'], 80, .7, 2.2, 70, 110); for (let i = 0; i < 9; i++) Fire.smoke(x, y, 34 + i * 2, 6, 2, i < 3 ? 1 : 0, 26, 16); break; }
        if (e.unit === 'elder') {
          puff(x, y, 54, 20, EMBER, 44, 1.15, 1.55, 38, 20);
          puff(x, y, 38, 10, ['#b98c51', '#6e872d', '#c1c855'], 58, .9, 2.1, 48, 130);
          break;
        }
        if (e.unit === 'kite') {
          puff(x, y, 68, 16, ['#edffaf', '#a6f694', '#fff8ce'], 52, .64, 1.9, 24, 88);
          fx.push({ k: 'ring', x, y: y - 50, t: 0, l: .32, r: 22, c: '204,255,155' }); break;
        }
        puff(x, y, 18, 5, ['#fff1c4', '#c99a3c'], 60, .3, 1.6); stains.push({ x: x + Math.cos(e.dir * Math.PI / 4) * (n ? -10 : 12), y: y + Math.sin(e.dir * Math.PI / 4) * (n ? -10 : 12), r: 15, c: '88,30,26', t: -fallT({ type: e.unit, n }) * .8 }); break; }
        corpses.push({ pose: [e.unit, G.players[e.owner].color, e.dir, 'i0', e.female], x, y, t: 0, life: 2.6, air: e.air }); puff(x, y, 12, 8, G.players[e.owner].f === 'gloam' ? ['#6f8a3a', '#8b5a3a', '#d8c9a3'] : ['#c99a3c', '#7a2f28', '#e6d9b8'], 50, .6, 2.2); if (!e.air) stains.push({ x, y, r: 11, c: G.players[e.owner].f === 'gloam' ? '62,72,24' : '88,30,26', t: 0 }); break; }
      case 'income': e.r === 1 ? puff(x - 6, y + 12, 18, 9, ['#d9a868', '#a8703c', '#c9e25a'], 34, .7, 1.8, 36, 55) : puff(x + 29, y + 21, 8, 7, ['#ffd27a', '#ffb14a', '#fff3cf'], 30, .6, 1.5, 34, 60); break;
      case 'collapse': puff(x, y, 14, 46, ['#8d8276', '#b0a392', '#5a5350'], e.size * 34, 1.1, 6, 46, 30); if (e.owner !== undefined) { ruins.push({ x, y, size: e.size, seed: (x * 7 + y) | 0, t: 0, l: 7 + e.size * 2 }); if (vis[(y / TILE | 0) * G.n + (x / TILE | 0)]) Fire.blast(x, y, e.size); puff(x, y, 20, 7 * e.size, ['#4a3a30', '#6f5a48', '#2b2220'], e.size * 46, 1.2, 3, 130, 220); fx.push({ k: 'ring', x, y, t: 0, l: .5, r: e.size * 26, c: '255,180,90' }); } stains.push({ x, y, r: e.size * 18, c: '34,26,22', t: 0 }); break;
      case 'place': puff(x, y, 2, 16, '#b49b74', 60, .6, 4, 16); break;
      case 'spell': { const c = { aegis: ['#9fe6ff', '150,225,255'], flare: ['#fff3c0', '255,240,170'], frenzy: ['#ff7a5c', '255,110,80'], rot: ['#a9c23c', '160,190,60'], raise: ['#e36bd0', '227,107,208'] }[e.s]; fx.push({ k: 'ring', x, y, t: 0, l: e.r > 1 ? .6 : .45, r: Math.max(20, e.r * TILE), c: c[1], see: e.s === 'flare' ? 5 : 0 }); puff(x, y, 6, e.r > 1 ? 40 : 12, c[0], Math.max(24, e.r * 50), .8, 2.4, 50, 10); break; }
      case 'shot': if (e.kind === 'shell') {
        const [dx, dy, h] = shellOffset(e.dir), mx = x + dx, my = y + dy;
        puff(mx, my, h, 7, ['#ffb02e', '#ffe895', '#fff5df'], 46, .16, 3.3, 44, 28);
        puff(mx + dx * .58, my + dy * .58, h + 4, 10, ['#dad1b96a', '#aaa39778', '#736e6966'], 26, .72, 3.5, 25, -8);
        puff(x - dx, y - dy, 2, 8, ['#ba946e7a', '#dfc79a7a'], 40, .45, 2.6, 12, 14);
        for (let i = 0; i < 10 && sparks.length < 220; i++) {
          const speed = 6 + Math.random() * 12;
          sparks.push({ x: mx, y: my - .75 * h, vx: dx * speed + 80 * (Math.random() - .5), vy: dy * speed - 50 - Math.random() * 76, t: 0, l: .13 + .18 * Math.random() });
        }
      } break;
    }
  }
  // Dust when a falling fighter's body and then the loose weapon reach the ground
  function landing(co) {
    const gr = grow(U[co.type]), F = rigOf(co.type).FALLS[co.n], q = co.t / fallT(co), a = co.dir * Math.PI / 4, ca = Math.cos(a), sa = Math.sin(a), at = (f, s) => [co.x + (f * ca - s * sa) * gr, co.y + (f * sa + s * ca) * gr], dust = ['#b49b74', '#8d7a5c', '#cdb891'];
    if (co.type === 'kite' && !co.thud && q >= F.thud) {
      co.thud = 1;
      const hit = at(11, co.n ? -5 : 5);
      splinter(...hit); puff(...hit, 2, 18, dust, 54, .73, 3.4, 21, 38);
    }
    if (co.type === 'moth') { // scales stream off the wings all the way down, and burst out where it lands
      if (!co.thud && Math.random() < .45) puff(co.x, co.y, 60 * Math.max(0, 1 - q / F.thud) + 6, 1, DUST, 16, 1.2, 1.3, 6, 8);
      if (!co.thud && q >= F.thud) puff(co.x, co.y, 3, 22, [...DUST, TEAM_COLORS[co.color][0]], 62, 1.3, 1.5, 30, 24);
    }
    if (co.gore && !co.thud && q >= F.thud) bleed(co.gore.x, co.gore.y, 3, a + (co.n ? Math.PI : 0), 9, 46, co.gore);
    if (!co.thud && q >= F.thud) { co.thud = 1; if (F.wreck) { splinter(...at(F.wreck[2], 0)); splinter(...at(F.wreck[3], 0)); puff(...at(F.wreck[2], 0), 6, 14, ['#ffb14a', '#ff7a2e', '#ffe39a'], 70, .8, 2, 60, 90); stains.push({ x: at(F.wreck[2], 0)[0], y: at(F.wreck[2], 0)[1], r: 34, c: '40,30,24', t: 0 }); }
      for (const f of F.wreck || (F.big ? [-18, -8, 2, 12, 22] : co.n ? [-4, -14, -20] : [4, 12, 20])) puff(...at(f, 0), 1, F.big ? 8 : 6, dust, F.big ? 70 : 46, F.big ? .75 : .55, F.big ? 4 : 3, 14, 6); }
    if (co.thud === 1 && F.herbs) { co.thud = 2; puff(...at(...F.herbs), 6, 12, ['#7f9b4b', '#d9bd6e', '#9a86c9', '#bb8f50'], 44, .8, 1.5, 40, 90); }
    if (co.thud === 1 && F.spores) { co.thud = 2; puff(...at(...F.spores), 5, 10, [TEAM_COLORS[co.color][0], '#faecc2', '#cfd98a'], 38, 1.2, 1.4, 24, 10); }
    if (!co.clang && q >= F.clang) { co.clang = 1; const p = at(...(F.drop || (co.n ? [-12, 24] : [14, 18]))); if (!F.soft) puff(...p, 2, 4, '#fff1c4', 60, .22, 1.2); puff(...p, 1, 4, dust, 30, .4, 2.2, 10, 6); }
  }
  // Frames are drawn on demand within a small budget; until one is ready the nearest finished pose stands in
  function warriorSprite(type, color, dir, f, draw, female) {
    const key = unitKey(type, color, dir, female), F = wfOf(type); let s = sprites.get(key + f); if (s) return s; if (draw) return unitSprite(type, color, dir, f, female); const h = f.slice(0, -1), n = un36(f[f.length - 1]);
    for (let q = 1; q < F[f[0]]; q++) { s = sprites.get(key + h + b36(Math.max(0, n - q))) || (f[0] !== 'k' && sprites.get(key + h + b36(Math.min(F[f[0]] - 1, n + q)))); if (s) return s; }
    return sprites.get(key + 'i0') || unitSprite(type, color, dir, 'i0', female);
  }
  function stepFx(dt) { Fire.step(dt); stepGore(dt); stepChips(dt); for (let i = sparks.length; i--;) { const p = sparks[i]; if ((p.t += dt) > p.l) { sparks.splice(i, 1); continue; } p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt; } for (let i = parts.length; i--;) { const p = parts[i]; p.t += dt; if (p.t > p.l) { parts[i] = parts[parts.length - 1]; parts.pop(); continue; } p.x += p.vx * dt; p.y += p.vy * dt; p.z = Math.max(0, p.z + p.vz * dt); p.vz -= p.g * dt; } for (const a of [corpses, stains, fx, ruins]) { for (const o of a) o.t += dt; } for (let i = ruins.length; i--;) if (ruins[i].t > ruins[i].l) ruins.splice(i, 1); for (let i = corpses.length; i--;) { const co = corpses[i]; if (co.type) landing(co); if (co.t > co.life) corpses.splice(i, 1); } while (stains[0] && (stains[0].t > 40 || stains.length > 120)) stains.shift(); for (let i = fx.length; i--;) if (fx[i].t > (fx[i].see ? 4 : fx[i].l)) fx.splice(i, 1); }

  // ---------- weapon trail: samples the same skeleton as the sprite, so streaks and lunges follow the real blade
  const sparks = [];
  function trail(c, u, x, y) {
    const R = rigOf(u.type), F = wfOf(u.type), sword = !!R.bladeAt;
    const mv = moveOf(u), ph = blowTime(F, blowFrame(F, blowPhase(u))), g = grow(u.d), a = u.dir * Math.PI / 4, ca = Math.cos(a), sa = Math.sin(a), pr = p => [x + (p[0] * ca - p[1] * sa) * g, y + (p[0] * sa + p[1] * ca) * g - p[2] * .75 * g];
    if (R === Crossbowman) { // the string snaps home: motes of straw and dust leave with the bolt
      if (ph >= .5 && u.sparked !== u.combo) { u.sparked = u.combo; const q = R.muzzle(mv), k = [x + (q[0] * ca - q[1] * sa) * g, y + (q[0] * sa + q[1] * ca) * g]; puff(...k, q[2] * g, 4, ['#e6c673', '#cdb891'], 26, .35, 1.1, 8, 30); }
      return;
    }
    if (R === BasketMage) { // light bursts from the cage as the thorns leave it, or runs out over the ground from a spell
      if (ph >= .5 && u.sparked !== u.combo) { u.sparked = u.combo; const q = pr(R.orbAt(R.solve(R.pose('blow', .5, mv)))), spell = mv === R.CAST; for (let i = 0; i < 9 && sparks.length < 220; i++) { const w = spell ? i * .7 : a + (Math.random() - .5) * 1.8, v = 50 + Math.random() * 90; sparks.push({ x: q[0], y: q[1], vx: Math.cos(w) * v, vy: Math.sin(w) * v * .8 - 20, t: 0, l: .16 + Math.random() * .2 }); } if (spell) fx.push({ k: 'ring', x: x + ca * 8 - sa * 10, y: y + sa * 8 + ca * 10, t: 0, l: .45, r: 34, c: '215,240,120' }); }
      return;
    }
    if (R === Quillback) return quillTrail(c, u, mv, ph, pr, g, x, y);
    if (R === WickerGiant) return malletTrail(c, u, mv, ph, pr, g);
    if (R === Elderstump) return elderTrail(c, u, mv, ph, pr, g);
    if (R === Barkhide) return rootTrail(c, u, mv, ph, pr, g, a);
    if (R === MantisRaider) return mantisTrail(c, u, mv, ph, pr, g, a);
    const at = t => R.solve(R.pose('blow', t, mv)), Mv = R.MOVES[mv], bash = Mv.bash, thrust = Mv.thrust, heavy = Mv.heavy;
    if (ph >= .5 && u.sparked !== u.combo) { // contact: sparks fly on along the swing or lunge, dust jumps from the planted boot
      u.sparked = u.combo; const S = at(.5);
      const hitPt = s => bash ? s.shield.p : sword ? R.bladeAt(s, thrust ? 23.8 : 19.2, thrust ? -.86 : .8) : R.axeAt(s, 10, 8);
      const p = hitPt(S), q0 = pr(bash ? [p[0] - 6, p[1], p[2]] : hitPt(at(.44))), q = pr(p), n = (heavy ? 14 : 10);
      for (let i = 0; i < n && sparks.length < 220; i++) { const v = (heavy ? 85 : 70) + Math.random() * 135, w = Math.atan2(q[1] - q0[1], q[0] - q0[0]) + (Math.random() - .5) * (thrust ? 1.3 : 2.2); sparks.push({ x: q[0], y: q[1], vx: Math.cos(w) * v, vy: Math.sin(w) * v - 30, t: 0, l: .15 + Math.random() * .22 }); }
      const f = S.legs[mv === 2 ? 0 : 1].ankle, [fx, fy] = pr([f[0] + 3, f[1], 0]); puff(fx, fy, 1, thrust || heavy ? 7 : 5, ['#b49b74', '#cdb891'], 38, .42, 2.1, 11, 8);
    }
    if (bash) { const q = (ph - .47) / .16; if (q < 0 || q > 1) return; const S = at(ph), p = S.shield.p, f = S.shield.R, s = pr([p[0] + f[0] * 3, p[1] + f[3] * 3, p[2]]); c.strokeStyle = `rgba(255,240,190,${.9 * (1 - q)})`; c.lineWidth = 2.6 * (1 - q) + .6; c.beginPath(); for (let i = -3; i <= 3; i++) { const an = a + i * .42, r0 = 7 + q * 7, r1 = 11 + q * 14 - Math.abs(i); c.moveTo(s[0] + Math.cos(an) * r0, s[1] + Math.sin(an) * r0 * .8); c.lineTo(s[0] + Math.cos(an) * r1, s[1] + Math.sin(an) * r1 * .8); } c.stroke(); return; }
    if (thrust) {
      const q = (ph - .41) / .24; if (q < 0 || q > 1) return;
      const fade = q < .35 ? q / .35 : Math.max(0, 1 - (q - .35) / .65), S = at(ph);
      const tip = pr(R.bladeAt(S, 24.4, -.88)), mid = pr(R.bladeAt(S, 11, 0)), tail = pr(R.bladeAt(at(Math.max(.34, ph - .1)), 2, 0));
      const dx = tip[0] - tail[0], dy = tip[1] - tail[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
      c.fillStyle = `rgba(220,238,255,${.45 * fade})`; c.beginPath();
      c.moveTo(tip[0], tip[1]); c.lineTo(mid[0] + nx * 2.6, mid[1] + ny * 2.6); c.lineTo(tail[0], tail[1]); c.lineTo(mid[0] - nx * 2.6, mid[1] - ny * 2.6); c.closePath(); c.fill();
      c.strokeStyle = `rgba(255,253,242,${.88 * fade})`; c.lineWidth = 2.1 * fade + .5; c.beginPath(); c.moveTo(tail[0], tail[1]); c.lineTo(tip[0], tip[1]); c.stroke();
      // Slipstream shock cone & star glint at the piercing tip
      c.strokeStyle = `rgba(245,214,135,${.55 * fade})`; c.lineWidth = 1.1; c.beginPath();
      for (const s of [-1, 1]) { c.moveTo(tip[0] - dx * .12, tip[1] - dy * .12); c.lineTo(tip[0] - dx * .46 + nx * 5.5 * s, tip[1] - dy * .46 + ny * 5.5 * s); }
      if (ph >= .47 && ph <= .6) for (const r of [5.5 * fade, 3.2 * fade]) { c.moveTo(tip[0] - r, tip[1]); c.lineTo(tip[0] + r, tip[1]); c.moveTo(tip[0], tip[1] - r); c.lineTo(tip[0], tip[1] + r); }
      c.stroke(); return;
    }
    // A crescent of air: widest and brightest at the blade tip, thinning to nothing where the swing began
    const end = Math.min(ph, sword ? .64 : .62), start = Math.max(sword ? .35 : .38, ph - (sword ? .17 : .15)), fade = ph > .58 ? Math.max(0, 1 - (ph - .58) / .15) : 1;
    if (end <= start || fade <= 0) return; const N = sword ? 20 : 18; let last = null;
    for (let i = 0; i <= N; i++) {
      const S = at(start + (end - start) * i / N), k = i / N;
      const p = sword
        ? [pr(R.bladeAt(S, 24.2, -.86)), pr(R.bladeAt(S, 19.6, .74)), pr(R.bladeAt(S, 13.5 - 3 * k, .6)), pr(R.bladeAt(S, 6.4, .3))]
        : [pr(R.axeAt(S, 14.6, 7.4)), pr(R.axeAt(S, 10, 9)), pr(R.axeAt(S, 12.5 - 7 * k, 8 - 3 * k))];
      if (last) {
        const fill = (m, n, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(...last[m]); c.lineTo(...p[m]); c.lineTo(...p[n]); c.lineTo(...last[n]); c.fill(); };
        if (sword) {
          fill(2, 3, `rgba(236,192,98,${(.22 + (heavy ? .14 : 0)) * fade * k * k})`);
          fill(0, 2, `rgba(${heavy ? '255,232,176' : '216,236,252'},${.45 * fade * k * k})`);
          fill(0, 1, `rgba(255,254,246,${.82 * fade * k * k})`);
        } else {
          fill(0, 2, `rgba(255,236,196,${.42 * fade * k * k})`);
          fill(0, 1, `rgba(255,253,244,${.7 * fade * k * k})`);
        }
      }
      last = p;
    }
  }
  // A pale whip of air follows the throwing paw; the whirl scatters bits of quill and kicks up a ring of dust
  function quillTrail(c, u, mv, ph, pr, g, x, y) {
    const R = Quillback, Mv = R.MOVES[mv];
    if (ph >= .5 && u.sparked !== u.combo) {
      u.sparked = u.combo; const q = R.muzzle(mv), [qx, qy] = pr([q[0], q[1], 0]), S = R.solve(R.pose('blow', .5, mv)), f = S.legs[1].ankle, [fx0, fy0] = pr([f[0] + 2, f[1], 0]);
      puff(qx, qy, q[2] * g, Mv.spray ? 12 : 4, ['#dfcda4', '#8d6c47', TEAM_COLORS[G.players[u.owner].color][0]], Mv.spray ? 74 : 30, .4, 1.2, 24, 80); puff(fx0, fy0, 1, 5, ['#b49b74', '#8d7a5c'], 36, .42, 2.2, 10, 6);
      if (Mv.spray) fx.push({ k: 'ring', x, y, t: 0, l: .32, r: 24, c: '223,205,164' });
    }
    const start = Math.max(Mv.spray ? .24 : .36, ph - .13), end = Math.min(ph, .6), fade = ph > .54 ? Math.max(0, 1 - (ph - .54) / .1) : 1; if (end <= start || fade <= 0) return;
    let last = null; for (let i = 0; i <= 12; i++) {
      const k = i / 12, S = R.solve(R.pose('blow', start + (end - start) * k, mv)), p = pr(S.arms[0].hand);
      if (last) { c.strokeStyle = `rgba(255,246,218,${.55 * fade * k * k})`; c.lineWidth = .5 + 2.6 * k; c.beginPath(); c.moveTo(...last); c.lineTo(...p); c.stroke(); } last = p;
    }
  }
  // The Barkhide's club drags a ragged arc of mud and bark; the overhead blow breaks the ground. Antlers toss up in a pair of hooks
  function rootTrail(c, u, mv, ph, pr, g, a) {
    const R = Barkhide, Mv = R.MOVES[mv], at = t => R.solve(R.pose('blow', t, mv)), bark = ['#8b6c50', '#5a4333', '#a8875f'], mud = ['#6d5a42', '#8d7a5c', '#4a3c2e'];
    if (ph >= .5 && u.sparked !== u.combo) {
      u.sparked = u.combo; const S = at(.5), h = Mv.gore ? R.browAt(S) : R.clubAt(S, 16), [hx, hy] = pr([h[0], h[1], 0]);
      puff(hx, hy, h[2] * g, Mv.gore ? 7 : 11, bark, 84, .5, 1.7, 46, 150); puff(hx, hy, h[2] * g, 5, ['#fff1c4', '#eadfc2'], 70, .22, 1.5);
      if (Mv.ground) {
        puff(hx, hy, 2, 18, mud, 78, .7, 3, 60, 150); puff(hx, hy, 1, 10, ['#b49b74', '#8d7a5c'], 74, .6, 3.4, 10, 4);
        fx.push({ k: 'ring', x: hx, y: hy, t: 0, l: .34, r: 34, c: '205,180,130' }); stains.push({ x: hx, y: hy, r: 13, c: '40,30,20', t: 0 });
      }
      const f = S.legs[1].ankle, [fx0, fy0] = pr([f[0] + 5, f[1], 0]); puff(fx0, fy0, 1, 6, ['#b49b74', '#8d7a5c'], 40, .48, 2.5, 11, 8);
    }
    const end = Math.min(ph, Mv.gore ? .6 : .62), start = Math.max(Mv.gore ? .45 : .37, ph - .14), fade = ph > .57 ? Math.max(0, 1 - (ph - .57) / .14) : 1; if (end <= start || fade <= 0) return;
    if (Mv.gore) { // two pale hooks follow the antler tips
      for (const s of [-1, 1]) { let last = null; for (let i = 0; i <= 12; i++) { const k = i / 12, S = at(start + (end - start) * k), b = R.browAt(S), r = S.hR, p = pr([b[0] + r[1] * 9 * s, b[1] + r[4] * 9 * s, b[2] + r[7] * 9 * s + 5]); if (last) { c.strokeStyle = `rgba(255,246,218,${.8 * fade * k * k})`; c.lineWidth = .6 + 2.6 * k; c.beginPath(); c.moveTo(...last); c.lineTo(...p); c.stroke(); } last = p; } } return;
    }
    let last = null; for (let i = 0; i <= 20; i++) {
      const k = i / 20, S = at(start + (end - start) * k), q = fade * k * k, p = [pr(R.clubAt(S, 20)), pr(R.clubAt(S, 16.6)), pr(R.clubAt(S, 13 - 5 * k))];
      if (last) for (const [m, n, col] of [[0, 2, `rgba(96,74,50,${.42 * q})`], [0, 1, `rgba(238,220,176,${.6 * q})`]]) { c.fillStyle = col; c.beginPath(); c.moveTo(...last[m]); c.lineTo(...p[m]); c.lineTo(...p[n]); c.lineTo(...last[n]); c.fill(); }
      last = p;
    }
  }
  // Pale hooks of air follow the scythes, a streak of amber light and loose spores the lance; the leap comes down in a ring of mud
  const EMBER = ['#ffc864', '#fff0b8', '#e79a3c'];
  function mantisTrail(c, u, mv, ph, pr, g, a) {
    const R = MantisRaider, { leap, snatch, thrust } = R.MOVES[mv], at = t => R.solve(R.pose('blow', t, mv));
    if (ph >= .5 && u.sparked !== u.combo) {
      u.sparked = u.combo; const S = at(.5), h = snatch ? R.clawTip(S, 0) : R.lanceTip(S), q = pr(h), [gx, gy] = pr([h[0], h[1], 0]);
      for (let i = 0; i < (snatch ? 7 : 13) && sparks.length < 220; i++) { const w = a + (Math.random() - .5) * (thrust ? 1.2 : 2.3), v = 60 + Math.random() * 130; sparks.push({ x: q[0], y: q[1], vx: Math.cos(w) * v, vy: Math.sin(w) * v * .8 - 30, t: 0, l: .15 + Math.random() * .22 }); }
      if (!snatch) puff(gx, gy, h[2] * g, 9, EMBER, 42, .7, 1.2, 26, 14);
      for (const L of leap ? S.legs.slice(0, 2) : S.legs.slice(0, 1)) { const [fx0, fy0] = pr([L.foot[0], L.foot[1], 0]); puff(fx0, fy0, 1, leap ? 8 : 5, ['#8d7a5c', '#6d5a42', '#7c9034'], leap ? 56 : 34, .5, 2.4, leap ? 26 : 11, leap ? 60 : 8); }
      if (leap) { const [rx, ry] = pr([20, 0, 0]); fx.push({ k: 'ring', x: rx, y: ry, t: 0, l: .32, r: 30, c: '205,190,140' }); }
    }
    const end = Math.min(ph, .6), start = Math.max(.4, ph - .12), fade = ph > .56 ? Math.max(0, 1 - (ph - .56) / .12) : 1; if (end <= start || fade <= 0) return;
    const N = 14, paths = [[], [], []]; for (let i = 0; i <= N; i++) { const S = at(start + (end - start) * i / N); if (!thrust) for (const k of [0, 1]) { const A = S.arms[k]; paths[k].push([pr(A.j3), pr(A.j3.map((q, j) => q + (A.j2[j] - q) * .55 * i / N))]); } if (!snatch) { const t = R.lanceTip(S), h = S.lance.h; paths[2].push([pr(t), pr(t.map((q, j) => q - h[j] * 6 * i / N))]); } }
    c.save(); paths.forEach((P, k) => { if (k === 2) c.globalCompositeOperation = 'lighter'; for (let i = 1; i < P.length; i++) { const w = fade * (i / N) ** 2; c.fillStyle = k === 2 ? `rgba(255,190,92,${.62 * w})` : `rgba(240,250,206,${.62 * w})`; c.beginPath(); c.moveTo(...P[i - 1][0]); c.lineTo(...P[i][0]); c.lineTo(...P[i][1]); c.lineTo(...P[i - 1][1]); c.fill(); c.strokeStyle = k === 2 ? `rgba(255,240,190,${.85 * w})` : `rgba(255,255,240,${.8 * w})`; c.lineWidth = .4 + 1.5 * i / N; c.beginPath(); c.moveTo(...P[i - 1][0]); c.lineTo(...P[i][0]); c.stroke(); } }); c.restore();
  }
  // While it lives: the saddle lantern and lance head glow, spores drift off the blade, and each landing foot kicks up fen mud
  function striderLife(c, u, x, y, f) {
    const R = MantisRaider, F = R.FRAMES; if (u.mantisPose !== f) { const p = poseOf(f, u.d); u.mantisPose = f; u.mantisBones = R.solve(R.pose(p.act, p.t, p.n)); }
    const S = u.mantisBones, g = grow(u.d), a = u.dir * Math.PI / 4, ca = Math.cos(a), sa = Math.sin(a), flat = p => [x + (p[0] * ca - p[1] * sa) * g, y + (p[0] * sa + p[1] * ca) * g, p[2] * g], tip = flat(R.lanceTip(S).map((q, i) => q - S.lance.h[i] * 5));
    // The lantern hangs on the right flank, so the mount hides it when that side is turned away
    if (u.dir < 3 || u.dir > 5) { const l = flat(S.lamp); Fire.lamp(c, l[0], l[1] - l[2] * .75, 12, .34, u.id); } Fire.lamp(c, tip[0], tip[1] - tip[2] * .75, 11, .3, u.id + 3);
    if (G.time !== u.spored) { u.spored = G.time; if (Math.random() < .05) puff(...tip, 1, EMBER, 7, 1.1, .9, 8, -3); }
    if (f[0] !== 'w') { u.tread = undefined; return; } const now = un36(f[1]) / F.w;
    if (u.tread !== undefined && u.tread !== now) R.BEATS.forEach((b, i) => { if ((now - b + 1) % 1 < (now - u.tread + 1) % 1) { const [fx0, fy0] = flat([R.HOME[i][0] + R.SWEEP, R.HOME[i][1], 0]); puff(fx0, fy0, 1, 2, ['#8d7a5c', '#6d5a42', '#a8987a'], 22, .42, 1.8, 11, 14); } });
    u.tread = now;
  }
  // Paired scratches trace each striking claw. Only the two-fisted slam breaks the soil.
  function elderTrail(c, u, mv, ph, pr, g) {
    const R = Elderstump, { hands } = R.MOVES[mv], slam = hands.length === 2;
    const at = t => R.solve(R.pose('blow', t, mv)).arms;
    if (ph >= .5 && u.sparked !== u.combo) {
      u.sparked = u.combo;
      const arms = at(.5);
      for (const i of hands) {
        const [x, y, z] = arms[i].palm, ground = pr([x, y, 0]);
        puff(...ground, z * g, 9, EMBER, 72, .53, 1.6, 48, 96);
        puff(...ground, 2, slam ? 13 : 6, ['#997547', '#634628', '#b8bd5b'], 78, .56, 2.8, 30, 80);
      }
      if (slam) {
        const [x, y] = pr([arms[0].palm[0], 0, 0]);
        fx.push({ k: 'ring', x, y, t: 0, l: .41, r: 38, c: '255,207,103' });
        stains.push({ x, y, r: 16, c: '48,36,20', t: 0 });
      }
    }
    const end = Math.min(ph, slam ? .51 : .59), start = Math.max(.37, ph - .11);
    if (end <= start) return;
    const fade = (end - start) / .11;
    let last;
    for (let j = 0; j <= 10; j++) {
      const t = j / 10, arms = at(start + (end - start) * t);
      const points = hands.flatMap(i => R.knuckles(arms[i]).map(pr));
      if (last) {
        c.strokeStyle = `rgba(255,220,128,${fade * t * t * .68})`; c.lineWidth = .45 + t * 1.65;
        c.beginPath(); points.forEach((p, i) => { c.moveTo(...last[i]); c.lineTo(...p); }); c.stroke();
      }
      last = points;
    }
  }
  // The giant's mallet drags a broad smoky arc lit by its own embers, and shakes the ground where it lands
  function malletTrail(c, u, mv, ph, pr, g) {
    const R = WickerGiant, at = t => R.solve(R.pose('blow', t, mv)), slam = R.MOVES[mv].slam;
    if (ph >= .5 && u.sparked !== u.combo) {
      u.sparked = u.combo; const S = at(.5), h = R.headAt(S), q = pr(h), q0 = pr(R.headAt(at(.46))), w0 = Math.atan2(q[1] - q0[1], q[0] - q0[0]), [gx, gy] = pr([h[0], h[1], 0]);
      for (let i = 0; i < 22 && sparks.length < 220; i++) { const v = 80 + Math.random() * 170, w = w0 + (Math.random() - .5) * 2.6; sparks.push({ x: q[0], y: q[1], vx: Math.cos(w) * v, vy: Math.sin(w) * v - 60, t: 0, l: .2 + Math.random() * .34 }); }
      puff(gx, gy, h[2] * g, 9, ['#ffb14a', '#ff7a2e', '#ffe39a'], 80, .42, 2.4, 60, 120); puff(gx, gy, 2, slam ? 18 : 10, ['#b49b74', '#cdb891', '#8d7a5c'], slam ? 95 : 60, .7, 3.8, 16, 8); for (let i = 0; i < 4; i++) Fire.smoke(gx, gy, 8, 4.5, 1.3, 0, 22, 14);
      fx.push({ k: 'ring', x: gx, y: gy, t: 0, l: slam ? .42 : .3, r: slam ? 46 : 28, c: '255,214,150' });
      if (slam) stains.push({ x: gx, y: gy, r: 17, c: '38,28,22', t: 0 });
      const f = S.legs[mv === 1 ? 0 : 1].ankle, [fx0, fy0] = pr([f[0] + 5, f[1], 0]); puff(fx0, fy0, 1, 7, ['#b49b74', '#cdb891'], 44, .5, 2.8, 12, 8);
    }
    const end = Math.min(ph, .62), start = Math.max(.37, ph - .13), fade = ph > .56 ? Math.max(0, 1 - (ph - .56) / .14) : 1;
    if (end <= start || fade <= 0) return; let last = null;
    for (let i = 0; i <= 20; i++) {
      const S = at(start + (end - start) * i / 20), k = i / 20, a = fade * k * k, p = [pr(R.headAt(S, R.FACE + 1)), pr(R.headAt(S, R.FACE - 6)), pr(R.headAt(S, 20 - 4 * k))];
      if (last) for (const [m, n, col] of [[0, 2, `rgba(120,84,60,${.3 * a})`], [0, 2, `rgba(255,196,120,${.3 * a})`], [0, 1, `rgba(255,232,176,${.62 * a})`]]) { c.fillStyle = col; c.beginPath(); c.moveTo(...last[m]); c.lineTo(...p[m]); c.lineTo(...p[n]); c.lineTo(...last[n]); c.fill(); }
      last = p;
    }
  }
  // While it stands: warm light from the hearth, smoke from the flue and mallet, dust under each footfall
  function giantLife(c, u, x, y, f) {
    const R = WickerGiant, S = u.giantPose === f ? u.giantBones : (u.giantPose = f, u.giantBones = R.solve(R.pose(...(p => [p.act, p.t, p.n])(poseOf(f, u.d))))), g = grow(u.d), a = u.dir * Math.PI / 4, ca = Math.cos(a), sa = Math.sin(a), flat = p => [x + (p[0] * ca - p[1] * sa) * g, y + (p[0] * sa + p[1] * ca) * g, p[2] * g];
    const [flue, face] = R.vents(S).map(flat); Fire.chimney(...flue); if (f[0] !== 'k') Fire.chimney(...face);
    const h = flat(WickerGiant.hearthAt(S)); if (u.dir < 5) Fire.lamp(c, h[0], h[1] - h[2] * .75, 17, .34, u.id); Fire.lamp(c, face[0], face[1] - face[2] * .75, 15, .3, u.id + 3);
    const F = R.FRAMES, step = f[0] === 'w' ? Math.floor(parseInt(f[1], 36) / (F.w / 2)) : -1;
    if (step >= 0 && u.tread !== undefined && u.tread !== step && u.tread >= 0) { const [fx0, fy0] = flat([R.STRIDE + 2, step ? -8.2 : 8.2, 0]); if (fy0 > y - 5) puff(fx0, fy0, 1, 7, ['#b49b74', '#cdb891', '#8d7a5c'], 38, .55, 2.8, 12, 8); }
    u.tread = step;
  }
  function drawSparks(c) { c.lineCap = 'round'; for (const p of sparks) { const f = 1 - p.t / p.l; c.strokeStyle = `rgba(255,${190 + 60 * f | 0},${90 + 130 * f | 0},${f})`; c.lineWidth = .5 + 1.1 * f; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - p.vx * .035, p.y - p.vy * .035); c.stroke(); } }

  // Buildings catch fire below this share of their health; drawing lives in fire.js
  const BURN = .7, ruins = [];

  // Visual launch offsets decay to zero at the simulation impact point.
  function shellOffset(dir) {
    const a = dir * Math.PI / 4, [x, , z] = Thumper.muzzle();
    return [x * Math.cos(a), x * Math.sin(a), z];
  }
  function drawShell(c, s, f, arc, [dx, dy, h]) {
    const x = s.x + dx * (1 - f), y = s.y + dy * (1 - f), top = y - (h + (s.tz - h) * f) * .75 - arc;
    c.fillStyle = 'rgba(14,12,26,.32)'; c.beginPath(); c.ellipse(x, y, 5, 3, 0, 0, 7); c.fill();
    const flash = 1 - s.t / .16;
    if (flash > 0) {
      const X = s.sx + dx, Y = s.sy + dy - h * .75, r = 20 * flash + 4;
      const glow = c.createRadialGradient(X, Y, 0, X, Y, r);
      glow.addColorStop(0, '#fff9cc'); glow.addColorStop(.35, '#ffb433cf'); glow.addColorStop(1, '#ff660000');
      c.fillStyle = glow; c.fillRect(X - r, Y - r, r * 2, r * 2);
    }
    const ball = c.createRadialGradient(x - 1.65, top - 1.8, .1, x, top, 4.4);
    ball.addColorStop(0, '#dbcfb5'); ball.addColorStop(.31, '#666573'); ball.addColorStop(1, '#1c171d');
    c.fillStyle = ball; c.strokeStyle = '#15121c'; c.lineWidth = 1; c.beginPath(); c.arc(x, top, 4.4, 0, 7); c.fill(); c.stroke();
  }
  function muzzleOf(s) {
    if (s.kind === 'arc') {
      const a = s.dir * Math.PI / 4, ca = Math.cos(a), sa = Math.sin(a);
      return StormKite.launch.map(([x, y, z]) => [x * ca - y * sa, x * sa + y * ca, z + 44]);
    }
    if (s.kind === 'shell') return shellOffset(s.dir);
    if (s.bow !== undefined) return WickTown.tower.bows[s.bow];
    const u = G.get(s.src);
    if (u?.type === 'tower' && u.owner >= 0 && G.players[u.owner].f === 'wick') return WickTown.tower.muzzle;
    const R = u && rigOf(u.type); if (!u || (R !== Crossbowman && R !== BasketMage && R !== Quillback && R !== Duskmoth)) return null;
    const p = R.muzzle(u.spelled ? 0 : moveOf(u)), g = grow(u.d), a = u.dir * Math.PI / 4, ca = Math.cos(a), sa = Math.sin(a);
    return [(p[0] * ca - p[1] * sa) * g, (p[0] * sa + p[1] * ca) * g, p[2] * g + (u.d.air ? 44 : 0)];
  }
  function drawBolt(c, x, y, ang) {
    c.save(); c.translate(x, y); c.rotate(ang); c.lineWidth = 2.6; c.strokeStyle = 'rgba(30,20,16,.75)'; c.beginPath(); c.moveTo(-13, 0); c.lineTo(0, 0); c.stroke();
    c.lineWidth = 1.3; c.strokeStyle = '#c89a4e'; c.beginPath(); c.moveTo(-13, 0); c.lineTo(-2, 0); c.stroke(); c.fillStyle = '#f1e6c6'; c.fillRect(-13.5, -1.7, 4, 3.4);
    c.fillStyle = '#dfe7ea'; c.beginPath(); c.moveTo(1.5, 0); c.lineTo(-3, -1.8); c.lineTo(-3, 1.8); c.fill(); c.restore();
  }

  // Crystal-tipped dart, spinning on its feathers. A whirl looses five loose quills that close on the one target
  function drawQuill(c, s, f, mz) {
    const [ox, oy, oz] = mz || [0, 0, 14], px = s.sx + ox, py = s.sy + oy - oz * .75, qx = s.tx, qy = s.ty - s.tz * .75, dx = qx - px, dy = qy - py, L = Math.hypot(dx, dy) || 1, [tip, dark] = TEAM_COLORS[G.players[s.owner].color];
    for (const k of s.fan ? [-2, -1, 1, 2, 0] : [0]) {
      const w = Math.min(11, L * .12) * k, at = q => { const b = w * Math.sin(Math.PI * Math.min(1, .12 + .88 * q)); return [px + dx * q - dy / L * b, py + dy * q + dx / L * b]; }, q = Math.max(0, f - Math.abs(k) * .05), [x, y] = at(q), [x1, y1] = at(Math.min(1, q + .03)), [x0, y0] = at(Math.max(0, q - .16));
      const g = c.createLinearGradient(x0, y0, x, y); g.addColorStop(0, tip + '00'); g.addColorStop(1, tip + '99'); c.strokeStyle = g; c.lineWidth = s.fan ? 1.6 : 2.4; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x, y); c.stroke();
      c.save(); c.translate(x, y); c.rotate(q < 1 ? Math.atan2(y1 - y, x1 - x) : Math.atan2(dy, dx)); if (s.fan) c.scale(.82, .82);
      c.lineWidth = 3; c.strokeStyle = 'rgba(30,20,16,.75)'; c.beginPath(); c.moveTo(-14, 0); c.lineTo(0, 0); c.stroke(); c.lineWidth = 1.5; c.strokeStyle = s.fan ? '#a58457' : '#c89a5e'; c.beginPath(); c.moveTo(-14, 0); c.lineTo(-3, 0); c.stroke();
      if (!s.fan) { const v = 1.2 + 1.2 * Math.abs(Math.sin(s.t * 40)); c.fillStyle = '#e6d8b6'; c.fillRect(-14.5, -v, 4.5, v * 2); }
      c.fillStyle = dark; c.beginPath(); c.moveTo(4, 0); c.lineTo(-2, -2.6); c.lineTo(-4.4, 0); c.lineTo(-2, 2.6); c.fill(); c.fillStyle = tip; c.beginPath(); c.moveTo(3.2, 0); c.lineTo(-1.8, -1.8); c.lineTo(-3.4, 0); c.lineTo(-1.8, .9); c.fill(); c.restore();
    }
  }

  // The lantern throws the owner's light, warm at its heart, and flares as the dust is loosed
  function mothLight(c, x, y, dx, dy, glow, phase, color) {
    if (glow < .04) return; const r = 8 + 9 * glow + .8 * Math.sin(phase * 3), X = x + dx, Y = y + dy, g = c.createRadialGradient(X, Y, 0, X, Y, r);
    c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha *= Math.min(.8, .2 + glow * .32); g.addColorStop(0, '#ffd88a70'); g.addColorStop(.35, TEAM_COLORS[color][0] + '70'); g.addColorStop(1, TEAM_COLORS[color][0] + '00'); c.fillStyle = g; c.fillRect(X - r, Y - r, r * 2, r * 2); c.restore();
  }
  // Caustic dust: ribbons of gold scales winding round one another from the lantern to the victim
  function drawDust(c, s, f, mz) {
    const [ox, oy, oz] = mz || [0, 0, 44], px = s.sx + ox, py = s.sy + oy - oz * .75, dx = s.tx - px, dy = s.ty - s.tz * .75 - py, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, tint = TEAM_COLORS[G.players[s.owner].color][0];
    const at = (q, k) => { const w = Math.sin(q * 11 - s.t * 9 + k * 2.1) * Math.min(7, L * .08) * Math.sin(Math.PI * Math.min(1, .15 + .85 * q)); return [px + dx * q + nx * w, py + dy * q + ny * w]; };
    c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
    for (let k = 0; k < 3; k++) for (let i = 0; i < 9; i++) { const q0 = f - (9 - i) * .05, q1 = q0 + .055; if (q1 <= 0) continue; const e = (i + 1) / 9; c.globalAlpha = .55 * e; c.strokeStyle = k === 1 ? tint : k ? '#f6e3a4' : '#c99a48'; c.lineWidth = (k ? 1.4 : 3.2) * e + .4; c.beginPath(); c.moveTo(...at(Math.max(0, q0), k)); c.lineTo(...at(Math.min(1, q1), k)); c.stroke(); }
    const [x, y] = at(f, 0), g = c.createRadialGradient(x, y, 0, x, y, 9); c.globalAlpha = 1; g.addColorStop(0, '#fff0bccc'); g.addColorStop(.4, '#d9a85080'); g.addColorStop(1, '#d9a85000'); c.fillStyle = g; c.fillRect(x - 9, y - 9, 18, 18);
    c.fillStyle = '#fff3c8'; for (let i = 0; i < 9; i++) { const a = i * 2.4 + s.t * 7, r = 2 + i * .6; c.beginPath(); c.arc(x + Math.cos(a) * r, y + Math.sin(a) * r * .8, .5 + .12 * (i % 4), 0, 7); c.fill(); }
    c.restore();
  }

  // Both darts conduct a single strike. Trails converge on the same target,
  // including a moving flyer, without adding a second damage event.
  function kiteStrike(c, shot, muzzles, f) {
    for (const [dx, dy, z] of muzzles) {
      const x = shot.sx + dx, y = shot.sy + dy - z * R3.K;
      const vx = shot.tx - x, vy = shot.ty - shot.tz * R3.K - y;
      const a = Math.atan2(vy, vx), dist = Math.hypot(vx, vy);
      c.save(); c.translate(x, y); c.rotate(a);
      c.beginPath(); c.moveTo(0, 0);
      for (let i = 1; i < 8; i++) c.lineTo(i / 8 * dist * f, 3 * Math.sin(shot.t * 130 + i * 3.4 + dy));
      c.lineTo(dist * f, 0); c.strokeStyle = 'rgba(138,252,169,.45)'; c.lineWidth = 3.6; c.stroke();
      c.strokeStyle = '#f2ffc4'; c.lineWidth = 1; c.stroke();
      drawBolt(c, dist * f, 0, 0); c.restore();
    }
  }

  function kiteShadow(c, s, x, y, altitude) {
    const offset = (s.rise + altitude) * .36;
    c.drawImage(s.mask, x + offset + s.x, y + (s.y + s.rise) * .76, s.w, s.h * .76);
  }
  function kiteLight(c, x, y, dx, dy, charge, phase) {
    c.save(); c.translate(x + dx, y + dy);
    const r = 9 + 7 * charge + Math.sin(2 * phase), glow = c.createRadialGradient(0, 0, 1, 0, 0, r);
    glow.addColorStop(0, '#eaffac54'); glow.addColorStop(1, '#aaff7600');
    c.globalCompositeOperation = 'lighter'; c.fillStyle = glow; c.fillRect(-r, -r, r * 2, r * 2);
    c.strokeStyle = 'rgba(213,255,166,.65)'; c.lineWidth = .78;
    for (let i = 0; i < 2; i++) {
      const start = phase * 2 + i * Math.PI;
      c.beginPath(); c.ellipse(0, 0, r * .84, r * .55, -.5, start, start + 1.9); c.stroke();
    }
    c.restore();
  }

  // A ball of plaited briar, spinning, with licks of orange light streaming off it
  function drawThorns(c, x, y, ang, t) {
    c.save(); c.translate(x, y); c.rotate(ang); c.globalCompositeOperation = 'lighter';
    const gl = c.createRadialGradient(0, 0, 0, 0, 0, 14); gl.addColorStop(0, 'rgba(255,190,90,.75)'); gl.addColorStop(1, 'rgba(255,120,30,0)'); c.fillStyle = gl; c.fillRect(-14, -14, 28, 28);
    for (let k = 0; k < 3; k++) { c.strokeStyle = ['rgba(255,150,50,.75)', 'rgba(255,215,120,.8)', 'rgba(255,170,70,.55)'][k]; c.lineWidth = 1.7 - k * .4; c.beginPath(); for (let i = 0; i <= 8; i++) c.lineTo(-3 - i * 2.8, Math.sin(i * .8 - t * 26 + k * 2.1) * (1.2 + i * .42)); c.stroke(); }
    c.globalCompositeOperation = 'source-over'; c.rotate(t * 13);
    for (const [w, col] of [[2.5, 'rgba(36,22,14,.9)'], [1.2, '#b9874c']]) { c.strokeStyle = c.fillStyle = col; c.lineWidth = w; for (let k = 0; k < 3; k++) { c.beginPath(); c.ellipse(0, 0, 5.2, 2.3, k * 1.047, 0, 7); c.stroke(); } c.beginPath(); for (let k = 0; k < 8; k++) { const a = k * .785; c.moveTo(Math.cos(a) * 4.6, Math.sin(a) * 4.6); c.lineTo(Math.cos(a + .16) * 8, Math.sin(a + .16) * 8); } c.lineWidth = w * .8; c.stroke(); }
    c.fillStyle = '#ffe9a8'; c.beginPath(); c.arc(0, 0, 1.8, 0, 7); c.fill(); c.restore();
  }
  // Threads of mending light from the cane to the wounded he is healing, worst hurt first
  function drawWeave(c, u, x, y, f, time) {
    const R = BasketMage, p = poseOf(f, u.d), g = grow(u.d), a = u.dir * Math.PI / 4, q = R.orbAt(R.solve(R.pose(p.act, p.t, p.n))), ox = x + (q[0] * Math.cos(a) - q[1] * Math.sin(a)) * g, oy = y + (q[0] * Math.sin(a) + q[1] * Math.cos(a)) * g - q[2] * .75 * g, hot = f[0] === 'k' && !u.spelled;
    c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round'; const r = 17 + 2 * Math.sin(time * 3 + u.id), gl = c.createRadialGradient(ox, oy, 0, ox, oy, r), rgb = hot ? '255,160,60' : '200,240,100'; gl.addColorStop(0, `rgba(${rgb},.5)`); gl.addColorStop(1, `rgba(${rgb},0)`); c.fillStyle = gl; c.fillRect(ox - r, oy - r, r * 2, r * 2);
    if (u.mending) {
      const R2 = u.d.aura.r * TILE, hurt = G.units.filter(o => o !== u && o.owner === u.owner && !o.hidden && o.hp < o.mhp && Math.hypot(o.x - u.x, o.y - u.y) <= R2).sort((m, n) => m.hp / m.mhp - n.hp / n.mhp).slice(0, 4);
      for (const o of hurt) {
        const tx = o.vx ?? o.x, ty = (o.vy ?? o.y) - (o.d.air ? 42 : big(o.d) ? 24 : 13), dx = tx - ox, dy = ty - oy, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, lift = Math.min(26, L * .3);
        for (let k = 0; k < 2; k++) { c.beginPath(); for (let i = 0; i <= 18; i++) { const w = i / 18, e = Math.sin(w * Math.PI), s = Math.sin(w * 9 - time * 5 + k * Math.PI + o.id) * 3.6 * e; c.lineTo(ox + dx * w + nx * s, oy + dy * w + ny * s - lift * e); } c.strokeStyle = k ? 'rgba(245,255,190,.5)' : 'rgba(175,225,70,.5)'; c.lineWidth = k ? 1 : 1.8; c.stroke(); }
        for (let k = 0; k < 2; k++) { const w = (time * .9 + k / 2 + o.id * .13) % 1, e = Math.sin(w * Math.PI); c.fillStyle = `rgba(250,255,200,${.9 * e})`; c.beginPath(); c.arc(ox + dx * w, oy + dy * w - lift * e, 1.7, 0, 7); c.fill(); }
      }
    }
    c.restore();
  }

  // ---------- frame
  function draw(c, cam, W, H, al, S) { // S: {me, sel:Set, hover, reveal, place, time}
    stamp++; const z = cam.z, me = S.me, n = G.n, x0 = cam.x, y0 = cam.y, x1 = x0 + W / z, y1 = y0 + H / z, time = S.time; c.setTransform(cam.d * z, 0, 0, cam.d * z, -x0 * z * cam.d, -y0 * z * cam.d); c.imageSmoothingEnabled = true; c.fillStyle = '#110d16'; c.fillRect(x0, y0, W / z, H / z);
    const cs = CT * TILE, bud = { n: S.load ? 99 : 1 }; for (let cy = Math.max(0, Math.floor(y0 / cs)); cy * cs < y1 && cy * CT < n; cy++) for (let cx = Math.max(0, Math.floor(x0 / cs)); cx * cs < x1 && cx * CT < n; cx++) { const k = chunk(cx, cy, bud); if (k) c.drawImage(k, cx * cs, cy * cs, cs + .4, cs + .4); else { c.imageSmoothingEnabled = true; c.drawImage(mini, cx * CT, cy * CT, CT, CT, cx * cs, cy * cs, cs, cs); } }
    const tx0 = Math.max(0, Math.floor(x0 / TILE) - 1), ty0 = Math.max(0, Math.floor(y0 / TILE) - 1), tx1 = Math.min(n - 1, Math.floor(x1 / TILE) + 1), ty1 = Math.min(n - 1, Math.floor(y1 / TILE) + 2);
    const L = [], put = (s, x, y, k, o) => L.push({ s, x, y, k, o }); c.lineCap = 'round';
    c.strokeStyle = 'rgba(235,248,244,.4)'; c.lineWidth = 1.3; c.beginPath();
    for (let y = ty0; y <= ty1; y++) for (let x = tx0; x <= tx1; x++) { const i = y * n + x, t = G.terr[i], h = Math.imul(i, 2654435761) >>> 0; if (!expl[i] && fogA[i] > 250) continue; const jx = (h & 7) - 3.5, jy = ((h >> 4) & 7) - 3.5;
      if (t === 4) put(scenery('tree', h % 6), (x + .5) * TILE + jx, (y + .72) * TILE + jy * .6, (y + .72) * TILE + jy * .6); else if (t === 3) put(scenery('rock', h % 6), (x + .5) * TILE, (y + .6) * TILE, (y + .6) * TILE); else if (t === 2 && (h & 3) === 0) { const p = (time * .35 + (h % 100) / 100) % 1, w = Math.sin(p * 3.14) * 7, wx = (x + .5) * TILE + jx + p * 6, wy = (y + .5) * TILE + jy; c.moveTo(wx - w, wy); c.lineTo(wx + w, wy); } else if (stumps.has(i)) { const s = scenery('stump', 0); c.drawImage(s.c, (x + .5) * TILE + s.x + jx, (y + .7) * TILE + s.y, s.w, s.h); } }
    c.stroke();
    for (const s of stains) { if (s.t <= 0) continue; const a = Math.min(1, s.t * 1.5, (40 - s.t) / 8) * .5; const gr = c.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.r); gr.addColorStop(0, `rgba(${s.c},${a})`); gr.addColorStop(1, `rgba(${s.c},0)`); c.fillStyle = gr; c.beginPath(); c.ellipse(s.x, s.y, s.r, s.r * .75, 0, 0, 7); c.fill(); }
    drawGore(c, x0, y0, x1, y1);
    for (const q of G.clouds) { const b = q.kind === 'rot' ? '150,176,50' : '176,214,60'; for (let i = 0; i < 7; i++) { const a = i * .9 + time * .5, r = q.r * TILE * (.3 + .4 * ((i * 37 % 10) / 10)); c.fillStyle = `rgba(${b},${Math.min(.2, q.t * .15)})`; c.beginPath(); c.ellipse(q.x + Math.cos(a) * r, q.y + Math.sin(a) * r * .8, q.r * TILE * .55, q.r * TILE * .42, 0, 0, 7); c.fill(); } }
    const ring = (x, y, rx, ry, own, dash) => { c.strokeStyle = own ? '#d9ffb0' : '#ffb3a0'; c.lineWidth = 1.6; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.stroke(); };
    // A falling warrior is still among the standing, so sort him with them until he is down
    const tMade = performance.now(); let made = 0; const mayDraw = () => { if (made && !S.load && (made > 2 || performance.now() - tMade > 7)) return false; made++; return true; };
    const flyers = [], weavers = [];
    for (const co of corpses) { if (co.type) {
      if (co.x < x0 - 60 || co.x > x1 + 60 || co.y < y0 - 60 || co.y > y1 + 105) continue;
      const Fw = wfOf(co.type), q = co.t / fallT(co), f = 'd' + co.n + b36(Math.min(Fw.d - 1, q * (Fw.d - 1) + .5 | 0)), s = sprites.get(co.key + f) || warriorSprite(co.type, co.color, co.dir, f, mayDraw(), co.female), al = Math.min(1, (co.life - co.t) / 1.6);
      const airborne = U[co.type].air && !co.thud;
      if (airborne) kiteShadow(c, s, co.x, co.y, 0);
      if (q < 1) (airborne ? flyers : L).push({ s, x: co.x, y: co.y, k: co.y, al }); else { c.globalAlpha = Math.max(0, al); c.drawImage(s.c, co.x + s.x, co.y + s.y, s.w, s.h); c.globalAlpha = 1; } continue; }
      const s = unitSprite(...co.pose), a = Math.max(0, 1 - co.t / 2.6), f = Math.min(1, co.t * 4); c.save(); c.globalAlpha = a; c.translate(co.x, co.y - (co.air ? 33 * Math.max(0, 1 - co.t * 2) : 0)); c.rotate(f * 1.35); c.scale(1, 1 - f * .25); c.drawImage(s.c, s.x, s.y, s.w, s.h); c.restore(); }
    drawChips(c, false); const bars = [];
    for (const b of G.blds) { if (b.covered || !seesB(b, me) || b.x + b.size * 16 + 40 < x0 || b.x - b.size * 16 - 20 > x1 || b.y + b.size * 16 < y0 - 10 || b.y - b.size * 16 - 70 > y1) continue; const sel = S.sel.has(b.id); if (sel || S.hover === b.id) { const h = b.size * 16 + 2; c.strokeStyle = b.owner === me ? '#d9ffb0' : b.owner < 0 ? '#fff0c0' : '#ffb3a0'; c.lineWidth = 1.8; const q = 9; c.beginPath(); for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { c.moveTo(b.x + sx * h, b.y + sy * (h - q)); c.lineTo(b.x + sx * h, b.y + sy * h); c.lineTo(b.x + sx * (h - q), b.y + sy * h); } c.stroke(); }
      const p = b.owner >= 0 ? G.players[b.owner] : null, key = b.y + b.size * 16 - 14;
      const town = townFor(p?.f, b.type);
      const stages = town?.buildHeights?.length, stage = stages && !b.done ? Math.min(stages - 1, Math.floor(b.prog * stages)) : undefined;
      if (stage !== undefined) {
        put(bldSprite(b.type, p.f, p.color, b.tier, stage), b.x, b.y, key);
        if (town.hoist && stage >= (town.hoistFrom ?? 2)) {
          const load = town.hoist, frame = Math.min(load.n - 1, Math.floor((b.prog * stages - stage) * load.n));
          put(partSprite(load, stage, p.color, frame), b.x, b.y, key + .01);
        }
      } else {
        if (!b.done) put(bldSprite(p && FACTIONS[p.f].grows ? 'sprout' : 'site', p.f, p.color, b.size), b.x, b.y, key - .1);
        if (b.done || b.prog > .22) {
          const s = bldSprite(b.type, p ? p.f : '', p ? p.color : 0, b.tier), lit = b.vis || b.owner === me;
          L.push({ s, x: b.x, y: b.y, k: key, clip: b.done ? 1 : (b.prog - .22) / .78, grow: b.grow && !b.done,
            fire: b.done && b.owner >= 0 && (b.hp < b.mhp * BURN || Fire.has(b.id)) && lit ? b : null,
            life: b.done && town ? [town, b.x, b.y, b.tier, p.color, time + b.id * 1.7, lit, b.owner === me && b.q.length > 0, b.id % 50, b] : null });
        }
      }
      if (b.owner >= 0 && (sel || S.hover === b.id || b.hp < b.mhp * .98 || !b.done) && (b.vis || b.owner === me)) {
        const height = town?.buildHeights?.[stage] ?? town?.height?.(b.tier) ?? b.size * 16 + 14;
        bars.push([b, b.x, b.y - height, b.size * 11]);
      }
    }
    for (const r of ruins) if (vis[Math.min(n * n - 1, (r.y / TILE | 0) * n + (r.x / TILE | 0))]) L.push({ ruin: r, x: r.x, y: r.y, k: r.y });
    for (const u of G.units) { if (u.hidden || !seesU(u, me)) continue; const x = u.px + (u.x - u.px) * al, y = u.py + (u.y - u.py) * al; u.vx = x; u.vy = y; if (x < x0 - 60 || x > x1 + 60 || y < y0 - 40 || y > y1 + 105) continue; const d = u.d, col = G.players[u.owner].color, ca = u.carry ? u.carry.r : '';
      const splitting = splitsLogs(u) && u.atk >= 0 && !u.moving && toolOf(u) === 0, face = splitting ? splitDir(u) : u.dir; if (splitting) setOut(u, face);
      let f = u.type === 'grubber' ? grubberFrame(u, time, ca) : d.tools ? harvesterFrame(u, G.time, ca) : d.moves ? warriorFrame(u, time) : u.atk >= 0 ? 'a' + Math.min(5, u.atk * 6 | 0) : u.moving ? 'w' + ((u.anim / (d.cls === 'cav' || d.cls === 'heavy' ? 7 : 5) | 0) % 6) + ca : 'i0' + ca;
      if (d.air && !d.moves && u.atk < 0) f = 'w' + ((time * 9 + u.id * 2 | 0) % 6);
      const key = unitKey(u.type, col, face, u.female);
      let s = sprites.get(key + f);
      if (!s) {
        if (d.moves || u.type === 'grubber') s = warriorSprite(u.type, col, face, f, mayDraw());
        else if (mayDraw()) {
          s = unitSprite(u.type, col, face, f, u.female);
        } else {
          if (f[0] === 'h') for (let q = parseInt(f[2], 36); q >= 0 && !s; q--) s = sprites.get(key + f.slice(0, 2) + q.toString(36));
          if (d.tools && ca !== '') for (let q = 1; q <= strides && !s; q++) s = sprites.get(key + 'w' + ((+f[1] + strides - q) % strides) + ca);
          s = s || sprites.get(key + 'i0') || unitSprite(u.type, col, face, 'i0', u.female);
        }
      }
      const rr = d.cls === 'heavy' || d.cls === 'siege' ? 17 : d.cls === 'cav' ? 15 : d.air ? 18 : 10, sel = S.sel.has(u.id), Z = d.air ? 33 + Math.sin(time * 2 + u.id) * 2 : 0;
      if (u.type === 'moth' && G.time !== u.dusted) { u.dusted = G.time; if (Math.random() < (u.moving ? .16 : .06)) puff(x - Math.cos(u.dir * Math.PI / 4) * 10 + (Math.random() - .5) * 26, y, Z / .75 + 22, 1, DUST, 8, 1.1, 1, 2, 9); }
      if (s.mask) kiteShadow(c, s, x, y, Z);
      else if (d.air) { c.fillStyle = 'rgba(14,12,26,.32)'; c.beginPath(); c.ellipse(x + 14, y + 4, 19, 12, 0, 0, 7); c.fill(); }
      if (sel || S.hover === u.id) ring(x, y + 1, rr, rr * .72, u.owner === me);
      if (u.buffs.frenzy) { c.strokeStyle = 'rgba(255,96,70,.75)'; c.lineWidth = 2; c.beginPath(); c.ellipse(x, y + 1, rr + 2, rr * .72 + 2, 0, time * 6, time * 6 + 4); c.stroke(); }
      (d.air ? flyers : L).push({ s, x, y: y - Z, k: y, sh: u.shield > 0 ? rr : 0, arc: d.moves && !d.air && f[0] === 'k' && d.proj !== 'shell' ? u : null, giant: u.type === 'giant' ? [u, f] : null, strider: u.type === 'strider' ? [u, f] : null, kite: s.core, lamp: s.lamp });
      if (u.type === 'weaver') { weavers.push([u, x, y, f]); if (sel) { c.strokeStyle = 'rgba(205,240,120,.35)'; c.lineWidth = 1.2; c.setLineDash([5, 6]); c.beginPath(); c.arc(x, y, d.aura.r * TILE, 0, 7); c.stroke(); c.setLineDash([]); } }
      if (u.mendT > G.time && u.hp < u.mhp && Math.random() < .035) puff(x, y, 6, 1, ['#d6f07a', '#a9d24e', '#f3ffc8'], 12, 1, 1.3, 20, -4);
      if (u.type === 'elder') {
        const step = f[0] === 'w' ? Math.floor(un36(f[1]) / (Elderstump.FRAMES.w / 2)) : -1;
        if (step >= 0 && u.tread >= 0 && u.tread !== step) {
          const a = u.dir * Math.PI / 4, dx = Elderstump.STRIDE * grow(d), dy = (step ? -10 : 10) * grow(d);
          puff(x + dx * Math.cos(a) - dy * Math.sin(a), y + dx * Math.sin(a) + dy * Math.cos(a), 1, 7, ['#b8a27a', '#8e744c', '#99a746'], 40, .5, 2.4, 14, 12);
        }
        u.tread = step;
      }
      if (sel || S.hover === u.id || u.hp < u.mhp * .98) bars.push([u, x, y - Z - (u.type === 'kite' ? 63 : u.type === 'moth' ? 50 : u.type === 'thumper' ? 57 : u.type === 'elder' ? 76 : u.type === 'giant' ? 68 : u.type === 'weaver' ? 38 : d.cls === 'heavy' || d.cls === 'cav' ? 46 : d.air ? 26 : d.cls === 'siege' ? 36 : 32), rr]); }
    putBlocks(L, (x, y) => x > x0 - 50 && x < x1 + 50 && y > y0 - 50 && y < y1 + 60 && (S.reveal || vis[Math.min(n * n - 1, (y / TILE | 0) * n + (x / TILE | 0))])); busy = made > 0; L.sort((a, b) => a.k - b.k);
    const blit = o => {
      if (o.arc && o.arc.dir > 4) trail(c, o.arc, o.x, o.y);
      if (o.ruin) return Fire.ruin(c, o.ruin);
      const s = o.s;
      if (o.al !== undefined) { c.globalAlpha = Math.max(0, o.al); c.drawImage(s.c, o.x + s.x, o.y + s.y, s.w, s.h); c.globalAlpha = 1; }
      else if (o.clip !== undefined && o.clip < 1) { if (o.grow) { const q = .3 + .7 * o.clip; c.drawImage(s.c, o.x + s.x * q, o.y + s.y * q + 10 * (1 - q), s.w * q, s.h * q); } else { const q = Math.max(.02, o.clip), h = s.c.height, top = Math.round(h * (1 - q)); c.drawImage(s.c, 0, top, s.c.width, h - top, o.x + s.x, o.y + s.y + top / SS, s.w, (h - top) / SS); } } else c.drawImage(s.c, o.x + s.x, o.y + s.y, s.w, s.h);
      if (s.crown) {
        const [x, y, light] = s.crown;
        Fire.lamp(c, o.x + x, o.y + y, 14 + light * 7, .39 * light, 7);
      }
      if (o.al !== undefined) return;
      if (o.arc && o.arc.dir <= 4) trail(c, o.arc, o.x, o.y); if (o.giant) giantLife(c, o.giant[0], o.x, o.y, o.giant[1]); if (o.strider) striderLife(c, o.strider[0], o.x, o.y, o.strider[1]); if (o.kite) kiteLight(c, o.x, o.y, ...o.kite); if (o.lamp) mothLight(c, o.x, o.y, ...o.lamp); if (o.life) townLife(c, ...o.life); if (o.fire) Fire.building(c, s, o.x, o.y, o.fire.size, o.fire.id, 1 - o.fire.hp / (o.fire.mhp * BURN)); if (o.sh) { c.strokeStyle = 'rgba(160,232,255,.8)'; c.fillStyle = 'rgba(150,225,255,.16)'; c.lineWidth = 1.4; c.beginPath(); c.ellipse(o.x, o.y - 11, o.sh + 5, o.sh + 9, 0, 0, 7); c.fill(); c.stroke(); } }; for (const o of L) blit(o); for (const o of flyers.sort((a, b) => a.k - b.k)) blit(o); for (const w of weavers) drawWeave(c, ...w, time);
    for (const s of G.shots) { const f = Math.min(1, s.t / s.T), arc = s.splash ? Math.sin(f * 3.14) * Math.min(90, s.T * 60) : 0, mz = s.muz === undefined ? s.muz = muzzleOf(s) : s.muz, sy = s.y - (s.z0 + (s.tz - s.z0) * f) * .75 - arc, ang = Math.atan2(s.ty - s.sy - (s.tz - s.z0) * .75, s.tx - s.sx); if (!vis[Math.min(n * n - 1, (s.y / TILE | 0) * n + (s.x / TILE | 0))]) continue;
      if (s.kind === 'arc') { kiteStrike(c, s, mz, f); continue; }
      if (s.kind === 'dust') { drawDust(c, s, f, mz); continue; }
      if (s.kind === 'shell') { drawShell(c, s, f, arc, mz); continue; }
      if (s.kind === 'thorn') { const [ox, oy, oz] = mz || [0, 0, 14], up = oz + (s.tz - oz) * f; drawThorns(c, s.x + ox * (1 - f), s.y + oy * (1 - f) - up * .75, Math.atan2(s.ty - s.sy - oy - (s.tz - oz) * .75, s.tx - s.sx - ox), s.t); continue; }
      if (s.kind === 'quill') { if (s.fan === undefined) { const u = G.get(s.src); s.fan = !!(u && u.type === 'quillback' && Quillback.MOVES[moveOf(u)].spray); } drawQuill(c, s, f, mz); continue; }
      if (mz) { const [ox, oy, oz] = mz, up = oz + (s.tz - oz) * f; drawBolt(c, s.x + ox * (1 - f), s.y + oy * (1 - f) - up * .75, Math.atan2(s.ty - s.sy - oy - (s.tz - oz) * .75, s.tx - s.sx - ox)); continue; }
      if (s.kind === 'bolt') { c.strokeStyle = '#f3e3b4'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(s.x, sy); c.lineTo(s.x - Math.cos(ang) * 11, sy - Math.sin(ang) * 11); c.stroke(); } else { const q = { shell: ['#2b2526', 4.4], bile: ['#b4d43c', 4.6], spark: ['#ffe08a', 3], spore: ['#e36bd0', 3], dust: ['#e9d9a0', 3.4] }[s.kind]; c.fillStyle = q[0]; c.strokeStyle = 'rgba(20,14,20,.6)'; c.lineWidth = 1; c.beginPath(); c.arc(s.x, sy, q[1], 0, 7); c.fill(); c.stroke(); if (s.kind !== 'shell' && Math.random() < .5) puff(s.x, s.y, (s.y - sy) / .75, 1, q[0], 6, .3, 1.8, 2, 0); if (s.splash) { c.fillStyle = 'rgba(14,12,26,.3)'; c.beginPath(); c.ellipse(s.x, s.y, 5, 3, 0, 0, 7); c.fill(); } } }
    drawChips(c, true); drawDrops(c); drawSparks(c); for (const p of parts) { c.globalAlpha = Math.min(1, (p.l - p.t) / p.l * 1.6); c.fillStyle = p.c; const s = p.s * (p.g < 0 ? 1 + p.t : 1); c.beginPath(); c.arc(p.x, p.y - p.z * .75, s, 0, 7); c.fill(); } c.globalAlpha = 1; Fire.over(c, x0, y0, x1, y1);
    for (const f of fx) if (f.t < f.l && !f.txt) { const q = f.t / f.l; c.strokeStyle = `rgba(${f.c},${1 - q})`; c.lineWidth = 3.5 * (1 - q) + .5; c.beginPath(); c.ellipse(f.x, f.y, f.r * Math.sqrt(q), f.r * Math.sqrt(q) * .75, 0, 0, 7); c.stroke(); }
    if (!S.reveal) { c.imageSmoothingEnabled = true; c.drawImage(fogC, 0, 0, n * TILE, n * TILE); }
    for (const f of fx) if (f.txt && f.t < f.l) { // resource earned, rising from the building with its gem
      const q = f.t / f.l, y = f.y - 20 * (1 - (1 - q) ** 2), s = Math.min(1, q * 7); c.save(); c.globalAlpha = Math.min(1, (1 - q) * 3); c.translate(f.x, y); c.scale(s, s); c.font = '700 15px Grenze, Georgia, serif'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = 3.2; c.strokeStyle = 'rgba(28,18,16,.9)'; c.strokeText(f.txt, 1, 0); c.fillStyle = f.r === 1 ? '#f0d8a8' : '#ffd98a'; c.fillText(f.txt, 1, 0);
      if (f.r === 1) {
        c.beginPath(); c.arc(-6, 0, 4.8, 0, 7); c.lineWidth = 2; c.stroke(); c.fillStyle = '#d9a868'; c.fill();
        c.beginPath(); c.arc(-6, 0, 2.5, 0, 7); c.fillStyle = '#a8703c'; c.fill();
      } else {
        c.beginPath(); c.moveTo(-6, -5.4); c.lineTo(-.8, 0); c.lineTo(-6, 5.4); c.lineTo(-11.2, 0); c.closePath(); c.lineWidth = 2; c.stroke(); c.fillStyle = '#ff9a3a'; c.fill(); c.fillStyle = '#ffc67a'; c.beginPath(); c.moveTo(-6, -5.4); c.lineTo(-.8, 0); c.lineTo(-6, 0); c.fill();
      }
      c.restore();
    }
    if (!S.demo) for (const [e, x, y, w] of bars) { if (e.owner !== me && !e.done && e.k === 'b' && !e.vis) continue; const f = Math.max(0, e.hp / e.mhp); c.fillStyle = 'rgba(20,14,20,.85)'; c.fillRect(x - w - 1, y - 1, w * 2 + 2, 5); c.fillStyle = f > .6 ? '#8fd14f' : f > .3 ? '#f0b83a' : '#e8533a'; c.fillRect(x - w, y, w * 2 * f, 3); if (e.d.mana && e.owner === me) { c.fillStyle = 'rgba(20,14,20,.85)'; c.fillRect(x - w - 1, y + 4, w * 2 + 2, 3); c.fillStyle = '#74c7ef'; c.fillRect(x - w, y + 4, w * 2 * e.mana / 100, 2); } if (e.k === 'b' && !e.done) { c.fillStyle = 'rgba(20,14,20,.85)'; c.fillRect(x - w - 1, y + 4, w * 2 + 2, 4); c.fillStyle = '#f2e3bb'; c.fillRect(x - w, y + 4, w * 2 * Math.min(1, e.prog), 3); } }
    sprites.trim();
  }
  function drawMini(cv, cam, W, H, me, reveal, pings) {
    const c = cv.getContext('2d'), s = cv.width / G.n; if (G.mapDirty) miniTerrain(); c.imageSmoothingEnabled = false; c.drawImage(mini, 0, 0, cv.width, cv.height); for (const b of G.blds) { if (b.owner < 0) { if (!expl[(b.ty + 1) * G.n + b.tx + 1] && !reveal) continue; c.fillStyle = b.type === 'mine' ? '#ffa04a' : '#6ff0de'; c.fillRect(b.tx * s, b.ty * s, 3 * s, 3 * s); } }
    c.imageSmoothingEnabled = true; if (!reveal) c.drawImage(fogC, 0, 0, cv.width, cv.height); for (const b of G.blds) if (b.owner >= 0 && seesB(b, me)) { c.fillStyle = TEAM_COLORS[G.players[b.owner].color][0]; c.fillRect(b.tx * s, b.ty * s, b.size * s, b.size * s); c.strokeStyle = 'rgba(0,0,0,.5)'; c.strokeRect(b.tx * s, b.ty * s, b.size * s, b.size * s); } for (const u of G.units) if (!u.hidden && seesU(u, me)) { c.fillStyle = u.owner === me ? '#f7ffe0' : TEAM_COLORS[G.players[u.owner].color][0]; const q = Math.max(2.4, s * 1.2); c.fillRect((u.tx + .5) * s - q / 2, (u.ty + .5) * s - q / 2, q, q); }
    const k = s / TILE; c.strokeStyle = '#fff4d0'; c.lineWidth = 1.5; c.strokeRect(cam.x * k, cam.y * k, W / cam.z * k, H / cam.z * k); for (const p of pings) { const a = 1 - p.t / 3; c.strokeStyle = `rgba(255,90,60,${a})`; c.lineWidth = 2.5; c.beginPath(); c.arc(p.x * k, p.y * k, 4 + (p.t * 14) % 16, 0, 7); c.stroke(); }
  }
  return { init, prewarm, trickle, draw, drawMini, sight, fogStep, stepFx, event, icon, townFor, townLife, bldSprite, unitSprite, seesU, seesB, fx, isVis: i => vis[i], isExpl: i => expl[i] };
})();
