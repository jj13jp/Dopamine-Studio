import { test, expect } from "vitest"
import { demoProject, presets } from "@dopamine-studio/presets"
import { projectSchema } from "@dopamine-studio/schema"
test("every preset has a distinct audible rhythm and immediate feedback", () => {
  const rhythms = new Set<string>()
  const projects = [demoProject, ...presets.map(({ project }) => project)]
  for (const project of projects) {
    const sounds = project.effects
      .filter((layer) => layer.type === "sound")
      .filter((layer) => layer.enabled && layer.config.volume > 0)
    expect(
      sounds.some((layer) => layer.startMs === 0),
      project.name,
    ).toBe(true)
    rhythms.add(JSON.stringify(sounds.map(({ startMs, durationMs }) => [startMs, durationMs])))
  }
  expect(rhythms.size).toBe(projects.length)
})

test("ten different playable projects survive a JSON roundtrip", () => {
  expect(new Set(presets.map((p) => p.project.id)).size).toBe(10)
  for (const { project } of presets) {
    expect(projectSchema.parse(JSON.parse(JSON.stringify(project)))).toEqual(project)
    expect(project.effects.some((l) => l.enabled)).toBe(true)
  }
})
