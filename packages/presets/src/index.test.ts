import { test, expect } from 'vitest'
import { presets } from '@dopamine-studio/presets'
import { projectSchema } from '@dopamine-studio/schema'
test('ten different playable projects survive a JSON roundtrip', () => {
  expect(new Set(presets.map((p) => p.project.id)).size).toBe(10)
  for (const { project } of presets) {
    expect(projectSchema.parse(JSON.parse(JSON.stringify(project)))).toEqual(project)
    expect(project.effects.some((l) => l.enabled)).toBe(true)
  }
})
