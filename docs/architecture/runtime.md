# Runtime と React アダプター

`@dopamine-studio/runtime` は `createEffectPlayer({ target, effect, sound, reducedMotion, onProgress, onComplete })` を公開する。作成時に `effect` を Zod で検証し、設定のスナップショットを保持する。不正な設定は Zod のエラーになる。実際の再生には DOM に接続された要素が必要。

- `play()` は先頭から再生する。連続操作では前の再生をキャンセルし、1 つの再生だけを残す。
- `seek(ms)` は再生を止め、0 からプロジェクトの終了時刻の範囲で静止フレームを表示する。有限でない値は無視する。次の `play()` は先頭から始まる。
- `cancel()` はフレーム更新と音を止め、プレビュー用の DOM 変更を戻す。
- `dispose()` はキャンセルし、AudioContext を閉じて以後の操作を無効化する。
- `onProgress(ms)` は再生フレームとシークで呼ばれる。`onComplete()` は通常終了時に一度呼ばれる。キャンセル、シーク、DOM 切断では完了通知を出さない。

| レイヤー  | 再生とシーク                                                                                                                                                                                                                 |
| --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Motion    | Motion の補間を使い、等間隔のキーフレームと各区間の easing を適用する。変形は元の transform に translate、rotate、scale の順で合成する。                                                                                     |
| Particles | seed から決めた初速・方向・サイズと経過時間で Canvas 2D に描画する。同じターゲット位置、画面サイズ、時刻では同じ結果になる。Canvas の背面バッファはデバイスピクセル比 2、かつ各辺 4096 px を上限とする。                     |
| Glow      | 区間に沿って連続的に光を強め、弱める。同時刻に重なった場合は配列後方を優先する。                                                                                                                                             |
| Counter   | `[data-counter]` のテキストを更新する。完了値は次の操作まで表示し、キャンセルや破棄で元に戻す。                                                                                                                              |
| Sound     | デフォルトはミュート。`sound: true` かつユーザー操作内からの再生で Web Audio の短い効果音を鳴らす。シーク中は音を出さない。重なる音の合計ゲインは 0.4 以下に抑え、同じウィンドウで新しい音声再生が始まると前の音声を止める。 |

Motion、Particles、Glow と Counter が同じ経過時刻を使い、AudioContext には音の開始時刻と音量エンベロープを予約する。無効レイヤーはタイムラインから外す。OS の視差効果低減設定、または `reducedMotion: true` で Motion、Particles、Glow を省略し、Counter は有効区間の開始時点で最終値を表示する。Sound は利用者の音声設定に従う。

完了、キャンセル、DOM の切断で描画用の Canvas と監視を片付け、予約済みの音声ノードを切断する。進行状況は高頻度で更新されるため、画面で必要な場合は DOM への反映や更新頻度を絞った購読に使う。

`@dopamine-studio/react` の `useEffectPlayer(effect, options)` は `{ ref, play, cancel, seek }` を返す。React 19 の callback ref に紐づけて破棄する。設定、ミュートや視差効果低減オプションが変わったときはプレイヤーを作り直す。完了通知や進行状況のコールバックの差し替えでは再生を継続する。

## ブラウザ検証

Chromium の E2E で Canvas の実ピクセル出力、seed の再現性、音声有効化後の OscillatorNode の開始、視差効果低減設定、完了後の Canvas 解放を確認した。

Apple M4 / macOS 15.4.1、Chromium 161.0.8219.4 のヘッドレスモードで、1280 × 720、DPR 2、音声ミュート、Studio の開発ビルドを使って計測した。ランディングの「Try it out」を 3 回再生し、120 個の星形パーティクル描画中の requestAnimationFrame 間隔 159 件を観測した。中央値 16.7 ms、95 パーセンタイル 16.7 ms、最大 16.8 ms。

参照：[Motion](https://motion.dev/docs/animate) · [Canvas の最適化](https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API/Tutorial/Optimizing_canvas) · [Web Audio API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Best_practices) · [React の callback ref](https://react.dev/reference/react-dom/components/common#ref-callback)
