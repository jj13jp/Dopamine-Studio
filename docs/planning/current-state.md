# 現在地

Phase 6 までのローカル MVP を実装。共通スキーマ、Runtime、React、10 種のプリセット、編集、履歴、Dexie、書き出し、Storybook、DOM 導入例を統合。既存の作業と重複実行しない。コミットメッセージは日本語。Serena で対象を絞る。

- Studio のヘッダーで ja/en とライト・ダークを切り替え、選択をブラウザに保存できる。スマホは編集パネルを縦に配置し、書き出し操作をダイアログ内に固定する。
- Studio の英日 UI 翻訳を react-i18next と型付きの言語別辞書へ集約し、標準フックと Trans を使用。表示言語は i18next が管理。設定の永続化と出力言語の独立性は維持。react-i18next 移行後は整形・Lint・型検査、Vitest 39 件、ワークスペースと Storybook のビルド、Chromium で Storybook の英日表示を検証。本番 E2E は初回に Firefox の音声テストが間欠的に失敗したが、2 workers での全再試験は 3 ブラウザー 55 件成功（クリップボード権限テスト 2 件は対象外）。翻訳の追加手順は [多言語化](../development/setup.md#多言語化) を参照。
- 整形・静的解析は [Biome](../development/setup.md) に移行。JS / TS / JSX はダブルクォートと必要時のみのセミコロンを適用。
- 初期 MVP 検証済み — frozen install、型検査、Lint、Vitest 32 件、ワークスペースと Storybook のビルド。本番 E2E は Chromium・Firefox・WebKit 合計 37 件成功。クリップボード読み取りは Chromium だけで検証し、他 2 件は対象外。
- 解決済み — 保存前のお気に入り表示、再生中の設定変更による表示残り、視覚レイヤー変更時の即時プレビュー。再発防止テストあり。
- UX レビューで再現した 3 件を修正。スマホの表示順と Tab 順を揃え、ダイアログを閉じたときに起点へフォーカスを戻し、スライダー操作後に数値欄へ確定値を反映する。本番 E2E は Chromium・Firefox・WebKit で 58 件成功。クリップボード権限テスト 2 件はブラウザーの対象外で、音声を有効化する 2 テストは各ブラウザーで実行対象から除いた。
- ライブプレビューから音の有効化・ミュートを操作できる。選択した音レイヤーはインスペクターで単体試聴できる。無音の Web Audio 代替を使い、明示再生まで音を開始しないこと、タイムラインの開始時刻を変えずに試聴できること、ミュートや停止で試聴が止まることを 3 ブラウザーで確認した。
- `origin` は設定済み。GitHub Actions の `Studio quality` は [翻訳移行後の `main`](https://github.com/jj13jp/Dopamine-Studio/actions/runs/52995859763) で成功。CI の Node.js 20 非推奨警告に対応し、チェックアウト、mise セットアップ、失敗時の成果物アップロードを Node.js 24 対応版に更新した。公開デモとパッケージ配布は保留。許可なく push・公開・履歴変更しない。将来案は [開発ガイド](../README.md) を参照。

[契約](../architecture/schema.md)・[MVP](../specs/studio.md)・[ADR](../adr/0001-studio.md)・[検証](../development/setup.md)
