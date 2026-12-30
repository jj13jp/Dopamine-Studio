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

import { localize, useLanguage, useTheme } from "@/preferences"
import "@/export/ExportDialog.css"

const formats = [
  { id: "markdown", label: "AI Context", japaneseLabel: "AI 向け指示", icon: FileText },
  { id: "json", label: "JSON", japaneseLabel: "JSON", icon: Braces },
  { id: "react", label: "React", japaneseLabel: "React", icon: Code2 },
  { id: "css", label: "CSS", japaneseLabel: "CSS", icon: Code2 },
] as const

const previewStyles = {
  "&": { height: "100%", backgroundColor: "var(--code-bg)", color: "var(--code-fg)" },
  ".cm-content": {
    paddingTop: "0.65rem",
    fontFamily: "'Geist Mono Variable', ui-monospace, monospace",
  },
  ".cm-scroller": { overflow: "auto", lineHeight: "1.65", fontSize: "0.75rem" },
  ".cm-gutters": {
    border: "none",
    backgroundColor: "var(--code-bg)",
    color: "var(--code-muted)",
  },
  ".cm-activeLine, .cm-activeLineGutter": { backgroundColor: "var(--code-line)" },
  "&.cm-focused": { outline: "1px solid var(--focus-ring)", outlineOffset: "-1px" },
}

function CodePreview({ content, format }: { content: string; format: ExportFormat }) {
  const theme = useTheme()
  const language = useLanguage()
  const previewLabel = localize(language, "Export preview", "書き出しプレビュー")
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
          "aria-label": previewLabel,
          "aria-readonly": "true",
        }),
        EditorView.theme(previewStyles, { dark: theme === "dark" }),
        syntax,
      ],
    })
    view.current = editor
    return () => {
      editor.destroy()
      view.current = null
    }
  }, [format, previewLabel, theme])

  useEffect(() => {
    const editor = view.current
    if (!editor) return
    editor.dispatch({
      changes: { from: 0, to: editor.state.doc.length, insert: content },
      annotations: Transaction.addToHistory.of(false),
    })
  }, [content, format, previewLabel, theme])

  return <div className="ds-export-preview" ref={host} />
}

interface ExportDialogProps {
  project: Project
  onClose: () => void
}

export function ExportDialog({ project, onClose }: ExportDialogProps) {
  const language = useLanguage()
  const t = (en: string, ja: string) => localize(language, en, ja)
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
  const [status, setStatus] = useState<"copied" | "copyFailed" | "downloaded" | null>(null)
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
    setStatus(null)
  }

  function updateOption<Key extends keyof ExportOptions>(key: Key, value: ExportOptions[Key]) {
    clearStatus()
    setOptions((current) => ({ ...current, [key]: value }))
  }

  async function copyOutput() {
    const id = ++request.current
    setStatus(null)
    try {
      await navigator.clipboard.writeText(file.content)
      if (id === request.current) setStatus("copied")
    } catch {
      if (id === request.current) setStatus("copyFailed")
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
    setStatus("downloaded")
  }

  const statusText = {
    copied: t("Copied to clipboard.", "クリップボードにコピーしました。"),
    copyFailed: t(
      "Could not copy. Download the file to save it.",
      "コピーできませんでした。保存するにはダウンロードしてください。",
    ),
    downloaded: t("Download started.", "ダウンロードを開始しました。"),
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
          <h2 id={titleId}>{t("Export effect", "エフェクトを書き出す")}</h2>
          <p>{project.name}</p>
        </div>
        <button
          type="button"
          className="ds-export-close"
          aria-label={t("Close export", "書き出しを閉じる")}
          onClick={onClose}
        >
          <X size={17} aria-hidden />
        </button>
      </header>

      <div className="ds-export-formats" role="group" aria-label={t("Output format", "出力形式")}>
        {formats.map(({ id, label, japaneseLabel, icon: Icon }) => (
          <button
            key={id}
            type="button"
            aria-pressed={selectedFormat === id}
            disabled={id === "css" && !cssAvailable}
            title={
              id === "css" && !cssAvailable
                ? t("Requires one enabled motion layer", "有効なモーションレイヤーが1つ必要です")
                : undefined
            }
            onClick={() => {
              clearStatus()
              setFormat(id)
            }}
          >
            <Icon size={14} aria-hidden />
            {t(label, japaneseLabel)}
          </button>
        ))}
      </div>

      <div className="ds-export-body">
        {selectedFormat === "markdown" && (
          <div
            className="ds-export-settings"
            role="group"
            aria-label={t("AI context settings", "AI 向け指示の設定")}
          >
            <label className="ds-export-target">
              {t("Implementation target", "組み込み先")}
              <input
                value={options.target}
                maxLength={240}
                placeholder={t("e.g. Complete task button", "例：タスクを完了するボタン")}
                onChange={(event) => updateOption("target", event.target.value)}
              />
            </label>
            <label>
              {t("Trigger", "再生のきっかけ")}
              <select
                value={options.trigger}
                onChange={(event) =>
                  updateOption("trigger", event.target.value as Project["trigger"])
                }
              >
                <option value="click">{t("Click", "クリック")}</option>
                <option value="success">{t("Action success", "処理が成功したとき")}</option>
                <option value="error">{t("Action error", "処理が失敗したとき")}</option>
              </select>
            </label>
            <label>
              {t("Framework", "フレームワーク")}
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
              {t("Language", "出力言語")}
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
              {t("Detail level", "詳細度")}
              <select
                value={options.detail}
                onChange={(event) =>
                  updateOption("detail", event.target.value as ExportOptions["detail"])
                }
              >
                <option value="concise">{t("Concise", "簡潔")}</option>
                <option value="detailed">{t("Detailed", "詳細")}</option>
              </select>
            </label>
            <label className="ds-export-check">
              <input
                type="checkbox"
                checked={options.runtime}
                onChange={(event) => updateOption("runtime", event.target.checked)}
              />
              {t("Use Dopamine Runtime", "Dopamine Runtime を使う")}
            </label>
          </div>
        )}

        <section className="ds-export-output" aria-label={t("Generated output", "生成結果")}>
          <div className="ds-export-filename">{file.filename}</div>
          <CodePreview content={file.content} format={selectedFormat} />
        </section>
      </div>

      <footer className="ds-export-footer">
        <span role="status">{status && statusText[status]}</span>
        <button type="button" onClick={downloadOutput}>
          <Download size={15} aria-hidden />
          {t("Download", "ダウンロード")}
        </button>
        <button type="button" className="ds-export-copy" onClick={copyOutput}>
          <Copy size={15} aria-hidden />
          {t("Copy", "コピー")}
        </button>
      </footer>
    </dialog>
  )
}
