# AgiRity CI/CD ガイド

## 1. 概要

AgiRity の CI/CD は以下の3層で構成されています:

```
┌─────────────────────────────────────────────────────────────┐
│                    GitHub Actions                            │
│   (CI/CD パイプライン - リモート実行)                         │
├─────────────────────────────────────────────────────────────┤
│                      Vite+ hooks                             │
│   (Git Hooks - コミット/プッシュ時の自動チェック)             │
├─────────────────────────────────────────────────────────────┤
│                      mise.toml                               │
│   (タスクランナー - ローカル開発用コマンド)                   │
└─────────────────────────────────────────────────────────────┘
```

| レイヤー     | ツール         | 役割               | 実行タイミング      |
| ------------ | -------------- | ------------------ | ------------------- |
| ローカル開発 | mise           | タスクランナー     | 手動実行            |
| Git Hooks    | Vite+ hooks    | 品質ゲート         | コミット/プッシュ時 |
| リモート CI  | GitHub Actions | 自動テスト・ビルド | Push/PR 時          |

---

## 2. mise (タスクランナー)

### 2.1 概要

[mise](https://mise.jdx.dev/) は開発ツールのバージョン管理とタスク実行に使用します。
`mise.toml` に定義されたタスクを実行します。

### 2.2 インストール

```bash
# macOS
brew install mise

# Windows
winget install jdx.mise
```

Linux などの導入方法は [mise のインストールガイド](https://mise.jdx.dev/getting-started.html) を参照してください。
シェルで mise を有効化してから、リポジトリで `mise install` を実行します。

### 2.3 利用可能なコマンド

```bash
mise tasks ls     # 利用可能なタスク一覧を表示
mise run default  # 同上
```

#### 開発

| コマンド           | 説明                                           |
| ------------------ | ---------------------------------------------- |
| `mise run dev`     | 開発サーバー起動 (Electron + React + HMR)      |
| `mise run perf`    | パフォーマンス計測を有効にして開発サーバー起動 |
| `mise run install` | 依存関係インストール                           |

#### チェック

| コマンド               | 説明                                |
| ---------------------- | ----------------------------------- |
| `mise run check`       | lint + format + 型チェック（`npx vp check`） |
| `mise run type-check`  | TypeScript 型チェック（app と node）         |
| `mise run vp-check`    | `check` と同じコマンド                       |
| `mise run check-fix`   | Oxlint / Oxfmt の自動修正                    |

#### テスト

| コマンド             | 説明                         |
| -------------------- | ---------------------------- |
| `mise run test`      | Unit テスト実行                          |
| `npm run test:watch` | Unit テスト (ウォッチモード)             |
| `mise run coverage`  | Unit テスト + カバレッジ                 |
| `mise run e2e`       | 開発モード E2E（`test:e2e:dev`、CI と同じ） |
| `mise run test-e2e`  | Electron E2E 全件（pre-push と同じ）     |

#### ビルド・リリース

| コマンド            | 説明                                     |
| ------------------- | ---------------------------------------- |
| `mise run clean`    | ビルド成果物削除                         |
| `mise run build`    | プロダクションビルド                     |
| `mise run build-ci` | CI用ビルド (electron-builder をスキップ) |
| `mise run package`  | インストーラー作成                       |
| `npm run release`   | リリース (タグ作成 + プッシュ)           |

#### セキュリティ

セキュリティ用の mise タスクは未定義です。必要な場合は既存の Snyk CLI を直接実行します。

Snyk は手動・任意のスキャンです。`mise run ci`、Git hooks、GitHub Actions からは実行しません。CLI、設定、依存関係は維持します。Snyk の認証・サービス障害は必須の品質ゲートをブロックしません。

| コマンド                              | 説明                                                |
| ------------------------------------- | --------------------------------------------------- |
| `npx snyk test`                       | Snyk 依存関係スキャン (SCA)                         |
| `npx snyk code test`                  | Snyk コードスキャン (SAST)                          |
| `npx snyk test && npx snyk code test` | 全セキュリティスキャン                              |
| CI の `sonar` ジョブ                  | SonarCloud スキャン（ローカル mise タスクは未定義） |

#### CI

| コマンド      | 説明                                                  |
| ------------- | ----------------------------------------------------- |
| `mise run ci` | ローカル CI 実行 (check → test → e2e → build → clean) |

`build`、`build-ci` は先に `clean`、`package` は先に `build` を実行します。
`ci` は上記の順で実行し、終了後にも `clean` を実行します。
ウォッチモード用の mise タスクは未定義のため、`npm run test:watch` を使用します。

### 2.4 よく使うワークフロー

```bash
# 開発開始
mise run dev

# PR 作成前のチェック
mise run ci

# コード整形
mise run check-fix

# テスト実行
mise run test
mise run coverage
```

---

## 3. Vite+ Git Hooks

### 3.1 概要

Git hooks は Vite+ の dispatcher が実行します。プロジェクト所有のスクリプトは `.vite-hooks/` に置き、`npm install` 時の `prepare`（`vp config --no-agent`）が dispatcher を入れます。

### 3.2 設定ファイル

`.vite-hooks/pre-commit`:

```sh
mise run check
```

`.vite-hooks/pre-push`:

```sh
mise run test
mise run test-e2e
```

フックは `vp` や `npm run` を直接呼びません。実行するコマンドは `mise.toml` にだけ書きます。`mise` が PATH にないときは、インストールとシェルでの有効化を案内して終了します。

生成物の `.vite-hooks/_` は gitignore です。コミットするのは `pre-commit` と `pre-push` だけです。

### 3.3 実行タイミング

| フック       | 実行タイミング      | 実行内容                                      |
| ------------ | ------------------- | --------------------------------------------- |
| `pre-commit` | `git commit` 実行時 | `mise run check`（lint + format + 型チェック） |
| `pre-push`   | `git push` 実行時   | `mise run test` と `mise run test-e2e`         |

pre-push の E2E は Electron の GUI が必要です。macOS での確認を前提にしています。

### 3.4 インストール・セットアップ

```bash
# 依存関係インストール時に自動セットアップ
npm install
# → vp config --no-agent が実行される (package.json の "prepare" スクリプト)
```

別の `core.hooksPath` が既にあるクローンでは、`vp config` は既存の設定を上書きしません。その場合は状態を確認してから有効化します。

```bash
vp hooks status
vp hooks enable
```

### 3.5 スキップ方法

緊急時にフックをスキップしたい場合:

```bash
# pre-commit をスキップ
git commit --no-verify -m "emergency fix"

# pre-push をスキップ
git push --no-verify

# この環境で Vite+ hooks を止める
VP_GIT_HOOKS=0 git commit -m "message"
```

**注意**: スキップは緊急時のみ使用してください。CI でチェックされるため、問題があれば検出されます。

### 3.6 トラブルシューティング

#### フックが動作しない

```bash
vp hooks status
vp hooks enable
```

#### 特定のコマンドが失敗する

```bash
# 手動で実行して詳細を確認
mise run check
mise run test
```

---

## 4. GitHub Actions (CI/CD パイプライン)

### 4.1 概要

GitHub Actions でリモート CI/CD を実行します。Push および Pull Request 時に自動でチェック・ビルドを実行します。

### 4.2 ワークフロー一覧

| ワークフロー | ファイル                                     | トリガー                                 |
| ------------ | -------------------------------------------- | ---------------------------------------- |
| CI           | `.github/workflows/ci.yml`                   | Push, Pull Request                       |
| Release      | `.github/workflows/release.yml`              | `v*.*.*` タグ Push                       |
| Docs Refresh | `.github/workflows/factory-docs-refresh.yml` | 全ブランチへの Push, `workflow_dispatch` |

#### Docs Refresh

ワークフローの起動条件と、エージェントが更新を行う条件は異なります。エージェントはデフォルトブランチへの Push かつ実行者が `factory-droid[bot]` 以外の場合のみ作業し、それ以外は何もせず終了します。

Push されたコミットで不正確・不完全になったドキュメントのみを最小限更新し、更新不要なら終了します。`factory-droid[bot]` のドキュメント PR が開いていればそのブランチを再利用し、なければ `droid/docs-<short-sha>` ブランチから `docs: <変更内容>` の PR を作成します。PR 本文には反映したコミットを列挙します。コード・テスト・CI 設定の編集、マージ、force-push は行いません。

GitHub への書き込みには、この実行の GitHub OIDC トークンと交換した、当該リポジトリ限定の Factory GitHub App インストールトークンを使用します。取得できない場合は警告を出してトークンなしで続行するため、GitHub への書き込みはできません。

### 4.3 CI Workflow (`.github/workflows/ci.yml`)

#### トリガー

| イベント     | 対象ブランチ                           |
| ------------ | -------------------------------------- |
| Push         | `main`, `develop`, `feat/**`, `fix/**` |
| Pull Request | `main`, `develop`                      |

#### ジョブ構成

```
setup ─┬─► check ─┬─► test ─┬─► build (macOS)
       │          │         │
       │          │         └─► sonar (optional)
       │          │
       │
       └─► build-multi-os (optional)
       │
       └─► e2e (optional)
```

| ジョブ           | 説明                     | 実行条件           |
| ---------------- | ------------------------ | ------------------ |
| `setup`          | Feature flags 設定       | 常に実行           |
| `check`          | `mise run check`         | 常に実行           |
| `test`           | Unit テスト + カバレッジ | check 成功後       |
| `sonar`          | SonarCloud スキャン      | flag 有効時        |
| `build`          | macOS ビルド             | check, test 成功後 |
| `build-multi-os` | Linux/Windows ビルド     | flag 有効時        |
| `e2e`            | E2E テスト               | flag 有効時        |

#### Feature Flags

CI Workflow では一部のジョブを Feature Flag で制御できます。
`.github/workflows/ci.yml` の `setup` ジョブ内で設定します:

```yaml
outputs:
  enable_multi_os_build: "false" # Linux/Windows ビルド
  enable_e2e: "false" # E2E テスト
  enable_sonar: "true" # SonarCloud スキャン
```

| フラグ                  | デフォルト | 説明                         |
| ----------------------- | ---------- | ---------------------------- |
| `enable_multi_os_build` | `false`    | Linux/Windows ビルドを有効化 |
| `enable_e2e`            | `false`    | E2E テストを有効化           |
| `enable_sonar`          | `true`     | SonarCloud スキャンを有効化  |

### 4.4 Release Workflow (`.github/workflows/release.yml`)

#### トリガー

`v*.*.*` 形式のタグ Push 時に実行 (例: `v1.0.0`, `v0.2.1`)

#### ジョブ構成

| ジョブ              | 説明                          |
| ------------------- | ----------------------------- |
| `check-enabled`     | リリースワークフロー有効確認  |
| `validate`          | チェック + テスト             |
| `build-and-release` | macOS ビルド + パッケージング |
| `create-release`    | GitHub Releases 作成          |

#### Feature Flag

Release Workflow も Feature Flag で無効化できます:

```yaml
env:
  ENABLE_RELEASE: "true"
```

### 4.5 GitHub Secrets / Variables

#### Secrets (機密情報)

| Secret             | 用途                                             | 必須           |
| ------------------ | ------------------------------------------------ | -------------- |
| `SNYK_TOKEN`       | 任意のローカル Snyk 認証用（Actions では未使用） | No             |
| `SONARCLOUD_TOKEN` | SonarCloud トークン                              | Yes            |
| `GH_TOKEN`         | GitHub Token (リリース用)                        | Release時      |
| `FACTORY_API_KEY`  | Factory Droid 認証用                             | Docs Refresh時 |

#### Variables (設定値)

| Variable            | 用途                        | 必須 |
| ------------------- | --------------------------- | ---- |
| `SONAR_ORG`         | SonarCloud 組織名           | Yes  |
| `SONAR_PROJECT_KEY` | SonarCloud プロジェクトキー | Yes  |

### 4.6 アクションのバージョン管理

#### SHA Pinning

セキュリティのため、すべての GitHub Actions はフルコミットSHAでピン留めし、対応するバージョンをコメントで併記します：

```yaml
# 推奨（SHA pinning + バージョンコメント）
uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1

# 非推奨（タグのみ）
uses: actions/checkout@v4
```

これにより、サプライチェーン攻撃のリスクを軽減します。コメントのバージョンは、SHA が指すタグと一致させます。

#### Dependabot による自動更新

`.github/dependabot.yml` で、ルートの npm パッケージ定義・ロックファイル（`package.json`、`package-lock.json`）と GitHub Actions のバージョン更新を設定しています。どちらも毎週月曜日に確認し、各エコシステムのバージョン更新 PR は同時に最大 5 件までです。GitHub Actions の SHA pinning 更新設定は従来どおりです。

npm は `package.json` に定義された production / development 依存関係を対象とし、選別・グループ化・SemVer 更新種別のフィルターは設定していません。そのため、patch / minor / major のバージョン更新がデフォルトで対象となります。ロックファイルは更新に応じて変更されますが、すべての推移的依存関係に個別の PR が作られることを保証するものではありません。

この YAML はスケジュールされたバージョン更新を設定するもので、GitHub の Dependabot alerts や security update PR を有効化するものではありません。これらはリポジトリまたは組織のセキュリティ設定で別途管理されます。設定ファイルがリポジトリのデフォルトブランチに反映されると、Dependabot がこのスケジュールを使用します。

### 4.7 アーティファクト

CI で生成されるアーティファクトは GitHub Actions の Artifacts に保存されます:

| アーティファクト       | 内容                 | 保持期間 |
| ---------------------- | -------------------- | -------- |
| `coverage-report`      | カバレッジレポート   | 7日      |
| `build-macos`          | macOS ビルド成果物   | 7日      |
| `build-ubuntu-latest`  | Linux ビルド成果物   | 7日      |
| `build-windows-latest` | Windows ビルド成果物 | 7日      |
| `e2e-results`          | E2E テスト結果       | 7日      |

### 4.8 ランタイムと npm キャッシュ

Node.js のバージョンは `mise.toml` で管理し、`jdx/mise-action` でセットアップします。`actions/setup-node` は使いません。バージョンを変えるときはワークフローではなく `mise.toml` を更新します。

npm のキャッシュは `actions/cache` で `~/.npm` を対象にします:

```yaml
- name: Setup Runtime
  uses: jdx/mise-action@7e2b3c3d1450331892809a84e22e30e3f52c1e92 # v5.5.0

- name: Cache npm
  uses: actions/cache@55cc8345863c7cc4c66a329aec7e433d2d1c52a9 # v6.1.0
  with:
    path: ~/.npm
    key: ${{ runner.os }}-npm-${{ hashFiles('package-lock.json') }}
    restore-keys: |
      ${{ runner.os }}-npm-
```

**注意**: Windows ランナーの npm キャッシュは `~/.npm` にはないため、この指定ではキャッシュされません。

---

## 5. ローカル vs リモートの役割分担

### 5.1 実行内容の比較

| チェック項目 | Vite+ hooks (ローカル)                             | GitHub Actions (リモート) |
| ------------ | -------------------------------------------------- | ------------------------- |
| Type Check   | pre-commit (`mise run check`)                      | CI (`mise run check`)     |
| Lint         | pre-commit (`mise run check`)                      | CI (`mise run check`)     |
| Format Check | pre-commit (`mise run check`)                      | CI (`mise run check`)     |
| Unit Tests   | pre-push (`mise run test`)                         | CI (`mise run coverage`)  |
| Snyk Scan    | 手動・任意 (`npx snyk test && npx snyk code test`) | 実行しない                |
| SonarCloud   | -                                                  | CI (sonar)                |
| E2E Tests    | pre-push (`mise run test-e2e`)                     | CI (`mise run e2e`、開発モードのみ) |
| Build        | -                                                  | CI (build)                |

### 5.2 設計思想

1. **Vite+ hooks (ローカル)**: 素早いフィードバック
   - コミット前に `mise run check`
   - プッシュ前にユニットテストと E2E
   - 問題を早期発見

2. **GitHub Actions (リモート)**: 確実な品質ゲート
   - マージ前の最終チェック
   - マルチ OS ビルド検証
   - E2E テスト実行
   - SonarCloud による詳細な品質分析
   - リリース自動化

---

## 6. npm scripts との関係

コマンドの定義は `mise.toml` です。Git hooks と CI は `mise run` を呼びます。`npm test`、`npm run check`、`npm run test:e2e` も同じタスクを呼ぶので、コマンドを二重に書きません。

| mise コマンド       | 定義しているコマンド                                      |
| ------------------- | --------------------------------------------------------- |
| `mise run dev`      | `npm run dev`                                             |
| `mise run test`     | `npx vp test run --no-color`                              |
| `mise run check`    | `npx vp check`（`vp-check` と同じ）                       |
| `mise run build`    | `clean` のあと `npm run build`                            |
| `mise run e2e`      | `npm run test:e2e:dev`（CI の E2E）                       |
| `mise run test-e2e` | `npm run prebuild:e2e` のあと Playwright 全件（pre-push） |

**なぜ mise を使うのか?**

1. **統一されたインターフェース**: `mise run ci` で全チェックから終了後の clean まで順番に実行
2. **依存関係の管理**: `mise run build` = `clean` + `npm run build`
3. **クロスプラットフォーム**: Windows/macOS/Linux で同じコマンド
4. **ドキュメント性**: `mise tasks ls` でタスク一覧表示

---

## 7. 開発フロー

### 7.1 日常の開発

```bash
# 1. 開発開始
mise run dev

# 2. コード変更

# 3. コミット (Vite+ hooks が自動チェック)
git add .
git commit -m "feat: add new feature"
# → pre-commit: mise run check

# 4. プッシュ (Vite+ hooks が自動テスト)
git push
# → pre-push: mise run test && mise run test-e2e
# → GitHub Actions: CI ワークフロー実行
```

### 7.2 PR 作成前

```bash
# ローカルで CI 相当のチェックを実行
mise run ci

# すべてパスしたら PR 作成
```

### 7.3 リリース

リリース用の mise タスクは未定義です。既存の npm script を使用します。

```bash
# package.json のバージョンを手動更新後、ビルド + タグ作成 + プッシュ
npm run release
# → GitHub Actions が Release ワークフローを実行
# → GitHub Releases に成果物がアップロードされる
```

---

## 8. トラブルシューティング

### 8.1 mise が見つからない

```bash
# インストール確認
which mise

# インストールされていない場合
brew install mise  # macOS
```

### 8.2 Vite+ hooks が動作しない

```bash
vp hooks status
vp hooks enable
```

### 8.3 CI が失敗する

1. ローカルで `mise run ci` を実行して再現
2. エラーメッセージを確認
3. 該当のチェックを個別に実行:

   ```bash
   mise run check
   mise run test
   ```

### 8.4 任意の手動セキュリティスキャンが失敗する

`SNYK-0003` / HTTP 400 などの認証・サービスエラーは、Snyk のログを機密情報を伏せて確認し、認証やサービス状態を調査してください。必須チェックを回避するための hook bypass は不要です。スキャン未完了を成功と扱わず、手動スキャンの制限として報告します。

```bash
# Snyk は npm 経由で実行される (npx snyk)
# ローカルで確認
npx snyk test
npx snyk code test

# または brew でグローバルインストール
brew install snyk
snyk auth
```

### 8.5 SonarCloud スキャンが失敗する

1. GitHub Secrets に `SONARCLOUD_TOKEN` が設定されているか確認
2. GitHub Variables に `SONAR_ORG`, `SONAR_PROJECT_KEY` が設定されているか確認
3. SonarCloud でプロジェクトが作成されているか確認

---

## 9. 関連ドキュメント

| ドキュメント                              | 内容                               |
| ----------------------------------------- | ---------------------------------- |
| `docs/development/code_quality_rules.md`  | コード品質ルール (ESLint/Prettier) |
| `docs/implementation/testing_strategy.md` | テスト戦略                         |
| `docs/product/03_development_rules.md`    | 開発ルール・ブランチ戦略           |

---

最終更新: 2026-12-03
