// @vitest-environment jsdom
import { act, cleanup, render, screen } from "@testing-library/react"
import { afterEach, expect, test } from "vitest"
import { presets } from "@dopamine-studio/presets"
import { en, ja, i18n } from "@/i18n"
import { syncAppearanceToDocument, updateTheme } from "@/preferences"
import { useTranslation } from "react-i18next"

function messages(resource: object, prefix = ""): Record<string, string> {
  return Object.fromEntries(
    Object.entries(resource).flatMap(([key, value]) => {
      const path = prefix ? prefix + "." + key : key
      return typeof value === "string" ? [[path, value]] : Object.entries(messages(value, path))
    }),
  )
}

function placeholders(value: string) {
  return value.match(/\{\{[^}]+\}\}|<\/?[A-Za-z]+\s*\/?>/g)?.sort() ?? []
}

afterEach(async () => {
  cleanup()
  await i18n.changeLanguage("en")
  updateTheme("dark")
})

test("English and Japanese have the same non-empty keys and interpolation variables", () => {
  const english = messages(en)
  const japanese = messages(ja)
  expect(Object.keys(japanese).sort()).toEqual(Object.keys(english).sort())
  for (const [key, value] of Object.entries(english)) {
    expect(japanese[key].trim(), key).not.toBe("")
    expect(placeholders(japanese[key]), key).toEqual(placeholders(value))
  }
  for (const { project, category, tags } of presets) {
    expect(english["gallery.presetNames." + project.id]).toBe(project.name)
    expect(japanese["gallery.presetNames." + project.id]).toBeTruthy()
    expect(japanese["gallery.categories." + category]).toBeTruthy()
    for (const tag of tags) expect(japanese["layers.types." + tag]).toBeTruthy()
  }
})

test("fixed translators interpolate without modifying content or each other's language", () => {
  const english = i18n.getFixedT("en")
  const japanese = i18n.getFixedT("ja")
  const name = "<effect> & {{name}}"
  expect(japanese("layers.moveLayer", { name })).toBe(name + "を移動")
  expect(english("gallery.editPreset", { name })).toBe("Edit " + name)
  expect(japanese("import.invalidAt", { location: "effects.0.config" })).toBe(
    "プロジェクト内の「effects.0.config」が無効です。",
  )
  expect(english("shell.projects")).toBe("Projects")
})

test("React labels and document language follow the persisted appearance preference", async () => {
  function Example() {
    const { t } = useTranslation()
    return <h2>{t("shell.projects")}</h2>
  }
  await i18n.changeLanguage("en")
  const unsubscribe = syncAppearanceToDocument()
  try {
    render(<Example />)
    expect(screen.getByRole("heading", { name: "Projects" })).toBeTruthy()
    await act(async () => {
      await i18n.changeLanguage("ja")
    })
    expect(screen.getByRole("heading", { name: "プロジェクト" })).toBeTruthy()
    expect(document.documentElement.lang).toBe("ja")
    expect(document.title).toBe(ja.shell.documentTitle)
    act(() => updateTheme("light"))
    expect(JSON.parse(localStorage.getItem("dopamine-studio:appearance") ?? "{}")).toMatchObject({
      language: "ja",
      theme: "light",
    })
    await act(async () => {
      await i18n.changeLanguage("en")
    })
    expect(screen.getByRole("heading", { name: "Projects" })).toBeTruthy()
    expect(document.documentElement.lang).toBe("en")
    expect(document.documentElement.dataset.theme).toBe("light")
    expect(JSON.parse(localStorage.getItem("dopamine-studio:appearance") ?? "{}")).toEqual({
      language: "en",
      theme: "light",
    })
  } finally {
    unsubscribe()
  }
})
