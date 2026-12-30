import { type Language, localize } from "@/preferences"

const japaneseStatus: Record<string, string> = {
  "Saving…": "保存中…",
  "Saved locally": "このブラウザーに保存しました",
  "Could not save locally": "このブラウザーに保存できませんでした",
  "Could not save preferences": "設定を保存できませんでした",
  "Loading local data…": "ローカルデータを読み込み中…",
  "Local storage": "ローカルストレージ",
  "Could not load local data": "ローカルデータを読み込めませんでした",
  "Invalid project": "無効なプロジェクトです",
  "Could not save favorites": "お気に入りを保存できませんでした",
}

export function localizeProjectStatus(language: Language, status: string) {
  return localize(language, status, japaneseStatus[status] ?? status)
}
