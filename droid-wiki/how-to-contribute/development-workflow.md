# 開発ワークフロー

標準手順は [docs/development/workflow.md](../../docs/development/workflow.md) に集約しています。このページは2026-12-14時点の補足です。ブランチ・コミット・PR・検証の詳細は正本を参照してください。

## ブランチ命名パターン

| プレフィックス  | 用途                              | 例                                                       |
| --------------- | --------------------------------- | -------------------------------------------------------- |
| `feat/`         | 新機能追加                        | `feat/akk-100-workspace-editor`                          |
| `fix/`          | バグ修正                          | `fix/akk-140-preset-launch-filter`                       |
| `spike/`        | 技術検証・プロトタイプ            | `spike/investigate-electron-builder`                     |
| `docs/`         | ドキュメント更新                  | `docs/sync-development-workflow`                         |
| `dependabot/`   | Dependabot による自動更新         | `dependabot/npm_and_yarn/playwright/test-1.66.0`          |

## ワークフロー手順

```
1. ブランチ作成   → 変更内容に合うプレフィックスで作成
2. コーディング   → 型チェック・リント・フォーマットを意識
3. 検証           → mise run ci と変更に応じた E2E 全体・手動確認
4. PR 作成        → GitHub で Pull Request を作成
5. レビュー       → コードレビュー + CI チェック通過
6. マージ         → Squash merge で main に統合
```

## Vite+ Git フック

`.vite-hooks/` のスクリプトが Git 操作時に実行されます。

### pre-commit

| コマンド         | 内容                                 |
| ---------------- | ------------------------------------ |
| `mise run check` | Oxlint、Oxfmt、型チェック            |

### pre-push

| コマンド            | 内容                  |
| ------------------- | --------------------- |
| `mise run test`     | 単体テスト            |
| `mise run test-e2e` | Electron E2E 全件     |

`mise run ci` の `e2e` は dev-mode テストのみです。pre-push が実行する `test-e2e` は Electron E2E 全体なので、両者を同じ検証範囲として扱わないでください。`npm ci` / `npm install` の prepare（`vp config --no-agent`）でセットアップし、`npx vp hooks status` で有効状態を確認します。既存の `core.hooksPath` は自動で上書きしません。GUI Git クライアントでも mise に PATH が通るようにします。

## CI パイプライン

GitHub Actions（`.github/workflows/ci.yml`）で以下のステップが実行されます。

| ステップ             | 内容                       |
| -------------------- | -------------------------- |
| 依存関係インストール | `npm ci`                   |
| リント               | Oxlint（`vp check`）       |
| 型チェック           | `vp check` と `tsc`        |
| フォーマット         | Oxfmt（`vp check`）        |
| 単体テスト           | Vitest 実行                |
| カバレッジ           | v8 カバレッジレポート      |
| ビルド               | `npm run type-check && vp build` |

macOS ビルドは `mise run build-ci`（事前に clean、パッケージングなし）です。E2E と Linux/Windows ビルドは現在無効です。

SonarCloud は撤去済み、Snyk は開発依存に残るものの現行手順には含めません。Droid Tag の `@droid` は必要時のみ使用します。Droid Auto Review と QA は YAML が残っていますが GitHub 上では無効です。設定と運用状態の違いは [ツール](tooling.md) を参照してください。

## Linear 連携

チケット管理は [Linear](https://linear.app) を使用します。

| フェーズ     | Linear ステータス | タイミング     |
| ------------ | ----------------- | -------------- |
| 作業開始     | **In Progress**   | ブランチ作成時 |
| レビュー依頼 | **In Review**     | PR 作成時      |
| 完了         | **Done**          | マージ完了時   |

### タスク作成 SOP

[Linear タスク作成 SOP](../../docs/management/linear_task_sop.md) に従い、設計ドキュメントからタスクを分解して Linear に登録します。
