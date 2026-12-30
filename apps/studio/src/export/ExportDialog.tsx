import { useEffect, useId, useMemo, useRef, useState } from "react"
import { Braces, Code2, Copy, Download, FileText, X } from "lucide-react"
import { basicSetup, EditorView } from "codemirror"
import { EditorState, Transaction } from "@codemirror/state"
import { javascript } from "@codemirror/lang-javascript"
import {
  exportEffect,
  supportsCss,
  type ExportFormat,
  type ExportOptions,
} from "@dopamine-studio/exporter"
import type { Project } from "@dopamine-studio/schema"

import "@/export/ExportDialog.css"

const formats = [
  { id: "markdown", label: "AI Context", icon: FileText },
  { id: "json", label: "JSON", icon: Braces },
  { id: "react", label: "React", icon: Code2 },
  { id: "css", label: "CSS", icon: Code2 },
] as const

const previewTheme = EditorView.theme(
  {
    "&": { height: "100%", backgroundColor: "#111115", color: "#dddbea" },
    ".cm-content": {
      paddingTop: "0.65rem",
      fontFamily: "'Geist Mono Variable', ui-monospace, monospace",
    },
    ".cm-scroller": { overflow: "auto", lineHeight: "1.65", fontSize: "0.75rem" },
    ".cm-gutters": {
      border: "none",
      backgroundColor: "#111115",
      color: "#8a869c",
    },
    ".cm-activeLine, .cm-activeLineGutter": { backgroundColor: "#ffffff07" },
    "&.cm-focused": { outline: "1px solid #a78bfa", outlineOffset: "-1px" },
  },
  { dark: true },
)

function CodePreview({ content, format }: { content: string; format: ExportFormat }) {
  const host = useRef<HTMLDivElement>(null)
  const view = useRef<EditorView>(null)

  useEffect(() => {
    if (!host.current) return
    const syntax = format === "react" ? javascript({ jsx: true, typescript: true }) : []
    const editor = new EditorView({
      parent: host.current,
      extensions: [
        basicSetup,
        EditorState.readOnly.of(true),
        EditorView.editable.of(false),
        EditorView.contentAttributes.of({
          tabindex: "0",
          "aria-label": "Export preview",
          "aria-readonly": "true",
        }),
        previewTheme,
        syntax,
      ],
    })
    view.current = editor
    return () => {
      editor.destroy()
      view.current = null
    }
  }, [format])

  useEffect(() => {
    const editor = view.current
    if (!editor) return
    editor.dispatch({
      changes: { from: 0, to: editor.state.doc.length, insert: content },
      annotations: Transaction.addToHistory.of(false),
    })
  }, [content, format])

  return <div className="ds-export-preview" ref={host} />
}

interface ExportDialogProps {
  project: Project
  onClose: () => void
}

export function ExportDialog({ project, onClose }: ExportDialogProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const [format, setFormat] = useState<ExportFormat>("markdown")
  const [options, setOptions] = useState<ExportOptions>({
    target: "",
    trigger: project.trigger,
    framework: "react",
    language: "en",
    runtime: true,
    detail: "concise",
  })
  const [status, setStatus] = useState("")
  const request = useRef(0)
  const cssAvailable = useMemo(() => supportsCss(project), [project])
  const selectedFormat = format === "css" && !cssAvailable ? "markdown" : format
  const file = useMemo(
    () => exportEffect(project, selectedFormat, selectedFormat === "markdown" ? options : {}),
    [project, selectedFormat, options],
  )

  useEffect(() => {
    const modal = dialog.current
    modal?.showModal()
    return () => {
      request.current += 1
      modal?.close()
    }
  }, [])

  function clearStatus() {
    request.current += 1
    setStatus("")
  }

  function updateOption<Key extends keyof ExportOptions>(key: Key, value: ExportOptions[Key]) {
    clearStatus()
    setOptions((current) => ({ ...current, [key]: value }))
  }

  async function copyOutput() {
    const id = ++request.current
    setStatus("")
    try {
      await navigator.clipboard.writeText(file.content)
      if (id === request.current) setStatus("Copied to clipboard.")
    } catch {
      if (id === request.current) setStatus("Could not copy. Download the file to save it.")
    }
  }

  function downloadOutput() {
    clearStatus()
    const link = document.createElement("a")
    const url = URL.createObjectURL(new Blob([file.content], { type: file.mimeType }))
    link.href = url
    link.download = file.filename
    document.body.append(link)
    link.click()
    link.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 0)
    setStatus("Download started.")
  }

  return (
    <dialog
      className="ds-export"
      ref={dialog}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
    >
      <header className="ds-export-header">
        <div>
          <h2 id={titleId}>Export effect</h2>
          <p>{project.name}</p>
        </div>
        <button
          type="button"
          className="ds-export-close"
          aria-label="Close export"
          onClick={onClose}
        >
          <X size={17} aria-hidden />
        </button>
      </header>

      <div className="ds-export-formats" role="group" aria-label="Output format">
        {formats.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            aria-pressed={selectedFormat === id}
            disabled={id === "css" && !cssAvailable}
            title={id === "css" && !cssAvailable ? "Requires one enabled motion layer" : undefined}
            onClick={() => {
              clearStatus()
              setFormat(id)
            }}
          >
            <Icon size={14} aria-hidden />
            {label}
          </button>
        ))}
      </div>

      <div className="ds-export-body">
        {selectedFormat === "markdown" && (
          <div className="ds-export-settings" role="group" aria-label="AI context settings">
            <label className="ds-export-target">
              Implementation target
              <input
                value={options.target}
                maxLength={240}
                placeholder="e.g. Complete task button"
                onChange={(event) => updateOption("target", event.target.value)}
              />
            </label>
            <label>
              Trigger
              <select
                value={options.trigger}
                onChange={(event) =>
                  updateOption("trigger", event.target.value as Project["trigger"])
                }
              >
                <option value="click">Click</option>
                <option value="success">Action success</option>
                <option value="error">Action error</option>
              </select>
            </label>
            <label>
              Framework
              <select
                value={options.framework}
                onChange={(event) =>
                  updateOption("framework", event.target.value as ExportOptions["framework"])
                }
              >
                <option value="react">React</option>
                <option value="vanilla">Vanilla JavaScript</option>
              </select>
            </label>
            <label>
              Language
              <select
                value={options.language}
                onChange={(event) =>
                  updateOption("language", event.target.value as ExportOptions["language"])
                }
              >
                <option value="en">English</option>
                <option value="ja">日本語</option>
              </select>
            </label>
            <label>
              Detail level
              <select
                value={options.detail}
                onChange={(event) =>
                  updateOption("detail", event.target.value as ExportOptions["detail"])
                }
              >
                <option value="concise">Concise</option>
                <option value="detailed">Detailed</option>
              </select>
            </label>
            <label className="ds-export-check">
              <input
                type="checkbox"
                checked={options.runtime}
                onChange={(event) => updateOption("runtime", event.target.checked)}
              />
              Use Dopamine Runtime
            </label>
          </div>
        )}

        <section className="ds-export-output" aria-label="Generated output">
          <div className="ds-export-filename">{file.filename}</div>
          <CodePreview content={file.content} format={selectedFormat} />
        </section>
      </div>

      <footer className="ds-export-footer">
        <span role="status">{status}</span>
        <button type="button" onClick={downloadOutput}>
          <Download size={15} aria-hidden />
          Download
        </button>
        <button type="button" className="ds-export-copy" onClick={copyOutput}>
          <Copy size={15} aria-hidden />
          Copy
        </button>
      </footer>
    </dialog>
  )
}
