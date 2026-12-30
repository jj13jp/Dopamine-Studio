import { useEffect, useState } from "react"
import { Undo2, Redo2, Upload } from "lucide-react"
import { Group, Panel, Separator } from "react-resizable-panels"
import type { Project } from "@dopamine-studio/schema"
import { Share, useOpen } from "@/actions"
import { useStudio } from "@/project/store"
import { Button } from "@/ui/Button"
import { Layers } from "@/editor/Layers"
import { Playback } from "@/editor/Playback"
import { Inspector, Field } from "@/editor/Inspector"
import "@/editor/editor.css"

export function Editor() {
  const project = useStudio((s) => s.project)
  const open = useOpen()
  return project ? (
    <Workspace project={project} key={project.id} />
  ) : (
    <div className="empty">
      <Button onClick={() => open()}>Create a project</Button>
    </div>
  )
}
function Workspace({ project }: { project: Project }) {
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
  return (
    <main className="editor">
      <div className="bar">
        <Field
          title="Project"
          value={project.name}
          save={(name) => {
            if (name.length > 80) return false
            edit({ ...project, name })
            return true
          }}
        />
        <select
          aria-label="Trigger"
          value={project.trigger}
          onChange={(e) => {
            const trigger = e.target.value
            if (trigger === "click" || trigger === "success" || trigger === "error")
              edit({ ...project, trigger })
          }}
        >
          <option>click</option>
          <option>success</option>
          <option>error</option>
        </select>
        <button type="button" className="icon" aria-label="Undo" disabled={!canUndo} onClick={undo}>
          <Undo2 />
        </button>
        <button type="button" className="icon" aria-label="Redo" disabled={!canRedo} onClick={redo}>
          <Redo2 />
        </button>
        <span role="status">{status}</span>
        <Button onClick={() => share(true)}>
          <Upload />
          Export
        </Button>
      </div>
      <p className="narrow">Preview and export here. Use a wider screen for layers and controls.</p>
      <Group orientation="horizontal" className="workspace">
        <Panel defaultSize="240px" minSize="190px" maxSize="360px" className="side">
          <Layers
            layers={layers}
            selected={layer?.id}
            select={select}
            update={(effects) => edit({ ...project, effects })}
          />
        </Panel>
        <Separator />
        <Panel minSize="30%">
          <Playback project={project} select={select} />
        </Panel>
        <Separator />
        <Panel className="side" defaultSize="288px" minSize="240px" maxSize="400px">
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
