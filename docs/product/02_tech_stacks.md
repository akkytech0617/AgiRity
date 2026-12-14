# AgiRity 技術選定書

技術選定の意図と現行構成を記録する。日常のセットアップ・検証手順は[開発ワークフロー](../development/workflow.md)を参照する。

## コア技術スタック

### 概要

| カテゴリ           | 技術             | バージョン | 理由                                      |
| ------------------ | ---------------- | ---------- | ----------------------------------------- |
| **デスクトップFW** | Electron         | ^45.7.0    | 学習コスト低、React対応、Claude Code相性◎ |
| **UI Framework**   | React            | ^19.3.1    | Figma Make連携、コンポーネント指向        |
| **スタイリング**   | Tailwind CSS     | ^4.3.5     | ユーティリティファースト、高速開発        |
| **言語**           | TypeScript       | ^7.0.2     | 型安全、保守性、レビュー可能              |
| **ビルドツール**   | Vite+            | 1.10.0     | ビルド・テスト・Lint・Formatを統合        |
| **パッケージング** | electron-builder | ^26.18.0   | 標準的、クロスプラットフォーム            |

Node.js・Electron・TypeScriptの現行方針は[ADR-005](../adr/005-library-version-decisions.md)を参照。TypeScriptの`target` / `lib`はES2025を基準とする。`lib`は型定義の指定であり、polyfillは追加しない。

表の版は2026-12-14の `package.json` の指定値。解決済みの版は `package-lock.json` を参照する。

---

## 開発環境

| 項目                     | 内容                      |
| ------------------------ | ------------------------- |
| **OS**                   | macOS (arm64 / x64)       |
| **Node.js（開発用）**    | 26系（mise管理） |
| **パッケージマネージャ** | npm                       |
| **エディタ**             | VS Code (推奨)            |
| **AI開発ツール**         | Claude Code               |
| **デザインツール**       | Figma + Figma Make        |

配布アプリは開発用Node.jsではなく、Electron 45系に内蔵されたNode.js 24系で動作する。`@types/node`も実行環境に合わせて24系を使用し、開発用Node.js 26系のAPIを誤って許可しない。型定義と実行環境のパッチ番号の一致は不要。

---

## 将来的な移行検討

### Electron → Wails/Tauri

以下は初期計画の検討案。数値は当時の見込みであり、移行決定や現行アプリの測定値ではない。

**タイミング:** Phase 1.5 (MVP完成後)

**理由:**

- 軽量化 (150MB → 10-15MB)
- 起動速度向上 (1秒 → 0.3秒)
- 単一バイナリ配布
- メモリ効率改善

**移行の容易性:**

- フロントエンド (React): 90%そのまま
- バックエンド: 書き直し (ただしロジックは単純)

---

## テスト戦略

### テストピラミッド

以下の比率・件数は初期の設計目安であり、現在のテスト数ではない。

```
        /\
       /E2E\          10% (5-10 tests)
      /------\
     /Integration\    30% (20-30 tests)
    /------------\
   /  Unit Tests  \   60% (50-70 tests)
  /----------------\
```

### ツール構成

| テストレベル | ツール | 対象 | 実行 |
| ------------ | ------ | ---- | ---- |
| E2E | Playwright for Electron | 重要フロー | ローカル。CIでは無効 |
| Integration | Vitest + React Testing Library | コンポーネント統合 | ローカル、CI |
| Unit | Vitest | 関数・ロジック | ローカル、CI |

### テストツール詳細

- **Vitest 5.1.2**: Vite+ 経由で実行する。Jest互換APIとwatchに対応。
- **React Testing Library**: ユーザー視点のクエリと `user-event` でUIを検証する。DOM環境は `jsdom`。`happy-dom` は使用しない。
- **`@vitest/coverage-v8` 5.1.2**: V8カバレッジを生成する。Vitestと版を揃える。
- **`@playwright/test` ^1.66.0**: ElectronのE2E、自動待機、失敗時のスクリーンショット・動画・traceに使用する。補助パッケージは `electron-playwright-helpers`。

Vitest設定は `vite.config.ts` の `test`、セットアップは `tests/unit/setup.ts`、対象は `tests/**/*.test.ts(x)`。E2E設定は `tests/e2e/playwright.config.ts` にあり、1 workerで実行する。

`mise run e2e` とローカル `mise run ci` のE2Eは `dev-mode-test.spec.ts` のみ。pre-pushも `mise run test` の後に `mise run e2e` を実行する（E2E全体の `mise run test-e2e` からの一時的な縮小）。コマンドの使い分けは[開発ワークフロー](../development/workflow.md)を参照する。

---

### テストカバレッジ目標

以下は設計目標。現行の `vite.config.ts` にcoverage thresholdは設定されていない。

| カテゴリ                | Phase 1目標 | 測定方法                |
| ----------------------- | ----------- | ----------------------- |
| **コアロジック**        | 80%+        | `npm run test:coverage` |
| **ユーティリティ**      | 70%+        | 同上                    |
| **Reactコンポーネント** | 60%+        | 同上                    |
| **全体**                | 65-70%      | 同上                    |

---

## コード品質・Linting

Vite+ にビルド・テスト・静的チェックを集約する。採用の経緯は [ADR-006](../adr/006-vite-plus-toolchain.md)、日常の手順は[開発ワークフロー](../development/workflow.md)を参照する。

| 役割 | 現行ツール・設定 |
| ---- | --------------- |
| Lint | Oxlint。`vite.config.ts` の `lint` でルールと対象を明示し、type-aware/type-checkを有効化 |
| Format | Oxfmt。`vite.config.ts` の `fmt` で指定。Markdown / YAML は対象外 |
| 型チェック | `npm run type-check` は `tsconfig.app.json` / `tsconfig.node.json` を別々に検査 |
| 統合チェック | `mise run check` → `vp check` |
| Git hooks | Vite+ の `.vite-hooks/`。pre-commitは `check`、pre-pushは `test` と `e2e`（dev-modeのみ） |

ESLint / Prettier、Husky / lint-staged、Lefthookの旧セットアップは使用しない。`eslint/*` のようなルール名はOxlint側の名前空間であり、ESLint本体を起動する意味ではない。

---

## セキュリティ・依存関係管理

### GitHub標準機能

- `.github/dependabot.yml` は npm（production / development依存関係）とGitHub Actionsのversion updatesを定義する。月曜に週次実行、各ecosystemの未処理PR上限は5件。ActionsのSHA更新も対象。
- Secret scanning / Push protection、CodeQL default setup、Dependabot alerts / security updatesは、2026-12-12時点の運用記録でGitHub設定上有効。設定の有効化と実行完了は別であり、スキャン・更新の実行状況は未確定。

運用記録は [AKK-160](https://linear.app/akkytech0617/issue/AKK-160) / [AKK-169](https://linear.app/akkytech0617/issue/AKK-169)、依存関係更新は [AKK-170](https://linear.app/akkytech0617/issue/AKK-170) を参照する。CodeQL default setupはGitHub設定で管理するため、専用YAMLの有無だけで無効と判断しない。

### 旧ツールの扱い

SonarCloudは撤去済み、Aikidoは不採用。Snykは開発依存に残っているが、削除は様子見中であり、現行の検証手順・コマンドには含めない。依存関係に存在することを運用中のスキャンと混同しない。

---

## ロギング・エラー監視

### electron-log (アプリケーションログ)

AgiRity では Main/Renderer 両プロセスで electron-log を使用しています。

**設定ファイル:**

- Main: `src/main/lib/logger.ts`
- Renderer: `src/renderer/lib/logger.ts`
- 共通設定: `src/shared/lib/logging/config.ts`

**ログ出力先:**

| 出力先                                | Development | Production |
| ------------------------------------- | ----------- | ---------- |
| ファイル（electron-logの既定ログディレクトリの `main.log`） | debug       | info       |
| コンソール                            | debug       | warn       |

**ファイルローテーション:**

- 最大サイズ: 5MB
- ローテーション設定: `maxFiles: 3`（実際の保存・削除はMainの `archiveLogAsync` を参照）

**使用例:**

```typescript
import { log } from '@/main/lib/logger';

log.error('クラッシュ、重大なエラー');
log.warn('警告、起動失敗');
log.info('起動成功、ユーザー操作');
log.debug('詳細な動作ログ');
```

---

### Sentry (エラー監視)

AgiRity では Sentry を使用してエラー監視とログ集約を行っています。

**設定ファイル:**

- Main: `src/main/lib/sentry.ts`
- Renderer: `src/renderer/lib/sentry.ts`

**環境変数:**

| 変数名            | プロセス | 説明                           |
| ----------------- | -------- | ------------------------------ |
| `SENTRY_DSN`      | Main     | Main プロセス用 Sentry DSN     |
| `VITE_SENTRY_DSN` | Renderer | Renderer プロセス用 Sentry DSN |

**Note**: DSN が未設定の場合、Sentry 機能は自動的に無効化されます。

**機能:**

| 関数                           | 説明                               |
| ------------------------------ | ---------------------------------- |
| `sendLog(message, level)`      | Sentry Logs にログ送信             |
| `captureIssue(message, level)` | Sentry Issues にエラー/警告を送信  |
| `captureException(error)`      | 例外を Sentry Issues に送信        |
| `flushSentry()`                | Mainでアプリ終了前にバッファをフラッシュ |

**連携動作:**

electron-log のhookから、DSNが設定された場合に以下の転送を行う。Mainはfile transportのhookで転送するため、そのログレベル設定の影響も受ける:

- `info`, `debug` → Sentry Logs のみ
- `warn` → Sentry Logs + Sentry Issues (warning)
- `error` → Sentry Logs + Sentry Issues (error)

---

## ドキュメント

TypeDocによるAPIドキュメント生成とDocusaurusによるユーザー向けサイトは初期計画の候補であり、現行の依存関係・npm scriptsには含まれない。設計や開発ガイドは `docs/`、生成Wikiは `droid-wiki/` に置く。

---

## コミット規約・バージョニング

Conventional CommitsとSemantic Versioningを運用方針とする。Commitlint / Commitizen / standard-versionは現行依存に含まれず、対話コマンドや自動CHANGELOG生成を前提にしない。

`npm run release` はビルド後にタグを作成してpushする既存スクリプトであり、単なるローカルビルドではない。タグ作成・公開は明示的な承認のもとで行う。詳細は[開発ワークフロー](../development/workflow.md)と[Git・リリースガイド](../development/git_release_guide.md)を参照する。

---

## CI/CD

GitHub Actionsの設定は `.github/workflows/` を参照する。以下は2026-12-14時点の設定と運用の区別。

| ワークフロー | 設定・運用 |
| ------------ | ---------- |
| CI | main / develop / `feat/**` / `fix/**`へのpush、main / develop向けPR。check、coverage付きtest、macOSの `build-ci` を実行 |
| CIの任意ジョブ | `enable_multi_os_build=false`、`enable_e2e=false`。Linux / WindowsビルドとE2Eは無効 |
| Release | タグpushの自動処理は `ENABLE_RELEASE=false` で停止。手動 `workflow_dispatch` は例外として通り、`dry_run` の既定値はtrue |
| Droid Tag | 必要なときだけ `@droid` で依頼する |
| Droid Auto Review / QA | YAMLは残るが、GitHub上では無効 |
| Docs Refresh | 全ブランチpush / 手動dispatchで起動する定義。エージェントはデフォルトブランチへのpushかつ実行者が `factory-droid[bot]` 以外の場合のみ更新する指示 |

CIにSonarCloudやSnykのジョブはない。`FACTORY_API_KEY` はDroid関連の認証に使用する。Docs RefreshのGitHub書込みはFactory GitHub Appのトークン取得に依存する。

`build-ci` は型チェックとVite+ビルドのみで、ローカル `build` のelectron-builderによるパッケージングとは異なる。Releaseの手動実行や `dry_run=false` は公開を伴い得るため、通常の検証には使わない。詳しい操作は[開発ワークフロー](../development/workflow.md)を参照する。

---

## プロジェクト構成

```text
src/
├── main/
│   ├── index.ts          # Electronのエントリ
│   ├── preload.ts        # 型付きAPIをRendererへ公開
│   ├── adapters/         # OS・ファイル操作の抽象化
│   ├── services/         # ビジネスロジック
│   ├── ipc/              # IPCハンドラー
│   └── lib/              # ロギング・Sentry・性能計測
├── renderer/
│   ├── App.tsx
│   ├── index.tsx
│   ├── index.css         # Tailwind v4 / HeroUI styles / @theme
│   ├── components/
│   ├── api/
│   ├── data/
│   └── lib/
└── shared/               # Zodスキーマ、型、共通処理
tests/
├── unit/
└── e2e/
.vite-hooks/
.github/workflows/
```

ビルド・Lint・Format・Vitestは `vite.config.ts`、PostCSSは `postcss.config.js`、E2Eは `tests/e2e/playwright.config.ts` に設定する。旧 `electron.vite.config.ts` / `vitest.config.ts` / ESLint / Prettier設定を新たに作らない。

---

## パッケージの役割

版は2026-12-14の `package.json` に記載された指定値。実際に解決された版は `package-lock.json` を参照する。

| 役割 | パッケージ・指定版 |
| ---- | ----------------- |
| UI部品・スタイル | `@heroui/react` ^3.2.9、`@heroui/styles` ^3.2.7 |
| アニメーション・アイコン | `framer-motion` ^15.0.2、`lucide-react` ^1.90.0 |
| クラス名の合成 | `clsx` ^2.1.1、`tailwind-merge` ^3.7.3（後者はdevDependency） |
| YAMLの読み書き | `js-yaml` ^5.5.0。`yaml` パッケージではない |
| 実行時バリデーション | `zod` ^4.6.7 |
| 環境変数 | `dotenv` ^18.0.10 |
| ロギング・監視 | `electron-log` ^5.4.4、`@sentry/electron` ^8.4.0 |
| アプリ更新用ライブラリ | `electron-updater` ^6.8.12。依存の存在だけでは自動更新運用を意味しない |
| Electronビルド統合 | `vite-plugin-electron` ^1.2.0、`vite-plugin-electron-renderer` ^1.0.0 |
| Reactビルド統合 | `@vitejs/plugin-react` ^6.3.0 |
| CSS変換 | `@tailwindcss/postcss` ^4.3.5、`postcss` ^8.5.33。`@tailwindcss/vite` ではなくPostCSS経由 |
| Node.js型定義 | `@types/node` ^24.19.2。開発用Node.jsではなくElectron内蔵Node.jsに合わせる |
| テスト | `vitest` / `@vitest/coverage-v8` 5.1.2、`jsdom` ^31.0.1、React Testing Library、Playwright |

`vite` は `npm:@voidzero-dev/vite-plus-core@8.4.2000` へのalias。`overrides` でもViteとVitestを揃える。独立した旧Vite / Vitestの導入例を使わない。

---

## 開発コマンド

タスクの入口は `mise.toml`、npmへの委譲は `package.json` に置く。セットアップ、検証、Git操作の標準手順とコマンド一覧は[開発ワークフロー](../development/workflow.md)を参照する。

---

## 対応OS・アーキテクチャ

以下はPhase別の対応計画。CIで常時検証しているビルド対象はmacOSのみ。

| OS              | Phase 1 | Phase 2 | Phase 3 |
| --------------- | ------- | ------- | ------- |
| **macOS arm64** | ✅      | ✅      | ✅      |
| **macOS x64**   | -       | ✅      | ✅      |
| **Windows x64** | -       | ✅      | ✅      |
| **Linux x64**   | -       | -       | ✅      |

---

## サービス利用枠

GitHub Actions、Dependabot、Sentryなどの利用枠・課金条件は各サービスの契約と設定で確認する。初期計画時の無料枠を現行の保証とはしない。

---

## パフォーマンス目標

| 項目               | 目標値             | 測定方法         |
| ------------------ | ------------------ | ---------------- |
| **起動時間**       | < 1秒              | ストップウォッチ |
| **実行レスポンス** | < 0.1秒            | ログ分析         |
| **メモリ使用量**   | < 200MB (アイドル) | Activity Monitor |
| **CPU使用率**      | < 1% (アイドル)    | Activity Monitor |
| **アプリサイズ**   | 100-150MB          | ビルド成果物     |

---

## セキュリティ対策

### 機密情報管理

Mainでは `dotenv/config` を読み込む。Sentry DSNは環境変数で受け取り、ログやワークスペースYAMLに秘密情報を保存しない。Rendererの `VITE_*` はビルドへ埋め込まれるため、秘密情報の保管先にはしない。

初期設計ではKeychain / Credential Managerや暗号化を候補としていたが、現行実装済みの機能としては扱わない。

### 保存先とパーミッション

ワークスペースは既定で `~/.agirity/workspaces.yaml` に保存し、`AGIRITY_CONFIG_DIR` で保存ディレクトリを上書きできる。`ConfigService` / `FileSystemAdapter` は `mkdir` / `writeFile` で明示的なmodeを設定していないため、初期案の600 / 700を実装上の保証とはしない。実際の権限はOS・umaskに依存する。

---

## 開発ワークフロー

セットアップから検証、必要時の `@droid` レビュー、承認後のGit操作までの現行手順は[開発ワークフロー](../development/workflow.md)に集約する。自動レビュー・自動リリースを前提にしない。

---

_最終更新: 2026-12-14_
