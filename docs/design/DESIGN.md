# AgiRity デザインリファレンス

画面の原則と実装上の規約を記録する。デザイントークンの正本は
[`src/renderer/index.css`](../../src/renderer/index.css)、原則と決定の正本は本書とする。
Figma は使用しない。数値を変更したときは実装と本書を合わせて更新する。

## 原則

- よく使うものを優先して表示する。最頻フローはログイン時の自動起動後、表示中のワークスペースでツールをクリックし、アプリを最小化すること。次に多いのはワークスペースの切り替え。
- 設定やワークスペース編集など、頻度の低い操作は必要なときに開くサイドバーに置く。
- ツール単体の起動と、選択したプリセットまたは全ツールの一括起動を両方サポートする。

## トークン

以下は `src/renderer/index.css` の `@theme` の値の写し。色は用途名で参照し、直接値を増やさない。余白は 4px を基準としつつ、実装には 3px、14px などの例外もある。

### 色

| トークン（`--color-`） | 値 |
| --- | --- |
| chrome | `#1a1b1f` |
| content | `#202125` |
| elevated | `#2a2b30` |
| sidebar | `#1c1d21` |
| toast | `#2c2d32` |
| tile-surface | `rgba(255, 255, 255, 0.035)` |
| tile-hover | `rgba(76, 141, 255, 0.1)` |
| tile-hover-line | `rgba(76, 141, 255, 0.55)` |
| on-accent | `#fff` |
| hover | `rgba(255, 255, 255, 0.05)` |
| selected | `rgba(76, 141, 255, 0.16)` |
| line | `rgba(255, 255, 255, 0.08)` |
| line-strong | `rgba(255, 255, 255, 0.14)` |
| text-1 | `#f3f4f6` |
| text-2 | `#a3a6ad` |
| text-3 | `#6e717a` |
| accent | `#4c8dff` |
| accent-hover | `#5f9bff` |
| ok | `#34c759` |
| warn | `#ffb020` |
| danger | `#ff5a52` |
| tab-orange | `#ff9f0a` |
| tab-purple | `#bf5af2` |
| tab-green | `#30d158` |
| tab-cyan | `#64d2ff` |
| scrim | `rgba(0, 0, 0, 0.4)` |

### 角丸・文字サイズ

| トークン（`--radius-`） | 値 |
| --- | --- |
| action | `9px` |
| segment | `6px` |
| window | `12px` |
| tile | `14px` |
| row | `10px` |
| tab | `8px` |
| ctl | `7px` |

| トークン（`--text-`） | 値 |
| --- | --- |
| title | `22px` |
| tile | `14.5px` |
| body | `13px` |
| sub | `12px` |
| label | `11px` |

フォントは `--font-sans`（システムフォント優先）と `--font-mono`。影は `--shadow-launch` と `--shadow-drawer` を使う。

## レイアウト

パターンD: 上部タブバー、開閉する左サイドバー、メイン領域。

- タブバーは高さ 46px。左にサイドバー切替、横スクロールするワークスペースタブ、新規作成ボタンを配置。
- サイドバーは幅 308px、狭い画面では画面幅まで。タブバー下に重ねて表示し、背後のメイン領域を暗くする。AgiRity の見出し、閉じるボタン、ワークスペース編集、設定を配置する。
- macOS は ⌘B、その他は Ctrl+B で開閉。Escape または背景クリックでも閉じる。入力中やダイアログ表示中はショートカットを処理しない。
- メイン領域はワークスペース名、任意の説明、ツール数、プリセット、一括起動ボタン、タイルグリッドを表示する。左右余白は 28px、グリッドは最小幅 200px の自動列、間隔 12px。

実装: [`AppShell.tsx`](../../src/renderer/components/layout/AppShell.tsx)、
[`WorkspaceTabs.tsx`](../../src/renderer/components/layout/WorkspaceTabs.tsx)、
[`SideDrawer.tsx`](../../src/renderer/components/layout/SideDrawer.tsx)、
[`MainPanel.tsx`](../../src/renderer/components/layout/MainPanel.tsx)。

## コンポーネント規約

| 部品 | 見た目と状態 | 実装 |
| --- | --- | --- |
| タブ | 高さ 30px、最大幅 220px。色付きドットと名前を表示。通常は補助文字色、ホバーで背景を強調、選択中はコンテンツ色の背景と枠。左右矢印・Home・End でも切り替え可能。 | [`WorkspaceTabs.tsx`](../../src/renderer/components/layout/WorkspaceTabs.tsx) |
| サイドバー | 通常は閉じ、開くと影と背景を暗くする半透明の幕を表示。行のホバー背景を強調し、編集不可時は編集行を無効化。フォーカスをサイドバー内に留める。 | [`SideDrawer.tsx`](../../src/renderer/components/layout/SideDrawer.tsx)、[`AppShell.tsx`](../../src/renderer/components/layout/AppShell.tsx) |
| ツールのタイル | 最小高さ 128px、角丸 14px、48px アイコン、名前とパス等を表示。通常は薄い面と枠、ホバーは青い面と枠。プリセット対象外は不透明度 32% だが単体起動可能。起動中は青の `Opening…`、成功時は緑の `Opened` を約2秒表示し、失敗時は通常に戻る。一括起動中や対象の起動中は操作不可。 | [`LaunchItemCard.tsx`](../../src/renderer/components/workspace/LaunchItemCard.tsx)、[`MainPanel.tsx`](../../src/renderer/components/layout/MainPanel.tsx) |
| Launch All | 高さ 38px、青い背景、白文字、再生アイコンと影。ホバーで明るくなる。選択中のプリセット名を `Launch …` に表示し、起動中はスピナーと `Launching` に変わり無効化。対象アイテムの単体起動中も無効。完了後の専用表示はない。 | [`LaunchButton.tsx`](../../src/renderer/components/workspace/LaunchButton.tsx)、[`MainPanel.tsx`](../../src/renderer/components/layout/MainPanel.tsx) |
| プリセットのセグメント | プリセットがある場合に `All` と各プリセットを表示。高さ 26px、名前と対象数を表示。通常は補助文字色、ホバーで文字を明るくし、選択中は浮き上がった面と主文字色。選択に応じて一括起動対象とタイルの濃淡が変わる。 | [`PresetChips.tsx`](../../src/renderer/components/workspace/PresetChips.tsx)、[`MainPanel.tsx`](../../src/renderer/components/layout/MainPanel.tsx) |

キーボード操作のフォーカスはアクセント色のアウトラインで示す。アニメーションは reduced motion 設定を尊重する。

## サブ画面

- 作成・編集と設定でも選択中のタブを維持する。タイトルと副題は左、操作は右に置く。表示文言は英語に統一する。
- 編集行は 32px アイコンの横に名前・種別・待機時間とパスまたは URL を 2 行で表示する。削除直後は 5 秒間 Undo で元の位置に戻せる。並べ替え・編集・削除はホバー時とキーボードフォーカス時に表示し、ホバーできない環境では常時表示する。
- 追加・編集ダイアログはプリセットと同じセグメントで種類を選ぶ。AKK-152 に沿って依存先の入力欄と行の `after` 表示は省き、待機時間の入力欄とバッジは残す。設定は項目と値を左右に並べる。空状態とエラーは中央に配置し、エラー詳細は折りたたむ。読み込み中は 6 枚のスケルトンとスピナーを表示する。

## 画面

サイドバーを閉じた状態:

![メイン画面](screens/01-main.png)

サイドバーを開いた状態:

![サイドバーを開いた画面](screens/02-sidebar-open.png)

単体起動後:

![ツールを起動した画面](screens/03-single-opened.png)

## 決定ログ

| 日付 | 決めたこと | 理由 |
| --- | --- | --- |
| 2026-12-08 | パターンD（タブ＋隠れサイドバー）を採用 | 最頻フローはタブ型と同じで、使用頻度の低い操作は隠しておける |
| 2026-12-08 | 共通ショートカットは MVP に入れない | ワークスペースを1つ手で作れば代わりになる |
| 2026-12-08 | デザインの正本はリポジトリ内に置く（Figma なし） | 道具を増やさず、Factory がそのまま読める |
| 2026-12-21 | ユーザーの承認を得て旧 `redesign.md` を削除 | サイドバーを使わない案や HeroUI 採用など現行実装と矛盾するため、古い指示を正本と誤認しないようにする |

## MVP後の候補

- 共通ショートカット
- 新ロゴ
- メニューバー版
- アニメーションの作り込み
- 空状態・オンボーディングの演出
