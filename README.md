# フルーレ・フォームチェック

横から撮ったフェンシング（フルーレ）の動画から、骨格推定（MediaPipe Pose Landmarker）で構え・ファント・足さばきを自動で測るWebアプリ。

- 動画はブラウザの中だけで処理し、サーバーには送らない。外部から読み込むのは MediaPipe 本体（cdn.jsdelivr.net）と姿勢推定モデル（storage.googleapis.com）だけ。
- 記録（数値のみ）はその端末のブラウザ（localStorage）に残る。

## 測る項目

| 場面 | 項目 |
|---|---|
| 構え | 前膝・後ろ膝の角度、足幅（脚の長さ比）、上体の傾き |
| ファント | 腕が先に伸びたか、後ろ脚が伸びたか、前すねの傾き、膝がつま先を越えていないか |
| 足さばき | 腰の上下ぶれ |

判定の基準は仮の値。画面下の「判定の基準を変える」から変更できる。

## ページ

- `index.html` フォームチェック：動画やカメラで構え・ファント・足さばきを測る
- `drill.html` フットワーク：フランス語の号令で練習。「カメラで撮影して判定する」をオンにすると、号令ごとの反応時間・動いた方向・Halteでの静止・ファントのフォームを判定する

## ファイル

- `index.html` / `drill.html` 画面
- `app.js` フォームチェックのカメラ・録画・動画解析・表示
- `pose.js` 骨格推定モデルの読み込み・検出・骨格の描画（共通）
- `analysis.js` 判定ロジック（DOMに依存しない）。`analyze` がフォーム、`analyzeDrill` が号令ごとの判定
- `test.mjs` 合成データでの判定ロジックのテスト（`node test.mjs`）

## 公開

GitHub Pages：Settings → Pages → Branch を `main` / `(root)` にして保存。

## 手元での確認

`vendor/` に `@mediapipe/tasks-vision@0.10.21` の `vision_bundle.mjs`・`wasm/` と `pose_landmarker_lite.task` を置き、ローカルサーバーで `?local` を付けて開く（`vendor/` はコミットしない）。
