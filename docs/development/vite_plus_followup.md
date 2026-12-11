# Linear issue 草案: Vite+ の build/test を段階導入する

この文書は ready-to-create 草案であり、Linear issue はまだ作成していない。
親: AKK-180。根拠: [Vite+ spike](vite_plus_spike.md)。

## タイトル

Vite+ 1.10.0 の build/test を導入し、Biome・明示的型チェックを維持する

## 目的 / スコープ

Vite と Vitest の入口を Vite+ に統一し、品質ゲートの大規模変更を分離する。
lint/format、Lefthook、mise、scanner policy は今回変更しない。
Oxlint/Oxfmt の全面移行は別判断とする。

## 実装方針

- 最新 main と Node 26 / mise 環境から再検証し、1.10.0 の採用可否と
  core/Vitest/coverage の整合を確認する。無断 downgrade や制約緩和をしない。
- 隔離 worktree の `vp migrate --no-hooks --no-agent --no-editor --no-interactive` を起点に、
  import/config/lockfile の生成差分をレビューする。
- `dev` / `preview` / test / build / E2E prebuild の入口を揃える。
  `vp check` と `npm run check` が別物であることを開発ガイドに明記する。
- Biome の既存 rule/format と `type-check` の app/main/tests の対象を保持する。
  build/test のみなら tsconfig solution 化は不要。
- `electron-builder` は引き続き packaging 専用で、非 packaging build-ci と区別する。

## 受け入れ条件

- [ ] 所定 Node 26 と normal `npm ci`（lifecycle を含む）で再現する。
- [ ] Biome 既存設定が変わらず、意図しない src 整形差分がない。
- [ ] 両 TypeScript project と tests が明示的にチェックされる。
- [ ] Unit 18 files / 151 tests 以上（最新 main の増減は説明）、coverage の HTML/lcov 生成。
- [ ] Renderer / main ESM / preload CJS を生成し、Mac で preload IPC を実起動確認する。
- [ ] Mac GUI で baseline と候補の E2E を比較する。New Workspace 作成・保存・
      再起動後の復元と navigation を確認する。Linux/Xvfb では baseline 8 passed / 14 failed、
      candidate 9 passed / 13 failed で、共通の New Workspace 待ち timeout 8 件を含む
      selector failure 13 件を確認済み。既存失敗を修正または独立 issue 化し、成功扱いしない。
- [ ] Mac で electron-builder の packaging を確認する。
- [ ] `mise run ci` が成功する。spike の「mise 不在」や、Xvfb 全件実行後も残る E2E failure を
      成功扱いしない。Mac の GUI 検証も未完了。
- [ ] `.github/workflows/ci.yml` の check/coverage/build/e2e、
      `release.yml` の validate/build、`factory-docs-refresh.yml` の format/lint、
      関連する QA workflow の呼び出しを点検し、必要箇所のみ整合させる。
- [ ] `mise.toml`、npm scripts、CI の非 packaging / packaging の範囲を文書化する。
- [ ] `cicd_guide.md`、`agent_workflow.md`、`testing_strategy.md`、
      `code_quality_rules.md`、技術スタック・関連 ADR の古い ESLint/Husky/Sonar 記述も、
      実設定に照らして関連箇所を更新する。
- [ ] fresh process / 4 CPU 以下 / 逐次 / 3 repeats の median を再計測する。
- [ ] 後から commit する場合はレビューを先に完了し、両 Co-authored-by trailer を付ける。
      PR の reviewer / assignee は `akkytech0617`。

## 別途承認が必要な事項

全面 lint/format 移行では全 91 有効名の rule fixture を作り、
complexity の意味の差、useWhile の欠落、CommonJS の範囲、TS の unused/constructor、
import sort と対象言語の差を解決する。solution 化時は全 bare `tsc` 呼び出しを見直す。
Markdown/YAML の新規整形は別差分にする。

Vite+ hooks 採用時は既存 hooksPath を保全できる独立 clone で dispatcher を実検証する。
Aikido の導入・認証・upload は承認なしに行わない。
scanner 不在を警告 skip にするか fail-closed にするか、全 push の E2E を必須にするかを
所有者が決める。stub の成功だけで scanner/E2E の実行成功とはしない。
