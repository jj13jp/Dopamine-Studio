import { createInstance } from "i18next"
import { en } from "@/i18n/locales/en"
import { ja } from "@/i18n/locales/ja"

export { en, ja }
export type Language = "en" | "ja"

const i18n = createInstance()
void i18n.init({
  resources: { en: { translation: en }, ja: { translation: ja } },
  lng: "en",
  fallbackLng: "en",
  supportedLngs: ["en", "ja"],
  initAsync: false,
  interpolation: { escapeValue: false },
})

// The persisted preference is the only source of the current language. Fixed translators
// make rendering and explicit-language operations independent of mutable i18next state.
const translators = { en: i18n.getFixedT("en"), ja: i18n.getFixedT("ja") }
export type Translator = (typeof translators)[Language]
export const getTranslator = (language: Language): Translator => translators[language]

export function hasKey<T extends object>(object: T, key: PropertyKey): key is keyof T {
  return Object.hasOwn(object, key)
}
