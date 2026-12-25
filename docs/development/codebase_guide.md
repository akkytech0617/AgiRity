# AgiRity コードベース構造ガイド

## プロジェクト概要

**AgiRity** は「3秒で作業開始」を目指すワークスペース管理ツールです。  
プロジェクト作業に必要なアプリ（IDE、ブラウザ、フォルダ等）を自動起動します。

**技術スタック**: Electron + React + TypeScript + Tailwind CSS

セットアップ・検証・Git hooks・レビュー運用は[開発ワークフロー](workflow.md)を参照してください。この文書はコードの配置と実装上の注意点を扱います。

---

## ディレクトリ構造

```text
src/
├── main/              # 🔧 Electronバックエンド（Node.js環境）
│   ├── index.ts       # メインプロセスのエントリーポイント
│   ├── preload.ts     # Preloadスクリプト（IPC橋渡し）
│   ├── container.ts   # DIコンテナ
│   ├── services/      # ビジネスロジック
│   │   ├── LauncherService.ts   # アプリ起動ロジック ⭐重要
│   │   ├── ConfigService.ts     # 設定管理
│   │   └── ProjectService.ts    # プロジェクト管理
│   ├── ipc/
│   │   └── index.ts   # IPCハンドラー登録 ⭐重要
│   ├── adapters/      # 外部依存の抽象化
│   │   ├── ShellAdapter.ts      # シェルコマンド実行
│   │   ├── FileSystemAdapter.ts # ファイル操作
│   │   ├── OSAdapter.ts         # OS固有機能
│   │   └── AppAdapter.ts        # アプリアイコン・favicon取得
│   └── lib/           # ユーティリティ
│       ├── logger.ts  # ロギング
│       └── sentry.ts  # エラー監視
│
├── renderer/          # 🎨 Reactフロントエンド
│   ├── index.tsx      # Rendererエントリーポイント
│   ├── App.tsx        # メインアプリコンポーネント ⭐重要
│   ├── components/    # UIコンポーネント
│   │   ├── layout/             # AppShell、WorkspaceTabs、SideDrawer、MainPanel、EmptyWorkspacePanel
│   │   ├── workspace/          # PresetChips、LaunchItemCard、LaunchButton
│   │   ├── WorkspaceEditor.tsx # 作成・編集の共通フォーム
│   │   ├── WorkspaceList.tsx   # 一覧・読み込みエラー表示
│   │   ├── ItemEditor.tsx       # アイテム編集
│   │   ├── AddItemModal.tsx     # アイテム追加モーダル
│   │   ├── Settings.tsx         # 設定画面
│   │   ├── ToolsRegistry.tsx    # ツール登録画面
│   │   └── MCPServers.tsx       # MCPサーバー画面
│   ├── api/
│   │   └── index.ts   # IPC抽象化レイヤー ⭐重要
│   ├── data/
│   │   └── workspaceDataSource.ts # 永続化APIとモックモードの切替
│   ├── mocks/
│   │   └── workspaces.ts       # モックデータ
│   ├── utils.ts       # ユーティリティ（cn関数）
│   └── lib/           # フロント側ユーティリティ
│
└── shared/            # 🔗 共通コード
    └── types.ts       # 型定義・スキーマ ⭐重要
```

上記は主要ファイルの抜粋です。`WorkspaceDetail.tsx` など旧UIのコンポーネントも残っていますが、現在の `App.tsx` は `layout/MainPanel.tsx` を使用します。テストは `tests/unit/` と `tests/e2e/` にあります。

---

## アーキテクチャの流れ

```text
┌─────────────────┐     IPC      ┌─────────────────┐
│   Renderer      │◄────────────►│     Main        │
│   (React)       │              │   (Node.js)     │
├─────────────────┤              ├─────────────────┤
│  App.tsx        │              │  ipc/index.ts   │
│      ↓          │              │      ↓          │
│  api/index.ts   │──invoke──────│  LauncherService│
│  (launcherApi)  │              │  ConfigService  │
└─────────────────┘              └─────────────────┘
                                        ↓
                                 ┌─────────────────┐
                                 │   Adapters      │
                                 │  (Shell, FS)    │
                                 └─────────────────┘
```

---

## ケース別：どのファイルを編集するか

### 1. UIを変更したい場合

| やりたいこと                             | 編集ファイル                                  |
| ---------------------------------------- | --------------------------------------------- |
| 全体レイアウト変更                       | `src/renderer/components/layout/AppShell.tsx` |
| サイドバー・編集と設定の入口             | `src/renderer/components/layout/SideDrawer.tsx` |
| ワークスペース選択・新規作成             | `src/renderer/components/layout/WorkspaceTabs.tsx` |
| ワークスペース詳細・プリセット           | `src/renderer/components/layout/MainPanel.tsx` |
| アイテムタイル・単体起動表示             | `src/renderer/components/workspace/LaunchItemCard.tsx` |
| 一括起動ボタン・進捗表示                 | `src/renderer/components/workspace/LaunchButton.tsx` |
| ワークスペース作成・編集                 | `src/renderer/components/WorkspaceEditor.tsx` |
| アイテム編集UI                           | `src/renderer/components/ItemEditor.tsx`      |
| ビュータイプ・状態管理・遷移             | `src/renderer/App.tsx`                        |

### 2. バックエンドのロジック変更

| やりたいこと            | 編集ファイル                                    |
| ----------------------- | ----------------------------------------------- |
| アプリ起動方法の変更    | `src/main/services/LauncherService.ts`          |
| 設定の読み書き          | `src/main/services/ConfigService.ts`            |
| ワークスペースのYAML読込・保存 | `src/main/services/ProjectService.ts` |
| モックと永続化の切替    | `src/renderer/data/workspaceDataSource.ts` |
| 新しいIPCチャンネル追加 | `src/main/ipc/index.ts` + `src/shared/types.ts` |
| シェルコマンド実行方法  | `src/main/adapters/ShellAdapter.ts`             |
| ファイル操作            | `src/main/adapters/FileSystemAdapter.ts`        |

### 3. 新機能追加のパターン

```
1. src/shared/types.ts     → 型・スキーマ定義
2. src/main/services/      → ビジネスロジック実装
3. src/main/ipc/index.ts   → IPCハンドラー登録
4. src/renderer/api/       → フロント側API抽象化
5. src/renderer/components → UI実装
6. src/renderer/App.tsx    → ルーティング追加
```

### 4. データモデル変更

| やりたいこと            | 編集ファイル                                           |
| ----------------------- | ------------------------------------------------------ |
| Workspaceの項目追加     | `src/shared/types.ts` (WorkspaceSchema)                |
| WorkspaceItemの項目追加 | `src/shared/types.ts` (WorkspaceItemSchema)            |
| 新しいIPC型の追加       | `src/shared/types.ts` (IPC_CHANNELS, インターフェース) |

---

## 絶対に見ておくべきファイル（Top 5）

### 1. `src/shared/types.ts`

**理由**: 全ての型定義がここにある。Zodスキーマでバリデーションも行う。

- `Workspace`, `WorkspaceItem` の構造
- IPC通信のチャンネル定義 (`IPC_CHANNELS`)
- APIインターフェース (`ILauncherApi`, `IWorkspaceApi`)

### 2. `src/main/services/LauncherService.ts`

**理由**: コアビジネスロジック。アプリ・ブラウザ・フォルダの起動処理。

- `launchItem()` - アイテム種別に応じて起動
- `launchApp()`, `launchBrowser()`, `launchFolder()`
- `getItemIcon()` - `AppAdapter` 経由のアイコン取得（失敗時はフォールバック）

### 3. `src/main/ipc/index.ts`

**理由**: フロント↔バックエンド通信の全ハンドラー。

- `setupIpcHandlers()` - 全IPCハンドラーを登録
- 新機能追加時は必ずここにハンドラー追加

### 4. `src/renderer/App.tsx`

**理由**: Reactアプリのメイン。状態管理と画面遷移。

- `View` の判別可能なunion型で画面管理
- `workspaceDataSource` でロード・保存（通常はIPC経由のYAML永続化）
- 各種ハンドラー関数

### 5. `src/renderer/api/index.ts`

**理由**: フロントからバックエンドを呼ぶ際の抽象化レイヤー。

- `launcherApi.launchItem()` - アイテム起動
- `workspaceApi.load/save/get/delete()` - ワークスペース操作

---

## 開発時の注意点

### コーディング規約

- **Oxlint / Oxfmt**: `vite.config.ts` の `lint` と `fmt`（`vp check`）
- **TypeScript**: strict mode、`any`禁止
- **コミット**: Conventional Commits (`feat:`, `fix:`, `docs:`)

### 実装上の注意点

- `VITE_USE_MOCK_DATA=true` の場合のみモックデータを使用し、変更はメモリ内に保持します。通常は `~/.agirity/workspaces.yaml` に保存します。
- `AGIRITY_CONFIG_DIR` で設定ディレクトリを変更できます。テスト時は個人の設定と分離してください。
- `waitTime` / `dependsOn` は保存・編集できますが、起動処理は解釈しません。順次起動は `App.tsx` の配列順です。
- ワークスペース削除APIはありますが、現行UIに削除操作はありません。
- `ProjectService` はYAMLを直接書き込みます。自動バックアップ・原子的な書き込みは未実装です。
- ユニットテストとE2Eは実装済みです。カバレッジ値は `mise run coverage` の測定結果で確認し、固定値として扱いません。

### 関連ドキュメント

実装前に必ず確認すべきドキュメント:

- [docs/design/architecture.md](../design/architecture.md) - アーキテクチャ詳細
- [docs/product/domain_glossary.md](../product/domain_glossary.md) - 用語定義
- [docs/development/code_quality_rules.md](./code_quality_rules.md) - コード品質ルール

---

## 開発コマンド

[開発ワークフロー](workflow.md)を正本とします。静的検証は `mise run check`、ユニットテストは `mise run test` です。`mise run e2e` / `mise run ci` はdev-mode E2Eのみで、pre-pushも `mise run test` の後に `mise run e2e` を実行します。Electron E2E全体は `mise run test-e2e` です。

---

## UI構造の最新状況

### ワークスペース切替UI

読み込み後、最初のワークスペースを自動選択します（固定IDではありません）。空の場合は作成案内、読込失敗時はエラーと再試行を表示します。上部のワークスペースタブから選択、＋から新規作成できます。

```
WorkspaceTabs: [Toggle sidebar] [Workspace tabs] [+]
SideDrawer: [Edit workspace] [Settings]
Content: MainPanel（またはWorkspaceEditor等）
```

サイドバーはメイン領域に重なり、編集・設定の入口のみを表示します。`AppShell` で Toggle sidebar または ⌘B（Windows/LinuxはCtrl+B）によって開閉し、Esc または背景クリックで閉じます。入力中はショートカットを無効にします。検索・フィルタは未実装です。

### MainPanel の構成

- ワークスペース名・アイテム数と、右側の `Launch All` または `Launch <プリセット名>` ボタン。一括起動の進捗はボタン内にのみ表示
- プリセットがある場合のみ、件数付きの `All` と各プリセットの選択チップを表示。対象外のアイテムも薄く表示し、クリック可能
- 起動アイテムを200px以上の自動列タイルで表示。単体クリック時は `Opening…`、成功時のみ約2秒間 `Opened` を表示
- 待機時間は表示のみで、起動処理では待機しない。編集はサイドドロワーからのみ行う

### View型の構成

```typescript
type View =
  | { type: 'home' } // 一覧・空状態
  | { type: 'workspace'; id: string } // ワークスペース詳細
  | { type: 'workspace-editor'; id?: string } // IDなしで新規作成
  | { type: 'tools' } // 将来用ビュー
  | { type: 'mcp' } // 将来用ビュー
  | { type: 'settings' }; // アプリ設定
```

---

`tools` / `mcp` のコンポーネントと遷移コードは残っていますが、サイドバーに入口はありません。

_Last updated: 2026-12-14_
