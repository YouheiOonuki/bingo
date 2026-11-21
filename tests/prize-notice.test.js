// 景品の上限の知らせ（D578: alert で出さず、押したボタンの行のすぐ後に同じ字で出す）のテスト: node --test tests/*.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const C = require('../calc.js');
const T = require('../text.js');

const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

test('prizeOverflow: 入れた名前（空の行を除く）が足した数より多い時だけ true（知らせを出す）。通れば false（消す）', () => {
  assert.equal(C.prizeOverflow(['A'], 0), true);
  assert.equal(C.prizeOverflow(['A'], 1), false);
  assert.equal(C.prizeOverflow(['A', '', '  ', 'B'], 2), false);
  assert.equal(C.prizeOverflow(['A', 'B', 'C'], 1), true);
  assert.equal(C.prizeOverflow([''], 0), false);
});

test('上限の字は前の alert と同じ（日英とも text.js の prizeFull）', () => {
  assert.equal(T.all.ja.prizeFull(C.LIMITS.maxPrizes), '景品は 100 個までです。');
  assert.equal(T.all.en.prizeFull(C.LIMITS.maxPrizes), 'Up to 100 prizes.');
});

test('main.js は alert を呼ばない。知らせは #prize-error・#prize-bulk-error に出し、景品が上限より少なければ消す', () => {
  const src = read('main.js').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"])\/\/.*$/gm, '$1');
  assert.doesNotMatch(src, /\balert\s*\(/);
  assert.match(src, /addPrizes\(\[\$\('prize-name'\)\.value\], 'prize-error'\)/);
  assert.match(src, /'prize-bulk-error'\)/);
  assert.match(src, /state\.prizes\.length < C\.LIMITS\.maxPrizes\) \{ setPrizeError\('prize-error', ''\); setPrizeError\('prize-bulk-error', ''\); \}/);
});

for (const page of ['index.html', 'en/index.html']) {
  test(page + ': 置き場は「足す」の行と「下に足す」のすぐ後の p.field-error（role="alert"、空の間は hidden）', () => {
    const html = read(page);
    assert.match(html, /<\/form>\s*<p id="prize-error" class="field-error" role="alert" hidden><\/p>/);
    assert.match(html, /id="prize-bulk-add" class="btn">[^<]+<\/button>\s*<p id="prize-bulk-error" class="field-error" role="alert" hidden><\/p>/);
  });
}
