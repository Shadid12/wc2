import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

const source = ['data', 'r3d', 'models', 'swordsman', 'elderstump'].map(name =>
  readFileSync(new URL(`../js/${name}.js`, import.meta.url), 'utf8')).join('\n');
const { R3, M, U, Elderstump: rig } = runInNewContext(source + '\n({ R3, M, U, Elderstump })');

function model(act, t, n = 0) {
  const m = new R3.Model();
  M.elder(m, { act, t, n });
  assert.equal(m.xf, null);
  return m.p;
}

test('Elderstump idle and walk loop without a jump in the model or its attachments', () => {
  for (const act of ['idle', 'walk']) {
    const start = model(act, 0), end = model(act, 1);
    assert.equal(start.length, end.length);
    start.forEach(({ bx, by, bz }, i) => {
      assert.ok(Math.hypot(bx - end[i].bx, by - end[i].by, bz - end[i].bz) < 1e-8);
    });
  }
  // During the flat part of each step the planted ankle cancels forward travel.
  for (const i of [0, 1]) {
    const ankle = t => rig.solve(rig.pose('walk', t + i / 2)).legs[i].ankle;
    const a = ankle(.1), b = ankle(.3);
    assert.ok(Math.abs(a[0] - b[0] - rig.STRIDE * 4 * .2) < 1e-8);
    assert.equal(a[2], b[2]);
  }
});

test('Each Elderstump combo reaches the target on the damage tick and returns to guard', () => {
  assert.equal(U.elder.moves, rig.MOVES.length);
  for (const n of new Set([...rig.COMBO, ...rig.COMBO_B])) {
    const arms = rig.solve(rig.pose('blow', .5, n)).arms;
    for (const i of rig.MOVES[n].hands) {
      const [x, y, z] = arms[i].palm;
      assert.ok(x >= 30 && Math.abs(y) <= 9 && z < 20);
    }
    assert.deepEqual(rig.solve(rig.pose('blow', 0, n)), rig.solve(rig.pose('blow', 1, n)));
  }
});

test('Both falls settle on the ground and extinguish the crown, lantern and eyes', () => {
  for (const n of [0, 1]) {
    const impact = rig.FALLS[n].thud;
    assert.ok(rig.solve(rig.pose('fall', impact, n)).neck[2] < 13);
    assert.ok(model('fall', impact, n).some(s => s.tx === 'g'));
    assert.ok(model('fall', 1, n).every(s => s.tx !== 'g'));
  }
});
