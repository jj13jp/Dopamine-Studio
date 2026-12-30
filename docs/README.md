# 開発ガイド

[現在地](planning/current-state.md) · [設計判断](adr/0001-studio.md) · [データ契約](architecture/schema.md) · [画面と受け入れ条件](specs/studio.md)

実装の順序は環境固定 → スキーマと再生 → プリセット体験 → 編集 → 保存と出力 → 品質検証。将来の候補は CLI、MCP Server、レジストリ、Vue/Svelte、ブラウザ拡張、コミュニティ、クラウド同期、高度なタイムラインと音源取り込み。MVPでは認証、課金、サーバー、追跡、LLM 通信を設けない。

## 実装と検証

- [比較調査](product/research.md)・[再現手順](development/setup.md)
- [再生・測定](architecture/runtime.md)・[編集履歴と保存](architecture/state.md)・[書き出し](specs/export.md)
- [面接向けの実装解説](interview/guide.md)・[利用例](../README.md)
