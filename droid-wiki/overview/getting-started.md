# はじめ方

## 前提条件

- **Node.js** 20以上
- **npm**（Node.jsに同梱）
- **macOS**（主要プラットフォーム。Linux/Windows対応を予定）
- **Just** — タスクランナー（macOSでは `brew install just`）

## インストールと実行

```bash
git clone https://github.com/akkytech0617/AgiRity.git
cd AgiRity
npm install
npm run dev
```

開発サーバーはViteを起動し、レンダラーのホットリロードとメインプロセスの変更時再コンパイルを行います。

## ビルド

```bash
just build          # クリーン + 本番ビルド + electron-builderパッケージング
just build-ci       # TypeScript コンパイル + Viteビルド（パッケージングなし、CI用）
```

## テスト

```bash
just test           # ユニットテスト（Vitest）
just coverage       # カバレッジ付きユニットテスト
just e2e            # E2Eテスト（Playwright、ビルドが必要）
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

Vite+ のフックが `pre-commit`（`mise run check`）と `pre-push`（`mise run test` と `mise run test-e2e`）を実行します。mise が PATH に必要です。クローン後に `npm install`（`prepare` の `vp config --no-agent`）でフックをインストールしてください。

## CI

GitHub Actionsは `main`、`develop`、`feat/**`、`fix/**` へのプッシュおよび `main`/`develop` へのPRで実行されます。パイプライン：

1. **チェック** — 型チェック、フォーマット、リント
2. **ユニットテスト** — カバレッジアップロード付き
3. **SonarCloud** — コード品質スキャン
4. **ビルド** — macOSビルド（Linux/Windowsはフィーチャーフラグ背後）
5. **E2E** — Playwrightテスト（フィーチャーフラグ背後）

Snyk は手動・任意です。`just security`、`just security-code`、`just security-all` は利用できますが、GitHub Actions、`just ci`、Git hooks では実行しません。

詳細は `.github/workflows/ci.yml` を参照してください。
