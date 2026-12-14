# ADR-006: Vite+ toolchain

## Status

Accepted

2026-12-14の確認: `.vite-hooks/pre-push` は一時的に `mise run e2e`（dev-modeのみ）を実行しており、決定4の `mise run test-e2e`（E2E全体）とは異なる。E2E全体は `mise run test-e2e` で別途実行する。

## Date

2026-12-12

## Context

lint、format、型チェック、テスト、ビルド、Git hooks が Biome、tsc、Vitest、Vite、Lefthook に分かれていた。ツールを減らし、Vite+（パッケージ `vite-plus`、CLI `vp`）にまとめる。

[ADR-002](./002-lefthook-git-hooks.md) の Lefthook はこの決定で置き換える。Snyk の手動スキャンは対象外とする。

## Decision

Vite+ 1.10.0 を採用する。

1. `vite` は `@voidzero-dev/vite-plus-core` の alias、テストは `vp test`、lint は Oxlint、format は Oxfmt。
2. 静的チェックの入口は mise の `check`（中身は `npx vp check`）です。hooks と CI はどちらも `mise run check` を呼びます。
3. 明示的な `tsc` は `tsconfig.app.json` と `tsconfig.node.json` を別々に見る。ルート `tsconfig.json` は project references のみとし、`@/` の型解決に使う。
4. Git hooks は `.vite-hooks/pre-commit`（`mise run check`）と `.vite-hooks/pre-push`（`mise run test` と `mise run test-e2e`）。実行コマンドは `mise.toml` に置く。`prepare` は `vp config --no-agent`。エージェント向け文書は手で維持する。
5. `@biomejs/biome`、`biome.json`、`lefthook`、`lefthook.yml` は削除する。

## Consequences

- CI の `mise run check` と `mise run build-ci` は新しいコマンドを使う。
- pre-push はユニットテストに加えて E2E を実行する。macOS での確認が必要。
- `useWhile` と `noDuplicateParameters` には Oxlint の対応ルールがない。`noExcessiveCognitiveComplexity` は循環的複雑度の `eslint/complexity` で近似する。
- Electron は Vite+ の公式サポート外のまま、`vite-plugin-electron` を使い続ける。
