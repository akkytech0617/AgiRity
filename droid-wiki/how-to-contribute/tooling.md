# ツール

2026-12-14にリポジトリ設定を確認。標準の実行手順は [開発ワークフロー](../../docs/development/workflow.md)、依存バージョンは [依存関係](../reference/dependencies.md) を参照してください。

## ビルドシステム

| ツール                        | バージョン | 役割                               |
| ----------------------------- | ---------- | ---------------------------------- |
| Vite+                         | 1.10.0     | `vp` CLI、開発・ビルド・テスト・静的チェック |
| Vite core                     | 8.4.2000   | `vite` は `@voidzero-dev/vite-plus-core` の npm alias |
| vite-plugin-electron          | ^1.2.0     | Electron 向け Vite プラグイン      |
| vite-plugin-electron-renderer | ^1.0.0     | レンダラープロセス向けプラグイン   |
| electron-builder              | ^26.18.0   | パッケージング・インストーラー作成 |
| TypeScript                    | ^7.0.2     | 型チェック                         |

## ビルドコマンド

| コマンド        | 内容                                       |
| --------------- | ------------------------------------------ |
| `mise run dev`      | 開発サーバー起動（Electron + React + HMR） |
| `mise run build`    | クリーン + 本番ビルド + パッケージング     |
| `mise run build-ci` | CI 用ビルド（electron-builder なし）       |
| `mise run package`  | build への依存を実行後、electron-builder を実行 |

`npm run release` はビルド・タグ作成・タグのプッシュまで行うスクリプトですが、通常の開発手順では使用しません。タグによる Release の後続処理は現在無効です。手動 dispatch は例外で、既定の `dry_run=true` でも検証・パッケージングは実行され、GitHub Release 作成のみスキップします。

## Oxlint / Oxfmt（Vite+）

リントとフォーマットは Vite+ の Oxlint と Oxfmt。

| コマンド            | 内容                                      |
| ------------------- | ----------------------------------------- |
| `mise run check`    | lint + format + 型チェック                |
| `mise run check-fix`| 自動修正                                  |
| `npm run lint`      | Oxlint                                    |
| `npm run format`    | Oxfmt                                     |

**設定ファイル:** `vite.config.ts` の `lint` と `fmt`

## mise タスクランナー

`mise.toml` が Node.js 26 とタスクを定義します。Just / Justfile は現行の実行経路ではありません。

| レシピ              | 内容                                      |
| ------------------- | ----------------------------------------- |
| `mise run ci`       | check → test → e2e（dev-mode のみ）→ build、終了後 clean |
| `mise run test`     | 単体テスト                                |
| `mise run coverage` | カバレッジ付きテスト                      |
| `mise run e2e`      | ビルド + dev-mode E2E のみ                 |
| `mise run test-e2e` | ビルド + Electron E2E 全体                 |
| `mise run perf`     | パフォーマンス計測モード                  |
| `mise run clean`    | `dist`、`dist-electron`、`release` の削除   |

セキュリティ用の mise タスクは未定義です。

## Vite+ Git フック

| フック     | タイミング      | 実行内容                                 |
| ---------- | --------------- | ---------------------------------------- |
| pre-commit | `git commit` 前 | `mise run check`                         |
| pre-push   | `git push` 前   | `mise run test` と `mise run test-e2e`        |

**設定ファイル:** `.vite-hooks/pre-commit`、`.vite-hooks/pre-push`

## GitHub Actions ワークフロー

| ワークフロー | ファイル                             | 内容                                               |
| ------------ | ------------------------------------ | -------------------------------------------------- |
| CI           | [ci.yml](../../.github/workflows/ci.yml) | Ubuntu で check、coverage、build-ci。macOS ビルドは条件付き。各ビルドで Electron スモークテスト |
| Release      | [release.yml](../../.github/workflows/release.yml) | タグ自動処理は無効。手動 dispatch は例外 |
| Droid Auto Review | [droid-review.yml](../../.github/workflows/droid-review.yml) | YAML は残存、GitHub 上で無効 |
| Droid Tag    | [droid.yml](../../.github/workflows/droid.yml) | 必要時のみ `@droid` で依頼。Wiki 生成ではない |
| QA           | [qa.yml](../../.github/workflows/qa.yml) | YAML は残存、GitHub 上で無効 |
| Docs Refresh | [factory-docs-refresh.yml](../../.github/workflows/factory-docs-refresh.yml) | `main` への push / 手動 dispatch で文書を同期。[自己更新の除外条件](../../docs/development/cicd_guide.md#docs-refresh) |

YAML の存在・トリガー定義と GitHub 上の有効状態は別です。Auto Review / QA の無効化は運用記録に基づきます。

## セキュリティツール

2026-12-12の [AKK-160](https://linear.app/akkytech0617/issue/AKK-160) / [AKK-169](https://linear.app/akkytech0617/issue/AKK-169) の運用記録では、GitHub 設定で以下が有効です。実際のスキャン実行・成功状況は未確定であり、ここでは保証しません。

- Secret scanning / Push protection
- CodeQL default setup（設定は GitHub 側）
- Dependabot alerts / security updates

SonarCloud は撤去済み、Aikido は不採用です。

## 依存関係管理

| ツール     | 用途                          | 設定                       |
| ---------- | ----------------------------- | -------------------------- |
| Dependabot version updates | npm（本番・開発依存）と GitHub Actions を毎週月曜に確認。各上限5 PR、選別・グループ化フィルターなし | [.github/dependabot.yml](../../.github/dependabot.yml) |
| npm ci     | CI 環境での確定的インストール | `package-lock.json` ベース |

version updates の設定と security updates の GitHub 設定は別です。依存更新は [AKK-170](https://linear.app/akkytech0617/issue/AKK-170)、開発手順の整理は上記 AKK-160 / AKK-169 で扱います。
