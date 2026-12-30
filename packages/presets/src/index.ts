import { createLayer, projectSchema, type Layer, type Project } from "@dopamine-studio/schema"
type Config<T> = Extract<Layer, { type: T }>["config"]
function track<T extends Layer["type"]>(
  type: T,
  config: Partial<Config<T>>,
  durationMs: number,
  startMs = 0,
) {
  const base = createLayer(type)
  return { ...base, config: { ...base.config, ...config }, durationMs, startMs }
}
const pop = () => track("motion", { keyframes: [1, 0.78, 1.19, 0.97, 1] }, 460)
const glow = (color: string) => track("glow", { color }, 750)
const sound = (frequency: number, endFrequency: number) =>
  track("sound", { frequency, endFrequency }, 220)
const burst = (color: string, shape: Config<"particles">["shape"] = "circle") =>
  track("particles", { color, shape }, 900, 110)
function preset(
  id: string,
  name: string,
  category: string,
  color: string,
  effects: ReturnType<typeof track>[],
  trigger: Project["trigger"] = "click",
) {
  const project = projectSchema.parse({
    schemaVersion: 1,
    id,
    name,
    trigger,
    effects: effects.map((x, i) => ({ ...x, id: x.type + "-" + i })),
  })
  return { project, category, color, tags: [...new Set(project.effects.map((l) => l.type))] }
}
export const presets = [
  preset("like", "Like Pop", "Social", "#ff527f", [pop(), burst("#ff527f"), sound(550, 1050)]),
  preset(
    "success",
    "Success Burst",
    "Feedback",
    "#48e4aa",
    [pop(), glow("#23d698"), burst("#49edbb", "square"), sound(440, 880)],
    "success",
  ),
  preset(
    "reward",
    "Reward XP",
    "Rewards",
    "#ffb938",
    [track("counter", { to: 250 }, 820), burst("#ffc342", "star"), pop(), sound(520, 1560)],
    "success",
  ),
  preset("spring", "Spring Button", "Buttons", "#ab8bff", [
    track("motion", { keyframes: [1, 0.81, 1.17, 0.93, 1.05, 0.99, 1] }, 580),
  ]),
  preset(
    "error",
    "Error Shake",
    "Feedback",
    "#ff6868",
    [
      track("motion", { property: "x", keyframes: [0, -11, 10, -7, 5, -2, 0] }, 350),
      glow("#e33344"),
      sound(240, 95),
    ],
    "error",
  ),
  preset(
    "confetti",
    "Confetti Drop",
    "Rewards",
    "#c693ff",
    ["#fd80cc", "#a888ff", "#50dbff"].map((color, i) =>
      track(
        "particles",
        {
          color,
          seed: i,
          shape: "square",
          speed: 440,
          directionDeg: -90,
          spreadDeg: 115,
          gravity: 880,
        },
        1300,
      ),
    ),
  ),
  preset("star", "Star Spin", "Social", "#ffcb60", [
    track("motion", { property: "rotate", keyframes: [0, -25, 365, 360] }, 700),
    burst("#ffb54a", "star"),
  ]),
  preset("pulse", "Neon Pulse", "Buttons", "#73adff", [
    glow("#458aff"),
    track("motion", { keyframes: [1, 1.06, 1] }, 800),
  ]),
  preset("level", "Level Up", "Rewards", "#ef92ff", [
    track("motion", { property: "y", keyframes: [0, -24, 0, -8, 0] }, 600),
    track("counter", { from: 8, to: 9 }, 350),
    sound(644, 1300),
  ]),
  preset("ping", "Soft Chime", "Feedback", "#6be4ee", [
    track("motion", { property: "rotate", keyframes: [0, -23, 21, -12, 9, 0] }, 520),
    sound(880, 640),
    track("sound", { frequency: 1100, endFrequency: 920, volume: 0.08 }, 370, 130),
  ]),
]
