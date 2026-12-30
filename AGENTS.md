# Dopamine Studio

React / Vite / TypeScript strict のローカル専用インタラクション制作ツール。[docs](docs/README.md) と[現在地](docs/planning/current-state.md)を先に読む。Astra は設計・統合・レビュー・コミットを担当し、Sol には独立した範囲を委譲。利用上限を考慮し、Serena で対象シンボルを絞り、重複調査を避ける。Context7、Playwright、Git CLI、関連スキルを利用可能な範囲で使う。

mise install → pnpm install --frozen-lockfile → pnpm dev。仕様と受け入れ条件 → 失敗確認 → 最小実装 → 整理 → レビュー。pnpm check / lint / typecheck / test / build / e2e を確認し、docs を更新して論理単位でコミットする。コミットメッセージは Conventional Commits の `type(scope): 日本語の要約` 形式で変更の目的を明記する。リポジトリ全体に関わる場合は scope を省略できる。例は `fix(editor): 再生停止時にカーソルを先頭に戻す`。未検証の成功報告、無断公開・push、グローバル変更、ユーザー差分の破棄は禁止。

整形と静的解析には Biome を使う。JS / TS / JSX はダブルクォート、セミコロンは構文上必要な場合のみ。アプリ内 import は `@/`、別パッケージは `@dopamine-studio/*` の公開口のみ。[依存方向](docs/adr/0001-studio.md)を守り Runtime は React 非依存。Zustand は不変更新・操作単位の履歴と選択購読、フレーム情報は禁止。外部入力は Zod 検証。音は明示的な許可後のみ。外部送信禁止。
