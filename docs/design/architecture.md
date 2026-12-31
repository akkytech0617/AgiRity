# AgiRity Architecture (Phase 1)

## 1. Overview

AgiRity is an Electron-based desktop application built with React and TypeScript.
It follows a standard Electron multi-process architecture with strict separation of concerns.

This document describes the implementation checked on 2026-12-14. Setup, validation, Git hooks, and repository security/review policy are maintained in the [development workflow](../development/workflow.md). Product requirements may include features not implemented yet.

```mermaid
graph TD
    User[User] --> UI[Renderer Process (React)]
    UI -- IPC (Invoke) --> Main[Main Process (Node.js)]
    Main -- IPC (Result) --> UI

    subgraph "Main Process"
        Handler[IPC Handlers]
        Service_Proj[Project Service]
        Service_Launcher[Launcher Service]
        Service_Config[Config Service]

        Handler --> Service_Proj
        Service_Proj --> Service_Config
        Handler --> Service_Launcher
    end

    subgraph "External System"
        FS[File System (~/.agirity)]
        OS[Electron shell APIs / child_process.spawn]
    end

    Service_Config -- Read/Write --> FS
    Service_Launcher -- Spawn --> OS
```

---

## 2. Core Components

### 2.1 Renderer Process (Frontend)

- **Tech Stack**: React 19、HTML、TypeScript 7、Tailwind CSS 4、Lucide、Vite+。デザイントークンは `src/renderer/index.css` の `@theme` で定義。
- **Role**: Presentation layer only. No direct file system access or shell execution.
- **State Management**: React Hooks in `App.tsx` and components.
- **Data Access**: `workspaceDataSource` uses IPC-backed YAML persistence by default. `VITE_USE_MOCK_DATA=true` explicitly enables in-memory mock workspaces.
- **Communication**: Calls `window.workspaceApi` / `window.launcherApi` via Context Bridge.

### 2.2 Main Process (Backend)

- **Tech Stack**: Electron 45's bundled Node.js runtime, TypeScript, Electron API. The development/CI Node.js version is separately pinned to 26 in `mise.toml`.
- **Role**: Business logic, system operations, data persistence.

#### Architecture Pattern: Dependency Injection with Adapters

Main Process は **Adapter パターン** と **DI コンテナ** を使用してテスタビリティと保守性を確保しています。

```mermaid
graph TD
    subgraph "DI Container (container.ts)"
        Container[createContainer]
    end

    subgraph "Adapters (外部依存の抽象化)"
        IFS[IFileSystemAdapter]
        IOS[IOSAdapter]
        ISH[IShellAdapter]
        IAPP[IAppAdapter]
    end

    subgraph "Services (ビジネスロジック)"
        Config[ConfigService]
        Project[ProjectService]
        Launcher[LauncherService]
    end

    Container --> IFS
    Container --> IOS
    Container --> ISH
    Container --> IAPP
    Container --> Config
    Container --> Project
    Container --> Launcher

    Config --> IFS
    Config --> IOS
    Project --> Config
    Project --> IFS
    Launcher --> ISH
    Launcher --> Config
    Launcher --> IAPP
```

#### Adapters (`src/main/adapters/`)

外部依存（ファイルシステム、OS、シェル）を抽象化し、テスト時にモックに差し替え可能にします。

| Adapter             | Interface            | 役割                                                                      |
| ------------------- | -------------------- | ------------------------------------------------------------------------- |
| `FileSystemAdapter` | `IFileSystemAdapter` | `fs.promises` のラッパー (mkdir, readFile, writeFile)                     |
| `OSAdapter`         | `IOSAdapter`         | `os` モジュールのラッパー (homedir)                                       |
| `ShellAdapter`      | `IShellAdapter`      | Electron shell API + spawn のラッパー (openExternal, openPath, launchApp) |
| `AppAdapter`        | `IAppAdapter`        | macOSのPlistBuddy / sipsによるアイコン取得、HTTPS favicon取得 |

#### Services (`src/main/services/`)

1.  **ConfigService**
    - **Responsibility**: 設定ディレクトリ（既定 `~/.agirity/`、`AGIRITY_CONFIG_DIR` で変更可能）の管理
    - **Methods**: `getConfigDir()`, `getWorkspacesFilePath()`, `ensureConfigDir()`, `expandTilde()`
    - **Dependencies**: `IOSAdapter`, `IFileSystemAdapter`

2.  **ProjectService**
    - **Responsibility**: ワークスペースの CRUD 操作と永続化
    - **Methods**: `loadWorkspaces()`, `getWorkspace()`, `saveWorkspace()`, `deleteWorkspace()`
    - **Security**: Zod スキーマでバリデーション
    - **Dependencies**: `IConfigService`, `IFileSystemAdapter`

3.  **LauncherService**
    - **Responsibility**: アプリ、ブラウザ、フォルダの起動とアイコン取得
    - **Methods**: `launchItem()`, `getItemIcon()`（公開）、`launchApp()`, `launchBrowser()`, `launchFolder()`（内部）
    - **Security**: パス検証、プロトコルホワイトリスト
    - **Dependencies**: `IShellAdapter`, `IConfigService`, `IAppAdapter`

Batch launching is orchestrated in `App.tsx`, not `ProjectService`: it selects preset items and awaits each launch request in workspace array order. `waitTime` and `dependsOn` are persisted but not interpreted. Awaiting a request does not detect application readiness. Singleton detection and forced new windows are not implemented.

Apps without a folder and folder items use `shell.openPath`; browser URLs use `shell.openExternal` (the default browser). Apps with a folder use direct `spawn(appPath, [folder])`, not `open -a`; macOS `.app` bundle folder launching is not verified. See [supported apps](../implementation/supported_apps.md) for historical checks and limitations.

#### DI Container (`src/main/container.ts`)

```typescript
// 本番環境
const container = createContainer();

// テスト環境（モック注入）
const container = createContainer({
  fileSystem: mockFileSystem,
  os: mockOS,
});
```

---

## 3. IPC Design (Inter-Process Communication)

We use **Two-way IPC (invoke/handle)** for all operations.

### IPC Channels (`src/shared/types.ts`)

| Channel | Type | Args | Return | Description |
| ------- | ---- | ---- | ------ | ----------- |
| `launcher:launchItem` | Invoke | `WorkspaceItem` | `LaunchResult` | Launch single item |
| `launcher:getItemIcon` | Invoke | `WorkspaceItem` | `IconResult` | Get icon or fallback name |
| `workspace:load` | Invoke | - | `WorkspaceResult` | `data`: workspace array |
| `workspace:get` | Invoke | `id: string` | `WorkspaceResult` | `data`: workspace or null |
| `workspace:save` | Invoke | `Workspace` | `WorkspaceResult` | Create or update; no data |
| `workspace:delete` | Invoke | `id: string` | `WorkspaceResult` | `data`: deletion boolean (`false` if missing) |

### Result Types

```typescript
interface LaunchResult {
  success: boolean;
  error?: string;
}

interface IconResult {
  success: boolean;
  data?: string;
  error?: string;
}

interface WorkspaceResult {
  success: boolean;
  data?: Workspace | Workspace[] | null | boolean;
  error?: string;
}
```

### Renderer API (`src/renderer/api/index.ts`)

Preload script で以下の API を `window` に公開:

```typescript
window.launcherApi.launchItem(item); // → LaunchResult
window.launcherApi.getItemIcon(item); // → IconResult
window.workspaceApi.load(); // → WorkspaceResult (data: Workspace[])
window.workspaceApi.get(id); // → WorkspaceResult (data: Workspace | null)
window.workspaceApi.save(workspace); // → WorkspaceResult (no data)
window.workspaceApi.delete(id); // → WorkspaceResult (data: boolean)
```

**Security Rules (Context Isolation):**

- Preload script exposes **only** specific API methods, not the entire `ipcRenderer`.
- IPC handlers validate item/workspace payloads and IDs with the shared Zod schemas before processing.
- The Renderer API validates response envelopes; `WorkspaceResultSchema.data` is permissive, not a fully validated workspace payload. Form validation is separate.

---

## 4. Data Storage

- **Format**: YAML (`schemaVersion: 1`; see the Phase 1 [design decisions](adrs_phase1.md))
- **Location**: `~/.agirity/workspaces.yaml`
- **Override**: `AGIRITY_CONFIG_DIR` changes the directory containing `workspaces.yaml`.
- **Writes**: `ProjectService` writes directly to the file. Automatic `.bak` backups, atomic writes, and recovery are not implemented.
- **Validation**: File loading uses local schemas in `ProjectService.ts`; IPC uses the stricter shared schemas in `src/shared/types.ts`.

---

## 5. Logging & Error Monitoring

### Overview

AgiRity は **electron-log** と **Sentry** を組み合わせて、ログ出力とエラー監視を実現しています。

```mermaid
graph LR
    subgraph "Main Process"
        ML[electron-log/main]
        MS[Sentry Main]
    end

    subgraph "Renderer Process"
        RL[electron-log/renderer]
        RS[Sentry Renderer]
    end

    subgraph "Output"
        File[electron-log default log directory / main.log]
        Console[Console]
        SentryLogs[Sentry Logs]
        SentryIssues[Sentry Issues]
    end

    ML --> File
    ML --> Console
    ML --> MS
    MS --> SentryLogs
    MS --> SentryIssues

    RL --> Console
    RL --> RS
    RS --> SentryLogs
    RS --> SentryIssues
```

### electron-log Configuration (`src/main/lib/logger.ts`, `src/renderer/lib/logger.ts`)

The file name and rotation are configured, but the log directory is not overridden to `~/.agirity/logs`; electron-log chooses its platform/application default.

| 設定項目      | Development | Production |
| ------------- | ----------- | ---------- |
| File level    | `debug`     | `info`     |
| Console level | `debug`     | `warn`     |
| Max file size | 5MB         | 5MB        |
| Max files     | 3           | 3          |

### Sentry Integration (`src/main/lib/sentry.ts`, `src/renderer/lib/sentry.ts`)

| 機能                 | 説明                               |
| -------------------- | ---------------------------------- |
| `sendLog()`          | ログを Sentry Logs に送信          |
| `captureIssue()`     | 警告/エラーを Sentry Issues に送信 |
| `captureException()` | 例外を Sentry Issues に送信        |
| `flushSentry()`      | アプリ終了前にバッファをフラッシュ |

### Environment Variables

| 変数名             | プロセス | 説明                              |
| ------------------ | -------- | --------------------------------- |
| `SENTRY_DSN`       | Main     | Main プロセス用 Sentry DSN        |
| `VITE_SENTRY_DSN`  | Renderer | Renderer プロセス用 Sentry DSN    |
| `VITE_APP_VERSION` | Renderer | アプリバージョン (リリース識別用) |

**Note**: DSN が未設定の場合、Sentry 機能は自動的に無効化されます。

---

## 6. Security Considerations

1. **Window isolation**: `nodeIntegration: false`, `contextIsolation: true`. Packaged UI loads a local file; development loads `VITE_DEV_SERVER_URL`.
2. **Paths**: `ConfigService` expands `~/`; `ShellAdapter` rejects selected shell metacharacters and resolves paths. It does not enforce a home-directory allowlist or reject every relative/traversal path. Stronger path restrictions remain a design concern, not an existing guarantee.
3. **Execution**: `ShellAdapter` uses `spawn` without a shell. `AppAdapter` uses `execFile` for fixed macOS icon tools.
4. **External URLs**: Opening is restricted to `http:`, `https:`, and `mailto:`. Favicon fetching uses HTTPS with DNS/private-address checks, redirect and size limits. Third-party fallback requires `AGIRITY_ALLOW_EXTERNAL_FAVICONS=true`.

Repository scanning and review controls are documented separately in the [development workflow](../development/workflow.md); they are not application runtime controls.

---

## 7. Directory Structure

```
src/
├── main/                           # Electron メインプロセス
│   ├── index.ts                    # Entry point
│   ├── preload.ts                  # Context Bridge
│   ├── container.ts                # DI コンテナ
│   ├── adapters/                   # 外部依存の抽象化
│   │   ├── interfaces.ts           # Adapter インターフェース
│   │   ├── FileSystemAdapter.ts    # fs.promises ラッパー
│   │   ├── OSAdapter.ts            # os モジュールラッパー
│   │   ├── ShellAdapter.ts         # Electron shell + spawn ラッパー
│   │   └── AppAdapter.ts           # アプリアイコン・favicon取得
│   ├── services/                   # ビジネスロジック
│   │   ├── interfaces.ts           # Service インターフェース
│   │   ├── ConfigService.ts        # 設定ディレクトリ管理
│   │   ├── ProjectService.ts       # ワークスペース CRUD
│   │   └── LauncherService.ts      # アプリ/URL/フォルダ起動
│   ├── ipc/                        # IPC ハンドラー
│   │   └── index.ts                # チャンネル登録
│   └── lib/                        # ユーティリティ
│       ├── logger.ts               # electron-log 初期化
│       └── sentry.ts               # Sentry 統合
├── renderer/                       # React フロントエンド
│   ├── index.tsx                   # Entry point
│   ├── App.tsx                     # ルートコンポーネント
│   ├── index.css                   # グローバルスタイル
│   ├── components/                 # UI コンポーネント
│   │   ├── layout/                 # AppShell、WorkspaceTabs、SideDrawer、MainPanel、EmptyWorkspacePanel
│   │   ├── workspace/              # PresetChips、LaunchItemCard、LaunchButton
│   │   ├── WorkspaceEditor.tsx     # ワークスペース作成・編集
│   │   ├── WorkspaceList.tsx       # 一覧・エラー表示
│   │   ├── ItemEditor.tsx          # アイテム編集
│   │   ├── AddItemModal.tsx        # アイテム追加モーダル
│   │   ├── ToolsRegistry.tsx       # ツールレジストリ (Phase 2)
│   │   ├── MCPServers.tsx          # MCP サーバー設定 (Phase 2)
│   │   └── Settings.tsx            # アプリ設定
│   ├── api/                        # IPC 抽象化レイヤー
│   │   └── index.ts                # launcherApi / workspaceApi
│   ├── data/
│   │   └── workspaceDataSource.ts  # IPC永続化 / 明示的なモック切替
│   ├── mocks/
│   │   └── workspaces.ts           # モックデータ
│   └── lib/                        # ユーティリティ
│       ├── logger.ts               # electron-log 初期化
│       └── sentry.ts               # Sentry 統合
└── shared/                         # Main/Renderer 共有
    ├── types.ts                    # 型定義 + Zod スキーマ + IPC チャンネル
    └── lib/
        └── logging/
            └── config.ts           # ロギング設定定数
```

---

## 8. UI Architecture

### 8.1 View Structure

The active UI uses `AppShell`, workspace tabs, a side drawer, and `MainPanel`:

```text
WorkspaceTabs: [Toggle sidebar] [Workspace tabs] [+]
SideDrawer: [Edit workspace] [Settings]
MainPanel:
  Workspace name / item count                 [Launch All / Launch <preset>]
  PresetChips (when presets exist)
  LaunchItemCard grid (automatic columns, minimum 200px)
```

`WorkspaceTabs` selects workspaces and starts creation; it has no launch button. `MainPanel` shows All and each preset with item counts only when presets exist. Items outside the selected preset remain visible, dimmed, and clickable. The right-side button launches all items or the selected preset; batch progress appears only on that button. Clicking a tile launches one item, showing `Opening…` and, only on success, `Opened` for about two seconds. Any wait time shown is informational; launching does not wait.

`AppShell` overlays the side drawer on the main content; Toggle sidebar or ⌘B (Ctrl+B on Windows/Linux) opens or closes it, while Escape or clicking the backdrop closes it. The shortcut is disabled while typing. The drawer is the only entry point for editing and also contains settings; workspace search and filtering are not implemented. Tools Registry and MCP components/routes remain for future work but have no menu entries.

The old `WorkspaceDetail` / `PresetCard` / `ToolCard` components remain in the tree; they are not the current detail view mounted by `App.tsx`.

### 8.2 View Types

Navigation is handled via a discriminated union `View` type:

| View Type            | Description                                     |
| -------------------- | ----------------------------------------------- |
| `home`               | Workspace list, empty state, or load error/retry |
| `workspace`          | Workspace detail view with presets and items    |
| `workspace-editor`   | Shared create/edit form; optional workspace ID  |
| `tools`              | Tools Registry (Phase 2 placeholder)            |
| `mcp`                | MCP Servers configuration (Phase 2 placeholder) |
| `settings`           | Static Startup/Theme display and a future-updates notice; no setting changes or persistence |

On initial load, the first loaded workspace is selected (no fixed ID). An empty list shows a creation prompt. A load failure shows an error with retry. After a confirmed deletion in Edit Workspace, the app selects the tab to the right, falling back to the left or the creation prompt. A failed deletion keeps the confirmation dialog open for retry or cancellation.

### 8.3 Component Responsibilities

| Component                               | Responsibility                                             |
| --------------------------------------- | ---------------------------------------------------------- |
| `App.tsx`                               | View state管理、遷移ロジック、ワークスペース初期化         |
| `AppShell`                              | 全体レイアウト、サイドバーの開閉・ショートカット管理       |
| `WorkspaceTabs` / `SideDrawer`          | ワークスペース選択・新規作成、編集・設定の入口             |
| `MainPanel` / `PresetChips`              | 詳細、プリセット選択、一括起動、起動アイテム一覧           |
| `LaunchItemCard`                        | アイテムの表示と単体起動                                   |
| `WorkspaceEditor`                       | 作成・編集フォーム、アイテムCRUD、バリデーション           |
| `ItemEditor`                            | 個別アイテム設定、上下ボタンによる並べ替え                 |
| `workspaceDataSource`                   | IPC経由の永続化と明示的なモックモードの切替                 |

---

_Last updated: 2026-12-14_
