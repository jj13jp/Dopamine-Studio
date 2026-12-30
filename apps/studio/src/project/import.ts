import { presets } from '@dopamine-studio/presets'
import { projectSchema, type Project } from '@dopamine-studio/schema'

export const maxImportBytes = 1_000_000

export async function importProject(file: Blob): Promise<Project> {
  if (file.size > maxImportBytes) throw new Error('Choose a JSON file of 1 MB or less.')

  const text = await file.text()
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    throw new Error("The file doesn't contain valid JSON.")
  }

  if (
    typeof data === 'object' &&
    data !== null &&
    'schemaVersion' in data &&
    data.schemaVersion !== 1
  ) {
    throw new Error('This project schema version is unsupported.')
  }

  const parsed = projectSchema.safeParse(data)
  if (!parsed.success) {
    const issue = parsed.error.issues[0]
    const location = issue?.path.join('.')
    throw new Error(
      location ? `The project is invalid at ${location}.` : 'The project format is invalid.',
    )
  }
  const prefix = parsed.data.id.split('_')[0]
  const isPreset = presets.some(({ project }) => project.id === prefix)
  const localId = crypto.randomUUID()
  return { ...parsed.data, id: isPreset ? `${prefix}_${localId}` : localId }
}
