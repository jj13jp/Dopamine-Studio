import { create } from "zustand"

export type Language = "en" | "ja"
type Theme = "dark" | "light"
type Settings = { language: Language; theme: Theme }
const storageKey = "dopamine-studio:appearance"

function readSettings(): Settings {
  try {
    if (typeof window === "undefined") return { language: "en", theme: "dark" }
    const saved = JSON.parse(window.localStorage.getItem(storageKey) ?? "{}")
    return {
      language: saved?.language === "ja" ? "ja" : "en",
      theme: saved?.theme === "light" ? "light" : "dark",
    }
  } catch {
    return { language: "en", theme: "dark" }
  }
}

const usePreferences = create<Settings>(() => readSettings())

export const useLanguage = () => usePreferences((state) => state.language)
export const useTheme = () => usePreferences((state) => state.theme)

export function updatePreferences(patch: Partial<Settings>) {
  usePreferences.setState(patch)
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(usePreferences.getState()))
  } catch {
    // Settings still apply to the current session when storage is unavailable.
  }
}

export function syncPreferencesToDocument() {
  const apply = ({ language, theme }: Settings) => {
    document.documentElement.lang = language
    document.documentElement.dataset.theme = theme
    document.title = localize(
      language,
      "Dopamine Studio — Interaction playground",
      "Dopamine Studio — インタラクション制作ツール",
    )
    const themeColor = document.querySelector('meta[name="theme-color"]')
    themeColor?.setAttribute("content", theme === "light" ? "#f7f6fa" : "#0c0c10")
  }
  apply(usePreferences.getState())
  return usePreferences.subscribe(apply)
}

export function localize(language: Language, english: string, japanese: string) {
  return language === "ja" ? japanese : english
}
