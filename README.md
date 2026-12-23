# 大人数ビンゴ抽選

公開 URL: **https://yorozu-craft.com/bingo/**（英語版 **https://yorozu-craft.com/bingo/en/**）

登録なし・無料のビンゴ抽選アプリ。大画面・効果音・読み上げ、ビンゴカード印刷（最大 200 枚）とカード番号での当たり照合。忘年会・新年会の幹事向け。オフラインでも動く。
yorozu-craft のツールの1つです（共通ルールは [youheioonuki.github.io の README](https://github.com/YouheiOonuki/youheioonuki.github.io) を参照）。企画書は yorozu-plans の `docs/12_ビンゴ.md`。

## 機能

- 抽選: 1〜75（ほか 1〜50・90・100、自分で決める範囲 最大 999）。重ならない。ドラムロールの演出（ふつう・短く・なし、途中で押すとすぐ出る）、Web Audio の効果音、speechSynthesis の読み上げ、B・I・N・G・O の出た番号の一覧、1 つ取り消す、1 回に 2〜5 個引く（時間短縮）、全画面（プロジェクター用）、キーボード（Space・Enter で引く、F 全画面、M 効果音、V 読み上げ）
- 演出つきで発表（日本語のページだけ。既定は切。yorozu-plans 企画書 130）: 「抽選する」の隣の切り替え。引いた番号を、同じ画面で台本 2 本（`scripts/bingo.json`）のどちらかで出す。1 回に 2 個以上引いた時は 1 つずつ順に。発表の部品（`engine.js`・`happyo.css`）は `/web-roulette/happyo/` を同じ URL で読み、読めなければ切り替えを出さない。「演出: なし」なら決めの画面だけ。発表の画面の 🔊 と「効果音」は同じ設定
- 数は演出の前に決めて保存する。再読み込み・ブラウザを閉じても続きから
- ビンゴカード印刷（`cards.html`）: 1〜200 枚、A4 かレター（US Letter）に 4 枚か 2 枚（用紙の既定は日本語 A4・英語 Letter。`@page` は `cards.js` が `<style id="page-size">` で差し替える）、中央 FREE、見出し、カード番号 `No.KR-042`（頭 2 文字はカードの組の目印）、クレジット `yorozu-craft.com/bingo/print/ で作成`（既定オン・外せる）
- 照合: カード番号を入れると、出た番号でビンゴか・何個目の数でそろったか・リーチの数を出す。「この人に次の景品を渡す」。抽選画面にカードの組のビンゴ・リーチの枚数
- 景品の順番（次の景品を抽選画面に出す・当たった人を記入）
- みんなで（K146、yorozu-plans 企画書 83）: 司会が「部屋を作る」→ 部屋コード（4 桁＋1 文字）と QR → 参加者は `join/?r=コード` でスマホのカード（その端末で作る。`bingo_join` に seed だけ保存）に、引いた番号が同時に出る。リーチ・ビンゴは各自の端末で判定し、部屋へは「ビンゴ」の 1 回だけ送る。部屋は yorozu-ai の Durable Object（番号の列・範囲・作成時刻・ビンゴの数だけ、3 時間で消える、1 つの IP で同時 3 部屋）。部屋が無ければ 1 人用の遊び方はそのまま
- 時間の目安: 人数と景品の数から、景品の数だけビンゴが出るまでに引く数を 300 回の試行で数え、1 回に 1〜3 個ずつの回数と時間を出す
- 共有リンク `cards.html#s=`: カードの設定（組の番号・枚数・範囲・1 ページの枚数・見出し）だけ。出た番号は入れない。受け取った側は「この設定を保存する」まで自分の設定を上書きしない
- 保存: `bingo_game`・`bingo_cards`・`bingo_prizes`・`bingo_settings`（localStorage）。ファイルへの書き出し・読み込み（`bingo-backup-YYYYMMDD.json`、決定 D31）
- オフライン（PWA）: `sw.js`（キャッシュ名 `bingo-v9`、英語のページも先に取得、自分のパスだけ扱う）、`manifest.webmanifest`（`id: /bingo/`）
- 結果のまとめ（コピー）と、その下にだけほかのツールへの 3 行（傾斜割り勘・ルーレット・日程調整。README ルール 21）
- 広告: 抽選画面（`index.html`）はプロジェクターに全画面で映して操作するので **AdSense は meta だけ**（ルール 5 の全画面の例外。サイト横断チェックの `META_ONLY_PAGES` に `/bingo/` を足す必要がある）。カード印刷・使い方・着地ページは meta＋スクリプト。印刷には広告を出さない

## 仕様

- カード: `seed`（6 文字。0・1・I・O を使わない 32 文字）と範囲と何枚目かから、mulberry32 で各列（範囲を 5 等分、75 なら B1-15 …）から 5 個ずつ選ぶ。組の中で同じカードが出たらそのカードだけ作り直す。枚数を増やしても前のカードは変わらない
- 組の目印: `seed` と範囲のハッシュから英字 2 文字（I・O を除く 24 文字）。別の組のカード番号を入れると知らせる
- 抽選の乱数: `crypto.getRandomValues`（まだ出ていない数から等確率）
- 英語版（`en/index.html`・`en/cards.html`・`en/guide.html`・着地ページ `en/print/`）: 同じ JS・CSS を `../` から読み、`<html lang="en">` で `text.js` の `en` を使う。読み上げは `en-US` で、既定で列の文字も言う（"B 12"。設定 `sayLetter` が `null` なら言語の既定、自分で変えたら両言語でその値）。カードのクレジットは `yorozu-craft.com/bingo/en/print/`。保存（localStorage）は日英で共通。`sw.js` は `/bingo/sw.js` の 1 つ（英語のページからも同じものを登録）
- 画面の骨組み（SCREEN.md）: カード印刷は 1.2 設定 → 出力（最小の設定 3 項目 → 印刷する → 見本は 1 ページ目だけ → くわしい設定・共有とバックアップは `<details>`）。印刷ボタンが画面の外にあるときだけ上端に「印刷する」の固定バー（`screen.js`、yorozu-template と同じ）。抽選画面は景品・時間の目安・保存を `<details>` に畳む
- 画面に JS から出す文はすべて `text.js`（`TEXT`）に集め、読み上げの言語（`speech.lang`）・列の文字の読み・数の言い方もそこに持つ。英語版は `TEXTS` に言語を足して `<html lang>` で選ぶ形にできる（テストで JS に日本語の文字列が無いことを確かめている）

## 保守

| 時期 | 確認すること | 直す場所 |
|------|------------|---------|
| 毎年 11 月初め（忘年会の前） | 読み上げ・全画面・印刷が主要ブラウザで動くか | — |
| ファイルを足したとき | `sw.js` の `PRECACHE_URLS` とキャッシュの版（`happyo.js`・`scripts/bingo.json` は入れない。`/web-roulette/` の部品は `sw.js` の扱う外で、オフラインでは切り替えを出さないため） | `sw.js` |

直したら、`guide.html` の「更新履歴」に日付と内容を 1 行足す。

## ファイル

| ファイル | 役割 |
|---------|------|
| `index.html` | 抽選（本体）・照合・景品・設定・時間の目安・まとめ |
| `cards.html` | ビンゴカードの作成と印刷・共有リンク |
| `guide.html` | 使い方・大画面のコツ・カードの印刷と照合・早く終わらせるコツ・よくある質問（FAQPage）・しくみ・ご利用上の注意・更新履歴 |
| `print/index.html` | 印刷したカードのクレジットから来た人の着地ページ（noindex、sitemap に載せない） |
| `join/index.html` | みんなでの参加の画面（noindex、sitemap に載せない）。英語は `en/join/` |
| `room.js` / `join.js` | 部屋とのつながり（司会と参加で共通） / 参加の画面の制御 |
| `vendor/qrcode.js` | QR の部品（qrcode-generator 1.4.4、MIT、(c) Kazuhiko Arase。部屋を作ったときにだけ読む） |
| `en/` | 英語版（抽選 `index.html`・カード `cards.html`・使い方 `guide.html`・着地ページ `print/`）。hreflang で日本語の対と結ぶ |
| `screen.js` | 上端の固定バー・details の状態表示（yorozu-template からそのまま写した） |
| `calc.js` | ロジック（純粋関数）: 乱数・カード・カード番号・判定・抽選・取り消し・時間の目安・正規化・共有・バックアップ |
| `text.js` | 画面に JS から出す文と読み上げ |
| `common.js` | 保存・バックアップ・コピー・乱数・Service Worker の登録（2 ページ共通） |
| `happyo.js` / `scripts/bingo.json` | 「演出つきで発表」の画面 / 台本。ページを開き終えてから `main.js` が読む |
| `main.js` / `cards.js` | 抽選ページ / カードページの制御 |
| `style.css` | 見た目（和紙風の配色、ダークモード、全画面、印刷）。先頭の `yorozu-common:begin`〜`end` はサイト共通の部品とトークン（手で直さない。正本は youheioonuki.github.io の `tools/common/yorozu-common.css`、`tools/sync-common.mjs` で配る） |
| `sw.js` / `manifest.webmanifest` / `icon-192.png` / `icon-512.png` | オフライン対応 |
| `404.html` | ツール配下の存在しない URL で出るページ（サイト共通のもの） |
| `favicon.svg` / `apple-touch-icon.png` / `og-image.png` | アイコン / ホーム画面用アイコン / SNS 共有用画像（1200×630） |
| `sitemap.xml` | サイトマップ（`/`・`cards.html`・`guide.html`） |
| `tests/*.test.js` | テスト（`node --test tests/*.test.js`。`.github/workflows/test.yml` で push・PR のたびに自動実行） |

## ライセンス

MIT License（`LICENSE`）。第三者のデータ・ライブラリ・音声ファイルは使っていない。
