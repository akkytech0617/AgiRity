# テスト

標準の検証手順は [開発ワークフロー](../../docs/development/workflow.md)、パッケージの宣言範囲は [依存関係](../reference/dependencies.md) を参照してください。

## フレームワーク

| フレームワーク              | 用途                         | パッケージ                            |
| --------------------------- | ---------------------------- | ------------------------------------- |
| Vitest                      | 単体テスト                   | `vitest`（テストAPIは `vite-plus/test` から import） |
| Playwright                  | E2E テスト                   | `@playwright/test` |
| v8 Coverage                 | カバレッジ計測               | `@vitest/coverage-v8` |
| React Testing Library       | React コンポーネントテスト   | `@testing-library/react` |
| Testing Library Jest DOM    | DOM アサーション             | `@testing-library/jest-dom` |
| Testing Library User Event  | ユーザー操作シミュレーション | `@testing-library/user-event` |
| jsdom                       | ブラウザ環境シミュレーション | `jsdom` |
| electron-playwright-helpers | Electron E2E テスト補助（依存に保持） | `electron-playwright-helpers` |

## 実行コマンド

| コマンド                 | 内容                         |
| ------------------------ | ---------------------------- |
| `mise run test`          | 単体テスト実行               |
| `npm run test:watch`     | ウォッチモードでテスト実行   |
| `mise run coverage`      | カバレッジレポート付きテスト |
| `mise run e2e`           | ビルド + dev-mode E2E のみ   |
| `mise run test-e2e`      | ビルド + Electron E2E 全体   |
| `npm run test:unit`      | 単体テストのみ実行           |
| `npm run test:e2e:ui`    | Playwright UI モードで E2E   |
| `npm run test:e2e:debug` | デバッグモードで E2E         |
| `npm run test:smoke`     | スモークテスト               |

## テストディレクトリ構造

```
tests/
├── unit/
│   ├── main/
│   │   ├── services/
│   │   │   ├── ProjectService.test.ts
│   │   │   ├── LauncherService.test.ts
│   │   │   └── ConfigService.test.ts
│   │   └── lib/
│   │       └── sentry.test.ts
│   ├── renderer/
│   │   └── components/
│   │       ├── WorkspaceEditor.test.tsx
│   │       └── ...
│   └── shared/
│       └── lib/
│           └── workspace-utils.test.ts
├── e2e/
│   ├── playwright.config.ts
│   ├── dev-mode-test.spec.ts
│   ├── fixtures/
│   ├── functional/
│   └── smoke/
└── ...
```

## 単体テストパターン

### モックアダプター注入（`createContainer()`）

DI コンテナの `createContainer(overrides)` を使用して、テスト時にアダプターをモックに差し替えます。

```typescript
import { createContainer } from '@/main/container';
import { vi } from 'vite-plus/test';

const mockFs = { readFile: vi.fn(), writeFile: vi.fn(), mkdir: vi.fn() };
const container = createContainer({ fileSystem: mockFs });
```

### React Testing Library（jsdom 環境）

コンポーネントテストは jsdom 環境で React Testing Library を使用します。

- `render()` でコンポーネントをマウント
- `screen.getByText()`, `screen.getByRole()` で要素を取得
- `userEvent.click()` でユーザー操作をシミュレート
- `@testing-library/jest-dom` のマッチャー（`toBeInTheDocument()` 等）を使用

### 共有ユーティリティテスト

`src/shared/lib/` 配下の純粋関数は、モックなしで直接テスト可能です。

```typescript
import { selectItemsToLaunch } from '@/shared/lib/workspace-utils';
// モック不要、入力と出力の検証のみ
```

## カバレッジ設定

- プロバイダー: `v8`
- 設定ファイル: `vite.config.ts` の `test`
- レポート形式: テキスト + HTML + LCOV（`coverage/`）
- カバレッジ目標は [テスト戦略](../../docs/implementation/testing_strategy.md) を参照。設定にカバレッジ閾値は未定義

## E2E テスト

- **フレームワーク:** Playwright の `_electron` と独自フィクスチャ
- **設定:** `tests/e2e/playwright.config.ts`
- **前提:** GUI で Electron を起動できるローカル環境。上記コマンドは `prebuild:e2e` で `VITE_USE_MOCK_DATA=false` のビルドを作成
- **コマンド:** `mise run e2e` は dev-mode のみ、`mise run test-e2e` / `npm run test:e2e` は全体

`mise run ci` に含まれるのは dev-mode のみです。pre-push は単体テストの後に全 E2E を実行します。GitHub Actions は各 OS のビルドで `smoke/app-launch.spec.ts` を再試行なしで実行します。

フィクスチャは `dist-electron/main/index.js` を起動し、テストごとの一時ディレクトリを `AGIRITY_CONFIG_DIR` に指定します。Playwright のレポート・スクリーンショット等は `tests/results/e2e/` に出力します。

### E2E テストの種類

| テスト           | ファイル                | 内容                 |
| ---------------- | ----------------------- | -------------------- |
| 開発モードテスト | `dev-mode-test.spec.ts` | 基本的な動作確認     |
| スモークテスト   | `smoke/`                | 主要機能の迅速な検証 |
| 機能テスト       | `functional/`           | ワークスペース CRUD、ナビゲーション |

## 主要ファイル

| ファイル                                  | 役割                       |
| ----------------------------------------- | -------------------------- |
| `vite.config.ts`                          | Vitest 設定                |
| `tests/e2e/playwright.config.ts`          | Playwright 設定            |
| `src/main/container.ts`                   | テスト用 DI コンテナ       |
| `src/renderer/mocks/workspaces.ts`        | モックワークスペースデータ |
| `docs/implementation/testing_strategy.md` | テスト戦略ドキュメント     |
