---
name: test-quality
description: AgiRityのテスト設計、新規作成、変更、レビュー、命名やヘルパーの設計、CI失敗の診断に使用する。仕様に対する検出力、壊れにくさ、テスト層、ダブルと実行の独立性を判断する。
---

# テストの品質

テストの対象となる仕様と、壊れた場合に観測できる結果を先に決める。実装の構造をなぞるだけの期待値や、テスト自身が作ったデータをそのまま確かめる期待値は避ける。

1. 変更する仕様と失敗時に観測できる結果、対象外のリスクを整理する。既存テストと現行の実行方法を確認する。
2. 下の索引から作業に関係する項目を選び、層・入力・期待値・依存境界を決める。命名やヘルパーだけの変更でも、それが隠す条件や検証を確認する。
3. [よくある問題](references/anti-patterns.md) と [レビューの観点](references/review-checklist.md) を必要に応じて使う。該当しない観点を全て検査する必要はない。
4. 可能な範囲で対象のテストを実行し、失敗なら結果と環境を調べる。未実行の範囲、理由、残るリスクを報告する。

## 作業別の索引

各リンク先の番号付き見出しに実践の詳細がある。

| 作業 | 参照 |
| --- | --- |
| 優先リスク、テストのサイズと範囲、配分、独立性、カバレッジ、文化 | [01〜06 原則と層](references/testing-principles.md) |
| 変更種別と公開契約、命名、構成、ロジック、診断、DAMP、データ初期化、ヘルパー、共有基盤 | [07〜16 Unit / React](references/unit-testing.md)。準備やヘルパーの判断はE2Eにも適用する |
| 実物とダブルの選択、境界や信頼性の検討 | [17〜21 テストダブル](references/test-doubles.md) |
| 環境、入力、記録再生、比較、探索、本番の限界、診断 | [22〜30 Electron E2E](references/e2e-testing.md) |
| 変更の分割、影響範囲、CI、フレーク、結果の扱い | [31〜36 継続的テスト](references/continuous-testing.md) |

レビューだけの依頼では対象を変更しない。欠陥の再現や反証を試す場合は、安全に隔離できるときだけ行い、確認済みと未確認を分けて報告する。

現行の範囲と実行方法は [テスト戦略](../../../docs/implementation/testing_strategy.md) と [開発ワークフロー](../../../docs/development/workflow.md)、Rendererの方針は [ADR-003](../../../docs/adr/003-react-testing-library.md) を参照する。

## 出典と適用

本スキルは [Software Engineering at Google](https://abseil.io/resources/swe-book)（編者: Titus Winters、Tom Manshreck、Hyrum Wright）の公開版を参考にした独自の実践集であり、翻訳ではない。公開版の[ライセンス](https://creativecommons.org/licenses/by-nc-nd/4.0/legalcode)は CC BY-NC-ND 4.0。各資料で書籍の原則とAgiRity固有の運用を区別する。Google固有の数値、組織、ツールは本プロジェクトの必須条件ではない。
