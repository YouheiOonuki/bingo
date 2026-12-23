// ===========================
// ビンゴの「演出つきで発表」（yorozu-plans 企画書 130 の 3 章）。日本語の抽選ページで、main.js がページを開き終えた後に読む
// 番号は main.js が決めて保存した物を受け取り、台本（scripts/bingo.json）から 1 本選んで engine.js（/web-roulette/happyo/）に渡すだけ
// ブラウザでは window.HappyoBingo、Node（テスト）では module.exports（画面に触らない関数だけ）
// ===========================
(function (root) {
  'use strict';

  var REST_MS = 1500;   // 1 回に 2 個以上引いた時、決めの画面から次の番号の発表まで

  /** 発表する順の並び。labels は出た番号の全部（出た順）、fresh は終わりの何個が今引いた番号か。band は決めの画面に出す帯（新しい順。まだ発表していない番号は入れない） */
  function steps(labels, fresh) {
    var from = labels.length - fresh;
    return labels.slice(from).map(function (label, i) {
      return { label: label, count: from + i + 1, band: labels.slice(0, from + i + 1).reverse() };
    });
  }

  if (typeof module !== 'undefined' && module.exports) { module.exports = { steps: steps, REST_MS: REST_MS }; return; }

  var doc = root.document;
  function add(parent, tag, cls, text) {
    var e = doc.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    parent.appendChild(e);
    return e;
  }

  /**
   * 発表する。opt: { script, labels, fresh, instant（決めの画面だけ）, sound（音を鳴らすか）, audio（押した時に作った AudioContext）,
   *   onResult（最後の番号が出た時に 1 回）, onClose(音の入切)（閉じた時に 1 回） }。返りは { skip: 今の番号をすぐ出す }
   */
  function run(opt) {
    var H = root.Hade;
    var dialog = doc.createElement('dialog');
    dialog.className = 'hade-dialog';
    dialog.setAttribute('aria-label', '発表');
    var stage = add(dialog, 'div', 'hade-stage');
    var live = add(dialog, 'p', 'visually-hidden');
    live.setAttribute('role', 'status');
    doc.body.appendChild(dialog);
    try { dialog.showModal(); } catch (err) { dialog.remove(); throw err; }

    if (opt.audio) H.audio.ctx = opt.audio;
    H.audio.on = opt.sound;

    var list = steps(opt.labels, opt.fresh), at = -1, player = null, timer = null, shown = false;
    function result() { if (!shown) { shown = true; opt.onResult(); } }
    function next() {
      var s = list[++at];
      var keys = Object.keys(opt.script.variants), variant = keys[Math.floor(Math.random() * keys.length)];
      var script = opt.script;
      if (opt.instant) { script = { variants: {} }; script.variants[variant] = { scenes: H.plan(opt.script, variant, { reduced: true }) }; }
      var vals = { label: s.label, count: String(s.count) };
      player = H.play(stage, script, variant, vals, function (layer, f) {
        var last = at === list.length - 1;
        live.textContent = s.label;
        finale(layer, H.fill(f.head, vals), H.fill(f.line, vals), s.band, last ? function () { dialog.close(); } : null);
        if (last) result(); else timer = setTimeout(next, REST_MS);
      });
    }

    // Esc: 発表の間は決めの画面へ飛ばし、最後の決めの画面では閉じる
    dialog.addEventListener('cancel', function (e) { if (!shown) { e.preventDefault(); player.skip(); } });
    dialog.addEventListener('close', function () { clearTimeout(timer); at = list.length - 1; player.skip(); result(); dialog.remove(); opt.onClose(H.audio.on); });
    next();
    return { skip: function () { player.skip(); } };
  }

  /** 決めの画面: 番号の大写し・一言・閉じる（最後の番号だけ）・出た番号の帯と紙吹雪 */
  function finale(layer, head, line, band, close) {
    var box = add(layer, 'div', 'hade-finale');
    add(box, 'p', 'hade-finale-win hade-bingo-num', head);
    add(box, 'p', 'hade-finale-line', line);
    if (close) {
      var b = add(add(box, 'div', 'hade-finale-btns'), 'button', 'hade-btn', '閉じる');
      b.type = 'button';
      b.addEventListener('click', close);
      b.focus({ preventScroll: true });
    }
    var ol = add(box, 'ol', 'hade-bingo-band');
    band.forEach(function (label) { add(ol, 'li', '', label); });
    confetti(layer.parentNode);
  }

  /** 紙吹雪（40 片が 1 回落ちるだけ。視差効果を減らす設定では happyo.css が出さない） */
  function confetti(stage) {
    var c = add(stage, 'div', 'hade-confetti');
    c.setAttribute('aria-hidden', 'true');
    var colors = ['#ffd43d', '#ff6b6b', '#4dabf7', '#69db7c', '#f783ac'];
    for (var i = 0; i < 40; i++) {
      var p = add(c, 'i');
      p.style.left = Math.floor(Math.random() * 100) + '%';
      p.style.background = colors[i % colors.length];
      p.style.animationDelay = (Math.random() * 0.8).toFixed(2) + 's';
    }
    setTimeout(function () { c.remove(); }, 3500);
  }

  root.HappyoBingo = { run: run };
})(this);
