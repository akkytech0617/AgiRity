# AKK-180: Vite+ feasibility spike

## 結論

**選択: keep Biome migrate build+test（段階移行を推奨、実装は別 PR）。**

Vite+ 1.10.0 で unit test と Electron の renderer / main ESM / preload CJS の
ビルドは実行できた。ただし、全面統合を今すぐ承認する根拠にはならない。
自動移行は Biome の設定を引き継がず、型チェックの alias エラーと formatter 差分を生む。
設定調整後の `vp check` は成功したが、ルールの意味まで同一と証明したわけではない。
安全側に既存の明示的 `tsc` を残すと静的チェックは今回の測定では遅くなった。

最初の移行では Biome、TypeScript の明示的な 2 project チェック、Lefthook、
mise を維持し、Vite/Vitest の入口のみ Vite+ にする。Mac E2E と Node 26 の検証後に
[後続 Linear issue 草案](vite_plus_followup.md)の条件で進める。
本 spike の成果物はドキュメントのみであり、依存・コード・CI・hooks の移行は含まない。

## 2026-12-09 の「移行する」との違い

過去コメントの「移行する」に対し、今回は **build/test の段階移行に限定し、Biome は残す**。
実測で test/build の実現性は確認できた一方、Biome 撤去には次の根拠が不足している。

- 91 有効ルールの対応候補は列挙したが、意味・対象範囲の同値性は未証明。
  cognitive complexity の近似や `useWhile` の欠落もある。
- 明示的な両 project の `tsc` を残す安全側経路では check の median が
  1.769 秒から 2.373 秒になり、速度を理由に全面移行する根拠は得られなかった。
- hooks の shell 順序・失敗伝播は stub で確認しただけで、dispatcher 自体は未検証。
- Node 26、Mac、packaging と full CI の確認が残る。

過去の数値を否定するのではなく、今回の base・環境で観測した範囲と、
production migration の承認に必要な範囲を分けた判断である。

## 実験条件と前提

- 実施日: 2026-12-11 UTC。
- 最初に `git -C /tmp/akk-180-repo fetch origin` を実行。
- base: `a469bf3127787bf1349d8d1c60ab3c8693f9523f` (`origin/main`)。
- 提出用: `/tmp/akk-180-worktree`、branch `chore/akk-180-vite-plus-spike`。
- 比較用: `/tmp/akk-180-candidate`、同一 SHA の detached worktree。
- hook 実験専用: `/tmp/akk-180-hooks`（独立した `git init`、commit なし）。
- Linux、4 CPU / 約 6.6 GB、実行 Node **24.24.0** / npm **11.21.3**。
  `mise.toml` の要求は **Node 26**。今回はランタイム更新を行っていないため正式環境とは異なる。
  Vite+ の公開 engines は `^22.18.0 || ^24.11.0 || >=26.0.0`。
- `AGENTS.md`、`agent_workflow.md`、CI/CD ガイド、テスト戦略、実際の設定を参照。
  委任された worker として実施。要求された `droid-tool-master` skill と TodoWrite は
  利用可能ツールになく未実行。Linear connector もなく更新・issue 作成はしていない。
- AKK-171..179 の個別完了状態は Linear で確認できない。履歴では
  `f29717a` TypeScript、`5b14731` Vitest、`0a26c7e` Electron 更新、
  `bbe1394` Vite 8 設定移行、`189c681` framer-motion v15 を確認。
  個別 issue と commit の対応を推測せず、今回の base と lockfile を実験の前提とした。

### 実際の解決済みバージョン

| 項目                                | baseline        | candidate                    |
| ----------------------------------- | --------------- | ---------------------------- |
| Vite+                               | なし            | 1.10.0                       |
| Vite                                | 8.4.1           | core 8.4.2000 に同梱の 8.4.2 |
| Vitest / coverage-v8                | 5.1.2 / 5.1.2   | 5.1.2 / 5.1.2                |
| TypeScript (`tsc`)                  | 7.0.2           | 7.0.2                        |
| Biome                               | 2.6.8           | 2.6.8（比較用に残存）        |
| Electron / Playwright               | 45.6.1 / 1.65.2 | 同左                         |
| plugin-react / vite-plugin-electron | 6.3.1 / 1.2.0   | 同左                         |
| Oxlint / Oxfmt                      | なし            | 1.97.0 / 0.82.0              |
| native type engine (`tsrs`)         | なし            | 7.1.0-rc.1                   |

`package.json` の範囲指定と実際のインストール済み値は区別した。
例: `vite ^8.3.8`、`vitest ^5.1.1`、`electron ^45.4.1`。
手動で制約を緩和・downgrade していない。移行 CLI 自体は `vite` を
`npm:@voidzero-dev/vite-plus-core@8.4.2000` にし、Vitest/coverage を 5.1.2 に固定した。
候補には Vite/Vitest の overrides も生成されるため後続 PR で差分確認が必要。

## コマンドと観測結果

生ログは **`/tmp/akk-180-evidence`** に保存し、commit 対象にしない。
一時ディレクトリは永続アーティファクトではないので、レビュー時は下記の要約を参照し、
必要なら同じ base から再実行する。認証情報の出力や scanner の実行はしていない。

| コマンド / 条件                                                                                                                             | 実測結果                                            | ログ                                                                              |
| ------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- | --------------------------------------------------------------------------------- |
| `npm ci --ignore-scripts --no-audit --no-fund --fetch-retries=0 --fetch-timeout=15000`                                                      | exit 0、524 packages、約 23 秒                      | `npm-ci.log`                                                                      |
| `npm run type-check && npm run check`                                                                                                       | exit 0、Biome 168 files                             | `baseline-check.log`（Biome 出力のみ、型チェック出力は実行記録および timing log） |
| `npm test`                                                                                                                                  | exit 0、18 files / 151 tests                        | `baseline-test.log`                                                               |
| `./node_modules/.bin/tsc && ./node_modules/.bin/vite build`                                                                                 | exit 0、3 出力                                      | `baseline-build.log`                                                              |
| `mise run ci`                                                                                                                               | **exit 127: mise: command not found**               | `required-ci.log`                                                                 |
| `npm exec --yes --package=vite-plus@1.10.0 -- vp migrate --help`                                                                            | オプションを実 CLI で確認                           | `migrate-help.log`                                                                |
| `npm_config_ignore_scripts=true npm exec --yes --package=vite-plus@1.10.0 -- vp migrate --no-hooks --no-agent --no-editor --no-interactive` | candidate のみ、exit 0                              | `migrate.log`                                                                     |
| `vp test run`                                                                                                                               | exit 0、18 files / 151 tests                        | `vp-test.log`                                                                     |
| `vp build`                                                                                                                                  | exit 0、renderer/main/preload                       | `vp-build.log`                                                                    |
| 移行直後の `vp check`                                                                                                                       | exit 1、83 files に format 不一致                   | `vp-check-initial.log`                                                            |
| `vp check --no-fmt`                                                                                                                         | exit 1、TS2307 が 5 件、warnings 36 件              | `vp-check-no-fmt.log`                                                             |
| solution tsconfig 後の `vp check --no-fmt`                                                                                                  | exit 0、type errors 0 / warnings 36                 | `vp-check-solution.log`                                                           |
| format・明示的 lint parity 設定後の `vp check`                                                                                              | exit 0、format 89 files / lint 52 files、warnings 0 | `check-parity.log`                                                                |
| 修正した `npm run type-check`                                                                                                               | exit 0、app と node 両 project                      | `type-check-solution.log`                                                         |

`vp` の直接実行は candidate の `./node_modules/.bin/vp`。
install の `--ignore-scripts` は shared hooks を触る `prepare: lefthook install` と
不要な lifecycle を避ける隔離措置で、通常の `npm ci` 成功を意味しない。
インストール後の実テスト・ビルドで必要な native tool の動作は確認した。
自動 migration は 20 files の import と config を書き換えたが、Biome は削除せず、
`check` script と `prepare` も Biome/Lefthook のままだった。
`vp check` は built-in であり `npm run check` の代替名ではない。

### ビルドの意味

`vite-plugin-electron/simple` が 3 出力を生成する構成を維持した。
main は `format: 'es'`、preload は `format: 'cjs'` と `preload.js` を維持。
出力は `dist/index.html` / `dist/assets/*`、
`dist-electron/main/index.js`、`dist-electron/preload/preload.js`。
renderer の 500 kB 超 chunk warning は両者で発生したが exit 0。
Electron 実起動や installer の互換性をビルド成功から推定していない。
`electron-builder` は実行・計測対象外。baseline の `build-ci` と同じ非 packaging 領域である。

## 型チェックと alias

移行直後は main の `@/shared/lib/*` import で TS2307 が 5 件出た。
Vite の runtime alias と `tsconfig.json` の paths は元から存在していた。
paths を削除して回避するのではなく、以下で native engine の解決が成功した。

1. 従来の `tsconfig.json` の全内容を `tsconfig.app.json` に移動。
2. `tsconfig.node.json` の extends を `./tsconfig.app.json` に変更。
3. root を次に変更。

```json
{
  "files": [],
  "references": [{ "path": "./tsconfig.app.json" }, { "path": "./tsconfig.node.json" }]
}
```

これで root に対する素の `tsc` / `tsc -p tsconfig.json --noEmit` は
従来のチェック範囲を保証しなくなる。build と E2E prebuild に残したままにしない。
candidate では次を明示し、build/prebuild の先頭を `npm run type-check` にした。

```json
{
  "type-check": "tsc --pretty false -p tsconfig.app.json --noEmit && tsc --pretty false -p tsconfig.node.json --noEmit",
  "build": "npm run type-check && vp build && electron-builder",
  "prebuild:e2e": "npm run type-check && vp build"
}
```

TS7 の `tsc 7.0.2` と Vite+ の `tsrs 7.1.0-rc.1` は同一実装・版とは扱わない。
`vp check` 成功だけでは明示的な両 project と tests の全診断が等価とは証明できない。
推奨する build+test のみの移行では、そもそも solution 化は不要で、元の型チェックを維持する。

## Oxfmt / Oxlint parity

### Formatter

`oxfmt --migrate=biome` は対応値を生成したが、overrides は自動移行できないと通知した。
生成設定を `vite.config.ts` の `fmt` に移し、以下を追加して評価した。

```ts
fmt: {
  singleQuote: true, printWidth: 100, useTabs: false, tabWidth: 2,
  jsxSingleQuote: false, quoteProps: 'as-needed', trailingComma: 'es5',
  semi: true, arrowParens: 'always', bracketSameLine: false,
  bracketSpacing: true, singleAttributePerLine: false,
  sortImports: { newlinesBetween: false },
  overrides: [{ files: ['**/*.css'], options: { singleQuote: false } }],
  ignorePatterns: [
    '**/*.md', '**/*.yaml', '**/*.yml', '**/package-lock.json',
    'dist/**', 'dist-electron/**',
  ],
}
```

`vp fmt` 後の `git diff --exit-code -- src` は exit 0。
**今回の src は rewrite なし**だが、tests の `vitest` → `vite-plus/test` 等の import と
config/lockfile 差分は残る。「リポジトリ全体が無変更」ではない。
Markdown/YAML は Biome と整形結果が異なり新たな差分を生むため除外した。
今後それらも対象にするなら別途整形 PR を分離する。
LF、editorconfig、HTML void element、JSON/package sort、import 整列の全入力についての
等価性は未証明。ゼロ source 差分は現在の corpus 上の観測に限定する。

### Linter

実際の `biome.json` の base/overrides から重複名を除き **92 names** を抽出した。
うち `useBlockStatements` は常に off、少なくとも一箇所で有効なのは **91 names**。
末尾の表は全設定名と候補を列挙する。単に「88 個が完全等価」とは判定しない。
対応先の存在は `oxlint --rules --format=json` と実設定で検証したが、
全ルールの positive/negative fixture 同値テストは未実施。

試験設定は `plugins: ['typescript', 'react', 'unicorn', 'oxc']`、
`categories: { correctness: 'off' }` からルールを明示し、
`options: { typeAware: true, typeCheck: true }` を有効化した。
Biome と同じく tests/dist/dist-electron/coverage/node_modules を lint 除外、
TS/TSX の off override、`useExhaustiveDependencies: warn`、
preload の `noExplicitAny: off` を順序通りに引き継いだ。
移行 CLI のデフォルトで出た tests の unbound-method 等 36 warnings は、この対象・ルール整理後に 0。
無関係な新ルールを直すために本体を変更したわけではない。

重要な非同値・要検証点:

- `noExcessiveCognitiveComplexity` → `complexity` は cognitive と cyclomatic の差があり近似のみ。
- `useWhile` は今回の登録 inventory に対応候補なし。
- `noDuplicateParameters` は独立した対応 rule なし。重複引数の ESM fixture は
  parser が exit 1 で拒否したが、全 JS モードでの代替を保証しない。
- `noCommonJs` の試験候補 `typescript/no-require-imports` は require import に限定される。
  `module.exports` 等も含めたい場合は登録済み `import/no-commonjs` の追加評価が必要。
- `noUnusedVariables` / `noUselessConstructor` は存在しない
  `typescript/no-unused-vars` / `typescript/no-useless-constructor` ではなく、
  登録済みの `no-unused-vars` / `no-useless-constructor` を用いた。TS の細部は要 fixture 検証。
- `noArguments`、`useLiteralKeys`、`useAwait` なども候補の対象・options 差を確認すること。
  このため現時点では Biome の撤去を推奨しない。

## 速度比較（今回の実測）

fresh subprocess を各 3 回、逐次実行、CPU affinity を 4 CPU に固定、
`RAYON_NUM_THREADS=4` / `OMP_NUM_THREADS=4`。単位は wall seconds、median。
warm filesystem/npm cache、同一マシンであり一般的な高速化の保証ではない。
全計測 exit 0。native の内部表示時間ではなく npm/CLI 起動を含む。

| 対象                                           | baseline 3 回 → median            | candidate 3 回 → median           |
| ---------------------------------------------- | --------------------------------- | --------------------------------- |
| 静的チェックの安全側経路                       | 1.769 / 1.819 / 1.769 → **1.769** | 2.373 / 2.322 / 2.373 → **2.373** |
| `npm test` の実際の default script             | 7.145 / 7.304 / 7.347 → **7.304** | 8.049 / 7.699 / 7.614 → **7.699** |
| 同じ明示的 2 project 型チェック + 3 出力 build | 4.176 / 4.579 / 4.229 → **4.229** | 4.025 / 4.080 / 4.076 → **4.076** |

- check: baseline `npm run check && npm run type-check`、
  candidate `./node_modules/.bin/vp check && npm run type-check`。
  candidate は native 型チェックも重複するが、現時点で安全に採用できる経路を比較した。
- candidate の native `vp check` 単独は 0.871 / 0.866 / 0.816 → **0.866**。
  診断・対象言語の同値性が未証明のため baseline と同じ保証の高速化とは呼ばない。
- build は両方 `npm run type-check && ./node_modules/.bin/{vite|vp} build`。
  baseline の素の `build-ci` (`tsc && vite build`) より型チェック範囲を揃えた比較。
  本番 default `npm run build` の electron-builder 込み時間は未測定。
- `timings.json` と `timing-*.log` に全 command / return code / samples を記録した。

## Git hooks / Aikido / Playwright

Vite+ 同梱 docs の `guide/commit-hooks.md` と `vp config --help` を参照。
dispatcher は `core.hooksPath` を `.vite-hooks/_` にし、
version 管理する `.vite-hooks/pre-commit` / `pre-push` を呼べる設計。
worktree の local Git config は共有され得るため提出用・candidate では hook setup を実行しない。

独立 repo で process-local config を与え `vp config --hooks --no-agent` を試したが、
環境の既存 `core.hooksPath` を検知して **exit 0 で installation を skip** した。
保護 hook の上書き・回避を試さず終了。元の hooksPath が変わっていないことを確認した。
したがって **dispatcher を経由した実行は未検証**。外部 command の呼び出しは
project-owned shell script を `/bin/sh` で実行し、安全な stub で順序・終了値だけを検証した。

全面移行を別途選んだ場合の試験スクリプト:

```sh
# .vite-hooks/pre-commit
set -eu
vp check
npm run type-check
if command -v aikido-local-scanner >/dev/null 2>&1; then
  aikido-local-scanner pre-commit-scan
else
  printf '%s\n' 'WARNING: aikido-local-scanner missing; scan skipped' >&2
fi
```

```sh
# .vite-hooks/pre-push
set -eu
vp test run
npm run test:e2e
```

stub 結果: 成功時は宣言順。check exit 17 で後続未実行、
tsc exit 19 で scanner 未実行、scanner exit 23 はそのまま伝播。
unit exit 17 で E2E 未実行、E2E exit 29 はそのまま伝播。scanner 不在時は警告して exit 0。
証拠は `hook-stubs.json`。実 scanner の導入・認証・scan/upload はしていない。

**scanner 不在を許す設計は bypass 可能で、必須 security gate ではない。**
必須化するなら不在時 non-zero とし、所有者が installation/CI 方針を決める。
現在の Lefthook は pre-commit が type-check/Biome、pre-push が unit のみ。
現在 Aikido は hook に存在せず、Snyk は任意手動である。
E2E を全 push に追加することも明確な policy 変更であり、今回黙って変更しない。
build+test の段階移行ではこの hook 変更を含めない。

## E2E / CI ゲートと未検証

### 初回 pilot（Xvfb なし）

candidate で次を 1 worker / retry 0 / max-failures 1 に制限して実行した。

```sh
SENTRY_DSN= VITE_SENTRY_DSN= VITE_USE_MOCK_DATA=false RAYON_NUM_THREADS=4 \
  npm run test:e2e -- --workers=1 --retries=0 --max-failures=1 --timeout=10000
```

prebuild は成功。Playwright は 22 tests を検出したが、最初の Electron launch が
`Missing X server or $DISPLAY` で失敗（exit 1、1 failed / 21 did not run）。
この時点では E2E は環境で blocked だった。Electron binary はこの pilot 中にダウンロードされた。
以下の Xvfb 再実行によって DISPLAY 不在の制限は解消したが、全テスト成功には至っていない。

### Xvfb による baseline / candidate 全件比較

同じ base SHA の既存 baseline worktree `/tmp/akk-180-worktree`（本体・依存設定は未変更）と
`/tmp/akk-180-candidate` で、次を順番に実行した。
各 command の上限は 900 秒、max-failures は指定せず、全 22 件を実行した。
test timeout は両者とも元設定の 30000 ms。アプリデータは既存 fixture が各 test ごとに隔離する。

```sh
SENTRY_DSN= VITE_SENTRY_DSN= VITE_USE_MOCK_DATA=false \
  RAYON_NUM_THREADS=4 OMP_NUM_THREADS=4 \
  xvfb-run -a npm run test:e2e -- --workers=1 --retries=0
```

| 対象      | passed | failed | skipped / 未実行 | exit | Playwright 時間 |
| --------- | ------ | ------ | ---------------- | ---- | --------------- |
| baseline  | 8      | 14     | 0 / 0            | 1    | 約 382.1 秒     |
| candidate | 9      | 13     | 0 / 0            | 1    | 約 378.2 秒     |

両者で共通の 13 件が同じ箇所で失敗した:

- New Workspace の `button[title="New Workspace"]` 待ちで **両者とも 8 件**が
  30000 ms timeout。navigation の editor/cancel 1 件と workspace-crud 全 7 件。
- Home の `button:has-text("Home")` 不在による assertion failure が 1 件、
  menu の `button:has(svg.lucide-menu)` 待ち timeout が 4 件。

**これら共通の失敗（New Workspace を含む）は baseline にも存在し、移行が原因ではない。**
ただし既存テストと UI のどちらを直すべきかの根本原因までは本 spike で確定していない。
candidate だけで新たに失敗した test はなかった。
差の 1 件は baseline の `should launch app in development mode` の
`Page.captureScreenshot: Unable to capture screenshot`（candidate では成功）。
各 1 回の観測なので、Vite+ による修正・改善や再現性のある差とは判断しない。

両者で main process へのアクセスと smoke 6 件は成功したが、
New Workspace 作成・保存・復元の成功は確認できていない。
**Mac GUI runner での確認は引き続き必要**。既存の selector failure を修正または独立 issue 化し、
baseline / candidate の New Workspace 作成・保存・再起動後の復元、preload IPC、
navigation を確認することを移行の gate とする。
今回の結果から結論を全面移行へ変える根拠は得られず、build/test 段階移行の推奨を維持する。

ログは `/tmp/akk-180-evidence/e2e-xvfb-baseline.log` と
`/tmp/akk-180-evidence/e2e-xvfb-candidate.log`。
対応する `.xml` と `-summary.json` に全 22 件を記録した。
JUnit の `failure` に加えて `error` も failed として集計し、Playwright の最終表示と照合した。

`mise run ci` は未導入のため exit 127。個別チェック成功を full CI 成功と表現しない。
現在 CI は macOS `build-ci`、E2E feature flag は false。
CI は coverage を実行するが、今回 unit は coverage なしで比較し、coverage reporter は未検証。
release/package、Node 26、Mac/Linux/Windows の runtime 全体も未検証。
後続の production migration では mise を導入した所定環境で **`mise run ci` を成功**させる。
本 spike の docs-only PR は、full CI 未実行と上記 E2E failure を明記して提出する。

## 過去の scratch 情報との区別

入力された 2026-12-09 Grok scratch の数値
（check 1.06 vs 1.03、test 3.12 vs 3.21、build 2.03 vs 2.21 秒）と
「88 direct equivalents」は**過去の申告であり今回の実測ではない**。
今回独立に再確認したのは 1.10.0、151 tests、3 outputs、alias の問題と solution 化、
format 調整後の src 無変更。Linux New Workspace selector timeout は Xvfb 下で
baseline / candidate の両方に再現したが、過去の scratch と根本原因が同じかは未確定であり、
解決したとは扱わない。初回の GUI 不在による起動失敗とは分けて記録した。

## ログ索引 / 再現メモ

`/tmp/akk-180-evidence/`:

- `versions.json` / `baseline-versions.json` / `toolchain.log`: 解決済み版。
- `base-history.log` / `migrate-help.log` / `vp-help.log` / `migrate.log`: 前提と自動移行。
- `fmt-migrate.log` / `vp-fmt-parity.log` / `check-parity.log`: parity 調整の経過。
- `rule-map.json` / `oxlint-rules.json` / `duplicate-parser.log`: 表の入力と parser 検証。
- `candidate.patch` + `tsconfig.app.json`: scratch の比較差分と新規 config。
  大量の lockfile/import 差分を含む参考証拠であり、レビュー済み migration patch として配布しない。
- `hooks-config.log` / `hook-stubs.json` / `e2e-pilot.log` / `required-ci.log`: 制限・失敗も保存。
- `e2e-xvfb-{baseline,candidate}.log` / `.xml` / `-summary.json`: Xvfb での全件比較。

再現順は locked baseline install → baseline gates → 別 worktree で記載の migrate →
fmt migration → 本文の fmt / solution 設定 → 下表を base と TS override の元の scope/severity で適用 →
`vp fmt` → `vp check` / 明示的 `npm run type-check` / test / build。
現在のアプリコードを修正して lint を通したものではない。

## 全 Biome 設定名の対応候補

以下は名前の mapping 候補であり、意味の完全互換性の認定ではない。
`eslint/` prefix は省略。重大度・対象 glob・off overrides は元の `biome.json` を正とする。
「有効」は base または override のどこかで有効という意味で、全ファイルで有効ではない。

| Biome 設定名                     | Oxlint 候補                                      | 状態                      |
| -------------------------------- | ------------------------------------------------ | ------------------------- |
| `noAdjacentSpacesInRegex`        | `no-regex-spaces`                                | 有効・候補の存在確認      |
| `noExcessiveCognitiveComplexity` | `complexity`                                     | 近似: 指標が異なる        |
| `noExtraBooleanCast`             | `no-extra-boolean-cast`                          | 有効・候補の存在確認      |
| `noUselessCatch`                 | `no-useless-catch`                               | 有効・候補の存在確認      |
| `noUselessEscapeInRegex`         | `no-useless-escape`                              | 有効・候補の存在確認      |
| `useWhile`                       | —                                                | 対応なし                  |
| `noConstAssign`                  | `no-const-assign`                                | 有効・候補の存在確認      |
| `noConstantCondition`            | `no-constant-condition`                          | 有効・候補の存在確認      |
| `noEmptyCharacterClassInRegex`   | `no-empty-character-class`                       | 有効・候補の存在確認      |
| `noEmptyPattern`                 | `no-empty-pattern`                               | 有効・候補の存在確認      |
| `noGlobalObjectCalls`            | `no-obj-calls`                                   | 有効・候補の存在確認      |
| `noInvalidBuiltinInstantiation`  | `no-new-native-nonconstructor`                   | 有効・候補の存在確認      |
| `noInvalidConstructorSuper`      | `constructor-super`                              | 有効・候補の存在確認      |
| `noNonoctalDecimalEscape`        | `no-nonoctal-decimal-escape`                     | 有効・候補の存在確認      |
| `noPrecisionLoss`                | `no-loss-of-precision`                           | 有効・候補の存在確認      |
| `noSelfAssign`                   | `no-self-assign`                                 | 有効・候補の存在確認      |
| `noSetterReturn`                 | `no-setter-return`                               | 有効・候補の存在確認      |
| `noSwitchDeclarations`           | `no-case-declarations`                           | 有効・候補の存在確認      |
| `noUndeclaredVariables`          | `no-undef`                                       | 有効・候補の存在確認      |
| `noUnreachable`                  | `no-unreachable`                                 | 有効・候補の存在確認      |
| `noUnreachableSuper`             | `no-this-before-super`                           | 有効・候補の存在確認      |
| `noUnsafeFinally`                | `no-unsafe-finally`                              | 有効・候補の存在確認      |
| `noUnsafeOptionalChaining`       | `no-unsafe-optional-chaining`                    | 有効・候補の存在確認      |
| `noUnusedLabels`                 | `no-unused-labels`                               | 有効・候補の存在確認      |
| `noUnusedPrivateClassMembers`    | `no-unused-private-class-members`                | 有効・候補の存在確認      |
| `noUnusedVariables`              | `no-unused-vars`                                 | 有効・候補の存在確認      |
| `useIsNan`                       | `use-isnan`                                      | 有効・候補の存在確認      |
| `useValidForDirection`           | `for-direction`                                  | 有効・候補の存在確認      |
| `useValidTypeof`                 | `valid-typeof`                                   | 有効・候補の存在確認      |
| `useYield`                       | `require-yield`                                  | 有効・候補の存在確認      |
| `noDangerouslySetInnerHtml`      | `react/no-danger`                                | 有効・候補の存在確認      |
| `noGlobalEval`                   | `no-eval`                                        | 有効・候補の存在確認      |
| `useBlockStatements`             | `curly`                                          | off のみ                  |
| `noAsyncPromiseExecutor`         | `no-async-promise-executor`                      | 有効・候補の存在確認      |
| `noCatchAssign`                  | `no-ex-assign`                                   | 有効・候補の存在確認      |
| `noClassAssign`                  | `no-class-assign`                                | 有効・候補の存在確認      |
| `noCompareNegZero`               | `no-compare-neg-zero`                            | 有効・候補の存在確認      |
| `noConstantBinaryExpressions`    | `no-constant-binary-expression`                  | 有効・候補の存在確認      |
| `noControlCharactersInRegex`     | `no-control-regex`                               | 有効・候補の存在確認      |
| `noDebugger`                     | `no-debugger`                                    | 有効・候補の存在確認      |
| `noDuplicateCase`                | `no-duplicate-case`                              | 有効・候補の存在確認      |
| `noDuplicateClassMembers`        | `no-dupe-class-members`                          | 有効・候補の存在確認      |
| `noDuplicateElseIf`              | `no-dupe-else-if`                                | 有効・候補の存在確認      |
| `noDuplicateObjectKeys`          | `no-dupe-keys`                                   | 有効・候補の存在確認      |
| `noDuplicateParameters`          | —                                                | parser fixture のみ確認   |
| `noEmptyBlockStatements`         | `no-empty`                                       | 有効・候補の存在確認      |
| `noFallthroughSwitchClause`      | `no-fallthrough`                                 | 有効・候補の存在確認      |
| `noFunctionAssign`               | `no-func-assign`                                 | 有効・候補の存在確認      |
| `noGlobalAssign`                 | `no-global-assign`                               | 有効・候補の存在確認      |
| `noImportAssign`                 | `no-import-assign`                               | 有効・候補の存在確認      |
| `noIrregularWhitespace`          | `no-irregular-whitespace`                        | 有効・候補の存在確認      |
| `noMisleadingCharacterClass`     | `no-misleading-character-class`                  | 有効・候補の存在確認      |
| `noPrototypeBuiltins`            | `no-prototype-builtins`                          | 有効・候補の存在確認      |
| `noRedeclare`                    | `no-redeclare`                                   | 有効・候補の存在確認      |
| `noShadowRestrictedNames`        | `no-shadow-restricted-names`                     | 有効・候補の存在確認      |
| `noSparseArray`                  | `no-sparse-arrays`                               | 有効・候補の存在確認      |
| `noUnsafeNegation`               | `no-unsafe-negation`                             | 有効・候補の存在確認      |
| `noUselessRegexBackrefs`         | `no-useless-backreference`                       | 有効・候補の存在確認      |
| `noWith`                         | `no-with`                                        | 有効・候補の存在確認      |
| `useGetterReturn`                | `getter-return`                                  | 有効・候補の存在確認      |
| `noArguments`                    | `prefer-rest-params`                             | 有効・候補の存在確認      |
| `useConst`                       | `prefer-const`                                   | 有効・候補の存在確認      |
| `noVar`                          | `no-var`                                         | 有効・候補の存在確認      |
| `noStaticOnlyClass`              | `typescript/no-extraneous-class`                 | 有効・候補の存在確認      |
| `noUselessConstructor`           | `no-useless-constructor`                         | 有効・候補の存在確認      |
| `noUselessTypeConstraint`        | `typescript/no-unnecessary-type-constraint`      | 有効・候補の存在確認      |
| `noCommonJs`                     | `typescript/no-require-imports`                  | 近似: require import のみ |
| `noNamespace`                    | `typescript/no-namespace`                        | 有効・候補の存在確認      |
| `noNonNullAssertion`             | `typescript/no-non-null-assertion`               | 有効・候補の存在確認      |
| `useArrayLiterals`               | `no-array-constructor`                           | 有効・候補の存在確認      |
| `useAsConstAssertion`            | `typescript/prefer-as-const`                     | 有効・候補の存在確認      |
| `useLiteralEnumMembers`          | `typescript/prefer-literal-enum-member`          | 有効・候補の存在確認      |
| `useUnifiedTypeSignatures`       | `typescript/unified-signatures`                  | 有効・候補の存在確認      |
| `noConfusingVoidType`            | `typescript/no-invalid-void-type`                | 有効・候補の存在確認      |
| `noExplicitAny`                  | `typescript/no-explicit-any`                     | 有効・候補の存在確認      |
| `noExtraNonNullAssertion`        | `typescript/no-extra-non-null-assertion`         | 有効・候補の存在確認      |
| `noMisleadingInstantiator`       | `typescript/no-misused-new`                      | 有効・候補の存在確認      |
| `noNonNullAssertedOptionalChain` | `typescript/no-non-null-asserted-optional-chain` | 有効・候補の存在確認      |
| `noUnsafeDeclarationMerging`     | `typescript/no-unsafe-declaration-merging`       | 有効・候補の存在確認      |
| `useAwait`                       | `require-await`                                  | 有効・候補の存在確認      |
| `useNamespaceKeyword`            | `typescript/prefer-namespace-keyword`            | 有効・候補の存在確認      |
| `useLiteralKeys`                 | `typescript/dot-notation`                        | 有効・候補の存在確認      |
| `useOptionalChain`               | `typescript/prefer-optional-chain`               | 有効・候補の存在確認      |
| `noInferrableTypes`              | `typescript/no-inferrable-types`                 | 有効・候補の存在確認      |
| `useConsistentArrayType`         | `typescript/array-type`                          | 有効・候補の存在確認      |
| `useConsistentTypeDefinitions`   | `typescript/consistent-type-definitions`         | 有効・候補の存在確認      |
| `useForOf`                       | `typescript/prefer-for-of`                       | 有効・候補の存在確認      |
| `useShorthandFunctionType`       | `typescript/prefer-function-type`                | 有効・候補の存在確認      |
| `useAdjacentOverloadSignatures`  | `typescript/adjacent-overload-signatures`        | 有効・候補の存在確認      |
| `useExhaustiveDependencies`      | `react/exhaustive-deps`                          | 有効・候補の存在確認      |
| `useHookAtTopLevel`              | `react/rules-of-hooks`                           | 有効・候補の存在確認      |
| `noConsole`                      | `no-console`                                     | 有効・候補の存在確認      |
