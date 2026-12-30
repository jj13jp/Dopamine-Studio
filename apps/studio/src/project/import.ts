import { presets } from "@dopamine-studio/presets"
import { projectSchema, type Project } from "@dopamine-studio/schema"

import { type Language, localize } from "@/preferences"

export const maxImportBytes = 1_000_000

export async function importProject(file: Blob, language: Language = "en"): Promise<Project> {
  const t = (en: string, ja: string) => localize(language, en, ja)
  if (file.size > maxImportBytes)
    throw new Error(
      t("Choose a JSON file of 1 MB or less.", "1 MB 以下の JSON ファイルを選択してください。"),
    )

  const text = await file.text()
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    throw new Error(
      t("The file doesn't contain valid JSON.", "ファイルの内容が有効な JSON ではありません。"),
    )
  }

  if (
    typeof data === "object" &&
    data !== null &&
    "schemaVersion" in data &&
    data.schemaVersion !== 1
  ) {
    throw new Error(
      t(
        "This project schema version is unsupported.",
        "このプロジェクトのスキーマバージョンには対応していません。",
      ),
    )
  }

  const parsed = projectSchema.safeParse(data)
  if (!parsed.success) {
    const issue = parsed.error.issues[0]
    const location = issue?.path.join(".")
    throw new Error(
      location
        ? t(`The project is invalid at ${location}.`, `プロジェクト内の「${location}」が無効です。`)
        : t("The project format is invalid.", "プロジェクトの形式が無効です。"),
    )
  }
  const prefix = parsed.data.id.split("_")[0]
  const isPreset = presets.some(({ project }) => project.id === prefix)
  const localId = crypto.randomUUID()
  return { ...parsed.data, id: isPreset ? `${prefix}_${localId}` : localId }
}
