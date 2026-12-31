import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent } from "react"
import { useTranslation } from "react-i18next"
import { Play, Square, Volume2, VolumeX } from "lucide-react"
import { useEffectPlayer } from "@dopamine-studio/react"
import type { Layer, Project } from "@dopamine-studio/schema"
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
  const { t } = useTranslation()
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
        {layerLabel(t, layer)}
        <i title={t("playback.resizeDuration")} />
      </button>
    </div>
  )
}
export function Playback({ project, select }: { project: Project; select: (id: string) => void }) {
  const { t } = useTranslation()
  const sound = useStudio((s) => s.sound),
    toggleSound = useStudio((s) => s.toggleSound),
    reducedMotion = useStudio((s) => s.reducedMotion),
    edit = useStudio((s) => s.edit)
  const [playing, set] = useState(false)
  const timeline = useRef<HTMLElement>(null)
  const trackCount = useRef(project.effects.length)
  useLayoutEffect(() => {
    const panel = timeline.current
    if (panel && project.effects.length > trackCount.current) {
      panel.scrollTop = panel.scrollHeight
    }
    trackCount.current = project.effects.length
  }, [project.effects.length])
  const cursor = useRef<HTMLInputElement>(null),
    time = useRef<HTMLOutputElement>(null)
  const soundLayers = project.effects.filter((layer) => layer.type === "sound")
  const hasAudibleSound = soundLayers.some((layer) => layer.enabled && layer.config.volume > 0)
  const hasVisual = project.effects.some((layer) => layer.enabled && layer.type !== "sound")
  const canPlay = hasVisual || (sound && hasAudibleSound)
  let soundStatus: string | undefined
  if (hasAudibleSound && !sound) soundStatus = t("playback.soundMuted")
  else if (soundLayers.length && !hasAudibleSound && !hasVisual) {
    soundStatus = t("playback.noAudibleSound")
  }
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
    if (canPlay) {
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
      if (e.code === "Space" && e.target === document.body && (playing || canPlay)) {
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
        <h3>{t("playback.livePreview")}</h3>
        {soundStatus && (
          <p className="preview-sound-status" role="status">
            {soundStatus}
          </p>
        )}
        <button
          {...theme(project)}
          aria-label={t("playback.playPreview")}
          disabled={!canPlay && soundLayers.length > 0}
          ref={player.ref}
          onClick={play}
        >
          <Target project={project} />
        </button>
        <div className="transport">
          <Button disabled={!canPlay} onClick={playing ? stop : play}>
            {playing ? (
              <>
                <Square />
                {t("playback.stop")}
              </>
            ) : (
              <>
                <Play />
                {t("playback.play")}
              </>
            )}
          </Button>
          {hasAudibleSound ? (
            <Button type="button" variant="outline" onClick={toggleSound}>
              {sound ? <Volume2 aria-hidden /> : <VolumeX aria-hidden />}
              {sound ? t("shell.muteSound") : t("shell.enableSound")}
            </Button>
          ) : (
            <span>{t("playback.space")}</span>
          )}
        </div>
      </div>
      <section className="timeline" ref={timeline}>
        <h3>
          {t("playback.timeline")}{" "}
          <output ref={time} aria-live="off">
            0 ms
          </output>{" "}
          / {span} ms
        </h3>
        <input
          type="range"
          aria-label={t("playback.seekVisualPreview")}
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
