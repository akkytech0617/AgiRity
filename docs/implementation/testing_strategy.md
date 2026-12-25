# AgiRity テスト戦略

実行コマンドとGitHub運用の標準は [開発標準](../development/workflow.md) を参照してください。本書はテストの対象・設計方針を扱います。

## 1. 概要

### テストピラミッド

```
           /\
          /E2E\           Smoke + Critical Path (Playwright)
         /------\
        /  Unit  \        Services, Components, Schemas (Vitest)
       /----------\
      /   Static   \      TypeScript, Oxlint, Oxfmt
     /--------------\
```

### テストツール構成

| レベル          | ツール                       | 対象                          |
| --------------- | ---------------------------- | ----------------------------- |
| Static Analysis | TypeScript, Oxlint, Oxfmt    | 型安全性、コード品質          |
| Unit Tests      | Vitest + Testing Library     | Services, Components, Schemas |
| E2E Tests       | Playwright for Electron      | アプリ起動、重要フロー        |

### カバレッジ目標

| 対象                        | 目標     |
| --------------------------- | -------- |
| 全体                        | 70% 以上 |
| ビジネスロジック (Services) | 80% 以上 |
| IPC 通信                    | 90% 以上 |

上記は設計目標です。現行の `vite.config.ts` にcoverageの数値閾値は設定されておらず、CI成功だけでは達成を保証しません。V8のtext / HTML / LCOVレポートを `coverage/` に出力します。

---

## 2. ディレクトリ構造

```
tests/
├── unit/                           # Unit テスト
│   ├── setup.ts                    # Vitest セットアップ
│   ├── mocks/                      # 共有モック
│   │   └── adapters.ts             # Adapter/Service モックファクトリ
│   ├── main/                       # Main プロセステスト
│   │   ├── services/               # Service テスト
│   │   │   ├── ConfigService.test.ts
│   │   │   ├── ProjectService.test.ts
│   │   │   └── LauncherService.test.ts
│   │   └── lib/                    # ユーティリティテスト
│   │       └── sentry.test.ts
│   ├── renderer/                   # Renderer プロセステスト
│   │   └── components/             # React コンポーネントテスト
│   │       ├── MainPanel.test.tsx
│   │       ├── WorkspaceTabs.test.tsx
│   │       └── AddItemModal.test.tsx
│   └── shared/                     # 共有コードテスト
│       └── types.test.ts           # Zod スキーマテスト
├── e2e/                            # E2E テスト
│   ├── playwright.config.ts        # Playwright 設定
│   ├── fixtures/                   # テストフィクスチャ
│   │   └── electron.fixture.ts     # 未パッケージの開発ビルド用
│   ├── functional/                 # CRUD・ナビゲーション
│   ├── smoke/                      # Smoke テスト
│   │   └── app-launch.spec.ts
│   └── dev-mode-test.spec.ts       # 開発モードテスト
└── results/                        # テスト結果出力
    └── e2e/
        ├── html/                   # HTML レポート
        └── junit.xml               # JUnit レポート
```

### Static Analysis

- **ツール**: TypeScript, Vite+（Oxlint / Oxfmt）
- **タイミング**: コミット前（`.vite-hooks/pre-commit` の `mise run check`）、CI
- **設定**: `vite.config.ts`。`eslint/no-unused-vars` はerror、`react/exhaustive-deps` はwarn
- **型チェック**: `npm run type-check` は `tsconfig.app.json` / `tsconfig.node.json` を検証。両方strict、ES2025

### Unit Tests

- **対象**: `src/main/services/`, `src/renderer/hooks/`, Utils
- **ツール**: Vitest
- **命名規則**: `*.test.ts` / `*.test.tsx`
- **要件**:
  - 外部依存（File System, IPC）はモック化
  - Arrange-Act-Assert パターン遵守
  - `describe`, `it`, `expect` 使用

### Integration Tests

- **状態**: 未実装（推奨）。`src/main/ipc/index.ts` のハンドラーと、実ファイルを使うConfigService / ProjectServiceのテストはまだない（現行のService テストはFile Systemをモック化）
- **対象**: IPC通信 (`ipcMain` handler), ConfigService / ProjectService (File I/O)
- **ツール**: Vitest
- **要件**:
  - 実際の Electron API はモック化するが、ハンドラー登録ロジックはテスト
  - ファイル操作は一時ディレクトリを使用 (`os.tmpdir()`)

### E2E Tests

- **対象**:
  - アプリ起動
  - リロード後のコンソールエラーとページエラーの監視
  - Rendererプロセス読み込み
  - 初期状態表示
- **ツール**: PlaywrightのElectron API（現行フィクスチャはelectron-playwright-helpersを使用しない）
- **タイミング**:
  - ローカル: `npm run test:smoke` (手動)
  - pre-push: Unitとdev-mode E2Eのみ
  - GitHub CI: ジョブは定義済みだが `enable_e2e: "false"` で無効
- **実装状況**:
  - ✅ Smoke Test実装
  - ✅ カスタムフィクスチャ（`takeScreenshot` ヘルパー含む）
  - ✅ 開発ビルド対応（`dist-electron/main/index.js`）
  - functionalにワークスペース操作、ナビゲーション、タイル表示、エディタ表示のテストを配置（範囲は「4. E2E テスト」を参照）
  - `mise run e2e` / `mise run ci` は `dev-mode-test.spec.ts` のみ。全体は `mise run test-e2e`
- **ディレクトリ**: `tests/e2e/`
- **設定ファイル**: `tests/e2e/playwright.config.ts`

---

## 3. Unit テスト

### 設定ファイル

**vite.config.ts** の `test` セクション（抜粋）:

```typescript
export default defineConfig({
  test: {
    globals: true,
    environment: 'jsdom',
    include: ['tests/**/*.test.ts', 'tests/**/*.test.tsx'],
    setupFiles: ['./tests/unit/setup.ts'],
    mockReset: true,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html', 'lcov'],
      include: ['src/**/*.ts', 'src/**/*.tsx'],
    },
  },
  resolve: {
    alias: { '@': path.resolve(__dirname, 'src') },
  },
});
```

**tests/unit/setup.ts**:

```typescript
import '@testing-library/jest-dom/vitest';
```

実際のsetupでは `VITE_USE_MOCK_DATA=true` を設定し、jsdomにない `ResizeObserver` も補っています。テストAPIは `vite-plus/test` からimportします。設定全体とcoverage除外対象は `vite.config.ts` を参照してください。

### モックファクトリ (`tests/unit/mocks/adapters.ts`)

DI コンテナに対応したモックファクトリを提供:

```typescript
// Adapter モック
createMockFileSystemAdapter(); // IFileSystemAdapter
createMockOSAdapter(homeDir); // IOSAdapter
createMockShellAdapter(); // IShellAdapter

// Service モック
createMockConfigService(homeDir); // IConfigService
createMockProjectService(); // IProjectService
createMockLauncherService(); // ILauncherService
```

### テストパターン

#### Service テスト例

```typescript
import { describe, it, expect, vi, beforeEach } from 'vite-plus/test';
import { ConfigService } from '@/main/services/ConfigService';
import { createMockFileSystemAdapter, createMockOSAdapter } from '../../mocks/adapters';

describe('ConfigService', () => {
  const TEST_HOME_DIR = '/test/home';
  let mockOsAdapter: ReturnType<typeof createMockOSAdapter>;
  let mockFsAdapter: ReturnType<typeof createMockFileSystemAdapter>;
  let service: ConfigService;

  beforeEach(() => {
    vi.clearAllMocks();
    mockOsAdapter = createMockOSAdapter(TEST_HOME_DIR);
    mockFsAdapter = createMockFileSystemAdapter();
    service = new ConfigService(mockOsAdapter, mockFsAdapter);
  });

  describe('getConfigDir', () => {
    it('should return the correct config directory path', () => {
      expect(service.getConfigDir()).toBe(`${TEST_HOME_DIR}/.agirity`);
    });
  });
});
```

#### React コンポーネントテスト例

```typescript
import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vite-plus/test';
import { LaunchButton } from '@/renderer/components/workspace/LaunchButton';

describe('LaunchButton', () => {
  it('should render launch label', () => {
    render(<LaunchButton onLaunch={() => {}} isLaunching={false} />);
    expect(screen.getByRole('button', { name: 'Launch All' })).toBeEnabled();
  });
});
```

#### Zod スキーマテスト例

`urls` はスキーマ上optionalです。`urls` のないbrowserアイテムはスキーマを通過し、起動時に `LauncherService` が拒否します。スキーマで拒否できるのは、空の `name`、URL形式でない `urls` 要素、許可外の `type` などです。

```typescript
import { describe, it, expect } from 'vite-plus/test';
import { WorkspaceItemSchema } from '@/shared/types';

describe('WorkspaceItemSchema', () => {
  it('should validate app item with path', () => {
    const item = { type: 'app', name: 'VS Code', path: '/Applications/VS Code.app' };
    expect(WorkspaceItemSchema.safeParse(item).success).toBe(true);
  });

  it('should reject browser item with invalid url', () => {
    const item = { type: 'browser', name: 'Docs', urls: ['not-a-url'] };
    expect(WorkspaceItemSchema.safeParse(item).success).toBe(false);
  });

  it('should reject unknown item type', () => {
    const item = { type: 'script', name: 'Evil' };
    expect(WorkspaceItemSchema.safeParse(item).success).toBe(false);
  });
});
```

この例は推奨テストです。現行の `tests/unit/shared/types.test.ts` は型の `category` フィールドを確認するだけで、スキーマの拒否ケースはまだありません。
### npm scripts

```bash
npm run test           # 全 Unit テスト実行
npm run test:watch     # ウォッチモード
npm run test:coverage  # カバレッジ付き実行
```

### テスト対象ファイルの指定

特定のテストファイルは `npx vp test run` にパスを渡して実行します。`npm run test:unit -- <path>` は script 内の `tests/unit` フィルタも残るため、全Unitテストが実行されます（`--runTestsByPath` はサポートされていません）:

```bash
# 複数コンポーネントのテストを実行
npx vp test run tests/unit/renderer/components/MainPanel.test.tsx tests/unit/renderer/components/WorkspaceTabs.test.tsx

# 特定のサービステスト
npx vp test run tests/unit/main/services/ConfigService.test.ts
```

### Lint実行時の注意

`mise run check` が標準です。個別のlint確認にはVite+を使います。生成されたレポートを編集対象に含めないでください:

```bash
# 変更したコンポーネントのみlint
npx vp lint src/renderer/components/workspace/LaunchButton.tsx

# 複数ファイル
npx vp lint src/main/services/ConfigService.ts src/main/services/LauncherService.ts
```

---

## 4. E2E テスト

### 設定ファイル

**tests/e2e/playwright.config.ts**:

```typescript
export default defineConfig({
  testDir: '.',
  timeout: 30000,
  fullyParallel: false,
  workers: 1,
  retries: 2,
  reporter: [
    ['html', { outputFolder: '../results/e2e/html' }],
    ['junit', { outputFile: '../results/e2e/junit.xml' }],
    ['github'],
  ],
  use: {
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  outputDir: '../results/e2e/ss',
});
```

### フィクスチャ

#### 開発ビルド用 (`electron.fixture.ts`)

`npm run prebuild:e2e` はモックデータを無効にして型チェックとVite+ビルドを行います。フィクスチャは `dist-electron/main/index.js` をElectronで直接起動するため、開発サーバーやパッケージ済みアプリは使いません。テストごとに一時ディレクトリを作り、`AGIRITY_CONFIG_DIR` とElectronの `--user-data-dir` をそこに向けます。`workspaceSeed` オプションで起動前に `workspaces.yaml` を用意でき、終了後にディレクトリを削除します。

この分離は設定とElectronプロファイルが対象で、Sentryへの送信を止めるものではありません。送信を避ける場合はmainの起動時とrendererのビルド時の両方でDSNを空にしてください（[開発標準](../development/workflow.md)参照）。

パッケージ済みアプリの検証には別のフィクスチャが必要です。現行の全E2Eもパッケージ配布物の検証ではありません。

### テストカテゴリ

#### Smoke テスト (`tests/e2e/smoke/`)

最低限の動作確認:

- アプリ起動
- リロード後のコンソールエラーとページエラーがないこと
- メインウィンドウ表示
- React アプリ読み込み

```typescript
test('checks renderer errors after reload', async ({ app }) => {
  const window = await app.firstWindow();
  const errors: string[] = [];
  window.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  window.on('pageerror', (error) => errors.push(error.message));
  await window.reload();
  await expect(window.getByRole('heading', { name: 'No Workspaces' })).toBeVisible();
  expect(errors).toEqual([]);
});
```

初回ロードはリスナー登録前に完了している可能性があるため、エラー監視はリロード以降を対象にします。

#### 機能テスト (`tests/e2e/functional/`)

実装済みの範囲:

- `workspace-crud.spec.ts`: 空状態からの作成、名前の検証、作成・編集のキャンセル、編集の保存、名前の前後空白の除去とリロード後の確認
- `navigation.spec.ts`: ワークスペースタブの切り替え、サイドバーの開閉とショートカット、Settingsへの遷移、選択中ワークスペースの編集
- `tool-tiles.spec.ts`: プリセット選択によるタイル表示、一括起動中の表示、長いタブ一覧のキーボード操作。一括起動ではOSのパス起動をスタブ化
- `editor-layout.spec.ts`: 設定・エディタ・追加ダイアログの暗色背景での可読性、小さいウィンドウでのダイアログ操作

未実装の範囲（今後の候補）:

- アイテム追加から実際の外部アプリ起動までのフロー
- 設定変更（現行はSettings画面の表示確認のみ）
- ワークスペース削除、再起動後の永続化確認

テストの存在は実行成功を意味しません。変更時は `mise run test-e2e` の結果を確認してください。

### npm scripts

```bash
npm run test:e2e        # 全E2E（prebuild:e2eを含む）
npm run test:e2e:dev    # dev-mode-test.spec.tsのみ（prebuildを含む）
npm run test:e2e:ui     # Playwright UI モード
npm run test:e2e:debug  # デバッグモード
npm run test:smoke      # Smoke テストのみ
```

---

## 5. セキュリティテスト

### 現状のカバレッジと推奨テスト

| 項目 | 実装の現状 | 既存テスト | 推奨テスト |
| ---- | ---------- | ---------- | ---------- |
| Path Injection | `ShellAdapter.validatePath` はシェルメタ文字（`;`、`&`、`$`、バッククォートなど）を拒否し、`path.resolve` で正規化する。`../` を含むパスや許可ディレクトリ外の実行ファイルは拒否しない | なし（`LauncherService.test.ts` はShellAdapterをモック化） | `ShellAdapter` のメタ文字拒否テスト。traversalを拒否する仕様にする場合は実装と同時にテストを追加 |
| Zod Validation | IPCハンドラーが `WorkspaceItemSchema` / `WorkspaceSchema` で入力を検証 | なし（`types.test.ts` は型の確認のみ） | 上記のスキーマ拒否例、IPCハンドラーが不正入力で `success: false` を返すテスト |
| Protocol Whitelist | `ShellAdapter.openExternal` が `http:` / `https:` / `mailto:` 以外を拒否 | なし | `file:` や `javascript:` が拒否されるテスト |
| 起動時の必須項目 | `LauncherService` がURLのないbrowser、pathのないapp / folder、未知のtypeを拒否 | `LauncherService.test.ts` | 維持 |

### 例: プロトコル制限テスト（推奨）

```typescript
it('should reject disallowed protocols', async () => {
  const adapter = new ShellAdapter(createMockOSAdapter());
  await expect(adapter.openExternal('file:///etc/passwd')).rejects.toThrow('Disallowed protocol');
});
```

`ShellAdapter` は `electron` の `shell` をimportするため、テストでは `vi.mock('electron', ...)` で `shell.openExternal` などをモック化してください。

---

## 6. CI/CD 統合

### 現行パイプライン

`.github/workflows/ci.yml` が実装済みです。以前のCI統合案は現行設定と重複するため、本節に整理しました。

| 経路 | Unit | E2E | ビルド |
| ---- | ---- | --- | ------ |
| pre-commit | なし | なし | なし（`mise run check` のみ） |
| pre-push | 全体 | dev-modeのみ（`e2e`） | E2E用prebuild |
| ローカル `mise run ci` | 全体 | dev-modeのみ | パッケージングあり、前後にclean |
| GitHub CI | coverage付き | 無効 | macOSの `build-ci`（パッケージングなし） |
| Release手動dispatch | 全体 | なし | パッケージングあり |

CIのpush対象は `main` / `develop` / `feat/**` / `fix/**`、PR対象は `main` / `develop` です。ローカル `mise run ci` とGitHub CIは同一ではありません。Linux / Windowsビルドもfeature flagで無効です。

Releaseはタグpushによる自動処理が無効ですが、手動 `workflow_dispatch` は例外です。既定の `dry_run: true` ではReleaseを作成せず、falseの場合は作成処理に進みます。

Droid Auto Review・QAはGitHub上で無効です。YAMLの存在を実行済みの証拠にせず、必要時のみDroid Tagを `@droid` で呼び出します。

### 性能目標

- **起動時間**: < 1000ms
- **レスポンス**: < 100ms (IPC)

これらは目標であり、現在のCIで閾値を自動検証しているという意味ではありません。

### 検証結果の扱い

実行コマンド、結果、未実施の理由をPRに記載します。GitHub CIの成功だけでは全E2E、パッケージ済みアプリ、カバレッジ目標の達成は確認できません。

ローカルの用途別コマンドは「4. E2E テスト」、環境構築と運用状態は [開発標準](../development/workflow.md) を参照してください。

---

## 7. ベストプラクティス

### テスト作成ガイドライン

1. **Arrange-Act-Assert パターン**を遵守
2. **1テスト1アサーション**を心がける
3. **モックは最小限**に（DI で注入されたもののみ）
4. **テスト名は日本語 OK**（何をテストしているか明確に）

### 命名規則

| 種類        | パターン                   | 例                      |
| ----------- | -------------------------- | ----------------------- |
| Unit テスト | `*.test.ts` / `*.test.tsx` | `ConfigService.test.ts` |
| E2E テスト  | `*.spec.ts`                | `app-launch.spec.ts`    |

### テストデータ

- **Unit**: インラインまたは `mocks/` ディレクトリ
- **E2E**: 共通フィクスチャは `fixtures/`、初期ワークスペースは各テストの `workspaceSeed` で指定

---

## 8. トラブルシューティング

### よくある問題

#### E2E テストが起動しない

```bash
# 型チェック・開発ビルドから全E2Eまで実行
mise run test-e2e
```

`dist-electron/main/index.js` の有無とElectronの起動エラーを確認してください。`npm run build` によるパッケージングは前提ではありません。

#### モックがリセットされない

```typescript
// beforeEach で vi.clearAllMocks() を呼ぶ
beforeEach(() => {
  vi.clearAllMocks();
});
```

#### React コンポーネントテストで window API エラー

`tests/unit/setup.ts` の共有モックと既存のコンポーネントテストを参照し、実際に使用する `window` APIをモックしてください。存在しないモジュールへの `vi.mock` は追加しないでください。

---

_最終更新: 2026-12-14_
