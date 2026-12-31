# AgiRity

[![CI](https://github.com/akkytech0617/AgiRity/actions/workflows/ci.yml/badge.svg)](https://github.com/akkytech0617/AgiRity/actions/workflows/ci.yml)
[![Release](https://github.com/akkytech0617/AgiRity/actions/workflows/release.yml/badge.svg)](https://github.com/akkytech0617/AgiRity/actions/workflows/release.yml)

> Start working in 3 seconds, not 3 minutes

[English](README.md)

## 概要

毎朝の「VS Code開いて、Slack開いて、ブラウザでGitHub開いて...」という"儀式"に疲れていませんか？

AgiRityは、プロジェクトや作業ごとにワークスペースを定義し、必要なアプリを一覧化、ワンクリック起動できるワークスペース管理ツールです。

## 機能

- **ワークスペース管理** - ワークスペースの作成・編集とローカルYAMLへの保存
- **アプリ管理** - 利用するアプリをワークスペースごとに一元管理
- **アプリ一括起動** - ワークスペース内の順番で起動、保存済みプリセットでの部分起動
- **複数URLオープン** - デフォルトブラウザで複数のURLを開く
- **フォルダを開く** - OSの既定アプリでフォルダを開く

ワークスペースを削除するには、サイドバーの **Edit Workspace** を開き、画面下部の **Danger Zone** で **Delete Workspace** を選択します。アプリやファイルは削除されません。

`waitTime` と `dependsOn` は保存されますが、遅延や依存関係を考慮した起動は未実装です。アプリへのフォルダ引数は動作確認が必要です。[対応アプリ一覧](docs/implementation/supported_apps.md)を参照してください。

## クイックスタート

### インストール

> 現在は開発初期段階のため、リリースビルドはまだありません。

開発版を試すには:

先に [mise](https://mise.jdx.dev/getting-started.html) をインストールし、シェルで有効化してください。Node.js 26を `mise.toml` で指定しています。

```bash
git clone https://github.com/akkytech0617/AgiRity.git
cd AgiRity
mise install
npm ci
mise run dev
```

### 基本的な使い方

1. 新しいワークスペースを作成
2. 起動したいアプリやURLを追加
3. 「Launch」をクリック

## 開発

### チェックとテスト

```bash
mise run check       # lint・format・型チェック
mise run test        # ユニットテスト
mise run e2e         # dev-mode E2Eのみ
mise run test-e2e    # Electron E2E全体（GUIが必要）
mise run ci          # check・unit・dev-mode E2E・build後にclean
```

`npm ci` の `prepare` でVite+の設定を行います。Git hooksにもmiseのPATHが必要です。pre-commitは `check`、pre-pushは `test` と `test-e2e`（Electron E2E全体）を実行します。

GitHub CIは全PRでUbuntu上のチェック・カバレッジ・ビルドを実行します。`macos` ラベル付きPR、`main` へのpush、手動実行ではmacOSでもビルドします。各ビルドでElectronの起動と再読み込みを検証します。タグ起点のリリース処理は無効ですが、手動dispatchは例外です。セットアップ、セキュリティ確認、レビュー・リリース方針は[開発ワークフロー](docs/development/workflow.md)を参照してください。

## ロードマップ

| フェーズ          | 状態      | 内容                                          |
| ----------------- | --------- | --------------------------------------------- |
| **Phase 1 (MVP)** | 🚧 開発中 | ワークスペース管理、アプリ一括起動            |
| **Phase 2**       | 📋 計画中 | ツールレジストリ、設定エクスポート/インポート |
| **Phase 3**       | 💭 構想中 | CLI、MCP統合、クラウド同期                    |

詳細は [要件定義書](docs/product/01_requirment.md) を参照してください。

## ドキュメント

- [要件定義書](docs/product/01_requirment.md)
- [アーキテクチャ](docs/design/architecture.md)
- [テスト戦略](docs/implementation/testing_strategy.md)
- [開発ワークフロー](docs/development/workflow.md)

## コントリビューション

TBD

## ライセンス

MIT
