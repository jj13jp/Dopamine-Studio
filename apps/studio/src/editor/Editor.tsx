import { useEffect, useState, useSyncExternalStore } from "react"
import { useTranslation } from "react-i18next"
import { Undo2, Redo2, Upload } from "lucide-react"
import { Group, Panel, Separator } from "react-resizable-panels"
import type { Project } from "@dopamine-studio/schema"
import { Share, useOpen } from "@/actions"
import { useStudio } from "@/project/store"
import { localizeProjectStatus } from "@/project/status"
import { Button } from "@/ui/Button"
import { Layers } from "@/editor/Layers"
import { Playback } from "@/editor/Playback"
import { Inspector, Field } from "@/editor/Inspector"
import "@/editor/editor.css"

const compactLayoutQuery = "(max-width: 820px)"

function subscribeCompactLayout(onChange: () => void) {
  const media = window.matchMedia(compactLayoutQuery)
  media.addEventListener("change", onChange)
  return () => media.removeEventListener("change", onChange)
}

function isCompactLayout() {
  return window.matchMedia(compactLayoutQuery).matches
}

export function Editor() {
  const { t } = useTranslation()
  const project = useStudio((s) => s.project)
  const open = useOpen()
  return project ? (
    <Workspace project={project} key={project.id} />
  ) : (
    <div className="empty">
      <Button onClick={() => open()}>{t("editor.createProject")}</Button>
    </div>
  )
}
function Workspace({ project }: { project: Project }) {
  const { t } = useTranslation()
  const compact = useSyncExternalStore(subscribeCompactLayout, isCompactLayout)
  const [id, select] = useState(""),
    [exporting, share] = useState(false)
  const edit = useStudio((s) => s.edit),
    undo = useStudio((s) => s.undo),
    redo = useStudio((s) => s.redo)
  const canUndo = useStudio((s) => s.canUndo),
    canRedo = useStudio((s) => s.canRedo),
    status = useStudio((s) => s.status)
  const layers = project.effects
  const layer = layers.find((l) => l.id === id) ?? layers[0]
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (
        document.querySelector("dialog[open]") ||
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      )
        return
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        e.preventDefault()
        if (e.shiftKey) redo()
        else undo()
      }
    }
    document.addEventListener("keydown", key)
    return () => document.removeEventListener("keydown", key)
  }, [undo, redo])

  const layersPanel = (
    <Panel
      key="layers"
      defaultSize="240px"
      minSize="190px"
      maxSize="360px"
      className="side layers-panel"
    >
      <Layers
        layers={layers}
        selected={layer?.id}
        select={select}
        update={(effects) => edit({ ...project, effects })}
      />
    </Panel>
  )
  const playbackPanel = (
    <Panel key="playback" minSize="30%" className="playback-panel">
      <Playback project={project} select={select} />
    </Panel>
  )

  return (
    <main className="editor">
      <div className="bar">
        <Field
          title={t("editor.project")}
          value={project.name}
          save={(name) => {
            if (name.length > 80) return false
            edit({ ...project, name })
            return true
          }}
        />
        <select
          aria-label={t("editor.trigger")}
          value={project.trigger}
          onChange={(e) => {
            const trigger = e.target.value
            if (trigger === "click" || trigger === "success" || trigger === "error")
              edit({ ...project, trigger })
          }}
        >
          <option value="click">{t("editor.click")}</option>
          <option value="success">{t("editor.success")}</option>
          <option value="error">{t("editor.error")}</option>
        </select>
        <button
          type="button"
          className="icon"
          aria-label={t("editor.undo")}
          disabled={!canUndo}
          onClick={undo}
        >
          <Undo2 />
        </button>
        <button
          type="button"
          className="icon"
          aria-label={t("editor.redo")}
          disabled={!canRedo}
          onClick={redo}
        >
          <Redo2 />
        </button>
        <span role="status">{localizeProjectStatus(t, status)}</span>
        <Button
          onClick={(event) => {
            event.currentTarget.focus({ preventScroll: true })
            share(true)
          }}
        >
          <Upload />
          {t("editor.export")}
        </Button>
      </div>
      <Group orientation="horizontal" className="workspace">
        {compact ? playbackPanel : layersPanel}
        <Separator />
        {compact ? layersPanel : playbackPanel}
        <Separator />
        <Panel className="side inspector-panel" defaultSize="288px" minSize="240px" maxSize="400px">
          {layer && (
            <Inspector
              layer={layer}
              key={layer.id}
              change={(next) =>
                edit({ ...project, effects: layers.map((l) => (l.id === layer.id ? next : l)) })
              }
            />
          )}
        </Panel>
      </Group>
      {exporting && <Share project={project} onClose={() => share(false)} />}
    </main>
  )
}
