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
function tone(
  name: string,
  startMs: number,
  durationMs: number,
  pitch: number | [number, number],
  volume: number,
  wave: Config<"sound">["wave"] = "sine",
) {
  const [frequency, endFrequency] = typeof pitch === "number" ? [pitch, pitch] : pitch
  return { ...track("sound", { frequency, endFrequency, volume, wave }, durationMs, startMs), name }
}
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
  preset("like", "Like Pop", "Social", "#ff527f", [
    pop(),
    burst("#ff527f"),
    tone("Bubble", 0, 87, [330, 920], 0.14),
    tone("Kiss", 83, 65, [1240, 960], 0.045, "triangle"),
  ]),
  preset(
    "success",
    "Success Burst",
    "Feedback",
    "#48e4aa",
    [
      pop(),
      glow("#23d698"),
      burst("#49edbb", "square"),
      tone("Check", 0, 126, 523, 0.104, "triangle"),
      tone("Resolve", 107, 245, 784, 0.092),
      tone("Shine", 110, 155, 1568, 0.021),
    ],
    "success",
  ),
  preset(
    "reward",
    "Reward XP",
    "Rewards",
    "#ffb938",
    [
      track("counter", { to: 250 }, 820),
      burst("#ffc342", "star"),
      pop(),
      tone("Coin", 0, 84, 988, 0.076, "triangle"),
      tone("Double", 97, 76, 1245, 0.066, "triangle"),
      tone("Triple", 175, 72, 1480, 0.056, "triangle"),
      tone("Jackpot", 240, 230, 1976, 0.043),
      tone("Gold", 240, 305, 988, 0.065),
    ],
    "success",
  ),
  preset("spring", "Spring Button", "Buttons", "#ab8bff", [
    track("motion", { keyframes: [1, 0.81, 1.17, 0.93, 1.05, 0.99, 1] }, 580),
    tone("Press", 0, 63, [390, 145], 0.155, "triangle"),
    tone("Rebound", 92, 107, [250, 520], 0.092),
    tone("Settle", 272, 62, [360, 280], 0.046),
  ]),
  preset(
    "error",
    "Error Shake",
    "Feedback",
    "#ff6868",
    [
      track("motion", { property: "x", keyframes: [0, -11, 10, -7, 5, -2, 0] }, 350),
      glow("#e33344"),
      tone("Knock", 0, 89, [260, 180], 0.125, "triangle"),
      tone("Return", 109, 122, [197, 132], 0.105, "triangle"),
    ],
    "error",
  ),
  preset("confetti", "Confetti Drop", "Rewards", "#c693ff", [
    ...["#fd80cc", "#a888ff", "#50dbff"].map((color, i) =>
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
    tone("Cork", 0, 72, [640, 125], 0.14, "triangle"),
    tone("Snap", 23, 51, [1880, 760], 0.038, "triangle"),
    tone("Flutter", 93, 67, [1310, 1680], 0.04),
    tone("Flick", 191, 66, [1780, 1450], 0.029),
    tone("Drift", 334, 113, [1090, 940], 0.03),
  ]),
  preset("star", "Star Spin", "Social", "#ffcb60", [
    track("motion", { property: "rotate", keyframes: [0, -25, 365, 360] }, 700),
    burst("#ffb54a", "star"),
    tone("Spin", 0, 146, [620, 940], 0.065),
    tone("Glint", 128, 285, 1319, 0.063),
    tone("Twinkle", 355, 238, 1760, 0.042),
  ]),
  preset("pulse", "Neon Pulse", "Buttons", "#73adff", [
    glow("#458aff"),
    track("motion", { keyframes: [1, 1.06, 1] }, 800),
    tone("Bass", 0, 245, [196, 98], 0.14),
    tone("Voltage", 0, 152, [392, 294], 0.063, "triangle"),
    tone("Echo", 359, 225, [147, 110], 0.075),
  ]),
  preset("level", "Level Up", "Rewards", "#ef92ff", [
    track("motion", { property: "y", keyframes: [0, -24, 0, -8, 0] }, 600),
    track("counter", { from: 8, to: 9 }, 350),
    tone("Launch", 0, 112, 392, 0.095, "triangle"),
    tone("Lift", 105, 106, 494, 0.088, "triangle"),
    tone("Rise", 208, 135, 587, 0.083, "triangle"),
    tone("Crown", 340, 260, 784, 0.082, "triangle"),
    tone("Landing", 340, 225, 392, 0.065),
  ]),
  preset("ping", "Soft Chime", "Feedback", "#6be4ee", [
    track("motion", { property: "rotate", keyframes: [0, -23, 21, -12, 9, 0] }, 520),
    tone("Bell", 0, 520, 659, 0.079),
    tone("Overtone", 0, 182, 1743, 0.025),
    tone("Resonance", 8, 409, 663, 0.035),
  ]),
]

export const demoProject = preset("demo", "Try it out", "Feedback", "#9862ff", [
  pop(),
  glow("#9862ff"),
  track("particles", { count: 120, color: "#bd91ff", speed: 330, shape: "star" }, 900, 110),
  tone("Spark", 0, 91, [290, 590], 0.105, "triangle"),
  tone("Bloom", 108, 298, 698, 0.075),
  tone("Halo", 132, 362, 1047, 0.054),
  tone("Stardust", 238, 225, 1397, 0.034),
]).project
