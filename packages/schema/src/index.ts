import { z } from "zod"
const num = (min: number, max: number) => z.number().min(min).max(max)
const id = z.string().regex(/^[a-zA-Z0-9_-]{1,80}$/)
const name = z.string().min(1).max(80).regex(/\S/)
const color = z.string().regex(/^#[0-9a-fA-F]{6}$/)
const common = {
  id,
  name,
  enabled: z.boolean(),
  startMs: num(0, 10000).int(),
  durationMs: num(50, 5000).int(),
}
function layer<T extends string, C extends z.ZodRawShape>(type: T, config: C) {
  return z.strictObject({ ...common, type: z.literal(type), config: z.strictObject(config) })
}
const hz = num(80, 2000)
const value = num(-1000000, 1000000).int()
export const layerSchema = z
  .discriminatedUnion("type", [
    layer("motion", {
      property: z.enum(["scale", "x", "y", "rotate", "opacity"]),
      keyframes: z.array(num(-720, 720)).min(2).max(12),
      easing: z.enum(["linear", "ease-in", "ease-out", "ease-in-out"]),
    }),
    layer("particles", {
      count: num(1, 160).int(),
      speed: num(0, 900),
      spreadDeg: num(0, 360),
      directionDeg: num(-360, 360),
      gravity: num(-1000, 2000),
      size: num(1, 24),
      color,
      seed: num(0, 2147483647).int(),
      shape: z.enum(["circle", "square", "star"]),
    }),
    layer("glow", { color, blur: num(0, 100), opacity: num(0, 1) }),
    layer("sound", {
      frequency: hz,
      endFrequency: hz,
      volume: num(0, 0.4),
      wave: z.enum(["sine", "triangle", "square"]),
    }),
    layer("counter", { from: value, to: value }),
  ])
  .refine((l) => {
    if (l.type !== "motion") return true
    const { property, keyframes } = l.config
    return (
      (property !== "scale" && property !== "opacity") ||
      keyframes.every((n) => n >= 0 && n <= (property === "scale" ? 4 : 1))
    )
  }, "Keyframe outside property range")
export const projectSchema = z
  .strictObject({
    schemaVersion: z.literal(1),
    id,
    name,
    trigger: z.enum(["click", "success", "error"]),
    effects: z.array(layerSchema).max(24),
  })
  .refine(
    (p) => new Set(p.effects.map((l) => l.id)).size === p.effects.length,
    "Duplicate layer ID",
  )
export const jsonSchema = z.toJSONSchema(projectSchema)
export type Project = z.infer<typeof projectSchema>
export type Layer = z.infer<typeof layerSchema>
export function createLayer(type: Layer["type"]): Layer {
  const base = {
    id: crypto.randomUUID(),
    name: type[0].toUpperCase() + type.slice(1),
    enabled: true,
    startMs: 0,
    durationMs: 600,
  }
  switch (type) {
    case "motion":
      return {
        ...base,
        type,
        config: { property: "scale", keyframes: [1, 0.85, 1.16, 1], easing: "ease-out" },
      }
    case "particles":
      return {
        ...base,
        type,
        durationMs: 950,
        config: {
          count: 44,
          speed: 250,
          directionDeg: -90,
          spreadDeg: 360,
          gravity: 230,
          size: 6,
          color: "#ac88ff",
          seed: 42,
          shape: "circle",
        },
      }
    case "glow":
      return { ...base, type, config: { color: "#9a6aff", blur: 40, opacity: 0.9 } }
    case "sound":
      return {
        ...base,
        type,
        durationMs: 220,
        config: { frequency: 480, endFrequency: 880, volume: 0.15, wave: "sine" },
      }
    case "counter":
      return { ...base, type, config: { from: 0, to: 100 } }
  }
}
export function duration(project: Project) {
  return Math.max(
    0,
    ...project.effects.filter((x) => x.enabled).map((x) => x.startMs + x.durationMs),
  )
}
