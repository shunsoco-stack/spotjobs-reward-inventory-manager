# ワークストック 390px 改善レビュー

- 検証日 2026-12-01 JST
- ブランチ `fix/bughunt-1130`
- 起点 `565d0ce`（`origin/main`）
- 修正コミット `4bf2f95a6e3d8d6f056353a61f948c0ab3b1f1d5`

## 修正した点

- 補充・取出の保存ボタンを、画面切り替えのアニメーション中も下部ナビの上に固定しました。フォーム末尾まで操作できるように、スクロール時の下余白を調整しました。通常モーションの両ブラウザーで、0px から 440px までスクロールしてもボタン上端が 708px に留まることを確認しました。
- キーボードで画面を切り替えた後、移動先の見出しにフォーカスを渡します。シートを閉じた後は開いたボタンへ戻り、在庫の確認シートで Escape を押しても編集画面と入力値が残ります。スクロールロックは開いているシートがすべて閉じると解除されます。
- 週の開始曜日を変更した後、過去の週から進むと現在の週へ戻るように修正しました。週切り替えの矢印を 44×44px に広げ、中央のボタン名に表示中の日付範囲を含めました。
- 報酬シミュレーターは、入力欄からフォーカスが外れた時に試算と同じ本数を表示します。上限は既存の10万本です。
- CSV プレビューで空白のない長い地域名も折り返します。設定で指定できる最大100文字で確認しました。

## スクリーンショット

同期オフのローカル静的ビルドをデモデータで操作し、Playwright の Chromium と WebKit で撮影しました。全18枚は `shots/` にあり、画像サイズはすべて 390×844px です。主要画面の操作中に横方向の見切れ、ブラウザーエラー、外部リクエストはありませんでした。開発版では Chromium の 1280×844px でも主要画面を確認しました。

| 画面 | Chromium | WebKit |
| --- | --- | --- |
| ホーム | [PNG](shots/chromium-01-home.png) | [PNG](shots/webkit-01-home.png) |
| 補充入力 | [PNG](shots/chromium-02-refill.png) | [PNG](shots/webkit-02-refill.png) |
| 取出入力 | [PNG](shots/chromium-03-pickup.png) | [PNG](shots/webkit-03-pickup.png) |
| 履歴 | [PNG](shots/chromium-04-history.png) | [PNG](shots/webkit-04-history.png) |
| 設定 | [PNG](shots/chromium-05-settings.png) | [PNG](shots/webkit-05-settings.png) |
| 在庫・棚卸 | [PNG](shots/chromium-06-inventory.png) | [PNG](shots/webkit-06-inventory.png) |
| 週次報酬 | [PNG](shots/chromium-07-weekly.png) | [PNG](shots/webkit-07-weekly.png) |
| 報酬シミュレーター | [PNG](shots/chromium-08-simulator.png) | [PNG](shots/webkit-08-simulator.png) |
| 共有プレビュー | [PNG](shots/chromium-09-share-preview.png) | [PNG](shots/webkit-09-share-preview.png) |

## テスト結果

| 確認 | 結果 |
| --- | --- |
| `npm ci` | ロックファイルから依存をインストール |
| `npm run lint` | 成功、警告0件 |
| `npm run typecheck` | 成功 |
| `npm test` | Vitest 16ファイル、268件成功 |
| `npm run build` | 同期オン・同期オフ両方で静的出力とオフライン資産の生成に成功 |
| Playwright `e2e`、同期オン・API モック | 78件成功、9件スキップ。追加の390px回帰テストは8件ずつ両ブラウザーで成功 |
| Playwright `e2e-release`、同期オフ | 1ワーカーで3件成功。初回はデスクトップのテスト後の画像保存が10秒で時間切れ |
| `git diff --check` | 成功 |

アプリは Next.js App Router の静的出力で、作業記録はブラウザーの IndexedDB に保存されます。Playwright はローカル静的プレビュー（`127.0.0.1:4131`）を使用しました。この環境ではキャッシュ済みの Chromium を `channel: chromium` で起動しました。スキップ9件の内訳は390px専用テストのデスクトップ分8件と、Windows WebKit における既存のオフライン再起動テスト1件です。

## 見送り

- ホームで複数のカードをまたぐ Tab 順の整理は、画面幅ごとのカード配置全体に関わるため見送りました。
- 実機 iPhone のソフトウェアキーボードとオフライン再起動は未検証です。

---

# ワークストック 12/01 修正・検証レポート

対象ブランチは `fix/bughunt-1201`、起点は `565d0ce` です。

## 修正内容

- モバイルの補充・取出画面で、画面遷移中も保存ボタンを下部ナビゲーションの上に固定しました。画面移動時は見出しにフォーカスを移し、確認画面を閉じると開いた操作に戻ります。
- 数量欄は全角数字を受け付け、小数や範囲外の値には入力エラーを表示します。履歴の取出・棚卸では地域の絞り込みを無効にします。
- 反映済みの棚卸でメモだけを編集する場合は、過去の差異を保持したまま保存できます。補充の編集画面には編集後の週間報酬を表示します。
- 週の開始曜日を変更した後も、保存時の週区切りを維持した過去週から今週へ戻れます。開始曜日の変更を元に戻すと、閲覧していた週の表示も戻ります。報酬シミュレーターは対象週と実際に試算した本数を表示し、目標までの本数を段階ごとに探索します。
- X の今日の共有は、同日の記録が複数の集計週に属する場合もまとめて集計します。年をまたぐ週は開始日と終了日の年を表示します。
- CSV のエラーに元ファイルの行番号を表示し、長いエラーや地域名をモバイルの確認画面内で折り返します。エクスポート済みの CSV は埋め込みの記録データから復元し、大量取込のプレビューでは週の報酬条件を索引で参照します。
- スクショ取り込みを中止した後は進捗が消え、画像を選び直せます。

## ローカル検証

| 検証 | 結果 |
| --- | --- |
| `npm run lint` | 成功 |
| `npm run typecheck` | 成功 |
| `npm test` | 16 ファイル、274 件成功 |
| 同期 UI のテスト用ビルド | 成功 |
| 既定の静的ビルド | 成功 |
| Playwright 全スイート | 98 件成功、1 件スキップ |
| 既定ビルドのリリース検証 | 3 件成功 |

スキップは Windows WebKit でのオフライン再起動です。WebKit のオフライン入力、保存、再接続後の再読込は成功しました。

空きメモリが 0.6 GiB を下回ったビルドは停止し、空きメモリの回復後にワーカーを 1 つに絞って再実行しました。

## 390px の表示

Chromium と WebKit のモバイルエミュレーションで、390 × 844 CSS px の画面を確認しました。撮影にはデモデータと検証用 CSV を使用しました。

| 画面 | Chromium | WebKit |
| --- | --- | --- |
| ホーム | [表示](shots/390-chromium-home.png) | [表示](shots/390-webkit-home.png) |
| 補充入力のスクロール中 | [表示](shots/390-chromium-entry.png) | [表示](shots/390-webkit-entry.png) |
| 報酬シミュレーター | [表示](shots/390-chromium-simulator.png) | [表示](shots/390-webkit-simulator.png) |
| CSV のエラー表示 | [表示](shots/390-chromium-csv.png) | [表示](shots/390-webkit-csv.png) |

## PR とレビュー

- [PR #14](https://github.com/shunsoco-stack/spotjobs-reward-inventory-manager/pull/14) を `main` 向けに作成しました。プレビューのみの未マージ PR です。
- 最終修正コミットは `259e2a61317aa3f3cf3ab30d82c60e42dafbb153` です。
- Vercel Preview は Ready で、認証付きのリクエストでワークストックのホームを確認しました。[プレビューを開く](https://spotjobs-reward-inventory-manager-cwxofwde6.vercel.app/)
- Codex コードレビューは 15:12 JST、セキュリティレビューは 15:13 JST に完了し、対象コミットへの修正指摘はありませんでした。[Codex Review Summary](https://github.com/shunsoco-stack/spotjobs-reward-inventory-manager/pull/14#issuecomment-7302575627)
- 修正コミットの GitHub Quality checks は成功しました。[実行結果](https://github.com/shunsoco-stack/spotjobs-reward-inventory-manager/actions/runs/46588411615)
