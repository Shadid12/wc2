import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

// Run the real frame and cache code with cheap, tracked images instead of tracing
// thousands of models. A closed ImageBitmap would throw on drawImage in a browser.
const source = ['data', 'map', 'models', 'view'].map(name =>
  readFileSync(new URL(`../js/${name}.js`, import.meta.url), 'utf8')).join('\n');

function renderer(size) {
  const live = new Set();
  const canvases = [];
  const image = () => {
    const c = { width: size, height: size, close() { assert.ok(live.delete(c)); } };
    live.add(c);
    return c;
  };
  const ctx = {
    createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
    drawImage(c) { assert.ok(live.has(c), 'drew an evicted image'); },
    putImageData() {}, setTransform() {}, fillRect() {}, beginPath() {}, stroke() {},
  };
  const View = runInNewContext(source + '\nBM.any.mine = () => {}; View;', {
    performance,
    document: { createElement() {
      const canvas = new EventTarget();
      canvas.getContext = () => ({ ...ctx, putImageData(data) { canvas.image = data; } });
      canvases.push(canvas);
      return canvas;
    } },
    Fire: { reset() {}, over() {} },
    R3: { Model: class {}, render: image },
  });
  const mine = { id: 1, type: 'mine', owner: -1, seen: true, done: true, size: 3, x: 48, y: 48, tier: 1 };
  View.init({ n: 8, terr: new Uint8Array(64), units: [], blds: [mine], clouds: [], shots: [] }, 'frost');
  // The visible mine uses the default key; synthetic construction stages fill the cache.
  const sprite = i => View.bldSprite('mine', '', 0, 1, i || undefined).c;
  const frame = () => View.draw(ctx, { x: 0, y: 0, d: 1, z: 1 }, 0, 0, 1, { me: 0, sel: new Set(), reveal: true });
  return { live, sprite, frame, canvases };
}

test('minimap terrain is repainted when its canvas is restored', () => {
  const { canvases } = renderer(16);
  const mini = canvases.find(c => c.image);
  const expected = mini.image.data.slice();
  mini.image = null;
  mini.dispatchEvent(new Event('contextrestored'));
  assert.deepEqual(mini.image.data, expected);
});

for (const [limit, size, count] of [['image count', 16, 4096], ['RGBA bytes', 512, 192]]) {
  test(`sprite cache limits ${limit} while retaining recently drawn images`, () => {
    const { live, sprite, frame } = renderer(size);
    const hot = sprite(0), cold = sprite(1);
    for (let i = 2; i < count; i++) sprite(i);
    frame();
    sprite(count);
    frame();
    assert.equal(live.size, count);
    assert.ok(live.has(hot));
    assert.ok(!live.has(cold));
    assert.notEqual(sprite(1), cold);
  });
}
