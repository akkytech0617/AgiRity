# 依存関係

2026-12-14の [package.json](../../package.json) の宣言範囲です。インストール済み・解決済みのバージョンとは区別し、解決結果は `package-lock.json` を参照してください。

## ランタイム依存

| パッケージ         | バージョン | 用途                                      |
| ------------------ | ---------- | ----------------------------------------- |
| `@heroui/react`    | ^3.2.9 | HeroUI React コンポーネントライブラリ     |
| `@heroui/styles`   | ^3.2.7 | HeroUI スタイリングユーティリティ         |
| `@sentry/electron` | ^8.4.0 | Sentry Electron 向けエラー追跡            |
| `clsx`             | ^2.1.1 | 条件付き CSS クラス名ユーティリティ       |
| `dotenv`           | ^18.0.10 | 環境変数ファイル（`.env`）の読み込み      |
| `electron-log`     | ^5.4.4 | Electron ログライブラリ                   |
| `electron-updater` | ^6.8.12 | Electron 自動アップデーター               |
| `framer-motion`    | ^15.0.2 | React アニメーションライブラリ            |
| `js-yaml`          | ^5.5.0 | YAML パース・シリアライズ                 |
| `lucide-react`     | ^1.90.0 | Lucide アイコンライブラリ（React 用）     |
| `react`            | ^19.3.1 | React UI ライブラリ                       |
| `react-dom`        | ^19.3.1 | React DOM レンダラー                      |
| `zod`              | ^4.6.7 | TypeScript 優先のスキーマバリデーション   |

## 開発依存

| パッケージ                      | バージョン | 用途                                     |
| ------------------------------- | ---------- | ---------------------------------------- |
| `vite-plus`                     | 1.10.0 | Vite+ CLI（Oxlint、Oxfmt、`vp`）         |
| `@playwright/test`              | ^1.66.0 | E2E テストフレームワーク                 |
| `@tailwindcss/postcss`          | ^4.3.5 | Tailwind CSS PostCSS プラグイン          |
| `@testing-library/react`        | ^16.3.3 | React コンポーネントテストユーティリティ |
| `@testing-library/jest-dom`     | ^8.0.0 | DOM アサーションマッチャー               |
| `@testing-library/user-event`   | ^14.6.13 | ユーザー操作シミュレーション             |
| `@types/node`                  | ^24.19.2 | Electron 45 同梱の Node.js 24 用の型定義（mise の開発環境 Node.js 26 とは別） |
| `@types/react`                 | ^19.3.0 | React 型定義 |
| `@types/react-dom`             | ^19.3.0 | React DOM 型定義 |
| `@vitejs/plugin-react`          | ^6.3.0 | Vite React プラグイン                    |
| `@vitest/coverage-v8`           | 5.1.2 | Vitest v8 カバレッジプロバイダー         |
| `electron`                      | ^45.7.0 | Electron フレームワーク                  |
| `electron-builder`              | ^26.18.0 | Electron パッケージングツール            |
| `electron-playwright-helpers`   | ^3.1.2 | Electron 向け Playwright テストヘルパー  |
| `jsdom`                         | ^31.0.1 | ブラウザ環境シミュレーター（テスト用）   |
| `postcss`                       | ^8.5.33 | CSS 変換 |
| `vite`                          | npm:@voidzero-dev/vite-plus-core@8.4.2000 | `@voidzero-dev/vite-plus-core` の alias  |
| `snyk`                          | ^1.1308.4 | 残存する開発依存。削除は様子見中で現行手順には含めない |
| `tailwind-merge`                | ^3.7.3 | Tailwind CSS クラス名マージユーティリティ |
| `tailwindcss`                   | ^4.3.5 | CSS ユーティリティフレームワーク         |
| `typescript`                    | ^7.0.2 | TypeScript コンパイラ                    |
| `vite-plugin-electron`          | ^1.2.0 | Vite Electron 統合プラグイン             |
| `vite-plugin-electron-renderer` | ^1.0.0 | Vite レンダラープロセス向けプラグイン    |
| `vitest`                        | 5.1.2 | 単体テストフレームワーク                 |

`vite` と `vitest` は overrides にも指定されています。その他の overrides は `electron-winstaller`（^5.4.4）と `tar`（^8.1.5）です。依存更新の運用は [ツール](../how-to-contribute/tooling.md#依存関係管理) を参照してください。
