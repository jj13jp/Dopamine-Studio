# Dopamine Studio

**Make interfaces feel alive.** 登録なしでマイクロインタラクションを試し、既存のアプリに組み込むためのローカルファーストな制作ツールです。例えば保存ボタンの成功演出を調整し、失敗時には鳴らさないという条件と一緒に AI エージェントへ渡せます。

![プリセットと操作可能なヒーロー](docs/images/gallery.png)

## ローカルデモ

mise が使える環境で、リポジトリ直下から実行します。

```sh
mise install
mise exec -- pnpm install --frozen-lockfile
mise exec -- pnpm dev
```

Vite が表示する URL を開きます。標準ポートなら [Studio](http://localhost:5173/) と [React を使わない保存ボタンの例](http://localhost:5173/examples/runtime/) を試せます。

1. **Presets** で 10 種類の演出を検索。カード中央を押して再生し、名前を選ぶと編集用のコピーが開きます。右上のスピーカーで音声を有効にできます。
2. **Studio** でレイヤーを追加し、Inspector で設定します。数値欄は Enter またはフォーカス移動で確定。タイムラインの帯を動かして開始位置、右端で長さを調整できます。10 ms 刻みでドラッグでき、数値欄では 1 ms 単位です。
3. **Play** で先頭から再生。音のあるプロジェクトはライブプレビュー内で音を有効化でき、音レイヤーを選ぶと Inspector でその音だけを試聴できます。タイムラインのシークは無音です。Cmd/Ctrl+Z で取り消し、Shift を加えてやり直し。入力欄やボタンにフォーカスがないときは Space で再生・停止します。
4. **Export** の AI Context で対象要素・発火条件・言語を指定し、Markdown を Codex などに渡します。JSON を保存すれば **Projects → Import JSON** で別のプロジェクトとして復元できます。

![レイヤー、プレビュー、Inspector、タイムライン](docs/images/editor.png)

ヘッダーの言語ボタンには現在の表示言語が `ja`（日本語）または `en`（英語）で表示され、押すと切り替わります。太陽／月のボタンでライト・ダークを切り替えられます。初期値は英語・ダークで、選択はブラウザに保存されます。

## アプリへの組み込み

ローカルの pnpm ワークスペース用です。公開 npm パッケージはありません。まず `pnpm build` を実行します。利用側を同じ workspace の apps 配下に置き、React 19 のアプリから `@dopamine-studio/react` と `@dopamine-studio/schema` を `workspace:*` で参照します。既存の別リポジトリに移す場合は packages の schema、runtime、react をセットで workspace に含めてください。

Export → React から取得したファイルを `src/useInteractionEffect.tsx` に保存した例です。利用側も `@/` を src に割り当てます。成功時の設定では以下のように呼び出します。

```tsx
import { useInteractionEffect } from "@/useInteractionEffect"

export function Save({ save }: { save: () => Promise<void> }) {
  const { ref, playOn } = useInteractionEffect()
  return (
    <button
      ref={ref}
      onClick={async () => {
        await save()
        playOn("success")
      }}
    >
      Save
    </button>
  )
}
```

音声は利用者の同意後にフックの引数で有効化します。Counter は対象内の `data-counter` 要素に数値を描画します。ブラウザ標準 API だけで呼び出す例は [main.ts](apps/studio/examples/runtime/main.ts) を参照してください。

## 設計と検証

React、Vite、TanStack Router、Tailwind CSS で画面を構築。Zustand が編集履歴を、Dexie がブラウザ内の保存を担当します。画面の翻訳は react-i18next と型付きの英日リソースで管理します。Zod で検証した一つの JSON を、プリセット・再生・出力で共有します。Runtime は Motion、Canvas 2D、Web Audio を使い、React から独立しています。

整形と静的解析には Biome を使います。`pnpm format` で整形し、以下のコマンドで検証します。

```sh
pnpm check
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm exec playwright install chromium
pnpm e2e
pnpm --filter studio build-storybook
```

仕様と受け入れ条件を先に定め、失敗を再現してから実装し、UI は実ブラウザで検証します。[設計資料と今後の構想](docs/README.md)・[技術解説](docs/interview/guide.md)・[検証手順](docs/development/setup.md)

## 制約

- 保存先は同一ブラウザの IndexedDB です。サイトデータを消す前に JSON を退避してください。複数タブの同時編集には競合解決がありません。
- 幅 820 px 以下では、プレビュー、タイムライン、レイヤー、インスペクターを縦に並べます。幅が広い画面ではパネルを横に並べ、幅を調整できます。
- v1 のみを受け付け、取り込みは 1 MB まで。CSS 出力は有効な視覚レイヤーがモーション 1 つの構成に対応し、音は含みません。シーク中は音が鳴りません。
- 公開デモ・配布・外部同期は未設定です。
