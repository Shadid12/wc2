// Map generation. Four-fold rotational symmetry keeps every start equal.
function rng(seed) { let s = seed >>> 0 || 1; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function makeMap(n, seed) {
  const R = rng(seed), terr = new Uint8Array(n * n), trees = new Int16Array(n * n);
  const lat = {}; const h = (x, y, s) => lat[x + ',' + y + ',' + s] ?? (lat[x + ',' + y + ',' + s] = R());
  const vn = (x, y, s) => { const xi = Math.floor(x), yi = Math.floor(y); let a = x - xi, b = y - yi; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); return (h(xi, yi, s) * (1 - a) + h(xi + 1, yi, s) * a) * (1 - b) + (h(xi, yi + 1, s) * (1 - a) + h(xi + 1, yi + 1, s) * a) * b; };
  const rot = (x, y) => [n - 1 - y, x];
  const all4 = (x, y, f) => { for (let i = 0; i < 4; i++) { f(x, y); [x, y] = rot(x, y); } };
  const put = (x, y, t) => { x |= 0; y |= 0; if (x >= 0 && y >= 0 && x < n && y < n) all4(x, y, (a, b) => { terr[b * n + a] = t; }); };
  const half = n / 2;
  for (let y = 0; y < half; y++) for (let x = 0; x < half; x++) {
    const e = vn(x / 9, y / 9, 1) * .65 + vn(x / 4, y / 4, 2) * .35, f = vn(x / 7, y / 7, 3) * .6 + vn(x / 3, y / 3, 4) * .4, d = vn(x / 6, y / 6, 5);
    let t = d > .62 ? TERR.DIRT : TERR.GRASS;
    if (e < .31) t = TERR.WATER; else if (e > .73) t = TERR.ROCK; else if (f > .54) t = TERR.TREE;
    put(x, y, t);
  }
  const disc = (cx, cy, r, t, only) => { for (let y = Math.floor(cy - r - 1); y <= cy + r + 1; y++) for (let x = Math.floor(cx - r - 1); x <= cx + r + 1; x++) if (Math.hypot(x - cx, y - cy) <= r + (R() - .5) * .9 && x >= 0 && y >= 0 && x < n && y < n && (!only || only(terr[y * n + x]))) put(x, y, t); };
  const lane = (x0, y0, x1, y1, w) => { const L = Math.hypot(x1 - x0, y1 - y0), p = R() * 6, amp = 3 + R() * 3; for (let i = 0; i <= L; i++) { const t = i / L, s = Math.sin(t * Math.PI) * Math.sin(t * 5 + p) * amp; const x = x0 + (x1 - x0) * t - (y1 - y0) / L * s, y = y0 + (y1 - y0) * t + (x1 - x0) / L * s; disc(x, y, w, TERR.GRASS, q => q !== TERR.DIRT && q !== TERR.GRASS); disc(x, y, w * .45, TERR.DIRT); } };
  const S = 13, starts = [[S, S], [n - 1 - S, S], [n - 1 - S, n - 1 - S], [S, n - 1 - S]];
  lane(S, S, half, half, 2.6); lane(S, S, n - 1 - S, S + 3, 2.2);
  disc(half - .5, half - .5, 5, TERR.GRASS);
  const nodes = [], node4 = (type, x, y, amt) => { // x,y top-left of a 3x3
    disc(x + 1, y + 1, 4, TERR.GRASS);
    let cx = x + 1, cy = y + 1; for (let i = 0; i < 4; i++) { nodes.push({ type, x: cx - 1, y: cy - 1, amt }); [cx, cy] = rot(cx, cy); }
  };
  disc(S, S, 9.2, TERR.GRASS); disc(S, S, 4, TERR.DIRT);
  // groves hugging each base
  disc(S - 9, S + 7, 3.4, TERR.TREE); disc(S + 7, S - 9, 3.4, TERR.TREE); disc(S - 1, S + 11, 2.6, TERR.TREE);
  node4('mine', S - 9, S - 5, 8000);
  node4('vent', S + 4, S - 10, 3000);
  const q = n / 4;
  node4('mine', Math.round(half - 3 - R() * 4), Math.round(S - 7 + R() * 3), 6000);
  node4('mine', Math.round(half - 9 - R() * 3), Math.round(half - 5 - R() * 3), 7000);
  if (n >= 96) { node4('vent', Math.round(half - 14 - R() * 3), Math.round(q + 1), 4000); node4('mine', Math.round(q + 6), Math.round(q + 9), 5000); }
  else node4('vent', Math.round(half + 5), Math.round(q), 3000);
  for (const m of nodes) for (let y = -1; y < 4; y++) for (let x = -1; x < 4; x++) { const i = (m.y + y) * n + m.x + x; if (x >= 0 && y >= 0 && x < 3 && y < 3) terr[i] = TERR.DIRT; else if (terr[i] > 1) terr[i] = TERR.GRASS; }
  // drop overlapping nodes
  const keep = []; for (const m of nodes) if (keep.every(k => Math.abs(k.x - m.x) > 4 || Math.abs(k.y - m.y) > 4) && m.x > 0 && m.y > 0 && m.x < n - 3 && m.y < n - 3) keep.push(m);
  // every ore seam and vent must be walkable from the start: carve a road where it is not
  for (let pass = 0; pass < 8; pass++) {
    const seen = new Uint8Array(n * n), inNode = new Uint8Array(n * n), st = [(S + 3) * n + S]; seen[st[0]] = 1; for (const m of keep) for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) inNode[(m.y + y) * n + m.x + x] = 1;
    while (st.length) { const c = st.pop(), x = c % n, y = c / n | 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + a, Y = y + b, i = Y * n + X; if (X < 1 || Y < 1 || X >= n - 1 || Y >= n - 1 || seen[i] || terr[i] > 1 || inNode[i]) continue; seen[i] = 1; st.push(i); } }
    const bad = keep.find(m => { for (let k = -1; k < 4; k++) for (const [x, y] of [[m.x + k, m.y - 1], [m.x + k, m.y + 3], [m.x - 1, m.y + k], [m.x + 3, m.y + k]]) if (seen[y * n + x]) return false; return true; }); if (!bad) break;
    const x0 = bad.x + 1, y0 = bad.y + 1, L = Math.hypot(half - x0, half - y0); for (let i = 0; i <= L; i++) disc(x0 + (half - x0) * i / L, y0 + (half - y0) * i / L, 1.7, TERR.GRASS, q => q > 1);
  }
  for (let i = 0; i < n * n; i++) { const x = i % n, y = i / n | 0; if (terr[i] === TERR.TREE) trees[i] = 60; if ((x === 0 || y === 0 || x === n - 1 || y === n - 1) && terr[i] < 2) { terr[i] = TERR.TREE; trees[i] = 60; } }
  return { n, terr, trees, nodes: keep, starts, seed };
}
