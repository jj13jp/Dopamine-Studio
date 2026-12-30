import { useEffect, useRef, useState, type PointerEvent } from "react"
import { localize, useLanguage } from "@/preferences"
import { Play, Square } from "lucide-react"
import { useEffectPlayer } from "@dopamine-studio/react"
import { duration, type Layer, type Project } from "@dopamine-studio/schema"
import { useStudio } from "@/project/store"
import { layerLabel } from "@/editor/Layers"
import { Target, theme } from "@/gallery/Target"
import { Button } from "@/ui/Button"
function Track({
  layer,
  span,
  change,
  select,
}: {
  layer: Layer
  span: number
  change: (l: Layer) => void
  select: () => void
}) {
  const language = useLanguage()
  const begin = useStudio((s) => s.begin),
    commit = useStudio((s) => s.commit)
  const drag = useRef<{
    x: number
    width: number
    span: number
    layer: Layer
    resize: boolean
  } | null>(null)
  function start(e: PointerEvent<HTMLButtonElement>) {
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = {
      x: e.clientX,
      width: e.currentTarget.parentElement!.clientWidth,
      span,
      layer,
      resize: e.target !== e.currentTarget,
    }
    select()
    begin()
  }
  function move(e: PointerEvent<HTMLButtonElement>) {
    const from = drag.current
    if (!from) return
    const d = Math.round(((e.clientX - from.x) * from.span) / from.width / 10) * 10
    if (from.resize)
      change({ ...layer, durationMs: Math.min(5000, Math.max(50, from.layer.durationMs + d)) })
    else change({ ...layer, startMs: Math.min(10000, Math.max(0, from.layer.startMs + d)) })
  }
  return (
    <div className={"track " + layer.type}>
      <button
        type="button"
        style={{
          left: (layer.startMs / span) * 100 + "%",
          width: (layer.durationMs / span) * 100 + "%",
          opacity: layer.enabled ? 1 : 0.4,
        }}
        onClick={select}
        onPointerDown={start}
        onPointerMove={move}
        onLostPointerCapture={() => {
          drag.current = null
          commit()
        }}
      >
        {layerLabel(language, layer)}
        <i title={localize(language, "Resize duration", "長さを調整")} />
      </button>
    </div>
  )
}
export function Playback({ project, select }: { project: Project; select: (id: string) => void }) {
  const language = useLanguage()
  const sound = useStudio((s) => s.sound),
    reducedMotion = useStudio((s) => s.reducedMotion),
    edit = useStudio((s) => s.edit)
  const [playing, set] = useState(false)
  const cursor = useRef<HTMLInputElement>(null),
    time = useRef<HTMLOutputElement>(null)
  const end = duration(project)
  const span = Math.max(
    1000,
    ...project.effects.map((l) => Math.ceil((l.startMs + l.durationMs) / 500) * 500),
  )
  function progress(ms: number) {
    if (cursor.current) cursor.current.value = String(ms)
    if (time.current) time.current.value = Math.round(ms) + " ms"
  }
  const player = useEffectPlayer<HTMLButtonElement>(project, {
    sound,
    reducedMotion,
    onProgress: progress,
    onComplete: () => set(false),
  })
  function play() {
    if (end) {
      set(true)
      player.play()
    }
  }
  function stop() {
    set(false)
    player.cancel()
    progress(0)
  }
  const previous = useRef(project)
  const { seek } = player
  useEffect(() => {
    set(false)
    progress(0)
    const before = previous.current
    previous.current = project
    if (before === project) return
    // A silent still frame gives immediate feedback, including during slider gestures.
    const changed = project.effects.find(
      (layer) => layer.enabled && layer.type !== "sound" && !before.effects.includes(layer),
    )
    if (changed) seek(changed.startMs + changed.durationMs / 2)
  }, [project, sound, reducedMotion, seek])
  useEffect(() => {
    function space(e: KeyboardEvent) {
      if (e.code === "Space" && e.target === document.body) {
        e.preventDefault()
        if (playing) stop()
        else play()
      }
    }
    document.addEventListener("keydown", space)
    return () => document.removeEventListener("keydown", space)
  })
  return (
    <section className="playback">
      <div className="preview">
        <h3>{localize(language, "Live preview", "ライブプレビュー")}</h3>
        <button
          {...theme(project)}
          aria-label={localize(language, "Play preview", "プレビューを再生")}
          ref={player.ref}
          onClick={play}
        >
          <Target project={project} />
        </button>
        <div className="transport">
          <Button disabled={!end} onClick={playing ? stop : play}>
            {playing ? (
              <>
                <Square />
                {localize(language, "Stop", "停止")}
              </>
            ) : (
              <>
                <Play />
                {localize(language, "Play", "再生")}
              </>
            )}
          </Button>
          <span>{localize(language, "Space", "スペースキー")}</span>
        </div>
      </div>
      <section className="timeline">
        <h3>
          {localize(language, "Timeline", "タイムライン")}{" "}
          <output ref={time} aria-live="off">
            0 ms
          </output>{" "}
          / {span} ms
        </h3>
        <input
          type="range"
          aria-label={localize(language, "Seek visual preview", "プレビューの再生位置")}
          min={0}
          max={span}
          defaultValue={0}
          onChange={(e) => {
            set(false)
            player.seek(e.target.valueAsNumber)
          }}
        />
        {project.effects.map((layer, i) => (
          <Track
            key={layer.id}
            span={span}
            layer={layer}
            select={() => select(layer.id)}
            change={(next) => edit({ ...project, effects: project.effects.with(i, next) })}
          />
        ))}
      </section>
    </section>
  )
}
