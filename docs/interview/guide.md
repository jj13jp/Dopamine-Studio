# 実装を説明するためのガイド

## クリックから描画まで

[Gallery.tsx](../../apps/studio/src/gallery/Gallery.tsx) の Preview が preset の Project と設定を React フックに渡す。[useEffectPlayer](../../packages/react/src/index.ts) は React 19 の callback ref で要素の接続時にプレイヤーを作り、切断時に dispose する。Strict Mode の再接続やプロジェクト変更で古い再生を残さない。コールバックだけの差し替えは ref 経由なので再生を中断しない。

React はフォームと選択状態を宣言的に記述でき、Vite はディレクトリ内の複数 HTML を入口にできる。[Vite 設定](../../apps/studio/vite.config.ts) により React 画面と [DOM だけの呼び出し例](../../apps/studio/examples/runtime/main.ts) の両方から同じ Runtime を使う。pnpm の workspace 依存で利用先を明示し、mise でローカルと CI のツール差を抑える。分割の代償はビルド順と exports の保守。

## フレームレートが違っても粒子を再現する仕組み

[Runtime](../../packages/runtime/src/index.ts) の createBurst は seed から速度・角度・サイズを決定し、sampleParticle は経過秒数から位置を直接求める。例えば縦方向は初速×時間と重力×時間の二乗の半分の和。フレーム数の違いや途中シークに強い。衝突のように前フレームの状態を必要とする物理にはそのまま使えない。

requestAnimationFrame の時刻を基準に Motion の補間、Canvas、発光、数値表示を同期する。createParticleCanvas は高 DPI 時のバッファ上限を持つ。音は別時計の AudioContext で scheduleSound が発振器とゲインを予約し、再トリガーで後始末する。シークでは音を再現しない。[計測条件と制約](../architecture/runtime.md) も参照。フレーム間隔だけでは GPU の負荷や全端末の滑らかさは保証できない。

## 状態・履歴・保存

[createStudioStore](../../apps/studio/src/project/store.ts) は Zustand の vanilla store。React を起動せず履歴を検証できる。begin で操作前の状態を残し、commit で差がある場合だけ履歴を追加。Undo 後の新しい編集は未来の履歴を無効化する。履歴は最大 60 操作で、JSON の比較コストはデータ量に比例する。再生位置は [Playback](../../apps/studio/src/editor/Playback.tsx) が DOM に直接書き込む。

[StudioDatabase](../../apps/studio/src/project/database.ts) は IndexedDB のトランザクションでプロジェクトと最後に開いた ID を一緒に保存する。お気に入りは即時リロード時の競合が本番 E2E で見つかり、保存完了後に表示を切り替える回帰テストを追加した。キューは同じストア内だけで有効。

## 出力の安全性とレビュー

[projectSchema](../../packages/schema/src/index.ts) は種類別の判別共用体から型を導出し、未知キー、重複 ID、時間・音量・個数の範囲外を拒否する。JSON Schema だけでは Zod の追加条件すべてを表せないため、取り込み時は必ず projectSchema を通す。v1 以外は拒否し、未定義の移行処理は行わない。

[exportEffect](../../packages/exporter/src/index.ts) は検証済み JSON、対象、トリガー、種類別の指示を組み立てる。同じ入力で再現でき、LLM API への送信は発生しない。外部のエージェントに渡す前に対象や名前を確認する。設定に任意スクリプトを持たせない。

Sol には Runtime、永続化、出力を分担し、公開契約で統合した。レビューでは型・生成コードの検査に加え、[ブラウザテスト](../../e2e/runtime.spec.ts) で Canvas の画素、同一時刻の再現、音の有効化と解放を検証する。音声ノードの開始は聴感上の音質を保証しない。
