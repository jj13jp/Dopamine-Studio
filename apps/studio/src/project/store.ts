import { useStore } from "zustand"
import { createStore } from "zustand/vanilla"
import { projectSchema, type Project } from "@dopamine-studio/schema"
import { studioDatabase, type StudioDatabase } from "@/project/database"

const historyLimit = 60

interface StudioState {
  project: Project | null
  edit(project: Project): void
  begin(): void
  commit(): void
  undo(): void
  redo(): void
  canUndo: boolean
  canRedo: boolean
  open(project: Project): void
  remove(id: string): Promise<void>
  flush(): Promise<void>
  favorites: string[]
  toggleFavorite(id: string): void
  sound: boolean
  toggleSound(): void
  reducedMotion: boolean
  toggleMotion(): void
  status: string
  ready: boolean
  init(): Promise<void>
}

function sameProject(a: Project, b: Project) {
  return a === b || JSON.stringify(a) === JSON.stringify(b)
}

export function createStudioStore(database: StudioDatabase) {
  return createStore<StudioState>()((set, get) => {
    const past: Project[] = []
    const future: Project[] = []
    const deleting = new Set<string>()
    let gestureStart: Project | null = null
    let writes = Promise.resolve()
    let restoring: Promise<void> | undefined
    let saveRevision = 0

    function queue(write: () => Promise<void>) {
      const pending = writes.then(write)
      writes = pending.catch(() => {})
      return pending
    }

    function persist(project: Project) {
      const revision = ++saveRevision
      set({ status: "Saving…" })
      void queue(() => database.saveProject(project)).then(
        () => {
          if (revision === saveRevision) set({ status: "Saved locally" })
        },
        () => {
          if (revision === saveRevision) set({ status: "Could not save locally" })
        },
      )
    }

    function record(project: Project) {
      if (past.length >= historyLimit) past.shift()
      past.push(project)
      future.length = 0
    }

    function setProject(project: Project) {
      set({ project, canUndo: past.length > 0, canRedo: future.length > 0 })
    }

    function clearHistory() {
      past.length = 0
      future.length = 0
      gestureStart = null
    }

    function togglePreference(preference: "sound" | "reducedMotion") {
      if (!get().ready) {
        void get()
          .init()
          .then(() => togglePreference(preference))
        return
      }
      const value = !get()[preference]
      set({ [preference]: value })
      void queue(() => database.savePreference(preference, value)).catch(() => {
        set({ status: "Could not save preferences" })
      })
    }

    return {
      project: null,
      canUndo: false,
      canRedo: false,
      favorites: [],
      sound: false,
      reducedMotion: false,
      status: "Loading local data…",
      ready: false,
      init() {
        restoring ??= database.restore().then(
          (restored) =>
            set({
              ...restored,
              ready: true,
              status: restored.project ? "Saved locally" : "Local storage",
            }),
          () => set({ ready: true, status: "Could not load local data" }),
        )
        return restoring
      },
      open(project) {
        if (deleting.has(project.id)) return
        const parsed = projectSchema.safeParse(project)
        if (!parsed.success) {
          set({ status: "Invalid project" })
          return
        }
        get().commit()
        const current = get().project
        if (!current || !sameProject(current, parsed.data)) {
          clearHistory()
          setProject(parsed.data)
        }
        persist(parsed.data)
      },
      edit(project) {
        const current = get().project
        if (
          !current ||
          current.id !== project.id ||
          deleting.has(project.id) ||
          sameProject(current, project)
        )
          return
        if (!projectSchema.safeParse(project).success) return

        if (gestureStart) {
          set({ project })
        } else {
          record(current)
          setProject(project)
          persist(project)
        }
      },
      begin() {
        gestureStart ??= get().project
      },
      commit() {
        const current = get().project
        const previous = gestureStart
        gestureStart = null
        if (!current || !previous || deleting.has(current.id) || sameProject(current, previous))
          return
        record(previous)
        setProject(current)
        persist(current)
      },
      undo() {
        get().commit()
        const current = get().project
        if (!current || deleting.has(current.id)) return
        const previous = past.pop()
        if (!previous) return
        future.push(current)
        setProject(previous)
        persist(previous)
      },
      redo() {
        get().commit()
        const current = get().project
        if (!current || deleting.has(current.id)) return
        const next = future.pop()
        if (!next) return
        past.push(current)
        setProject(next)
        persist(next)
      },
      async remove(id) {
        if (deleting.has(id)) return
        get().commit()
        deleting.add(id)
        try {
          await queue(() => database.removeProject(id))
          if (get().project?.id === id) {
            clearHistory()
            set({ project: null, canUndo: false, canRedo: false, status: "Local storage" })
          }
        } finally {
          deleting.delete(id)
        }
      },
      flush() {
        return writes
      },
      toggleFavorite(id) {
        void queue(async () => {
          const { favorites } = get()
          const saved = !favorites.includes(id)
          await database.saveFavorite(id, saved)
          set({ favorites: saved ? [...favorites, id] : favorites.filter((entry) => entry !== id) })
        }).catch(() => {
          set({ status: "Could not save favorites" })
        })
      },
      toggleSound: () => togglePreference("sound"),
      toggleMotion: () => togglePreference("reducedMotion"),
    }
  })
}

const store = createStudioStore(studioDatabase)

export function useStudio<T>(selector: (state: StudioState) => T): T {
  return useStore(store, selector)
}
