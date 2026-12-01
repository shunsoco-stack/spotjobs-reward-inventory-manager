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
