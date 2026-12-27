# 設定

2026-12-14に設定と実装を確認。セットアップ手順は [開発ワークフロー](../../docs/development/workflow.md) を参照してください。

## 環境変数

| 環境変数                          | 対象プロセス | デフォルト                | 説明                                                |
| --------------------------------- | ------------ | ------------------------- | --------------------------------------------------- |
| `SENTRY_DSN`                      | メイン       | -                         | Sentry DSN（メインプロセス用エラー追跡）            |
| `VITE_SENTRY_DSN`                 | レンダラー   | -                         | Sentry DSN（レンダラープロセス用）                  |
| `VITE_APP_VERSION`                | レンダラー   | 未設定                    | Sentry リリース識別。package.json からの自動設定はない |
| `VITE_USE_MOCK_DATA`              | レンダラー   | `false`                   | `true` でモックデータ使用（UI 開発用）              |
| `VITE_PERF`                       | レンダラー   | `false`                   | `true` でレンダラーパフォーマンス計測有効           |
| `AGIRITY_PERF`                    | メイン       | `false`                   | `true` でメインプロセスパフォーマンス計測有効       |
| `AGIRITY_CONFIG_DIR`              | メイン       | `~/.agirity/`             | 設定ディレクトリのパスオーバーライド                |
| `AGIRITY_ALLOW_EXTERNAL_FAVICONS` | メイン       | `false`                   | `true` で外部ファビコンプロバイダー（Google）を許可 |

## 設定ファイル

| パス                         | 内容                              |
| ---------------------------- | --------------------------------- |
| `~/.agirity/workspaces.yaml` | ワークスペースデータ（YAML 形式） |
| electron-log の既定ログディレクトリ内の `main.log` | メインプロセスログ。`AGIRITY_CONFIG_DIR` とは独立 |

メインの `SENTRY_DSN` 等は `src/main/index.ts` の `dotenv/config` で読み込みます。レンダラーの `VITE_*` はビルド時に取り込まれます。`VITE_USE_MOCK_DATA=true` はワークスペースの読込・保存等をモック化するだけで、アプリ起動の IPC まで無効にはしません。

## ビルド設定ファイル

| ファイル                             | 役割                                          |
| ------------------------------------ | --------------------------------------------- |
| `vite.config.ts`                     | Vite+（ビルド、Vitest、Oxlint、Oxfmt）の設定 |
| `tsconfig.json`                      | TypeScript project references                 |
| `tsconfig.app.json`                  | TypeScript 設定（レンダラー・共有・テスト）   |
| `tsconfig.node.json`                 | TypeScript 設定（メインプロセス・Node.js 用） |
| `postcss.config.js`                  | PostCSS 設定（Tailwind CSS 用）               |
| `.vite-hooks/pre-commit`             | コミット時の `mise run check`                 |
| `.vite-hooks/pre-push`               | プッシュ時の `mise run test` と `mise run test-e2e` |
| `mise.toml`                         | Node.js 26、開発・チェック・テスト・ビルドのタスク |
| `.github/workflows/ci.yml`           | CI パイプライン                               |
| `.github/workflows/release.yml`      | タグ自動処理は無効。手動 dispatch は例外       |
| `.github/workflows/droid-review.yml` | Auto Review の定義。GitHub 上で無効           |
| `.github/workflows/droid.yml`        | Droid Tag。必要時のみ `@droid` で起動          |
| `.github/workflows/qa.yml`           | QA の定義。GitHub 上で無効                    |
| `.github/workflows/factory-docs-refresh.yml` | 文書同期の自動化定義                   |
| `.github/dependabot.yml`             | npm / GitHub Actions の version updates      |

TypeScript は ES2025 を対象とし、`tsconfig.app.json` で strict と `@/*` → `src/*` を定義、`tsconfig.node.json` が継承します。`npm run type-check` は両設定を明示して `tsc --noEmit` を実行します。

Oxfmt の `ignorePatterns` は Markdown / YAML を除外しています。GitHub 側のセキュリティ設定・ワークフロー有効状態はファイルだけでは判断できません。[ツール](../how-to-contribute/tooling.md) に運用記録との区別を記載しています。
