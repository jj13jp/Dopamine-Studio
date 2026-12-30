# 0001 ローカルで完結するワークスペース

- Status — Accepted
- Context — 開発者が登録せずに操作感を試し、AI に既存コードへの組み込みを依頼できること。プレビューと実装のずれを避ける。
- Decision — pnpm workspace。Zod の v1 JSON を唯一の定義にし、schema ← runtime ← react、schema ← presets / exporter を Studio で統合する。Zustand は編集操作と履歴をまとめ、Dexie に保存。Markdown を決定論的に構築する。
- Alternatives — React 専用コンポーネント、サーバー保存、Context と reducer、LLM によるコード合成も検討。
- Rationale — 依存方向を exports で固定すると DOM 再生を他の UI でも利用できる。セレクターによる購読と React 外からの操作確定が可能。端末外への送信や推論料金が発生しない。
- Consequences — 配布前に依存順ビルドが必要。ブラウザデータ削除時に失われるので JSON 退避を提供。
- Trade-offs — 複数端末での同期は提供しない。生成形式ごとに互換性の検証が必要。

## ツール互換性

Accepted。初期インストールの TypeScript 7.1.2 は typescript-eslint 8.79.0 の peer 範囲 (>=4.8.4 <6.1.0) 外。lint の除外より TypeScript 6.0.3 への固定を選択。pnpm peers check で解消を確認。7 系の機能は対応後に再検討。
