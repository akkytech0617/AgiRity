# AgiRity コード品質ルール

日常の実行手順は [開発ワークフロー](workflow.md)、CI と hooks の詳細は
[CI/CD ガイド](cicd_guide.md) を参照してください。
現行のルールは `vite.config.ts` と `tsconfig*.json` が根拠です。

## 1. 現行の品質ゲート

| ツール | 役割 | 設定 |
| ------ | ---- | ---- |
| Oxlint | lint、型情報を利用した検査 | `vite.config.ts` の `lint` |
| Oxfmt | 整形・import 整列 | `vite.config.ts` の `fmt` |
| TypeScript | app / node の型チェック | `tsconfig.app.json` / `tsconfig.node.json` |
| Vitest | Unit テスト、V8 カバレッジ | `vite.config.ts` の `test` |
| Playwright / Electron | E2E | `tests/e2e/playwright.config.ts` |

Oxlint / Oxfmt は Vite+（`vp`）に同梱されています。正規の入口は `mise run check` です。
ESLint、Prettier、Biome、Lefthook の旧手順は使いません。

```bash
mise run check        # lint + format + 型チェック
mise run vp-check     # check と同じ npx vp check
mise run type-check   # tsc による app / node 両方の確認
mise run check-fix    # lint / format の自動修正。差分を確認する
```

個別に切り分ける場合:

```bash
npm run lint
npm run lint:fix
npm run format:check
npm run format
npm run type-check
```

`npm run format` と `lint:fix` は書き込みを伴います。
無関係な変更が混ざらないよう、必要な範囲に絞り、実行後に `git diff` を確認してください。

## 2. Oxlint

### 設定と対象

`lint.options` は `typeAware: true`、`typeCheck: true` です。
一般カテゴリは `off` にし、必要なルールを明示してあります。
`vite-plus/prefer-vite-plus-imports` は全体に適用されます。
主なルール群の override は `src/**`、`*.config.ts`、`*.config.js` が対象です。

`tests/**` はこの主なルール群の override 対象ではありませんが、lint 全体の ignore 対象ではありません。
テストも TypeScript 型チェックには含まれます。
`dist/**`、`dist-electron/**`、`coverage/**`、`node_modules/**` は lint の ignore 対象です。

### 主な明示ルール

| ルール | レベル | 目的 |
| ------ | ------ | ---- |
| `typescript/no-explicit-any` | error | 型の不明確な伝播を防ぐ |
| `typescript/no-non-null-assertion` | error | 根拠のない non-null assertion を防ぐ |
| `import/no-commonjs` | error | ESM に統一 |
| `eslint/require-await` | error | await のない async を検出 |
| `eslint/complexity` | error | 循環的複雑度を制限 |
| `eslint/no-console` | error | ロガーへ統一 |
| `eslint/no-eval` | error | 動的コード評価を禁止 |
| `react/no-danger` | error | 危険な HTML 挿入を検出 |
| `react/rules-of-hooks` | error | Hooks の呼び出し規則 |
| `react/exhaustive-deps` | warn | Hooks の依存配列を確認 |

TypeScript ファイルではコンパイラーと重複する一部の JavaScript ルールを後続 override で無効にしています。
`src/main/preload.ts` のみ `typescript/no-explicit-any` が `off` です。
この例外を IPC 全体に広げたり、旧 ESLint の例外がそのまま残っていると解釈したりしないでください。

lint の成功だけで、入力検証・コマンド実行・ファイルパスの安全性まで保証されるわけではありません。
IPC の境界や外部入力は実装・テスト・レビューでも確認します。

### ルールを変更・抑制する場合

まず型や実装で解消できるか確認します。抑制が必要な場合は対象を最小限にし、理由を残します。
旧 ESLint 用のコメントを機械的にコピーせず、現行の Oxlint のルール ID と構文を使います。

```typescript
// oxlint-disable-next-line typescript/no-non-null-assertion -- 呼び出し前の検証で必須要素の存在を保証している
const element = document.getElementById('required-element')!;
```

この例を使う場合も、実際に事前検証が存在することが条件です。
設定変更時は `mise run check`、必要なテスト、差分レビューを行い、大きな方針変更は ADR に残します。

## 3. Oxfmt

`vite.config.ts` の現在の主な値:

```typescript
fmt: {
  useTabs: false,
  tabWidth: 2,
  printWidth: 100,
  singleQuote: true,
  jsxSingleQuote: false,
  quoteProps: 'as-needed',
  trailingComma: 'es5',
  semi: true,
  arrowParens: 'always',
  bracketSameLine: false,
  bracketSpacing: true,
  sortImports: { newlinesBetween: false },
}
```

CSS は override により `singleQuote: false` です。
ignore 対象は `package-lock.json`、`**/*.md`、`**/*.yml`、`**/*.yaml`、
`dist/**`、`dist-electron/**`、`coverage/**`、`node_modules/**` です。

Markdown / YAML は以前の Biome 設定でも整形結果が揃わなかったため除外しています。
`mise run check` が成功しても、文書のリンク・コマンド・記述内容が検証されたことにはなりません。
文書と YAML は差分を目視確認してください。

## 4. TypeScript

ルート `tsconfig.json` は app / node への参照を持ちます。
`npm run type-check` はそれぞれを `tsc --pretty false -p ... --noEmit` で確認します。

| 設定 | 対象 |
| ---- | ---- |
| `tsconfig.app.json` | renderer、shared、tests の TS / TSX |
| `tsconfig.node.json` | app 設定を継承し、Vite 設定、main、shared、tests の TS |

共通の主な設定:

```json
{
  "compilerOptions": {
    "target": "ES2025",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true,
    "noEmit": true,
    "paths": {
      "@/*": ["./src/*"]
    }
  }
}
```

app の `lib` は ES2025 / DOM / DOM.Iterable、node は ES2025 のみです。
`strict` により暗黙の any や null の扱いを検査します。
`@/` は Vite 側にも alias があり、たとえば次のように使います。

```typescript
import { ConfigService } from '@/main/services/ConfigService';
```

## 5. テストとカバレッジ

```bash
mise run test
mise run coverage
mise run e2e          # dev-mode のみ
mise run test-e2e     # E2E 全体
```

Unit は `tests/**/*.test.ts` / `tests/**/*.test.tsx` を対象に、
jsdom、`tests/unit/setup.ts`、`mockReset: true` で実行します。
カバレッジは V8、出力先 `coverage/`、reporter は text / HTML / lcov です。
対象は src の TS / TSX で、型定義や一部エントリーポイント・perf 実装などを除外しています。

現行 `vite.config.ts` に coverage thresholds は定義されていません。
テスト戦略上の目標値と、CI が機械的に強制する閾値を混同しないでください。
E2E は CI では無効です。ローカル `ci` と pre-push はどちらも dev-mode のみで、E2E 全体（`mise run test-e2e`）の検証にはなりません。

## 6. セキュリティ検査の扱い

[AKK-160](https://linear.app/akkytech0617/issue/AKK-160) の 2026-12-12 の運用記録では、
GitHub 側の Secret scanning / Push protection、CodeQL default setup、
Dependabot alerts / security updates が有効です。各実行の状況・成功は未確定です。
リポジトリ内に専用ワークフローが見当たらないことだけで無効とは判断しません。
実際の alert・実行結果・更新 PR を確認して対応します。

SonarCloud は撤去済みで、旧 Quality Gate の計画値は現行ゲートではありません。
Aikido は不採用です。Snyk は開発依存に残っていますが、削除は様子見中で、
現行手順やコマンドとしては案内しません。
秘密情報・生成物の取り扱いは [コミット禁止物](workflow.md#6-コミットしてはいけないもの) を参照してください。

## 7. 移行の経緯

厳格な型・lint ルールは、AI 生成コードの曖昧な条件式や不要な防御コードを減らし、
人間のレビュー負荷を下げるために導入しました。
旧ツール時代の判断は次の ADR に残しています。旧ルール表を現行設定として再利用しないでください。

- [ADR-001: 厳格な ESLint / TypeScript ルール](../adr/001-strict-eslint-typescript-rules.md)
- [ADR-003: セキュリティ Linter 設定](../adr/003-security-linter-configuration.md)
- [ADR-006: Vite+ ツールチェーン](../adr/006-vite-plus-toolchain.md)

Biome からの移行時、`useWhile` は対応ルールがなく未採用、
`noDuplicateParameters` は専用ルールではなく ESM のパーサーで重複引数を拒否、
`noCommonJs` は `import/no-commonjs` に移行しました。
認知的複雑度の旧ルールは `eslint/complexity` で近似していますが、循環的複雑度とは指標が異なります。
旧 ESLint プラグインの採用歴は、同じ検査がすべて Oxlint で有効という意味ではありません。

## 8. エディターとトラブル対応

VS Code の設定例（ローカル用）:

```json
{
  "editor.formatOnSave": true,
  "editor.defaultFormatter": "oxc.oxc-vscode",
  "typescript.tsdk": "node_modules/typescript/lib"
}
```

[Oxc 拡張](https://marketplace.visualstudio.com/items?itemName=oxc.oxc-vscode)を利用できます。
エディターの診断だけでなく、CLI の `mise run check` を基準にしてください。

| 症状 | 対応 |
| ---- | ---- |
| 型エラーが IDE に出ない | ワークスペースの TypeScript を選択し、`TypeScript: Restart TS Server`。CLI でも確認 |
| 旧 ESLint / Prettier の診断が出る | エディターで旧設定・拡張の適用範囲を確認。現行は Oxc / Vite+ |
| 自動修正で直らない | 出力のファイル・ルール ID を確認し、`lint` / `type-check` を個別実行 |
| ドキュメントが整形されない | Markdown / YAML は意図的に対象外。手動で確認 |
| ローカルと CI が違う | Node.js 26、package-lock.json、作業差分、実行タスクを確認 |

初手で依存関係やキャッシュを削除しません。まず再現する最小のコマンドとエラーを確認し、
再インストールが必要ならロックファイルを維持した `npm ci` を検討します。

---

最終確認: 2026-12-14
