import { presets } from "@dopamine-studio/presets"
import { projectSchema, type Project } from "@dopamine-studio/schema"

import { i18n } from "@/i18n"
import type { Language } from "@/appearanceStorage"

export const maxImportBytes = 1_000_000

export async function importProject(file: Blob, language: Language = "en"): Promise<Project> {
  const t = i18n.getFixedT(language)
  if (file.size > maxImportBytes) throw new Error(t("import.sizeLimit"))

  const text = await file.text()
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    throw new Error(t("import.invalidJson"))
  }

  if (
    typeof data === "object" &&
    data !== null &&
    "schemaVersion" in data &&
    data.schemaVersion !== 1
  ) {
    throw new Error(t("import.unsupportedSchema"))
  }

  const parsed = projectSchema.safeParse(data)
  if (!parsed.success) {
    const issue = parsed.error.issues[0]
    const location = issue?.path.join(".")
    throw new Error(location ? t("import.invalidAt", { location }) : t("import.invalidProject"))
  }
  const prefix = parsed.data.id.split("_")[0]
  const isPreset = presets.some(({ project }) => project.id === prefix)
  const localId = crypto.randomUUID()
  return { ...parsed.data, id: isPreset ? `${prefix}_${localId}` : localId }
}
