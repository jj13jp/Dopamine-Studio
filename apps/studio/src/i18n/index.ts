import { createInstance } from "i18next"
import { initReactI18next } from "react-i18next"
import { normalizeLanguage, readAppearance, saveAppearance } from "@/appearanceStorage"
import { en } from "@/i18n/locales/en"
import { ja } from "@/i18n/locales/ja"

export { en, ja }

export const i18n = createInstance()
void i18n.use(initReactI18next).init({
  resources: { en: { translation: en }, ja: { translation: ja } },
  lng: readAppearance().language,
  fallbackLng: "en",
  supportedLngs: ["en", "ja"],
  initAsync: false,
  interpolation: { escapeValue: false },
})

i18n.on("languageChanged", (language) => saveAppearance({ language: normalizeLanguage(language) }))

export function hasKey<T extends object>(object: T, key: PropertyKey): key is keyof T {
  return Object.hasOwn(object, key)
}
