export type Language = "en" | "ja"
export type Theme = "dark" | "light"
type Appearance = { language: Language; theme: Theme }

const storageKey = "dopamine-studio:appearance"

export function normalizeLanguage(language: unknown): Language {
  return language === "ja" ? "ja" : "en"
}

export function readAppearance(): Appearance {
  try {
    const saved = JSON.parse(window.localStorage.getItem(storageKey) ?? "{}")
    return {
      language: normalizeLanguage(saved?.language),
      theme: saved?.theme === "light" ? "light" : "dark",
    }
  } catch {
    return { language: "en", theme: "dark" }
  }
}

export function saveAppearance(patch: Partial<Appearance>) {
  try {
    window.localStorage.setItem(storageKey, JSON.stringify({ ...readAppearance(), ...patch }))
  } catch {
    // Appearance still applies to the current session when storage is unavailable.
  }
}
