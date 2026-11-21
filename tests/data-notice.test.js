// データの扱いの断り書き（D589・D595、QUEUE Q-749）のテスト: node --test tests/*.test.js
// 部屋（room.js の ws.send → yorozu-ai /v1/room）は出た数を送るので、抽選の画面と使い方に「外部には送信されません」を書かない。
// 残る期間は yorozu-ai の src/room.js（ROOM_TTL_MS = 3 時間の alarm と、司会の /close で deleteAll）に合わせる。
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

for (const f of ['index.html', 'guide.html']) {
  test(`${f}: 出た数の断り書きは、送らないと言い切らず、部屋で送ることと消える時を書く`, () => {
    const html = read(f);
    const lines = html.split('\n').filter((l) => l.includes('出た数・') && l.includes('この端末のブラウザ'));
    for (const l of lines) assert.doesNotMatch(l, /送信されません|にだけ/);
    const line = lines.find((l) => l.includes('サーバー'));
    assert.ok(line, '出た数の保存と送ることを書いた行が在る');
    assert.match(line, /部屋を使った時だけ、出た数を部屋の全員に届けるためにサーバーへ送ります。/);
    assert.match(line, /司会が部屋を閉じた時か、作ってから 3 時間で消えます。/);
  });
}

test('main.js は部屋に出た数を送る（断り書きが指す送る行が在る）', () => {
  assert.match(read('main.js'), /conn\.send\(\{ t: 'set', numbers: g\(\)\.drawn \}\)/);
  assert.match(read('room.js'), /ws\.send\(JSON\.stringify\(obj\)\)/);
});
