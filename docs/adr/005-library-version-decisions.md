# ADR-005: ライブラリバージョンアップグレード方針

## Status

Accepted

## Date

2025-12-26

## Last updated

2026-12-14

## Context

プロジェクトの依存ライブラリにはバージョンが比較的新しいものと古いものが混在していた。実装初期段階のうちに依存関係を最新化し、技術的負債を解消することを目的として、全ライブラリのバージョンアップを検討した。

調査の結果、一部のライブラリについては最新バージョンへのアップグレードが適切でないと判断した。本ADRではその判断理由を記録する。

2026-12-07の更新では、AKK-176・AKK-179・AKK-181に基づき、Node.js・Electron・TypeScriptの現行方針を反映した。その他のライブラリの判断は原決定日（2025-12-26）の記録として残し、今回の更新では再選定しない。

2026-12-14の確認では、現行節のElectron指定版と分割後のtsconfig構成を修正した。第2〜7節の原決定は変更しない。

## Decision

### 1. Node.js・Electron・TypeScriptの現行方針

| 用途                 | 採用方針                                         | 設定                                    |
| -------------------- | ------------------------------------------------ | --------------------------------------- |
| 開発用Node.js        | Node.js 26系（AKK-181）                          | `mise.toml`: `node = "26"`              |
| 配布アプリの実行環境 | Electron 45系に内蔵されたNode.js 24系（AKK-176） | `package.json`: `electron: ^45.7.0`     |
| Node.jsの型定義      | 実行環境に合わせて`@types/node` 24系             | `package.json`: `@types/node: ^24.19.2` |
| TypeScript           | 7系                                              | `package.json`: `typescript: ^7.0.2`    |
| ECMAScriptの設定     | `target` / `lib`はES2025（AKK-179）              | `tsconfig.app.json`、`tsconfig.node.json` |

**理由:**

開発ツールを動かすmiseのNode.jsと、配布アプリを動かすElectron内蔵Node.jsは別の実行環境である。開発用のNode.js 26系を根拠に、配布アプリでNode.js 26固有のAPIを使用してはいけない。

`@types/node`はElectron内蔵Node.jsのメジャーバージョンに合わせる。26系の型定義を採用すると、Node.js 24系では利用できないAPIが型チェックを通るおそれがあるため、24系を使用する。型定義と実行環境のパッチ番号を一致させる必要はない。ただし、個々のAPIが内蔵Node.jsで利用できるかは別途確認する。

TypeScript 7系では`target`をES2025とし、`lib`もES2025を基準とする。`tsconfig.json`は`files: []`と2つのproject referencesを持つ入口で、コンパイラー設定は置かない。`tsconfig.app.json`の`lib`は`["ES2025", "DOM", "DOM.Iterable"]`、これを継承する`tsconfig.node.json`は`["ES2025"]`で上書きする。`lib`は型定義を提供する設定であり、実行環境にAPIやpolyfillを追加するものではない。使用するAPIの対応状況はElectron内蔵Node.jsやChromiumで確認する。

`npm run type-check`は`tsconfig.app.json`と`tsconfig.node.json`を個別に検査する。Vite+・Oxlintを含む標準の検証手順は[開発ワークフロー](../development/workflow.md)を参照する。

**参考:**

- `mise.toml`、`package.json`、`tsconfig.json`、`tsconfig.app.json`、`tsconfig.node.json`
- [Electron Releases](https://www.electronjs.org/docs/latest/tutorial/electron-timelines)
- [TypeScript: lib](https://www.typescriptlang.org/tsconfig/lib.html)

---

**原決定時点の記録（2025-12-26）**

以下の第2〜7節のバージョン、「現在」「最新」、移行予定は原決定時点の記録であり、現行の依存関係や推奨バージョンを示さない。実際の依存関係は`package.json`と`package-lock.json`を参照する。

### 2. electron-builder - 25.1.8へアップグレード済み

| 項目             | 内容                                         |
| ---------------- | -------------------------------------------- |
| 変更前バージョン | 24.13.3                                      |
| 変更後バージョン | 25.1.8                                       |
| 最新バージョン   | 26.4.0                                       |
| 決定             | **25.1.8へアップグレード**（最新版は見送り） |

**理由:**

electron-builder 26.xには多くのビルド問題が報告されている：

- v26.0.4以降でWindows/macOSのビルドが破損する問題
- node-module-collectorの変更による依存関係解決エラー
- パッケージマネージャ（npm/yarn/pnpm）との互換性問題
- Volta/Protoなどのバージョンマネージャとの非互換

v25.1.8はv24系からの安定したアップグレードパスであり、これらの問題を回避できる。

**参考:**

- [builds broken since v26.0.4 · Issue #8842](https://github.com/electron-userland/electron-builder/issues/8842)
- [v26.0.12 breaks build in multiple ways · Issue #9020](https://github.com/electron-userland/electron-builder/issues/9020)

---

### 3. eslint-plugin-react-hooks - 5.2.0を維持

| 項目           | 内容                     |
| -------------- | ------------------------ |
| 現在バージョン | 5.2.0                    |
| 最新バージョン | 7.0.1                    |
| 決定           | **アップグレードしない** |

**理由:**

- React 19と同時にリリースされた5.xが安定版
- 7.xは新しいリリースだが、eslint-plugin-react-hooksの安定バージョンは5.x系
- React公式ドキュメントでも5.x系が推奨されている

---

### 4. tailwindcss - v4.xへアップグレード予定

| 項目             | 内容                   |
| ---------------- | ---------------------- |
| 現在バージョン   | 3.4.19                 |
| 移行先バージョン | 4.x                    |
| 決定             | **アップグレード予定** |

**変更点:**

Tailwind CSS v4.0はアーキテクチャの根本的な変更を伴う：

1. **設定ファイルの廃止**: `tailwind.config.js`（JavaScript）から`@theme`ディレクティブ（CSS）への移行
2. **インポート構文の変更**: `@tailwind base/components/utilities` → `@import 'tailwindcss'`
3. **Viteプラグインの導入**: `@tailwindcss/vite` による高速化
4. **デフォルト値の変更**: border、ring、placeholderなどの挙動変更

**移行戦略:**

- 詳細は `docs/implementation/tailwind-v4-upgrade-strategy.md` を参照

**参考:**

- [Tailwind CSS Upgrade Guide](https://tailwindcss.com/docs/upgrade-guide)

---

### 5. tailwind-merge - v3.xへアップグレード予定

| 項目             | 内容                                        |
| ---------------- | ------------------------------------------- |
| 現在バージョン   | 2.6.0                                       |
| 移行先バージョン | 3.x                                         |
| 決定             | **アップグレード予定（Tailwind v4と同時）** |

**変更点:**

tailwind-merge v3.0はTailwind CSS v4専用：

- Tailwind CSS v3のサポートが削除
- Tailwind CSS v4と同時にアップグレードが必要

**移行戦略:**

- Tailwind CSS v4アップグレード時に同時対応
- 詳細は `docs/implementation/tailwind-v4-upgrade-strategy.md` を参照

**参考:**

- [tailwind-merge Releases](https://github.com/dcastil/tailwind-merge/releases)

---

### 6. zod - v4.xへアップグレード予定

| 項目             | 内容                   |
| ---------------- | ---------------------- |
| 現在バージョン   | 3.25.76                |
| 移行先バージョン | 4.x                    |
| 決定             | **アップグレード予定** |

**変更点:**

Zod v4には以下のBreaking Changesがある：

1. **String Format APIの変更**: `z.string().email()` → `z.email()`、`z.string().uuid()` → `z.uuid()`
2. **UUID検証の厳格化**: RFC 9562/4122準拠が必須に
3. **エラーマップの優先順位変更**: スキーマレベルのエラーが優先されるように

本プロジェクトでは`.uuid()`、`.url()`、`.datetime()`を使用しており、コード変更が必要。

**移行戦略:**

- 詳細は `docs/implementation/zod-v4-upgrade-strategy.md` を参照

**参考:**

- [Zod v4 Migration Guide](https://zod.dev/v4/changelog)

---

### 7. electron-updater - 6.7.3を維持

| 項目              | 内容         |
| ----------------- | ------------ |
| 現在バージョン    | 6.7.3        |
| npmの"Latest"表示 | 6.6.2        |
| 決定              | **現状維持** |

**理由:**

npmの"Latest"タグが6.6.2を指しているが、実際には6.7.3の方が新しいバージョンである。現在のバージョンが最新であるため、変更不要。

---

## Consequences

### 現行方針の影響（2026-12-14）

- 開発用Node.js 26系と配布アプリのNode.js 24系を区別し、型定義は実行環境のメジャーに合わせる。
- 開発環境で動作するAPIでも、配布アプリで使う前に内蔵ランタイムでの対応確認が必要になる。
- ES2025の型定義が利用できても、未対応APIが実行可能になるわけではない。

### 原決定時点の影響（2025-12-26）

以下は第2〜7節に対する当時の評価であり、現在も同じ制約があることを意味しない。

### Positive

- **安定性の確保**: 既知の問題があるバージョン（electron-builder v26等）を回避
- **互換性の維持**: 当時のElectron/Node.jsとの整合性を保持
- **計画的な移行**: Tailwind v4、Zod v4への移行戦略を文書化

### Negative

- **移行作業が必要**: Tailwind v4、Zod v4への移行にはコード変更が伴う

### Neutral

- **定期的な再評価が必要**: 各ライブラリの安定性を継続的に監視

## 今後の対応

### 現行方針

- Electron更新時は内蔵Node.jsのメジャーを確認し、`@types/node`のメジャーと整合させる。開発用miseのNode.jsとは独立して判断する。
- TypeScriptや`target` / `lib`の更新時は、配布ランタイムで使用APIを確認し、`mise run check`で型・静的チェックを行う。

### 原決定時点の対応予定（2025-12-26）

以下は当時の予定を保存したものであり、現在の未完了タスク一覧ではない。

| ライブラリ       | 対応方針                     | 参照ドキュメント                                      |
| ---------------- | ---------------------------- | ----------------------------------------------------- |
| tailwindcss      | v4.xへアップグレード         | `docs/implementation/tailwind-v4-upgrade-strategy.md` |
| tailwind-merge   | tailwindcss v4と同時にv3.xへ | `docs/implementation/tailwind-v4-upgrade-strategy.md` |
| zod              | v4.xへアップグレード         | `docs/implementation/zod-v4-upgrade-strategy.md`      |
| electron-builder | v26系の安定化を待つ          | Issue #8842の解決後に再評価                           |
