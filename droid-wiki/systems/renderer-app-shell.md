# レンダラーアプリシェル

> アクティブコントリビューター: akkytech, Akihide Ito

## 目的

Reactアプリケーション全体のルーティング、状態管理、データ層を管理します。ユーザーインターフェースの骨格を構成し、ビューの切替えとワークスペース操作を統合しています。

## ディレクトリ構成

```
src/renderer/
├── index.tsx              # エントリポイント、StrictMode
├── App.tsx                # ルートコンポーネント、View状態管理
├── index.css              # グローバルスタイル
├── api/
│   └── index.ts           # IPC APIラッパー（Zod検証付き）
├── components/
│   ├── layout/
│   │   ├── AppShell.tsx       # アプリ全体のレイアウト枠
│   │   ├── AppHeader.tsx      # ヘッダーバー
│   │   ├── MainPanel.tsx      # ワークスペース詳細パネル
│   │   ├── WorkspaceLoadState.tsx # 読み込み中・失敗時の表示
│   │   └── EmptyWorkspacePanel.tsx  # ワークスペースなし時
│   ├── workspace/
│   │   ├── LaunchButton.tsx   # 起動ボタン
│   │   ├── LaunchItemCard.tsx # 起動アイテムカード
│   │   ├── PresetChips.tsx    # プリセット選択チップ
│   │   └── WorkspaceSwitcher.tsx  # ワークスペース切替
│   ├── WorkspaceEditor.tsx    # ワークスペース編集
│   ├── ItemEditor.tsx         # アイテム行の操作
│   ├── AddItemModal.tsx       # アイテム追加・編集モーダル
│   └── Settings.tsx           # 設定画面
├── data/
│   └── workspaceDataSource.ts  # データ層（モック/リアル切替）
├── mocks/
│   └── workspaces.ts         # モックデータ
└── lib/
    ├── logger.ts             # レンダラーロガー
    ├── perf.ts               # レンダラーパフォーマンス計測
    └── sentry.ts             # レンダラーSentry統合
```

## 主要抽象化

### View型（ビュールーティング）

```typescript
type View = 'workspace' | 'create' | 'edit' | 'settings';
```

### workspaceDataSource（データ層）

`VITE_USE_MOCK_DATA`環境変数でモックデータとリアルIPCを切り替えます:

| モード | 環境変数              | 動作                                |
| ------ | --------------------- | ----------------------------------- |
| リアル | `false`（デフォルト） | `workspaceApi`経由でIPC通信         |
| モック | `true`                | `MOCK_WORKSPACES`をインメモリで操作 |

## ビュールーティング

```mermaid
graph TD
    APP[App.tsx] --> SHELL[AppShell]
    SHELL --> HEADER[AppHeader]
    HEADER --> WS[WorkspaceSwitcher]
    HEADER --> LB[LaunchButton]
    SHELL --> ROUTER{読み込み状態・activeView}
    ROUTER --> |読み込み中| LOAD[WorkspaceLoading]
    ROUTER --> |workspace・読み込み失敗| ERR[WorkspaceError]
    ROUTER --> |workspace・0件| EMPTY[EmptyWorkspacePanel]
    ROUTER --> |workspace・選択あり| MP[MainPanel]
    ROUTER --> |create / edit| WE[WorkspaceEditor]
    ROUTER --> |settings| SET[Settings]
    MP --> LIC[LaunchItemCard]
    MP --> PC[PresetChips]
```

選択中のワークスペース ID はビューと独立して保持します。編集操作は `edit` に遷移し、作成・編集の `Cancel` や設定の `Done` でワークスペースビューに戻ります。読み込み中またはエラー時はタブバーの新規作成ボタンを表示しません。

## 起動フロー

1. ユーザーがヘッダー（`AppHeader`）の `LaunchButton` をクリック
2. `App.tsx`の`handleLaunch`が、`getPresetItemNames()`で解決した選択中プリセットのアイテム名とともに呼ばれる
3. `selectItemsToLaunch()`でプリセットに基づきアイテムをフィルタリング（未選択は全件、空プリセットは0件）
4. 各アイテムに対して`launcherApi.launchItem()`をIPC呼び出し
5. レスポンスをZodで検証

## データフロー

```
ユーザー操作 → App.tsx (useState) → workspaceDataSource → workspaceApi (IPC) → メインプロセス
```

## 主要ソースファイル

| ファイル                                       | 役割                                             |
| ---------------------------------------------- | ------------------------------------------------ |
| `src/renderer/index.tsx`                       | エントリポイント、ログ初期化                     |
| `src/renderer/App.tsx`                         | ルートコンポーネント、View状態管理、起動ロジック |
| `src/renderer/api/index.ts`                    | IPC APIラッパー（Zod検証）                       |
| `src/renderer/data/workspaceDataSource.ts`     | データ層（モック/リアル切替）                    |
| `src/renderer/components/layout/AppShell.tsx`  | アプリ全体レイアウト                             |
| `src/renderer/components/layout/MainPanel.tsx` | ワークスペース詳細パネル                         |
| `src/renderer/components/WorkspaceEditor.tsx`  | ワークスペース編集フォーム                       |
| `src/renderer/components/layout/WorkspaceLoadState.tsx` | 読み込み中のスケルトンと、失敗時の詳細・再試行 |
