import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { IDBKeyRange, indexedDB } from 'fake-indexeddb'
import type { Project } from '@dopamine-studio/schema'
import { StudioDatabase } from '@/project/database'
import { createStudioStore } from '@/project/store'

const project: Project = {
  schemaVersion: 1,
  id: 'project-one',
  name: 'First project',
  trigger: 'click',
  effects: [],
}

let database: StudioDatabase

beforeEach(() => {
  database = new StudioDatabase(crypto.randomUUID(), { indexedDB, IDBKeyRange })
})

afterEach(async () => {
  await database.delete()
})

describe('editor history', () => {
  it('commits one history entry per gesture and drops redo on a new edit', async () => {
    const store = createStudioStore(database)
    await store.getState().init()
    store.getState().open(project)
    store.getState().begin()
    store.getState().edit({ ...project, name: 'Gesture 1' })
    store.getState().edit({ ...project, name: 'Gesture 2' })
    expect(store.getState().project?.name).toBe('Gesture 2')
    expect(store.getState().canUndo).toBe(false)
    store.getState().commit()
    store.getState().undo()
    expect(store.getState().project).toEqual(project)
    expect(store.getState().canUndo).toBe(false)
    expect(store.getState().canRedo).toBe(true)

    store.getState().begin()
    store.getState().edit({ ...project, name: 'Temporary edit' })
    store.getState().edit({ ...project })
    store.getState().commit()
    expect(store.getState().canUndo).toBe(false)
    expect(store.getState().canRedo).toBe(true)
    store.getState().redo()
    expect(store.getState().project?.name).toBe('Gesture 2')

    store.getState().undo()
    store.getState().edit({ ...project, name: 'New branch' })
    expect(store.getState().canRedo).toBe(false)
    await store.getState().flush()
  })

  it('bounds undo history and resets it when opening another project', async () => {
    const store = createStudioStore(database)
    await store.getState().init()
    store.getState().open(project)
    for (let n = 1; n <= 65; n++) {
      store.getState().edit({ ...project, name: `Edit ${n}` })
    }
    for (let n = 0; n < 65; n++) {
      store.getState().undo()
    }
    expect(store.getState().project?.name).toBe('Edit 5')
    store.getState().open({ ...project, id: 'project-two' })
    expect(store.getState().canUndo).toBe(false)
    expect(store.getState().canRedo).toBe(false)
    await store.getState().flush()
  })
})

describe('local persistence', () => {
  it('restores the latest active project, preferences and favorites from IndexedDB', async () => {
    const store = createStudioStore(database)
    await store.getState().init()
    expect(store.getState().sound).toBe(false)
    store.getState().open(project)
    store.getState().edit({ ...project, name: 'Edited project' })
    store.getState().open({ ...project, id: 'project-two', name: 'Second project' })
    store.getState().toggleFavorite('preset-one')
    store.getState().toggleFavorite('preset-two')
    store.getState().toggleFavorite('preset-two')
    store.getState().toggleSound()
    store.getState().toggleMotion()
    await store.getState().flush()

    const restored = createStudioStore(database)
    await restored.getState().init()
    expect(restored.getState().project?.id).toBe('project-two')
    expect(restored.getState().favorites).toEqual(['preset-one'])
    expect(restored.getState().sound).toBe(true)
    expect(restored.getState().reducedMotion).toBe(true)
    expect(restored.getState().status).toBe('Saved locally')
    expect((await database.projects.get(project.id))?.project.name).toBe('Edited project')
  })

  it('deletes an active project after queued saves finish', async () => {
    const store = createStudioStore(database)
    await store.getState().init()
    store.getState().open(project)
    store.getState().edit({ ...project, name: 'Before removal' })
    const removal = store.getState().remove(project.id)
    store.getState().edit({ ...project, name: 'Edit queued during removal' })
    store.getState().undo()
    await removal
    await store.getState().flush()
    expect(store.getState().project).toBeNull()
    expect(await database.projects.get(project.id)).toBeUndefined()

    const restored = createStudioStore(database)
    await restored.getState().init()
    expect(restored.getState().project).toBeNull()
  })

  it('applies a preference change made during hydration to the restored value', async () => {
    await database.savePreference('sound', true)
    const store = createStudioStore(database)
    const initialized = store.getState().init()
    store.getState().toggleSound()
    await initialized
    await store.getState().flush()
    expect(store.getState().sound).toBe(false)
    expect((await database.restore()).sound).toBe(false)
  })

  it('surfaces autosave failure while retaining the current edit', async () => {
    const store = createStudioStore(database)
    await store.getState().init()
    database.close()
    store.getState().open(project)
    await store.getState().flush()
    expect(store.getState().status).toBe('Could not save locally')
    expect(store.getState().project).toEqual(project)
  })
})

it('only shows a favorite change once its IndexedDB transaction commits', async () => {
  const store = createStudioStore(database)
  await store.getState().init()
  store.getState().toggleFavorite('success')
  expect(store.getState().favorites).toEqual([])
  await store.getState().flush()
  expect(store.getState().favorites).toEqual(['success'])
})
