import { useEffect, useId, useMemo, useState } from "react"
import type { TFunction } from "i18next"
import { en, hasKey } from "@/i18n"
import { useTranslation } from "react-i18next"
import { useEffectPlayer } from "@dopamine-studio/react"
import { layerSchema, type Layer, type Project } from "@dopamine-studio/schema"
import { useStudio } from "@/project/store"
import { Button } from "@/ui/Button"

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
function fieldLabel(t: TFunction, key: string) {
  if (hasKey(en.inspector.fields, key)) return t(`inspector.fields.${key}`)
  return (
    key[0].toUpperCase() +
    key
      .slice(1)
      .replace(/[A-Z]/g, (c) => " " + c.toLowerCase())
      .replace(" ms", " (ms)")
      .replace(" deg", " (°)")
  )
}
function optionLabel(t: TFunction, key: string, value: string) {
  if (key === "wave" && value === "square") return t("inspector.squareWave")
  return hasKey(en.inspector.options, value) ? t(`inspector.options.${value}`) : value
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
  const { t } = useTranslation()
  const [draft, setDraft] = useState<{ text: string; source: string; invalid: boolean }>()
  if (draft && draft.source !== value) setDraft(undefined)
  return (
    <label className="field">
      <span className="field-label">{title}</span>
      <input
        aria-label={title}
        type={numeric ? "number" : "text"}
        value={draft?.text ?? value}
        onChange={(e) =>
          setDraft({ text: e.target.value, source: value, invalid: draft?.invalid ?? false })
        }
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur()
          if (e.key === "Escape") setDraft(undefined)
        }}
        onBlur={() => {
          if (!draft) return
          const text = draft.text.trim()
          setDraft(text && save(text) ? undefined : { ...draft, invalid: true })
        }}
      />
      {draft?.invalid && <span role="alert">{t("inspector.invalidValue")}</span>}
    </label>
  )
}

function SoundAudition({ layer }: { layer: Extract<Layer, { type: "sound" }> }) {
  const { t } = useTranslation()
  const sound = useStudio((state) => state.sound)
  const toggleSound = useStudio((state) => state.toggleSound)
  const [playing, setPlaying] = useState(false)
  const hintId = useId()
  const effect = useMemo<Project>(
    () => ({
      schemaVersion: 1,
      id: layer.id,
      name: layer.name,
      trigger: "click",
      effects: [{ ...layer, startMs: 0 }],
    }),
    [layer],
  )
  const { ref, play, cancel } = useEffectPlayer<HTMLButtonElement>(effect, {
    sound,
    onComplete: () => setPlaying(false),
  })

  useEffect(() => setPlaying(false), [effect, sound])

  const canAudition = layer.enabled && layer.config.volume > 0
  let hint: string | undefined
  if (!layer.enabled) hint = t("inspector.auditionDisabled")
  else if (!layer.config.volume) hint = t("inspector.auditionZeroVolume")
  else if (!sound) hint = t("inspector.auditionMuted")

  function handleAudition() {
    if (!canAudition) return
    if (!sound) {
      toggleSound()
      return
    }
    if (playing) cancel()
    else play()
    setPlaying(!playing)
  }

  return (
    <div className="sound-audition">
      <Button
        ref={ref}
        type="button"
        disabled={!canAudition}
        aria-describedby={hint ? hintId : undefined}
        onClick={handleAudition}
      >
        {!sound && canAudition
          ? t("shell.enableSound")
          : playing
            ? t("inspector.stopAudition")
            : t("inspector.auditionSound")}
      </Button>
      {hint && <p id={hintId}>{hint}</p>}
    </div>
  )
}

export function Inspector({ layer, change }: { layer: Layer; change: (next: Layer) => void }) {
  const { t } = useTranslation()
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
      <h3>{t("inspector.inspector")}</h3>
      <Field title={t("inspector.layerName")} value={layer.name} save={(v) => update("name", v)} />
      {Object.entries({
        startMs: layer.startMs,
        durationMs: layer.durationMs,
        ...layer.config,
      }).map(([key, v]) => {
        const title = fieldLabel(t, key)
        if (typeof v === "number") {
          const [min, max, step = 1] = limits[key]
          return (
            <div key={key} className="number">
              <Field title={title} value={String(v)} numeric save={(s) => update(key, Number(s))} />
              {max < 100000 && (
                <input
                  aria-label={t("inspector.slider", { title })}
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
                    {optionLabel(t, key, c)}
                  </option>
                ))}
              </select>
            )}
          </label>
        )
      })}
      {layer.type === "sound" && <SoundAudition layer={layer} />}
    </aside>
  )
}
