import Dexie, { type DexieOptions, type Table } from 'dexie'
import { projectSchema, type Project } from '@dopamine-studio/schema'

export interface ProjectRecord {
  id: string
  updatedAt: number
  project: Project
}

interface Settings {
  id: 'studio'
  projectId: string | null
  sound: boolean
  reducedMotion: boolean
}

export class StudioDatabase extends Dexie {
  declare projects: Table<ProjectRecord, string>
  declare favorites: Table<{ id: string }, string>
  declare settings: Table<Settings, Settings['id']>

  constructor(name = 'dopamine-studio', options?: DexieOptions) {
    super(name, options)
    this.version(1).stores({
      projects: 'id, updatedAt',
      favorites: 'id',
      settings: 'id',
    })
  }

  restore() {
    return this.transaction('r', this.projects, this.favorites, this.settings, async () => {
      const settings = await this.settings.get('studio')
      const favorites = await this.favorites.toArray()
      const record = settings?.projectId ? await this.projects.get(settings.projectId) : null
      return {
        project: record ? projectSchema.parse(record.project) : null,
        favorites: favorites.map(({ id }) => id),
        sound: settings?.sound ?? false,
        reducedMotion: settings?.reducedMotion ?? false,
      }
    })
  }

  listProjects() {
    return this.projects.orderBy('updatedAt').reverse().toArray()
  }

  saveProject(project: Project) {
    return this.transaction('rw', this.projects, this.settings, async () => {
      await this.projects.put({ id: project.id, updatedAt: Date.now(), project })
      await this.saveSettings({ projectId: project.id })
    })
  }

  removeProject(id: string) {
    return this.transaction('rw', this.projects, this.settings, async () => {
      await this.projects.delete(id)
      const settings = await this.settings.get('studio')
      if (settings?.projectId === id) await this.saveSettings({ projectId: null })
    })
  }

  savePreference(preference: 'sound' | 'reducedMotion', value: boolean) {
    return this.saveSettings({ [preference]: value })
  }

  async saveFavorite(id: string, saved: boolean) {
    if (saved) await this.favorites.put({ id })
    else await this.favorites.delete(id)
  }

  private saveSettings(changes: Partial<Omit<Settings, 'id'>>) {
    return this.transaction('rw', this.settings, async () => {
      const previous = await this.settings.get('studio')
      const settings: Settings = previous ?? {
        id: 'studio',
        projectId: null,
        sound: false,
        reducedMotion: false,
      }
      await this.settings.put({ ...settings, ...changes })
    })
  }
}

export const studioDatabase = new StudioDatabase()
