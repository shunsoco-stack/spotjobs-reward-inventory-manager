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
