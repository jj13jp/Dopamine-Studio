import { useState } from "react"
import { localize, useLanguage } from "@/preferences"
import { layerSchema, type Layer } from "@dopamine-studio/schema"
import { useStudio } from "@/project/store"

const choices: Record<string, string[]> = {
  property: ["scale", "x", "y", "rotate", "opacity"],
  easing: ["linear", "ease-in", "ease-out", "ease-in-out"],
  wave: ["sine", "triangle", "square"],
  shape: ["circle", "square", "star"],
}
const limits: Record<string, number[]> = {
  count: [1, 160],
  speed: [0, 900],
  spreadDeg: [0, 360],
  directionDeg: [-360, 360],
  gravity: [-1000, 2000],
  size: [1, 24],
  seed: [0, 2147483647],
  opacity: [0, 1, 0.01],
  blur: [0, 100],
  frequency: [80, 2000],
  endFrequency: [80, 2000],
  volume: [0, 0.4, 0.01],
  from: [-1000000, 1000000],
  to: [-1000000, 1000000],
  startMs: [0, 10000],
  durationMs: [50, 5000],
}
const japaneseFieldLabels: Record<string, string> = {
  startMs: "開始時刻 (ms)",
  durationMs: "長さ (ms)",
  property: "プロパティ",
  keyframes: "キーフレーム",
  easing: "イージング",
  count: "個数",
  speed: "速度",
  spreadDeg: "拡散角 (°)",
  directionDeg: "方向 (°)",
  gravity: "重力",
  size: "サイズ",
  color: "色",
  seed: "シード",
  opacity: "不透明度",
  blur: "ぼかし",
  frequency: "周波数",
  endFrequency: "終了周波数",
  volume: "音量",
  from: "開始値",
  to: "終了値",
  wave: "波形",
  shape: "形状",
}

const japaneseOptions: Record<string, string> = {
  scale: "拡大率",
  x: "横位置",
  y: "縦位置",
  rotate: "回転",
  opacity: "不透明度",
  linear: "一定",
  "ease-in": "加速",
  "ease-out": "減速",
  "ease-in-out": "加速して減速",
  sine: "正弦波",
  triangle: "三角波",
  square: "四角",
  circle: "円",
  star: "星",
}

function label(key: string) {
  return (
    key[0].toUpperCase() +
    key
      .slice(1)
      .replace(/[A-Z]/g, (c) => " " + c.toLowerCase())
      .replace(" ms", " (ms)")
      .replace(" deg", " (°)")
  )
}
export function Field({
  title,
  value,
  save,
  numeric = false,
}: {
  title: string
  value: string
  save: (s: string) => boolean
  numeric?: boolean
}) {
  const language = useLanguage()
  const [draft, set] = useState<string>()
  const [invalid, error] = useState(false)
  return (
    <label className="field">
      <span className="field-label">{title}</span>
      <input
        aria-label={title}
        type={numeric ? "number" : "text"}
        value={draft ?? value}
        onChange={(e) => set(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur()
          if (e.key === "Escape") {
            set(undefined)
            error(false)
          }
        }}
        onBlur={() => {
          if (draft === undefined) return
          const valid = !!draft.trim() && save(draft.trim())
          error(!valid)
          if (valid) set(undefined)
        }}
      />
      {invalid && (
        <span role="alert">
          {localize(
            language,
            "Invalid value. Press Esc to reset.",
            "無効な値です。Esc キーで入力を戻せます。",
          )}
        </span>
      )}
    </label>
  )
}
export function Inspector({ layer, change }: { layer: Layer; change: (next: Layer) => void }) {
  const language = useLanguage()
  const begin = useStudio((s) => s.begin),
    commit = useStudio((s) => s.commit)
  function update(key: string, value: unknown) {
    const next = { ...layer }
    if (key in layer) Object.assign(next, { [key]: value })
    else {
      next.config = { ...layer.config, [key]: value }
      if (key === "property")
        Object.assign(next.config, {
          keyframes:
            value === "opacity" ? [1, 0.35, 1] : value === "scale" ? [1, 1.18, 1] : [0, 16, 0],
        })
    }
    const parsed = layerSchema.safeParse(next)
    if (parsed.success) change(parsed.data)
    return parsed.success
  }
  return (
    <aside className="inspector">
      <h3>{localize(language, "Inspector", "インスペクター")}</h3>
      <Field
        title={localize(language, "Layer name", "レイヤー名")}
        value={layer.name}
        save={(v) => update("name", v)}
      />
      {Object.entries({
        startMs: layer.startMs,
        durationMs: layer.durationMs,
        ...layer.config,
      }).map(([key, v]) => {
        const title = localize(language, label(key), japaneseFieldLabels[key] ?? label(key))
        if (typeof v === "number") {
          const [min, max, step = 1] = limits[key]
          return (
            <div key={key} className="number">
              <Field title={title} value={String(v)} numeric save={(s) => update(key, Number(s))} />
              {max < 100000 && (
                <input
                  aria-label={localize(language, title + " slider", title + "のスライダー")}
                  type="range"
                  min={min}
                  max={max}
                  step={step}
                  value={v}
                  onPointerDown={begin}
                  onPointerUp={commit}
                  onPointerCancel={commit}
                  onBlur={commit}
                  onChange={(e) => update(key, e.target.valueAsNumber)}
                />
              )}
            </div>
          )
        }
        if (Array.isArray(v))
          return (
            <Field
              key={key}
              title={title}
              value={v.join(", ")}
              save={(s) =>
                s.split(",").every((x) => x.trim()) && update(key, s.split(",").map(Number))
              }
            />
          )
        return (
          <label key={key} className="field">
            {title}
            {key === "color" ? (
              <input type="color" value={v} onChange={(e) => update(key, e.target.value)} />
            ) : (
              <select value={v} onChange={(e) => update(key, e.target.value)}>
                {choices[key].map((c) => (
                  <option key={c} value={c}>
                    {localize(
                      language,
                      c,
                      key === "wave" && c === "square" ? "矩形波" : (japaneseOptions[c] ?? c),
                    )}
                  </option>
                ))}
              </select>
            )}
          </label>
        )
      })}
    </aside>
  )
}
