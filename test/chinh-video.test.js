const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const read = (f) => fs.readFileSync(path.join(__dirname, '../public/chinh-video', f), 'utf8');

test('app chỉnh video: số phiên bản trong index.html khớp với sw.js', () => {
  const v = /const V = (\d+);/.exec(read('sw.js'))[1];
  const html = read('index.html');
  const all = [...html.matchAll(/(?:\?v=|data-v=")(\d+)/g)].map((m) => m[1]);
  assert.strictEqual(all.length, 7);
  for (const x of all) assert.strictEqual(x, v);
});
