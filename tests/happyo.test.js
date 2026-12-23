// 「演出つきで発表」（yorozu-plans 企画書 130 の 3〜5 章）のテスト: node --test tests/*.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { steps } = require('../happyo.js');

const ROOT = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const strip = (js) => js.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"])\/\/.*$/gm, '$1');
const SCRIPT = JSON.parse(read('scripts/bingo.json'));
// 発表の部品の正本は隣の repo（web-roulette）。worktree で開いた時は、git の共通の .git から隣を引く
const ENGINE = (() => {
  const at = (dir) => path.join(dir, 'web-roulette', 'happyo', 'engine.js');
  if (fs.existsSync(at(path.join(ROOT, '..')))) return at(path.join(ROOT, '..'));
  try {
    const git = require('node:child_process').execFileSync('git', ['rev-parse', '--path-format=absolute', '--git-common-dir'], { cwd: ROOT, encoding: 'utf8' }).trim();
    return at(path.join(git, '..', '..'));
  } catch { return ''; }
})();
const noEngine = fs.existsSync(ENGINE) ? false : 'web-roulette が隣に無い';

test('台本 2 本が engine.js の validate を通る', { skip: noEngine }, () => {
  assert.deepEqual(require(ENGINE).validate(SCRIPT).errors, []);
});

test('台本: ため 2.5 秒 → 号外か決め。盤と CM の場面は無い。字は {label} と {count} だけを埋める', () => {
  assert.deepEqual(Object.fromEntries(Object.entries(SCRIPT.variants).map(([k, v]) => [k, v.scenes.map((s) => s.type)])),
    { gougai: ['drumroll', 'gougai', 'finale'], kakutei: ['drumroll', 'finale'] });
  for (const v of Object.values(SCRIPT.variants)) {
    assert.equal(v.scenes[0].ms, 2500);
    assert.ok(v.scenes[0].flashMs >= 340);
    assert.equal(v.scenes.at(-1).head, '{label}');
    for (const [, k] of JSON.stringify(v).matchAll(/\{(\w+)\}/g)) assert.ok(['label', 'count'].includes(k), k);
  }
});

test('発表の順: 1 回に何個引いても 1 つずつ。帯は新しい順で、まだ発表していない番号を出さない', () => {
  assert.deepEqual(steps(['B 1', 'O 75', 'N 40'], 2), [
    { label: 'O 75', count: 2, band: ['O 75', 'B 1'] },
    { label: 'N 40', count: 3, band: ['N 40', 'O 75', 'B 1'] },
  ]);
  assert.deepEqual(steps(['B 1'], 1), [{ label: 'B 1', count: 1, band: ['B 1'] }]);
});

// ---- main.js を小さな偽の画面で動かす ----
function boot({ happyo, parts = true, run, per = 1, page = 'ja' }) {
  const els = {}, saved = {}, runs = [], onLoad = [];
  let seed = 7;
  const el = () => {
    const e = { listeners: {}, classes: new Set(), dataset: {}, style: { setProperty() {} }, attrs: {}, value: '', textContent: '', hidden: false, checked: false, disabled: false };
    e.classList = { add: (c) => e.classes.add(c), remove: (c) => e.classes.delete(c), contains: (c) => e.classes.has(c), toggle: (c, on) => (on ? e.classes.add(c) : e.classes.delete(c)) };
    e.addEventListener = (t, f) => { e.listeners[t] = f; };
    e.setAttribute = (k, v) => { e.attrs[k] = v; };
    e.appendChild = (c) => c;
    e.focus = () => {}; e.remove = () => {};
    return e;
  };
  if (happyo !== undefined) saved.bingo_settings = JSON.stringify({ sound: false, effect: 'off', happyo });
  else saved.bingo_settings = JSON.stringify({ sound: false, effect: 'off' });
  saved.bingo_game = JSON.stringify({ min: 1, max: 75, per, drawn: [] });
  const win = {
    console, URL, Date, JSON, Math, Promise, Uint32Array,
    localStorage: { getItem: (k) => (k in saved ? saved[k] : null), setItem: (k, v) => { saved[k] = v; } },
    crypto: { getRandomValues: (a) => { seed = (seed * 16807) % 2147483647; a[0] = seed * 2; return a; } },
    navigator: {}, location: { protocol: 'http:', hostname: 'x' },
    setTimeout, clearTimeout, setInterval, clearInterval,
    matchMedia: () => ({ matches: false }),
    addEventListener: (t, f) => { if (t === 'load') onLoad.push(f); },
    fetch: () => (parts ? Promise.resolve({ ok: true, json: () => Promise.resolve(SCRIPT) }) : Promise.reject(new Error('読めない'))),
  };
  win.window = win;
  win.document = {
    documentElement: { lang: page }, body: el(), addEventListener() {},
    getElementById: (id) => (page === 'en' && id.startsWith('happyo') ? null : (els[id] ||= el())),
    createElement: el,
    head: { appendChild: (e) => {
      if (!parts) { e.onerror(new Error('読めない')); return; }
      if (e.src === './happyo.js') win.HappyoBingo = { run: run || ((o) => { runs.push(o); o.onResult(); o.onClose(o.sound); return { skip() {} }; }) };
      if (/engine\.js$/.test(e.src || '')) win.Hade = {};
      e.onload();
    } },
  };
  vm.createContext(win);
  for (const f of ['text.js', 'calc.js', 'common.js', 'room.js', 'main.js']) vm.runInContext(read(f), win, { filename: f });
  const drawn = () => JSON.parse(saved.bingo_game).drawn;
  return {
    el, els, runs, drawn, settings: () => JSON.parse(saved.bingo_settings),
    load: async () => { onLoad.forEach((f) => f()); await new Promise((r) => setTimeout(r, 5)); },
    press: () => els['btn-draw'].listeners.click(),
  };
}
const drawAll = async (o) => { const b = boot(o); await b.load(); for (let i = 0; i < 75; i++) b.press(); return b; };

test('既定は「ふつう」。切り替えは部品が読めた後に見え、選んだ方を覚える', async () => {
  const b = boot({});
  assert.equal(b.els['happyo-toggle'].checked, false);
  assert.match(read('index.html'), /<label id="happyo" class="happyo-toggle is-wait"><input type="checkbox" id="happyo-toggle">演出つきで発表<\/label>/);
  assert.match(read('style.css'), /\.happyo-toggle\.is-wait \{ visibility: hidden; \}/);
  b.els.happyo = b.el();
  b.els.happyo.classes.add('is-wait');
  await b.load();
  assert.equal(b.els.happyo.classes.has('is-wait'), false);
  b.press();
  assert.equal(b.runs.length, 0, '切り替えを入れなければ派手にならない');
  b.els['happyo-toggle'].listeners.change.call({ checked: true });
  assert.equal(b.settings().happyo, true);
  b.press();
  assert.equal(b.runs.length, 1);
  assert.equal(boot({ happyo: true }).els['happyo-toggle'].checked, true);
});

test('当たりの番号は、ふつうでも派手でも同じ乱数なら同じ。75 個を引き切って 1 回ずつ', async () => {
  const plain = await drawAll({ happyo: false }), loud = await drawAll({ happyo: true });
  assert.equal(plain.runs.length, 0);
  assert.equal(loud.runs.length, 75);
  assert.deepEqual(loud.drawn(), plain.drawn());
  assert.deepEqual([...loud.drawn()].sort((a, b) => a - b), Array.from({ length: 75 }, (_, i) => i + 1));
  loud.runs.forEach((r, i) => { assert.equal(r.fresh, 1); assert.equal(r.labels.length, i + 1); assert.match(r.labels.at(-1), new RegExp(' ' + loud.drawn()[i] + '$')); });
  const three = await drawAll({ happyo: true, per: 3 });
  assert.equal(three.runs.length, 25);
  assert.equal(new Set(three.drawn()).size, 75);
});

test('部品が読めない時は、切り替えを出さず、ふつうに引ける（切り替えを入れた端末でも）', async () => {
  const b = await drawAll({ happyo: true, parts: false });
  assert.equal(b.els.happyo.hidden, true);
  assert.equal(b.runs.length, 0);
  assert.deepEqual(b.drawn(), (await drawAll({ happyo: false })).drawn());
  assert.equal(b.els['ball-num'].textContent, b.drawn().at(-1));
});

test('発表の画面を開けない時は、同じ番号のまま、ふつうに出る', async () => {
  const b = await drawAll({ happyo: true, run: () => { throw new Error('dialog'); } });
  assert.equal(new Set(b.drawn()).size, 75);
  assert.equal(b.els['ball-num'].textContent, b.drawn().at(-1));
});

test('発表が終わるまで、画面の後ろと部屋に番号を出さない。もう一度押しても次を引かない', async () => {
  let opt, skips = 0;
  const b = boot({ happyo: true, run: (o) => { opt = o; return { skip: () => { skips++; } }; } });
  await b.load();
  b.press();
  assert.equal(b.els['ball-num'].textContent, '?');
  assert.match(b.els['stage-count'].textContent, /^0 /);
  b.press();
  assert.equal(skips, 1, '途中で押すとすぐ出す');
  opt.onResult();
  assert.equal(b.els['ball-num'].textContent, b.drawn()[0]);
  b.press();
  assert.equal(b.drawn().length, 1, '決めの画面を閉じるまで次を引かない');
  opt.onClose(true);
  assert.equal(b.settings().sound, true, '発表の画面の 🔊 と「効果音」は同じ');
  b.press();
  assert.equal(b.drawn().length, 2);
  assert.match(strip(read('main.js')), /function pushNumbers\(\) \{\s*if \(!conn \|\| anim\) return;/);
});

test('英語版: 切り替えも部品も無く、設定が入っていてもふつうに引く', async () => {
  assert.doesNotMatch(read('en/index.html'), /happyo|派手/);
  const b = await drawAll({ happyo: true, page: 'en' });
  assert.equal(b.runs.length, 0);
  assert.equal(new Set(b.drawn()).size, 75);
});

test('部品は写しを持たず同じ URL で読む。頁の初めの読み込みには無い', () => {
  assert.doesNotMatch(read('index.html'), /<(script|link)[^>]*(happyo|web-roulette)/);
  const main = strip(read('main.js'));
  for (const f of ['happyo.css', 'engine.js']) assert.ok(main.includes(`'/web-roulette/happyo/${f}'`), f);
  assert.ok(!fs.existsSync(path.join(ROOT, 'engine.js')));
  assert.match(main, /addEventListener\('load', loadHappyo\)/);
});

test('happyo.js: 抽選しない・送らない・保存しない・字を HTML にしない・本物の窓や履歴を触らない', () => {
  assert.doesNotMatch(strip(read('happyo.js')), /drawNumbers|getRandomValues|fetch\(|\.send\(|sendBeacon|localStorage|document\.cookie|innerHTML|insertAdjacentHTML|window\.open|history\.|location\.|beforeunload/);
});
