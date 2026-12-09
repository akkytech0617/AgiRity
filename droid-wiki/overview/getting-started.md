# はじめ方

## 前提条件

- **Node.js** 20以上
- **npm**（Node.jsに同梱）
- **macOS**（主要プラットフォーム。Linux/Windows対応を予定）
- **mise** — 開発ツールのバージョン管理・タスクランナー（macOSでは `brew install mise`。シェルで有効化後、リポジトリで `mise install`）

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
mise run build      # クリーン + 本番ビルド + electron-builderパッケージング
mise run build-ci   # TypeScript コンパイル + Viteビルド（パッケージングなし、CI用）
```

## テスト

```bash
mise run test       # ユニットテスト（Vitest）
mise run coverage   # カバレッジ付きユニットテスト
mise run e2e        # E2Eテスト（Playwright、ビルドが必要）
```

## リント・フォーマット

```bash
mise run check      # 型チェック + Biomeチェック（一括）
mise run biome-check # Biomeのリント・フォーマットチェック
mise run check-fix  # Biomeの自動修正
```

## 主要npmスクリプト

| スクリプト              | 内容                                      |
| ----------------------- | ----------------------------------------- |
| `npm run dev`           | Vite開発サーバー＋Electron起動            |
| `npm run build`         | `tsc` + `vite build` + `electron-builder` |
| `npm run test`          | Vitest単発実行                            |
| `npm run test:watch`    | Vitestウォッチモード                      |
| `npm run test:coverage` | v8カバレッジ付きVitest                    |
| `npm run test:e2e`      | ビルド + Playwright E2Eテスト             |
| `npm run type-check`    | TypeScript `--noEmit`（両tsconfig対象）   |
| `npm run lint`          | Biomeリント                               |
| `npm run package`       | electron-builderパッケージング            |

## Gitフック

Lefthookが `pre-commit`（`mise run type-check`、`mise run biome-check`）と `pre-push`（`mise run test`）を実行します。クローン後に `npm run prepare` でフックをインストールしてください。

## CI

GitHub Actionsは `main`、`develop`、`feat/**`、`fix/**` へのプッシュおよび `main`/`develop` へのPRで実行されます。パイプライン：

1. **チェック** — 型チェック、フォーマット、リント
2. **ユニットテスト** — カバレッジアップロード付き
3. **SonarCloud** — コード品質スキャン
4. **ビルド** — macOSビルド（Linux/Windowsはフィーチャーフラグ背後）
5. **E2E** — Playwrightテスト（フィーチャーフラグ背後）

Snyk は手動・任意です。セキュリティ用の mise タスクは未定義のため、`npx snyk test`（SCA）、`npx snyk code test`（SAST）を直接実行します。GitHub Actions、`mise run ci`、Git hooks では実行しません。

詳細は `.github/workflows/ci.yml` を参照してください。
