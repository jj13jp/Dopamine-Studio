import { test, expect } from "vitest"
import { createLayer, projectSchema, duration } from "@dopamine-studio/schema"
const project = { id: "demo", schemaVersion: 1, name: "Demo", trigger: "click", effects: [] }
test("rejects incompatible, malformed or over-budget data", () => {
  const layer = createLayer("particles")
  for (const patch of [
    { schemaVersion: 2 },
    { script: "code" },
    { effects: [layer, layer] },
    { effects: Array.from({ length: 25 }, () => createLayer("motion")) },
    ...[NaN, Infinity, -1, 161, 1.5].map((count) => ({
      effects: [{ ...layer, config: { ...layer.config, count } }],
    })),
  ])
    expect(projectSchema.safeParse({ ...project, ...patch }).success).toBe(false)
})
test("round trips defaults and times enabled tracks only", () => {
  const effects = (["motion", "particles", "counter", "glow", "sound"] as const).map((type) => ({
    ...createLayer(type),
    startMs: 100,
    durationMs: 500,
  }))
  effects.push({ ...createLayer("sound"), durationMs: 2000, enabled: false })
  const data = { ...project, effects }
  const parsed = projectSchema.parse(JSON.parse(JSON.stringify(data)))
  expect(parsed).toEqual(data)
  expect(duration(parsed)).toBe(600)
})
test("checks property-specific ranges", () => {
  for (const property of ["opacity", "scale"])
    expect(
      projectSchema.safeParse({
        ...project,
        effects: [
          { ...createLayer("motion"), config: { property, easing: "linear", keyframes: [0, 5] } },
        ],
      }).success,
    ).toBe(false)
})
