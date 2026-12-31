import { create } from "zustand"
import { i18n } from "@/i18n"
import { normalizeLanguage, readAppearance, saveAppearance, type Theme } from "@/appearanceStorage"

const useThemeStore = create<{ theme: Theme }>(() => ({ theme: readAppearance().theme }))
export const useTheme = () => useThemeStore((state) => state.theme)

export function updateTheme(theme: Theme) {
  useThemeStore.setState({ theme })
  saveAppearance({ theme })
}

export function syncAppearanceToDocument() {
  function applyLanguage() {
    document.documentElement.lang = normalizeLanguage(i18n.resolvedLanguage)
    document.title = i18n.t("shell.documentTitle")
  }
  function applyTheme({ theme }: { theme: Theme }) {
    document.documentElement.dataset.theme = theme
    const themeColor = document.querySelector('meta[name="theme-color"]')
    themeColor?.setAttribute("content", theme === "light" ? "#f7f6fa" : "#0c0c10")
  }
  applyLanguage()
  applyTheme(useThemeStore.getState())
  i18n.on("languageChanged", applyLanguage)
  const unsubscribeTheme = useThemeStore.subscribe(applyTheme)
  return () => {
    i18n.off("languageChanged", applyLanguage)
    unsubscribeTheme()
  }
}
