# Studio の状態と保存

## 編集とプレビュー

Zustand 5 の vanilla store が現在の Project と履歴を管理する。React は `useStudio` のセレクターを使い、各コンポーネントが必要な値を購読する。Project はスキーマが定める JSON の形で不変更新する。Studio の選択状態は編集画面が保持する。Runtime は Project と再生設定を引数として受け取り、フレームごとの情報は Runtime 内に保持する。設計判断は [ADR 0001](../adr/0001-studio.md) に記録した。

通常の編集は 1 操作につき 1 回記録する。連続操作は `begin` と `commit` の間、プレビューを更新し、終点が始点から変わったときだけ履歴を追加する。Undo 後に新しい変更を確定したら Redo 履歴を破棄する。履歴は Project ごとに最大 60 操作で、別の Project を開くと初期化する。再読み込み後は最後に開いた Project の保存済みスナップショットを復元する。

## IndexedDB

Dexie 4 の IndexedDB バージョン 1 は Project、ギャラリーのお気に入り、ユーザー設定を別テーブルに保存する。カスタムエフェクトの各レイヤーは、所属する Project の一部として保存される。初期設定はミュートで、Reduced Motion は Studio の設定と OS の設定をプレビュー側で組み合わせる。

操作の確定、Undo、Redo、Project の切り替え時に自動保存をキューへ追加する。1 ウィンドウ内では直前の書き込みから順に実行する。Project と最後に開いた ID は同一の IndexedDB トランザクションで変更し、削除時にも同じトランザクションで参照を更新する。ブラウザ側の保存失敗時は編集中のデータをメモリに保持し、ステータスに表示する。複数のウィンドウで同じ Project を編集した場合は最後に保存された内容が残る。

JSON の取り込みは 1 MB までとし、スキーマバージョンと全フィールドを検証する。取り込んだ Project には新しいローカル ID を付ける。DB のバージョンと Project のスキーマバージョンは独立している。初期リリースは Project v1 を扱い、将来の対応バージョンの追加時は互換性を検証する変換を個別に実装する。ブラウザのサイトデータを消去すると保存済みの内容も削除される。必要なバックアップには JSON 書き出しを使う。

## 参照

- [Zustand の useStore](https://zustand.docs.pmnd.rs/reference/hooks/use-store.html)
- [Dexie の TypeScript サポート](https://dexie.org/docs/Typescript)
- [Dexie のトランザクション](<https://dexie.org/docs/Dexie/Dexie.transaction()>)

お気に入りは保存完了後に表示を切り替える。連続操作は保存キュー内で最新状態から計算する。
