# ツール

## ビルドシステム

| ツール                        | バージョン | 役割                               |
| ----------------------------- | ---------- | ---------------------------------- |
| Vite                          | ^7.3.0     | 開発サーバー・バンドラー           |
| vite-plugin-electron          | ^0.29.0    | Electron 向け Vite プラグイン      |
| vite-plugin-electron-renderer | ^0.14.5    | レンダラープロセス向けプラグイン   |
| electron-builder              | ^25.1.8    | パッケージング・インストーラー作成 |
| TypeScript                    | ^5.9.3     | 型チェック・コンパイル             |

`vite.config.ts` のメイン・プリロードのビルド設定は、Vite 8 の `rolldownOptions` を使用し、両方の `target` を `es2025` に設定しています。

## ビルドコマンド

| コマンド            | 内容                                       |
| ------------------- | ------------------------------------------ |
| `mise run dev`      | 開発サーバー起動（Electron + React + HMR） |
| `mise run build`    | クリーン + 本番ビルド + パッケージング     |
| `mise run build-ci` | CI 用ビルド（electron-builder なし）       |
| `mise run package`  | ビルド + インストーラー作成                |
| `npm run release`   | ビルド + タグ付け + プッシュでリリース     |

## Biome（リント・フォーマット）

Biome でリントとフォーマットを統合管理。

| コマンド               | 内容                        |
| ---------------------- | --------------------------- |
| `npm run lint`         | リントチェック              |
| `npm run lint:fix`     | リント自動修正              |
| `npm run format`       | コードフォーマット          |
| `npm run format:check` | フォーマットチェック        |
| `mise run check`       | 型チェック + Biome チェック |
| `mise run check-fix`   | Biome チェック自動修正      |

**設定ファイル:** `biome.json`

## mise タスクランナー

[mise](https://mise.jdx.dev/) をタスクランナーとして使用。主要タスク：

| レシピ              | 内容                                              |
| ------------------- | ------------------------------------------------- |
| `mise run dev`      | 開発サーバー起動                                  |
| `mise run ci`       | ローカル CI（check → test → e2e → build → clean） |
| `mise run check`    | type-check + biome-check                          |
| `mise run test`     | 単体テスト                                        |
| `mise run coverage` | カバレッジ付きテスト                              |
| `mise run e2e`      | E2E テスト                                        |
| `mise run perf`     | パフォーマンス計測モード                          |
| `mise run clean`    | ビルド成果物の削除                                |

**設定ファイル:** `mise.toml`

`test-watch`、`release`、セキュリティ用の mise タスクは未定義です。ウォッチモードとリリースは `npm run test:watch`、`npm run release` を使用します。

## Lefthook Git フック

| フック     | タイミング      | 実行内容                        |
| ---------- | --------------- | ------------------------------- |
| pre-commit | `git commit` 前 | type-check, biome-check（並列） |
| pre-push   | `git push` 前   | test                            |

**設定ファイル:** `lefthook.yml`

## GitHub Actions ワークフロー

| ワークフロー | ファイル                             | 内容                                               |
| ------------ | ------------------------------------ | -------------------------------------------------- |
| CI           | `.github/workflows/ci.yml`           | リント・型チェック・テスト・SonarCloud分析・ビルド |
| Release      | `.github/workflows/release.yml`      | タグプッシュ時の自動リリース・パッケージング       |
| Droid Review | `.github/workflows/droid-review.yml` | Factory Droid による自動コードレビュー             |
| Droid Wiki   | `.github/workflows/droid.yml`        | Factory Droid による Wiki 自動生成                 |
| QA           | `.github/workflows/qa.yml`           | 自動 QA テスト                                     |

## セキュリティツール

Snyk は手動・任意です。GitHub Actions、`mise run ci`、Git hooks からは実行しません。CLI・設定・依存関係は維持しています。

| ツール     | 用途                         | コマンド             |
| ---------- | ---------------------------- | -------------------- |
| Snyk SCA   | 依存関係の脆弱性スキャン     | `npx snyk test`      |
| Snyk SAST  | ソースコードの脆弱性スキャン | `npx snyk code test` |
| SonarCloud | コード品質・セキュリティ分析 | CI の `sonar` ジョブ |

## 依存関係管理

| ツール     | 用途                                                                                                | 設定                       |
| ---------- | --------------------------------------------------------------------------------------------------- | -------------------------- |
| Dependabot | npm（production / development）・GitHub Actions の自動更新（毎週月曜、各最大5件のバージョン更新PR） | `.github/dependabot.yml`   |
| Snyk       | npm パッケージの自動更新 PR                                                                         | Snyk ダッシュボード        |
| npm ci     | CI 環境での確定的インストール                                                                       | `package-lock.json` ベース |
