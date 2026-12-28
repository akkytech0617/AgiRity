# はじめ方

開発手順の正本は [開発ワークフロー](../../docs/development/workflow.md) です。このページは2026-12-14時点の入口をまとめています。

## 前提条件

- **mise**（シェルで有効化し、Git フックからも PATH が通ること）
- **Node.js** 26（`mise.toml` で指定）
- **npm**（Node.jsに同梱）
- **macOS**（主要プラットフォーム。Linux/Windows対応を予定）

## インストールと実行

```bash
git clone https://github.com/akkytech0617/AgiRity.git
cd AgiRity
mise install
npm ci
npx vp hooks status
mise run dev
```

開発サーバーはViteを起動し、レンダラーのホットリロードとメインプロセスの変更時再コンパイルを行います。

## ビルド

```bash
mise run build      # クリーン + 型チェック + Vite+ビルド + electron-builder
mise run build-ci   # クリーン + 型チェック + Vite+ビルド（パッケージングなし）
```

## テスト

```bash
mise run test       # ユニットテスト（Vitest）
mise run coverage   # カバレッジ付きユニットテスト
mise run e2e        # ビルド + dev-mode E2E のみ
mise run test-e2e   # ビルド + Electron E2E 全体
```

## リント・フォーマット

```bash
mise run check      # lint + format + 型チェック
npm run lint        # Oxlint
npm run format      # Oxfmt（自動修正）
mise run check-fix  # lint と format の自動修正
```

## 主要npmスクリプト

| スクリプト              | 内容                                      |
| ----------------------- | ----------------------------------------- |
| `npm run dev`           | Vite開発サーバー＋Electron起動            |
| `npm run build`         | 型チェック + `vp build` + `electron-builder` |
| `npm run test`          | `mise run test`（単体テスト）                |
| `npm run test:watch`    | `vp test` ウォッチモード                     |
| `npm run test:coverage` | v8カバレッジ付き `vp test`                   |
| `npm run test:e2e`      | `mise run test-e2e`（ビルド + Playwright）   |
| `npm run type-check`    | `tsconfig.app.json` と `tsconfig.node.json`  |
| `npm run lint`          | Oxlint                                       |
| `npm run package`       | electron-builderパッケージング            |

## Gitフック

Vite+ のフックが `pre-commit`（`mise run check`）と `pre-push`（`mise run test` と `mise run test-e2e`）を実行します。mise が PATH に必要です。`npm ci` / `npm install` の prepare は `vp config --no-agent` です。既存の `core.hooksPath` は上書きしないため、`npx vp hooks status` で有効状態を確認し、切替が必要な場合は正本の初回準備を参照してください。

## CI

GitHub Actions の CI は `main`、`develop`、`feat/**`、`fix/**` へのプッシュ、全 PR、手動実行に対応しています。

1. **チェック（Ubuntu のみ）** — `vp check` で型チェック、フォーマット、リント
2. **ユニットテスト（Ubuntu のみ）** — カバレッジアップロード付き
3. **ビルド** — Ubuntu で `mise run build-ci`。`macos` ラベル付き PR、`main` への push、手動実行では macOS も追加。各対象 OS の `build-ci` で `tsc` による型チェックを実行

各 OS のビルドで Electron の起動と再読み込みを検証します。

ローカルの `mise run ci` は check → test → e2e（dev-mode のみ）→ build を実行し、終了後にビルド成果物を削除します。GitHub Actions と同一の範囲ではなく、Electron E2E 全体も含みません。

SonarCloud は撤去済みです。GitHub のセキュリティ設定と必要時の `@droid` レビューについては [ツール](../how-to-contribute/tooling.md) を参照してください。

詳細は [CI定義](../../.github/workflows/ci.yml) と [開発ワークフロー](../../docs/development/workflow.md) を参照してください。
