# AI コードレビューチェックリスト

AIエージェントが生成したコードに対するレビュー基準。

検証コマンド・GitHub運用の標準は [開発標準](../development/workflow.md)、テスト設計は [テスト戦略](testing_strategy.md) を参照。

## 1. セキュリティ (Critical)

- [ ] **File Permission**: ファイル書き込み時に `mode: 0o600` (User Read/Write only) を指定しているか？
- [ ] **Path Injection**: ユーザー入力パスに対して `path.normalize()` とディレクトリトラバーサルチェックを行っているか？
- [ ] **Command Injection**: `exec` ではなく `spawn` を使い、引数を配列で渡しているか？
- [ ] **IPC Safety**: `contextIsolation: true`, `nodeIntegration: false` が維持されているか？
- [ ] **Secrets**: ログ出力やコード内に機密情報（APIキー、パスワード）が含まれていないか？

## 2. パフォーマンス

- [ ] **Async I/O**: `fs.readFileSync` などの同期APIを避け、`fs.promises` を使用しているか？
- [ ] **Event Cleanup**: `useEffect` や `ipcMain.on` でリスナーの削除 (removeListener) が実装されているか？
- [ ] **React Render**: 不要な再レンダリングを防ぐため `useCallback`, `useMemo` が適切に使われているか？

## 3. エラーハンドリング

- [ ] **User Feedback**: エラー時にログ出力だけでなく、ユーザーへの通知（Dialog/Toast）があるか？
- [ ] **No Silent Fail**: `catch` ブロックでエラーを握りつぶしていないか？
- [ ] **Retry Logic**: ネットワークや外部プロセス起動失敗時にリトライロジックがあるか？

## 4. コード品質

- [ ] **Type Safety**: `any` 型を避け、適切なインターフェース定義を行っているか？
- [ ] **Naming**: 変数・関数名は具体的で意味のあるものか？ (e.g., `x` -> `filePath`)
- [ ] **Constants**: マジックナンバーやハードコードされた文字列を定数化しているか？

## 5. Electron/React 特有

- [ ] **IPC Types**: IPCチャンネル名と引数が型定義されているか？
- [ ] **State**: Propsのバケツリレーを避け、Contextや適切なState管理を行っているか？
- [ ] **Deprecations**: `remote` モジュールなど、廃止されたAPIを使用していないか？

## 6. 判定基準

### 検証の証拠

- [ ] `mise run check`（Vite+のOxlint / Oxfmt / 型チェック）の結果を確認したか？
- [ ] Unitと変更箇所のテストを確認したか？ `mise run ci` のE2Eはdev-modeのみであることを踏まえ、必要な全E2E（`mise run test-e2e`）の結果も確認したか？
- [ ] coverageレポートを確認したか？ 全体70%以上は設計目標であり、現行設定には数値閾値による自動ゲートがない。
- [ ] GitHub CIの実行対象チェックを確認し、E2E・Droid Auto Review・QAが無効であることを未検証範囲に反映したか？ 必要時のみDroid Tagを `@droid` で依頼する。
- [ ] GitHubのセキュリティ検出結果を確認したか？ Secret scanning / Push protection、CodeQL default setup、Dependabot alerts / security updatesは2026-12-12時点の運用記録で有効だが、実行状況・検出結果は未確定。YAMLの有無やCI成功だけで安全と判断しない。

SonarCloudは撤去済み、Aikidoは不採用。Snykは開発依存に残るが削除は様子見中で、現行のレビュー手順・コマンドには含めない。運用背景は [AKK-160](https://linear.app/akkytech0617/issue/AKK-160) / [AKK-169](https://linear.app/akkytech0617/issue/AKK-169) を参照。

| 判定                | 条件                                                        |
| ------------------- | ----------------------------------------------------------- |
| **Approve**         | Criticalな指摘なし、カバレッジ70%以上を実測で確認、実行対象CI成功、未検証範囲を明記 |
| **Request Changes** | セキュリティ懸念あり、同期I/Oの使用、エラーハンドリング不足 |

_最終更新: 2026-12-14_
