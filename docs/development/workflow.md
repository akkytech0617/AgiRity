# 開発ワークフロー

日常の開発で使う手順と、ローカル・GitHub のチェック範囲をまとめます。
運用の根拠は [AKK-160](https://linear.app/akkytech0617/issue/AKK-160) と
[AKK-169](https://linear.app/akkytech0617/issue/AKK-169) です。
設定の記述と GitHub 側の有効・無効は区別してください。

## 1. 初回準備

mise を[公式手順](https://mise.jdx.dev/getting-started.html)で導入し、利用するシェルで有効化します。
macOS の例:

```bash
brew install mise
# zsh の設定ファイルに追加し、新しいターミナルを開く
eval "$(mise activate zsh)"
```

リポジトリのルートで実行します。

```bash
mise install           # mise.toml の Node.js 26
npm ci                 # ロックファイルに沿って依存関係を復元
npx vp hooks status    # Git hooks の状態確認
mise run check
mise run dev
```

`npm ci` / `npm install` の `prepare` は `vp config --no-agent` です。
Vite+ の hook dispatcher をセットアップします。別の `core.hooksPath` が既に設定されている場合、
通常の `vp config` も `npx vp hooks enable` もその設定を上書きせず、スキップします。
`npx vp hooks status` の Preference が enabled、dispatcher が installed と表示されても、それだけでは
このリポジトリの hooks が実際に動く証拠になりません。`git config --get core.hooksPath` の値と、
既存の hooks 管理ツールが `.vite-hooks/` の処理（`mise run check` など）を呼び出しているかを確認してください。
既存の `core.hooksPath` や管理ツールの設定は、影響範囲を確認しないまま変更しないでください。
GUI の Git クライアントでも `mise` を見つけられる PATH が必要です。

初回準備に本番の環境変数や Sentry DSN は不要です。`SENTRY_DSN` / `VITE_SENTRY_DSN` が設定されていなければ Sentry は初期化されません。
ここでいう「設定済み」には、シェルの環境変数だけでなく、`src/main/index.ts` の `import 'dotenv/config'` による `.env` の読み込みと、
Vite がビルド時に読み込む `.env` 系ファイルの値も含まれます。

手動でアプリを検証する場合は、必要に応じて `AGIRITY_CONFIG_DIR` を使い捨てのディレクトリに向け、実データと分離してください。
ただし `AGIRITY_CONFIG_DIR` が分離するのはワークスペース設定だけで、Sentry への送信は止めません。
イベント送信を避けたい検証では、main の起動時と renderer のビルド時の両方で各 DSN を空にして実行します。

```bash
SENTRY_DSN= VITE_SENTRY_DSN= mise run e2e
```

## 2. 変更から PR まで

1. 要件と関連ドキュメントを確認し、作業ブランチを用意する。Linear の作業は開始時に In Progress にする。
2. 実装とテストを変更し、必要なドキュメントも更新する。
3. 個別チェックで問題を切り分け、コミット前に `mise run ci` を実行する。
4. 差分・未追跡ファイル・機密情報を確認してから、意図したファイルだけをステージする。
5. コミット・push 後は対象 PR の Checks を確認する。未実行・スキップは成功ではない。
6. PR に検証結果と未確認事項を記載する。Linear は In Review にする。

AI エージェントの委任・報告手順は [agent_workflow.md](agent_workflow.md) を参照してください。
エージェントによるコミット・push・PR 作成は、ユーザーの指示がある場合だけ行います。

```bash
mise run check        # lint + format + 型チェック
mise run test         # Unit テスト
mise run e2e          # dev-mode-test.spec.ts のみ
mise run test-e2e     # Electron E2E 全体
mise run ci          # check → test → e2e → build → clean
git diff --check
git status --short
git diff
```

`mise run ci` は GitHub Actions の完全な再現ではありません。
`build` は開始前に `dist` / `dist-electron` / `release` を削除し、electron-builder まで実行します。
`ci` には終了後の `clean` も設定されているため、残したい成果物は事前に退避してください。
自動修正の `mise run check-fix` はファイルを書き換えます。実行後に対象外の差分がないか確認します。

## 3. Git hooks と CI の違い

| 入口 | 実行内容 | 注意点 |
| ---- | -------- | ------ |
| pre-commit | `mise run check` | ステージ済みファイルだけに限定したチェックではない |
| pre-push | `mise run test` → `mise run test-e2e` | Electron E2E 全体。Electron の GUI が必要 |
| ローカル `mise run ci` | check → test → dev-mode E2E → build → clean | E2E 全体は含まない。ビルドはパッケージングを含む |
| GitHub CI | Ubuntu で check → coverage → build-ci → 起動・再読み込み | 条件付きで macOS のビルドとスモークテストを追加 |

CI の push 対象は `main`、`develop`、`feat/**`、`fix/**` です。全 PR の作成・更新・再オープン・ラベル追加でも実行します。
Mac 固有の変更には `macos` ラベルを付けます。`main` への push と手動実行でも macOS ビルドを追加します。
操作手順は [CI/CD ガイド](cicd_guide.md#macos-の確認手順) を参照してください。
`feature/**` や `docs/**` の push だけでは CI の対象になりません。PR の実行結果を確認してください。

`mise run e2e` は `tests/e2e/dev-mode-test.spec.ts` だけを実行します。
`mise run test-e2e` は `tests/e2e/playwright.config.ts` を使い、`tests/e2e/` ディレクトリ配下のテスト全体を実行します。
どちらも先にモックデータを無効にしてビルドします。共通 fixture は `AGIRITY_CONFIG_DIR` を一時ディレクトリに向けます。
「全体」はテストの選択範囲を指し、配布パッケージの網羅的な検証を保証するものではありません。

フック失敗時は同じ `mise run` コマンドを手動実行し、原因を直します。
GitHub CI では各 OS のビルド出力でスモークテストを 1 回実行します。失敗時のレポートと trace は [CI/CD ガイド](cicd_guide.md#4-github-ci) を参照してください。
詳細は [CI/CD ガイド](cicd_guide.md) と [品質ルール](code_quality_rules.md) を参照してください。

## 4. セキュリティと依存関係

[AKK-160](https://linear.app/akkytech0617/issue/AKK-160) の 2026-12-12 時点の運用記録では、
GitHub 設定で以下が有効です。ローカルの YAML だけから判定した状態ではありません。

- Secret scanning / Push protection
- CodeQL default setup
- Dependabot alerts / security updates

これらの個々のスキャン・更新の実行状況や成功は未確定です。Security タブ、Actions、対象 PR で確認してください。
CodeQL default setup は GitHub 側の設定であり、このリポジトリの CI に CodeQL ジョブがあるという意味ではありません。
警告は到達可能性、影響範囲、修正方法を確認し、未対応・例外の理由をチケットに残します。

SonarCloud は撤去済み、Aikido は不採用です。

Dependabot の version updates は `.github/dependabot.yml` で npm と GitHub Actions を対象にしています。
毎週月曜日に確認し、同時に開いておける version update PR は各エコシステムで最大 5 件です。npm の production / development 依存関係が対象で、
グループ化や SemVer 更新種別のフィルターはありません。すべての推移的依存関係に個別 PR が出る保証はありません。
この設定と、GitHub 側の alerts / security updates の設定は別です。
更新 PR はリリースノート・互換性・差分・チェック結果を確認してレビューし、自動マージを前提にしません。

## 5. AI レビュー

必要なときだけ Issue / PR のコメントなどで `@droid` を指定します（Droid Tag）。
レビュー対象と依頼内容を明記し、機密情報を貼らないでください。

Droid Auto Review と QA は GitHub 上で無効です。
`.github/workflows/droid-review.yml` / `qa.yml` は残っていますが、自動レビューや QA が動く前提では進めません。
再開する場合は利用範囲・権限・費用を確認し、GitHub 側の有効化と実行結果を別途確認します。
Docs Refresh は別の文書更新用ワークフローで、PR の品質レビューの代わりにはなりません。

## 6. コミットしてはいけないもの

- 環境変数の実値を含むファイル、実 Sentry DSN、API / GitHub / Factory などのトークン。
- 署名鍵・証明書・パスワード・Apple の公証情報。
- ビルド成果物、インストーラー、カバレッジ、テスト動画・スクリーンショット、デバッグログなどの生成物。
- 実ユーザー設定 `~/.agirity/workspaces.yaml`。ローカルパス、URL、ユーザーの作業情報を例や fixture に転記しない。

現在の `.gitignore` の対象は次のとおりです。

| 分類 | パターン |
| ---- | -------- |
| 依存関係・成果物 | `node_modules`, `dist`, `dist-electron`, `release`, `out/` |
| 環境ファイル | `.env`, `.env.*.local`, `.env.local`, `.env.development`, `.env.production` |
| ログ・テスト結果 | `*.log`, `coverage`, `test-results`, `tests/results`, `playwright-report` |
| 鍵・証明書 | `*.p12`, `*.p8`, `*.key`, `*.pem`, `*.pfx` |
| ローカル設定・キャッシュ | `.DS_Store`, `.vscode`, `.idea`, `.scannerwork`, `.task`, `.vite`, `.vitest/`, `.vite-hooks/_` |

`.env*` 全体を除外しているわけではありません。たとえば `.env.staging`、`qa-results/`、
`.tasks/`、リポジトリ内にコピーした `workspaces.yaml` はこの一覧だけでは除外されません。
また、すでに追跡済みのファイルには ignore が効きません。`git status --short` と実際の差分で確認してください。
`VITE_` 付きの値は renderer のビルドに取り込まれ得るため、秘密を入れないでください。

秘密を含めてしまった場合は作業を止め、関係者に連絡し、トークン失効・鍵の再発行を優先します。
履歴からの除去や例外許可を独断で行わないでください。Push protection だけに依存して安全と判断しません。

## 7. リリースは別操作

タグによる自動リリースは現在無効ですが、手動 `workflow_dispatch` は例外として進みます。
`npm run release` はビルド検証専用ではなく、タグを作成して origin に push します。
公開を伴う操作の前に [Git・リリース管理ガイド](git_release_guide.md) を確認してください。

---

最終確認: 2026-12-14（リポジトリ設定と、上記チケットの運用記録）
