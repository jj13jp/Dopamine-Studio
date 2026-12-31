# 再現と検証

初期調査時の mise は 2026.12.21。`mise latest node` は 26.15.1、`mise latest pnpm` は 12.31.0。mise.toml と packageManager を固定し、pnpm-lock.yaml を使用する。[TypeScript の互換性判断](../adr/0001-studio.md)。依存検査は `pnpm peers check`。

[セットアップと基本コマンド](../../README.md)。mise 未有効時は各コマンドの前に `mise exec --` を置く。開発時の Vite と Vitest は公開 exports の source 条件を使う。配布用は tsdown で ESM と宣言ファイルを出力する。

- `pnpm test store.test` のように差分を絞る。コンポーネントテストは jsdom と Testing Library、保存テストは fake-indexeddb を使う。
- `pnpm exec playwright install chromium firefox webkit` の後、`pnpm e2e --browser=all` で互換性を確認。通常は開発サーバーを起動する。環境変数 TEST_BUILD=1 または CI=true ならビルド済み dist を 5193 番で確認する。クリップボード権限のテストは Chromium 専用。
- `pnpm --filter studio storybook` でプレビュー対象と Inspector を単独で検証。Storybook の環境変数設定は POSIX シェル用。Windows では PowerShell で `$env:STORYBOOK_DISABLE_TELEMETRY='1'` を指定し `pnpm --filter studio exec storybook dev --port 6006` も利用できる。
- 静的配信の候補は Cloudflare Pages。ビルドは `pnpm build`、公開対象は `apps/studio/dist`。ハッシュルーティングを使用。GitHub に公開した場合だけ VITE_REPOSITORY_URL にリポジトリの HTTPS URL を渡す。機密情報は指定しない。
- GitHub Actions は [.github/workflows/quality.yml](../../.github/workflows/quality.yml) を参照。失敗時には Playwright の trace.zip を取得し `pnpm exec playwright show-trace <path>` で調査する。

## Biome の受け入れ条件

- 設定はルートの [biome.json](../../biome.json) に集約する。整形は `pnpm format`、書き込みを伴わない検査は `pnpm check` と `pnpm lint`。CI でも同じコマンドを使う。
- JS / TS の文字列と JSX 属性はダブルクォート。セミコロンは自動挿入で構文が変わる場合だけ残す。書き出す React コードにもこの方針を適用する。
- アプリの内部参照には `@/` を使う。相対パス、旧 `~/`、ワークスペースの非公開パスは Lint で検出する。
- CSS は整形のみ。既存のダイアログのフォーカス制御、ARIA 属性、ラベルに関する Lint の例外は `biome.json` の対象ファイルに限定している。

## 多言語化

Studio の表示文言は react-i18next / i18next の同梱リソースで管理する。英語は `apps/studio/src/i18n/locales/en.ts`、日本語は `apps/studio/src/i18n/locales/ja.ts`。キーは画面や用途ごとの意味名とし、追加・変更時は両方を更新する。英語リソースから翻訳キーの型を推論するため、翻訳キーの誤記や日本語側の不足は型検査で検出し、テストでもキーと補間変数の一致を確認する。

- React の表示では `react-i18next` の `const { t } = useTranslation()` を使う。動的な文言は `t("layers.moveLayer", { name })` のように補間し、JSX を含む翻訳には標準の `Trans` を使う。
- `@/i18n` で共有インスタンスを `initReactI18next` に登録する。表示言語の変更は `i18n.changeLanguage(language)`、現在の言語は `i18n.resolvedLanguage`。現在の言語は i18next が管理し、Zustand はテーマのみを管理する。UI 外の明示言語による検索・取り込みは `i18n.getFixedT(language)` を使う。
- リソースは静的にバンドルし、外部サービス・翻訳バックエンド・自動言語検出は使用しない。初期言語は en。言語イベントとテーマ更新は共通の appearanceStorage を通して、既存の localStorage キー・形式に保存する。Storybook も同じ i18next 初期化を読み込む。
- プロジェクト名、レイヤーの保存値、エクスポート用の言語指定は UI 言語と独立させる。表示文言とドメインデータを混同しない。
- 公式 API: [react-i18next](https://react.i18next.com/latest/usetranslation-hook)・[i18next](https://www.i18next.com/overview/api)・[TypeScript](https://www.i18next.com/overview/typescript)。
