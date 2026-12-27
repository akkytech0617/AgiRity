# AgiRity CI/CD ガイド

日常の手順は [開発ワークフロー](workflow.md) が入口です。この文書では mise、Git hooks、
GitHub Actions の実行範囲とトラブル対応を扱います。設定の根拠は `mise.toml`、
`package.json`、`.vite-hooks/`、`.github/workflows/` です。

## 1. 3 層の役割

| レイヤー | 入口 | 役割 |
| -------- | ---- | ---- |
| ローカル | `mise run <task>` | 開発・検証コマンドを実行 |
| Git hooks | Vite+ dispatcher → `.vite-hooks/` | コミット・push 時の自動チェック |
| リモート | GitHub Actions | 対象の push / PR をチェック |

Node.js は `mise.toml` の `node = "26"` で管理します。
Actions も `jdx/mise-action` を使い、`actions/setup-node` は使いません。
初回の mise 導入・シェル有効化・`npm ci` は [初回準備](workflow.md#1-初回準備) を参照してください。

## 2. ローカルタスク

```bash
mise tasks ls
mise run default       # タスク一覧
```

| コマンド | 実際の処理 |
| -------- | ---------- |
| `mise run install` | `npm install` |
| `mise run dev` | `npm run dev` → `vp dev` |
| `mise run perf` | `AGIRITY_PERF=true VITE_PERF=true npm run dev` |
| `mise run check` / `mise run vp-check` | `npx vp check`（lint + format + 型チェック） |
| `mise run type-check` | app / node の両 tsconfig に対する `tsc --noEmit` |
| `mise run check-fix` | `npx vp check --fix`（ファイルを書き換える） |
| `mise run test` | `npx vp test run --no-color` |
| `mise run coverage` | `npx vp test run --coverage` |
| `mise run e2e` | `npm run test:e2e:dev --no-color`（dev-mode のみ） |
| `mise run test-e2e` | `prebuild:e2e` 後に Playwright 全体 |
| `mise run build-ci` | clean → 型チェック → `vp build`。electron-builder は呼ばない |
| `mise run build` | clean → 型チェック → `vp build` → electron-builder |
| `mise run package` | build → `npm run package`（electron-builder を再度呼ぶ） |
| `mise run clean` | `dist` / `dist-electron` / `release` を削除 |
| `mise run ci` | check → test → e2e → build。`depends_post` に clean |

`npm test`、`npm run check`、`npm run test:e2e` は対応する mise タスクへの入口です。
一方、`npm run build` は直接ビルドを行い、mise の依存タスクである clean は実行しません。
ウォッチ用の mise タスクはなく、`npm run test:watch` を使います。

### E2E の選択範囲

```bash
mise run e2e           # tests/e2e/dev-mode-test.spec.ts のみ
mise run test-e2e      # tests/e2e/playwright.config.ts で tests/e2e/ 配下の全体
```

両方とも `npm run prebuild:e2e` で `VITE_USE_MOCK_DATA=false` を指定して型チェック・ビルドします。
共通 fixture はビルド済みの `dist-electron/main/index.js` を起動し、
`AGIRITY_CONFIG_DIR` を一時ディレクトリに向けます。
ローカルの Playwright は 1 worker、並列実行なし、retry 2 回です。
「E2E 全体」は配布パッケージの検証完了を意味しません。

`mise run ci` は dev-mode のみ、pre-push は E2E 全体（`mise run test-e2e`）を実行します。
Electron の GUI が必要なため、ローカルは macOS の GUI セッションを前提に検証してください。
`ci` はビルド成果物を消すため、成果物の保存や他のビルド処理と同時に実行しないでください。

## 3. Vite+ Git hooks

`npm ci` / `npm install` の `prepare`（`vp config --no-agent`）が dispatcher をセットアップします。
プロジェクト所有の処理は以下のとおりです。

`.vite-hooks/pre-commit` の末尾:

```sh
mise run check
```

`.vite-hooks/pre-push` の末尾:

```sh
mise run test
mise run test-e2e
```

両方とも `set -eu` で失敗時に止まり、実行前に `mise` の PATH を確認します。
コマンドの定義は `mise.toml` に置き、hook 側で二重管理しません。
生成物 `.vite-hooks/_` は ignore 対象です。

```bash
npx vp hooks status
git config --get core.hooksPath
```

別の `core.hooksPath` が既に設定されている場合、通常の `vp config` も `npx vp hooks enable` も
その設定を上書きせずスキップします。`vp hooks status` で Preference が enabled、dispatcher が installed と
表示されても、実際に動く証拠にはなりません。`core.hooksPath` が `.vite-hooks/_` を指しているか、
別の場所を指す場合は既存の hooks 管理ツールが `.vite-hooks/` の処理へ委譲しているかを確認します。
既存の `core.hooksPath` や管理ツールの設定は、影響範囲と移行方法を確認しないまま変更しないでください。
GUI Git クライアントではシェルと PATH が違う場合があります。
`mise` の導入先（例: `/opt/homebrew/bin`、`~/.local/bin`）をアプリが継承する PATH で確認してください。
GitHub CI の E2E はスモークテストに限られるため、pre-push で全体の結果を確認してください。

## 4. GitHub CI

### トリガーとジョブ

`.github/workflows/ci.yml` の対象:

| イベント | 対象 | ビルド OS |
| -------- | ---- | --------- |
| pull_request | 全 PR の opened / synchronize / reopened / labeled | Ubuntu。イベント時点で `macos` ラベルがあれば macOS も追加 |
| push | `main` | Ubuntu、macOS |
| push | `develop`、`feat/**`、`fix/**` | Ubuntu |
| workflow_dispatch | 手動で選んだ ref | Ubuntu、macOS |

`feature/**` と `feat/**` は異なります。`docs/**` なども push だけでは CI の対象外です。
同じイベント種別・ref の新しい実行が古い実行をキャンセルします。`main` の push と手動実行は並行できます。

| ジョブ | `npm ci` 後の実行順 | 条件 |
| ------ | --------------------- | ---- |
| Build (ubuntu) | `mise run check` → `mise run coverage` → coverage 保存 → `mise run build-ci` → 成果物の検査・保存 → Electron スモークテスト | 常時 |
| Build (macos) | `mise run build-ci` → 成果物の検査・保存 → Electron スモークテスト | 上表の macOS 対象時 |

各 OS で `npm ci` は 1 回です。Actions のジョブを開くと失敗したステップ名を確認できます。
Ubuntu の静的検査が失敗すると同じジョブの Unit 以降、Unit が失敗するとビルド以降をスキップします。
両 OS が対象のときは並列で実行します（`fail-fast: false`）。Ubuntu の検査が失敗しても macOS の実行分数は発生します。
各ジョブの上限は 40 分、インストールと静的検査は各 10 分、Unit とビルドは各 15 分、スモークテストは 5 分です。

`VITE_USE_MOCK_DATA=false` はビルドとスモークテストのステップに指定します。ビルドでは `npm run type-check` と `vp build` を実行します。
アップロード前に main（`dist-electron/main/index.js`）、preload（`dist-electron/preload/preload.js`）、
renderer（`dist/index.html` と `dist/assets/*.js`）が存在し、空でないことを確認します。
CI のビルドに electron-builder によるパッケージングは含みません。

### Electron スモークテスト

各ビルドジョブは同じ依存関係とビルド出力を使って、次のコマンドを 1 回実行します。
Ubuntu では先頭に `xvfb-run -a` を付け、macOS では直接実行します。

```bash
node_modules/.bin/playwright test --config=tests/e2e/playwright.config.ts \
  tests/e2e/smoke/app-launch.spec.ts --retries=0 --trace=retain-on-failure
```

起動時のタイトルと初期画面、再読み込み後のワークスペース作成画面の開閉、renderer の console / page エラーを検査します。
初回の失敗でその OS のビルドジョブが失敗します。Actions の **Artifacts** から対象 OS の結果を取得し、
`html/index.html`、`junit.xml`、`ss/…/trace.zip` を確認します。ウィンドウ表示前の起動失敗でも
`node_modules/.bin/playwright show-trace <trace.zip のパス>` で `electron.launch` のエラーを調べられます。

macOS で最後のウィンドウを閉じてからの再表示は手動確認の範囲です。
最後のウィンドウを閉じてもプロセスが残り、Dock のアイコンから再度アクティブにすると
`activate` でウィンドウが再作成され、操作できることを確認してください。

### macOS の確認手順

1. Mac 固有の変更がある PR では、右側の **Labels** から `macos` を付けます。変更パスや依存差分による自動判定はありません。
2. PR の **Checks** で最新の実行に `Build (ubuntu)` と `Build (macos)` が表示され、両方成功することを確認します。
   必須チェックの設定がないため、macOS の完了前や失敗時にもマージできます。ラベルを付け忘れると、最初の macOS 検証は通常 `main` へのマージ後です。
3. 手動実行は **Actions → CI → Run workflow** で対象ブランチを選び、**Run workflow** を押します。
   手動起動にはデフォルトブランチに `workflow_dispatch` の定義が必要です。

他のラベルを追加しても CI は再実行されます。`macos` を外す操作では再実行もキャンセルもされず、次回の PR 更新から反映されます。
Actions の `GITHUB_TOKEN` でラベルを付けても `labeled` による実行は始まりません。必要に応じて手動実行してください。

移行時は通常 PR、ラベルの後付け、ラベル付き PR の更新、`main` への push、手動実行を上表と照合し、両 OS の成果物で上記の出力を確認します。
通常 PR の 20 実行または 2 週間を目安に、CI 所要時間の中央値・p90、再実行率、macOS の利用分数、`main` で初めて検出した不具合を記録します。

### Ubuntu ジョブの統合判断（AKK-207）

通常の Ubuntu 検査を 1 ジョブに統合しました。依存インストールを 3 回から 1 回に減らし、コマンド合計の中央値が cold で 19.865 秒、warm で 18.224 秒短縮しました。

[計測 run](https://github.com/akkytech0617/AgiRity/actions/runs/52122172464) は [480f1ac](https://github.com/akkytech0617/AgiRity/commit/480f1ac5dcebc1ccc74746d22f32b976e61ca769) を全 24 ジョブで使用しました。
`ubuntu-latest` で各構成・キャッシュ条件を 3 回計測しました。各欄は **分割 / 統合** の秒数です。p90 は nearest-rank 法で、3 件中の最大値です。

| npm | 試行 1 | 試行 2 | 試行 3 | 中央値 | p90 |
| --- | ------ | ------ | ------ | ------ | --- |
| cold | 47.321 / 30.622 | 50.487 / 34.813 | 55.499 / 25.269 | 50.487 / 30.622 | 55.499 / 34.813 |
| warm | 52.923 / 23.495 | 42.423 / 30.702 | 40.867 / 24.199 | 42.423 / 24.199 | 52.923 / 30.702 |

各ジョブのログの `BENCHMARK` 行には、コマンド起動直前から終了までを単調時計で測り、秒単位で小数第 3 位に丸めた値があります。
同一条件・試行番号の独立したランナーを対応付け、以下の合計を比較しました。

- 分割は `split-check`（npm ci + check）、`split-unit`（npm ci + coverage）、`split-build`（npm ci + build-ci + Xvfb smoke）の 3 ジョブの和です。
- 統合は `single`（npm ci + check + coverage + build-ci + Xvfb smoke）の 1 ジョブです。

キュー、checkout、mise 準備、キャッシュ準備、成果物の検査・転送は集計外です。smoke は Electron の初回取得を含みます。
cold は各ジョブで空の npm キャッシュから開始し、warm は同じロックファイルで別ディレクトリに事前インストールしてダウンロードキャッシュを用意しました。
本番の分割構成では最初のジョブが保存したキャッシュを後続ランナーで復元できるため、全ジョブ cold はキャッシュミスが続く場合の比較です。

**失敗時の再実行** では、成功したコマンドの計測値を使って再実行 1 回で成功する場合を見積もりました。
分割時に Unit から最後まで実行する中央値は cold 43.084 秒、warm 36.860 秒、ビルドからの場合は 22.080 秒、23.214 秒です。
統合後は失敗箇所にかかわらず対象 OS の先頭から再実行します。Ubuntu のビルド失敗後に再実行する場合、中央値の差は cold で 8.542 秒、warm で 0.985 秒の増加です。
ランナー差を考慮し、統合時に繰り返す静的検査と Unit だけを合計しても中央値は 8.273 秒、8.485 秒で、通常時の短縮分を下回りました。
少数サンプルでの判断のため、運用時には上記の所要時間と再実行率を確認します。

### キャッシュと成果物

npm キャッシュの設定例:

```yaml
- name: Setup Runtime
  uses: jdx/mise-action@138657d3802327733c2c415677eb495ff96a46ca # v5.6.0

- name: Cache npm
  uses: actions/cache@55cc8345863c7cc4c66a329aec7e433d2d1c52a9 # v6.1.0
  with:
    path: ~/.npm
    key: ${{ runner.os }}-npm-${{ hashFiles('package-lock.json') }}
    restore-keys: |
      ${{ runner.os }}-npm-
```

`node_modules` ではなくダウンロードキャッシュを保存し、依存関係は各ジョブの `npm ci` で復元します。
Actions はフル SHA pinning と対応バージョンのコメントを維持します。

| Artifact | 内容 | 保持期間 |
| -------- | ---- | -------- |
| coverage-report | `coverage/` | 7 日 |
| build-ubuntu / build-macos | 各 OS の `dist/`、`dist-electron/` | 7 日 |
| smoke-results-ubuntu / smoke-results-macos | スモーク失敗時の `tests/results/e2e/`（HTML、JUnit、trace など） | 7 日 |

macOS の Artifact は macOS が対象の実行でのみ生成されます。

## 5. CI 以外のワークフローとセキュリティ

| ワークフロー | 設定・運用 |
| ------------ | ---------- |
| Release | タグ push と手動 dispatch。タグ自動処理は無効だが手動 dispatch は例外 |
| Droid Tag | 必要なときだけ Issue / PR のコメント等で `@droid` を指定 |
| Droid Auto Review | YAML は残存。GitHub 上で無効 |
| QA | YAML は残存。GitHub 上で無効 |
| Docs Refresh | `main` への push / 手動 dispatch。Factory 自身の更新はジョブ開始前に除外 |

AI 運用と GitHub セキュリティ設定の根拠は
[AKK-160](https://linear.app/akkytech0617/issue/AKK-160) /
[AKK-169](https://linear.app/akkytech0617/issue/AKK-169) です。
2026-12-12 の運用記録では Secret scanning / Push protection、CodeQL default setup、
Dependabot alerts / security updates が有効です。各実行の状況・成功は未確定であり、
YAML の存在や設定済みという記録だけから実行成功を判断しません。
CodeQL default setup は GitHub 側の設定です。

SonarCloud は撤去済み、Aikido は不採用です。
セキュリティ用の mise タスクも未定義です。

### Dependabot

`.github/dependabot.yml` は npm（ルートの package.json / package-lock.json）と GitHub Actions の
version updates を設定します。毎週月曜に確認し、同時に開いておける version update PR は各エコシステムで最大 5 件、コミット接頭辞は npm が `chore`、Actions が `ci` です。
npm の production / development 依存関係を対象とし、グループ化や更新種別のフィルターはありません。
patch / minor / major が対象となり得ますが、すべての推移的依存関係に個別 PR が出る保証はありません。
GitHub の alerts / security updates とは別の設定で、実行状況は対象 PR 等で確認します。

### Docs Refresh

自動実行は `main` への push ごとに 1 回です。作業ブランチや Dependabot ブランチの push では起動しません。
`factory-droid[bot]` の push と、人が Factory の文書 PR を標準形式でマージした場合は、
`jobs.run.if` で checkout・依存導入・Factory 認証の前にジョブをスキップします。

push の最終コミットのメッセージが `Merge pull request #` で始まり、
` from <リポジトリ所有者>/droid/docs-` を含む場合に文書 PR のマージと判定します。
Squash・rebase・メッセージ編集でこの形式が失われると実行されます。
同じ形式を使う別の PR や、対象のマージを最後に含む複数コミットの push はまとめてスキップされる場合があります。

手動実行はこの除外条件を通さず、選択した ref の先端コミットと第 1 親の差分を調べます。
必要な更新が止まった場合は Actions の Docs Refresh → Run workflow で `main` を選び、
対象の差分が反映されたか確認します。取りこぼしが続く場合は PR で起動条件を戻します。

このワークフローは [Factory Automations から導入](https://github.com/akkytech0617/AgiRity/pull/50) されました。
[Factory の GitHub 連携](https://docs.factory.com/automations/custom) はリポジトリ内の YAML を読み、変更を PR で提案します。
再生成時は `factory-automation` の ID、`push.branches`、`jobs.run.if`、手動実行の指示を差分で確認してください。

変更で不正確・不完全になった文書を最小限更新し、更新不要なら終了します。
既存の bot 文書 PR があればそのブランチを再利用し、なければ droid/docs-<short-sha> から PR を作ります。
コード・テスト・CI 設定の編集、マージ、force-push は行いません。

GitHub への書き込みには、この実行の OIDC トークンと交換したリポジトリ限定の Factory GitHub App トークンを使います。
取得できなければ警告を出してトークンなしで続行するため、GitHub への書き込みはできません。
`FACTORY_API_KEY` は Factory 実行用です。Release の公開や権限の詳細は
[リリースガイド](git_release_guide.md) を参照してください。実トークンを文書・ログに記載しません。

## 6. トラブルシューティング

| 症状 | 確認・対応 |
| ---- | --------- |
| `mise` が見つからない | mise 導入・シェル有効化を確認。GUI Git なら継承 PATH も確認 |
| hooks が動かない | `npx vp hooks status` に加え `git config --get core.hooksPath` と既存管理ツールの委譲先を確認。既存設定はむやみに変更しない |
| check が失敗 | `mise run check`、必要なら `mise run type-check` で切り分ける |
| 自動修正で別ファイルも変わった | `git diff` で変更範囲を確認し、無関係な変更はコミットしない |
| E2E が失敗 | GUI 環境、ビルド失敗、対象 spec を確認。同じ `mise run e2e` / `test-e2e` で再現 |
| E2E の失敗資料が必要 | `tests/results/e2e/` の HTML / JUnit と trace（CI は初回失敗時、ローカルは初回 retry 時）を確認 |
| CI が動かない | 対象イベント・ブランチ、GitHub 側の無効化、Checks を確認 |
| CI build だけ失敗 | パッケージング付き build とは分けて `mise run build-ci` で再現 |
| Release が進まない | タグ自動処理は無効。手動公開を試す前にリリースガイドを確認 |

ログやテスト成果物を共有するときは、パス・URL・ユーザー設定・DSN・トークンを伏せます。
「CI があるから hook を飛ばしてよい」「スキップされたから成功」とは判断しません。

## 関連ドキュメント

- [開発ワークフロー](workflow.md)
- [コード品質ルール](code_quality_rules.md)
- [Git・リリース管理ガイド](git_release_guide.md)
- [テスト戦略](../implementation/testing_strategy.md)

---

最終確認: 2026-12-14
