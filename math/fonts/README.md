# 同梱フォント

Zen Maru Gothic（SIL Open Font License 1.1、`OFL.txt`）から、アプリで使う字だけを抜き出したもの。
端末やフォント配信の状態によって「直」「角」などが中国語の字形になるのを防ぐ。

新しい漢字を使ったときは `node math/test.mjs` が「フォントにない字」で止まる。`chars.txt` にその字を足し、
Google Fonts の `ofl/zenmarugothic` の Medium(500)・Bold(700)・Black(900) から作り直す:

    pyftsubset ZenMaruGothic-Medium.ttf --text-file=chars.txt --flavor=woff2 --layout-features='*' --output-file=maru-500.woff2

できた3つの woff2 を base64 にして `maru.css` の `@font-face`（500・700・900）に入れ替える。
