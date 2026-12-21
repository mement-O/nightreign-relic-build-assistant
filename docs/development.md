# 開発ガイド

Node.js 24 で確認済み。追加パッケージは不要です。ブラウザは結合済みの assets/app.js を読み込むため、GitHub Pages でビルドを実行する必要はありません。

## 修正箇所の探し方

src 内の各ファイルは同じ非同期関数内のスコープを共有します。ファイル名の拡張子は .js です。

| 目的 | ファイル |
| --- | --- |
| マスタ読み込み、起動、操作の接続 | bootstrap、start、events |
| セーブ解析とファイル選択 | save-parser、save-import |
| 設定の保存・移行、バックアップ | storage、backup |
| 効果の識別、評価対象外、検索項目 | effect-rules、ignore-settings、catalog |
| プリセットの評価と画面 | optimizer、preset-view、preset-panel、relic-cards |
| 器と検索条件 | vessels、condition-view |
| 検索の中断、共通判定、通常検索、追加検索 | search-state、search-engine、simulator、additional-search |
| 結果、構成の詳細、マイセット | result-view、build-detail、mysets |

表示順の調整は assets/ui.js、翻訳は assets/i18n.js と assets/locale-en.js、スタイルは assets/styles.css で管理します。

## 変更から公開まで

1. src の対象ファイルを編集します。ファイルを増減するときは order.json も更新します。初期化の実行順と変数名の衝突に注意してください。
2. ルートで `node build.cjs` を実行します。ビルドは各ファイルと結合結果の構文を検証します。
3. `node build.cjs --check` と `node tests/smoke.cjs` を実行します。後者はバックアップ、重複装備防止、並び替えを人工データで検証します。
4. HTTP サーバーで画面を開き、変更箇所を日英両方で確認します。公開時は index.html の版番号とキャッシュ更新用のクエリを合わせ、生成した assets/app.js を含めて更新します。

セーブファイル、個人の設定、実データから作成したテスト用ファイルは公開先に含めません。
