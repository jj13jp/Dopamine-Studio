# Dopamine Studio

React / Vite / TypeScript strict のローカル専用インタラクション制作ツール。[docs](docs/README.md) と[現在地](docs/planning/current-state.md)を先に読む。Astra は設計・統合・レビュー・コミットを担当し、Sol には独立した範囲を委譲。利用上限を考慮し、Serena で対象シンボルを絞り、重複調査を避ける。Context7、Playwright、Git CLI、関連スキルを利用可能な範囲で使う。

mise install → pnpm install --frozen-lockfile → pnpm dev。仕様と受け入れ条件 → 失敗確認 → 最小実装 → 整理 → レビュー。pnpm check / lint / typecheck / test / build / e2e を確認し、docs を更新して日本語のコミットメッセージ（変更の目的を明記） で論理単位に分割する。未検証の成功報告、無断公開・push、グローバル変更、ユーザー差分の破棄は禁止。

アプリ内 import は @/、別パッケージは @dopamine-studio/* の公開口のみ。[依存方向](docs/adr/0001-studio.md)を守り Runtime は React 非依存。Zustand は不変更新・操作単位の履歴と選択購読、フレーム情報は禁止。外部入力は Zod 検証。音は明示的な許可後のみ。外部送信禁止。
