# Git 操作・リリース管理ガイド

日常の開発は [開発ワークフロー](workflow.md)、AI エージェントの委任・報告は
[agent_workflow.md](agent_workflow.md) を参照してください。
ここでは Git の規約と、ローカル検証・タグ push・GitHub Release 公開の違いを扱います。

## 1. ブランチと PR

main への直接 push ではなく、目的ごとのブランチから PR を作成します。
ブランチ作成前には作業ツリーを確認し、未コミットの変更を上書きしないでください。

| 接頭辞 | 用途 | 例 |
| ------ | ---- | -- |
| feature/ または feat/ | 新機能 | feat/browser-url-support |
| fix/ | バグ修正 | fix/app-launch-error |
| docs/ | 文書 | docs/sync-development-workflow |
| refactor/ | リファクタリング | refactor/project-service |
| test/ | テスト | test/add-launcher-tests |
| chore/ | 保守 | chore/update-dependencies |

CI の push 対象は `main`、`develop`、`feat/**`、`fix/**` です。
`feature/**` や `docs/**` は push だけでは CI の対象外ですが、全 PR が対象です。Mac 固有の変更には `macos` ラベルを付けてください。
ブランチ名だけからチェック済みと判断せず、PR の Checks を確認してください。

コミット前は `mise run ci` と差分確認を行い、意図したファイルだけをステージします。
pre-commit は `mise run check`、pre-push は `mise run test` と `mise run e2e` です。
E2E は dev-mode のみで、全体（`mise run test-e2e`）は別途実行します。
GitHub CI の E2E は無効なので、hook を回避しても同等の検証にはなりません。

AI エージェントがコミット・push・PR 作成を行うのはユーザーから指示された場合だけです。
Git の author / committer 設定は勝手に変更しません。
Linear の作業は開始時に In Progress、レビュー依頼時に In Review にします。

## 2. コミットメッセージ: Conventional Commits

```text
<type>(<scope>): <subject>

<body>（任意）

<footer>（任意）
```

| Type | 用途 | 例 |
| ---- | ---- | -- |
| feat | 新機能 | `feat(launcher): add browser URL opening` |
| fix | バグ修正 | `fix(ui): resolve workspace card alignment` |
| docs | 文書 | `docs: update development workflow` |
| style | 整形のみ | `style: format with oxfmt` |
| refactor | リファクタリング | `refactor(service): simplify project creation` |
| test | テスト | `test(launcher): add unit tests` |
| chore | 保守・依存更新 | `chore: update dependencies` |
| ci | CI 設定 | `ci: update workflow actions` |
| perf | 性能改善 | `perf(launcher): optimize app detection` |

scope は launcher、ui、service、ipc、config など、変更箇所を示します。
`update stuff`、`fix bug`、`WIP` のように内容が分からない件名は避けます。
破壊的変更は `!` または `BREAKING CHANGE:` で示します。

この規約は自動バージョンアップを意味しません。
現行 `package.json` に standard-version や commit 用のスクリプトはありません。

## 3. バージョニング

Semantic Versioning（MAJOR.MINOR.PATCH）を判断基準にします。

| 変更内容 | 更新 |
| -------- | ---- |
| 破壊的変更 | MAJOR |
| 後方互換のある新機能 | MINOR |
| 後方互換のある修正 | PATCH |

0.x の互換性や公開範囲もリリース前に合意します。
コミットからの自動判定、CHANGELOG の自動更新、バージョン更新コミットの自動作成は実装されていません。
バージョンを変更する際は `package.json` と `package-lock.json` の整合を確認し、通常の PR でレビューします。
`npm run release -- --release-as ...`、`--first-release`、`--dry-run` は現行のリリース手順ではありません。

## 4. まずローカルで検証する

以下はタグ作成や push を行わない検証です。
`build` 系は成果物を作成し、mise の clean は既存成果物を削除する点に注意してください。

```bash
mise run check
mise run test
mise run test-e2e       # E2E 全体。GUI が必要
mise run build-ci       # clean → 型チェック → vp build
# 配布形式の検証が必要な場合
mise run build          # clean → 型チェック → vp build → electron-builder
```

`mise run ci` は check → test → dev-mode E2E → build と終了後の clean をまとめた入口です。
E2E 全体や配布済みアプリの動作検証を代替するものではありません。

`mise run package` は先に `build` を実行するため、electron-builder を再度呼びます。
ビルド・パッケージ処理は手元の署名情報や環境変数を利用する可能性があります。
公開用の認証情報を不用意に渡さず、実行環境を確認してください。
現行のコマンドに明示的な publish オプションはありませんが、公開済みと報告せず、
生成ファイル・署名状態・実機動作を個別に確認します。

成果物名を固定の独自命名規則と決めつけないでください。
`release.yml` が収集するファイルは `release/*.dmg` と `release/*.zip` です。
期待する形式やアーキテクチャが実際に出力されているか、公開前に確認します。

## 5. npm の release はタグを push する

現行 `package.json` の定義:

```json
{
  "release": "npm run build && git tag -a v$npm_package_version -m \"v$npm_package_version\" && git push origin v$npm_package_version"
}
```

`npm run release` はビルドだけでなく、現在のバージョンの注釈付きタグを作成し、origin に push します。
バージョン更新、CHANGELOG 更新、コミット作成、ブランチの push は行いません。
タグ作成は現在のコミットが対象なので、未コミット変更で作ったビルドとの不一致にも注意が必要です。

実行には公開作業としての明示的な承認が必要です。
作業ツリーがクリーンか、バージョンとコミットが正しいか、同じタグが既に存在しないかを確認してください。
これは standard-version ではなく、追加引数を渡して安全な dry run にすることもできません。

## 6. GitHub Release の現在の状態

`.github/workflows/release.yml` にはタグ push（v*.*.*）と `workflow_dispatch` が定義されています。
ただし `check-enabled` 内の `ENABLE_RELEASE='false'` により、
タグ push からの後続処理は現在無効です。タグを push しただけでは配布物は公開されません。

一方、手動 `workflow_dispatch` はこの無効フラグの例外です。

| 起動方法 | 後続ビルド | GitHub Release 作成 |
| -------- | ---------- | ------------------- |
| タグ push（現在の設定） | スキップ | スキップ |
| 手動 dispatch、`dry_run: true`（既定） | 実行 | スキップ |
| 手動 dispatch、`dry_run: false` | 実行 | 作成処理へ進む |

手動の dry run もリモートでビルド・パッケージングし、Artifact をアップロードします。
「何も実行しないプレビュー」ではありません。公開しない検証はまずローカルで行います。
手動実行する場合も承認を得て、選択 ref と dry_run の値を確認します。
公開時はリリース対象のタグ ref を明示的に選び、ブランチ ref のまま実行しないでください。
ワークフロー側に、手動実行の ref と package.json のバージョンを照合する専用チェックはありません。

### ジョブと公開内容

1. `check-enabled`: 有効化条件を判定。
2. `validate`: `mise run check` と `mise run test`。
3. `build-and-release`: macOS で `mise run package`、dmg / zip を release-mac Artifact に保存（30 日）。
4. `create-release`: 公開条件を満たした場合に Artifact を取得し、GitHub Release を作成。

Release は `draft: false`、`generate_release_notes: true` です。
ref 名に `-` がある場合は prerelease 扱いになります。
Release Notes は GitHub が生成するもので、CHANGELOG.md からの自動生成ではありません。
create-release は `contents: write` と組み込みの `secrets.GITHUB_TOKEN` を使います。
build-and-release の `GH_TOKEN` も同じ組み込みトークンを渡します。

macOS の署名・公証用の `CSC_LINK`、`CSC_KEY_PASSWORD`、`APPLE_ID`、
`APPLE_APP_SPECIFIC_PASSWORD` の指定はコメントアウトされています。
署名・公証が有効化済みとは扱いません。将来有効にする場合は、秘密の保管先・権限・配布要件を確認します。
鍵・証明書・公証情報をリポジトリ、PR 本文、ログに含めないでください。

## 7. 公開前の確認

- [ ] 対象コミット・バージョン・タグの一致を確認した
- [ ] 作業ツリーがクリーンで、意図した差分だけがレビューされている
- [ ] check / Unit / E2E 全体 / ビルドの結果と未確認事項を記録した
- [ ] 成果物、対象 OS / アーキテクチャ、署名・公証の状態、実機動作を確認した
- [ ] リリースノートと既知の問題を確認した
- [ ] タグ push / 手動 dispatch / 公開の操作範囲について承認を得た
- [ ] 手動実行なら対象タグ ref と dry_run を再確認した

公開操作が失敗した場合、タグの削除・付け直し・force-push を自動で試しません。
タグ・Release・Artifact のどこまで作成されたかを調べ、既存利用者への影響を確認して対応を決めます。

## 8. ホットフィックスとトラブル対応

重大な不具合でも通常の fix/ ブランチ・テスト・PR レビューを通します。
マージ後の公開は上記の承認・検証と同じ手順です。
存在しない `npm run commit` や、standard-version のオプションには依存しません。

| 問題 | 対応 |
| ---- | ---- |
| バージョンが意図と違う | package.json / package-lock.json、対象コミット、タグを確認。自動判定はない |
| タグが既にある | 上書きせず、既存タグのコミットと公開状況を確認して判断を仰ぐ |
| タグ push 後にビルドされない | 現在は後続処理が無効。手動公開へ独断で切り替えない |
| ビルド失敗 | 型チェック、vp build、electron-builder のどこかを切り分ける |
| 成果物がない | 実際の出力先・形式と release.yml の収集パターンを照合 |
| 署名・公証が未確認 | 公開可能と判断しない。現行 YAML はコメント状態 |
| 秘密を含めた | 作業を止めて関係者に連絡。失効・再発行を優先し、履歴改変は独断で行わない |

依存関係・キャッシュを一括削除する前に、同じタスクで再現し、エラーを確認してください。
コミット禁止物と `.gitignore` の実際の範囲は [開発ワークフロー](workflow.md#6-コミットしてはいけないもの) にまとめています。

---

最終確認: 2026-12-14
