# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

RAVEN SURVIVORS は、依存ライブラリなしの Canvas 2D ブラウザゲーム(日本語 UI)。全コードと素材を `index.html` 1枚に埋め込んで配布する。

## コマンド

すべてリポジトリ直下で実行する(スクリプトはカレントディレクトリの `index.html` を読む)。パッケージ管理の設定はない。CI(`.github/workflows/check.yml`)は、再生成漏れの検出、lint、2つのテストを PR と main で実行する。変更が `*.md` だけなら省く。

```sh
python3 build.py                                            # index.html を再生成(標準ライブラリのみ)
uv run --no-project --with playwright python test.py        # ゲーム本体のテスト(約25秒)
uv run --no-project --with playwright python test_ui.py     # 画面配置・操作・設定のテスト(項目ごとに並列、約10秒)
uv run --no-project --with playwright python balance.py     # 対ボス討伐時間の比較。--souls で変身形態別
uv run --no-project --with playwright python war_balance.py # 冥界大戦の自動進軍。--veteran / --protected / --log / --stress
python3 lint.py                                             # 結合後のスクリプトの未定義名、番号の名前などを検査(Node.js が必要)
uv run --no-project --with playwright python replay/run.py 旧.html # 旧版と同じ戦闘・描画・音・画面になるかを比較(約90秒)
python3 ios_check/run.py                                    # iOS シミュレータの Safari を実際のタッチで操作して検証(約2〜3分)
python3 benchmark.py index.html                             # 起動済み iOS シミュレータで FPS 測定。--ult / --grand / --pair
```

- Playwright が使う Chromium がなければ `uv run --no-project --with playwright playwright install chromium` で入れる。
- **テスト対象は `game.html` ではなく生成後の `index.html`。** 編集したら必ず build してから test する。
- 音、タッチ操作、安全領域、横持ちの配置を変えたら `ios_check/run.py` を実行する。Chromium のテストでは見つからない不具合がある(バックグラウンド復帰後の BGM 停止など)。負荷がかかると誤った失敗が出るので、他のテストと同時に動かさない。
- 動作を変えないリファクタリングでは、変更前の `index.html` を `git show $(git merge-base HEAD origin/main):index.html` でリポジトリの外に取り出し、`replay/run.py` で比べる。変更した関数が `--coverage` の一覧(未実行のコード)にないことも確かめる。意図した変更でも差が出るので CI では実行しない。
- `.gitignore` がないので、venv や一時ファイルはリポジトリの外に置く。

### 一部だけ確認する

`test_ui.py` は項目を指定できる(例: `test_ui.py 844x390 safety menus settings`)。`test.py` は1本の直列スクリプトで、個別テストを選んで実行する仕組みはない。両者は独立しているので同時に実行できる。特定の挙動だけ見たいときは、グローバル関数を直接呼ぶ短いスクリプトをリポジトリ外に作り、リポジトリ直下から実行する。

```python
from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    b = pw.chromium.launch()
    page = b.new_page(viewport=dict(width=390, height=844), has_touch=True)
    errors = []
    page.on("pageerror", lambda e: errors.append(e.stack))
    page.goto(Path("index.html").resolve().as_uri())
    print(page.evaluate("""()=>{
      save.sound=false; id=0; runKind=0; start(); inv=99   // inv は無敵の残り秒数
      for(let i=0;i<600 && mode==="run";i++) update(1/60)  // 10秒ぶん進める
      draw()
      return [mode, t, kills]
    }"""))
    assert not errors, errors
    b.close()
```

## 生成物と配信

- `index.html` は約3.6MBの生成物だが、コミット対象。直接編集しない。素材が base64 で入っているので、検索や読み取りの対象からも外す。
- GitHub Pages が main のルートをそのまま配信する。ソースを変えたら、再生成した `index.html` も同じコミットに含めないと公開版に反映されない。

## モジュールの結合

`build.py` が `game.html` 内の `/*UI*/` や `/*COMBAT*/` などのプレースホルダを、`.css` と各 `.js` の中身に置き換える。import / export はなく、全ファイルが1つの `<script>` のスコープを共有する。

- トップレベルの名前が他ファイルと重複すると、構文エラーでゲーム全体が動かなくなる。
- 評価順は、**`game.html` のプレースホルダの並び順**で決まる。たとえば `records.js` はトップレベルで `save.challenges`(`runs.js`)と `save.scores`(`moon.js`)を読むため、両方より後にある。
- `dist`、`point`、`angle` のように、プレースホルダより後ろで宣言される `const` / `let` は、モジュールのトップレベルでは使えない(関数の中なら使える)。後から読み込む `battle.js` の `grid` や `ELITE` なども同じ。
- モジュールを追加するときは、`game.html` にプレースホルダを置く(`/*TOWN*/` なら `town.js`)。出撃ごとの状態は `resetXxx()` にまとめ、`start()` から呼ぶ。
- `assets/*.webp` と `*.mp3` は自動で埋め込まれ、拡張子を除いたファイル名がキーになる(`I.souls`、`cue("steel")`)。`battle.mp3` だけは BGM として別に扱う。

## 実行時の構造

- `game.html` の `frame()` が `mode === "run"` の間だけ `update(dt)` を最大1/60秒刻みで呼び、`draw()` は毎フレーム呼ぶ。`update()` と `draw()` が中心で、各モジュールはそこから呼ばれるフックを持つ。
- `game.html` には、HTML、共有の状態、入力、画面遷移、`start()` と `end()`、`frame()` がある。戦闘は `battle.js`、強化と宝箱は `upgrade.js`、音は `audio.js`、戦場の描画は `scene.js`、HUD は `hud.js`、描画の共通部品は `paint.js`、画面のスタイルは `base.css` と、その後に読み込む `ui.css`。
- 共有の状態の宣言は `game.html`(`p`、`foes`、`zones`、`fx`、`chests` など)と `battle.js`(`bolts`、`feathers`、`grid`、`sparks`、`banner`、`ascended` など)に分かれている。
- `update()`(`battle.js`)は処理の順番を並べた目次で、中身は `movePlayer()`、`updateFoes()`、`resolveDeaths()` などにある。後の処理は前の処理の結果を読むので、順番を変えない。`foes` と `zones` はループ中に増えるため、`forEach` や複製ではなく `for...of` で元の配列を回す。
- `draw()`(`scene.js`)と `drawHUD()`(`hud.js`)も描画の順番を並べた目次。`lineWidth` などの Canvas の設定は次の処理へ引き継がれるので、順番や `save` / `restore` を変えると見た目が変わる。
- 画面遷移は `screen(mode, html)` に集約されている。`run` 以外のモードにすれば戦闘は止まる。
- `mode` は増やさない。`draw()` は未知の mode を戦闘中とみなし、出撃前は `p` がないため例外になって描画ループごと止まる。タイトル側の画面は `hub`、戦闘中の画面は `pause` を流用する。
- 座標系は2つある。戦場は `S` / `W` / `H`(敵の出現距離に影響するので変えない)と `text()`、HUD は `U` / `hud` と `hudText()`。HUD の描画は `drawHUD()` から呼ぶ。
- 選択画面から戦闘へ戻すときは `screen("run")` ではなく `rejoin()`、一時停止からは `resume()` を使う(被弾の猶予が付く)。
- 主なグローバル変数: `p`(主人公の状態)、`t`(経過秒)、`foes`(敵)、`L`(強化レベル。0 が固有武器)、`id`(主人公 0〜2)、`moon`(難易度 0〜2)、`runKind`(戦場 0〜6、`WAR = 6`)、`war`(冥界大戦以外では `null`)。
- `runKind` と `war` による分岐は `game.html` と多くのモジュールに散っている。戦場のルールを変えるときは、全体を検索して漏れを防ぐ。
- ボス番号(`BOSS`)は 1 ウォルフ、2 モルグラン、3 ガルド、4 ヴェスパー。魂の基本形態(`FORM`)の番号も同じ。主人公の `id`(`HERO`。1 ウォルフ、2 モルグラン)とは別の体系だが、`save.open[e.b]` のように同じ値であることを使う箇所がある。
- 戦場や加護などの番号は、定数で書く。定義は名称の配列の隣(`MOB` だけは `moves` の隣)にある(`RUN`、`GIFT`、`DEAL`、`RELIC`、`SKILL`、`PERK`、`STAT`、`ELEMENT`、`HERO`、`BOSS`、`FORM`、`ELITE`、`ROLE`、`MOB`、`TROOP`、`FORMATION`)。値が同じでも別の体系の定数を使わない。`lint.py` が綴りと、`lint_names.mjs` に登録した置き場所(`gifts.has()` には `GIFT` など)を検査する。`k` や `i` のような変数は、比較、添字、引数、初期値から、2種類の番号に使われていると分かるときだけ検出できる。意図した共用なら、行末に `// eslint-disable-line raven/names` を付ける。
- 攻撃の対象は、`update()` ごとに作り直す空間インデックス `grid` から `nearby()` で探す。冥界大戦の建物は `grid` にだけ入れ、`foes` には入れない(撃破数、経験値、魂を発生させないため)。

## セーブデータの互換性

- 進行状況は1つの `save` オブジェクトとして `localStorage.ravenSurvivors` に保存する。項目を追加するときは、そのモジュールのトップレベルで `save.x ??= 初期値` とし、旧セーブを補完する。
- 戦場、難易度、主人公、形態、装備種別などの番号は保存データに残る。並べ替えや再利用はせず、末尾に追加する。

## 変更時に壊れやすい箇所

- `test.py` は画面の日本語文言、CSS クラス、グローバル関数名に直接依存する。320〜1280px 幅の複数サイズで、メニューが横にはみ出さないことも検査する。
- `benchmark.py` は `game.html` 末尾付近の `    title();\n    let last` を文字列の完全一致で探し、そこから後ろを測定コードに差し替える。この2行は空白も含めて変えない。

## テストを書くとき

- 画面操作は、利用者と同じタップやキー入力で起こし、その直後の状態を検査する。画面から呼ばれる関数をテストが直接呼ぶと、ボタンの配線ミスを見逃す。
- 設定や表示の切り替えは、保存された値だけでなく、描画や音が実際に変わることを検査する。
- 勝敗や数値を検査する戦闘は `Math.random` を固定する。

## ドキュメント

- `README.md` はプレイヤー向けの遊び方。開発の話は書かない。
- `GAME_NOTES.md` は仕様、バランス数値、更新記録(「第N弾」ごと)、開発手順。機能の仕様や数値を調べるとき、変えるときはここを参照、更新する。
