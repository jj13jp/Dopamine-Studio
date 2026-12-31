import { useEffect, useId, useRef, useState, type ChangeEvent, type FormEvent } from "react"
import { FolderOpen, Plus, Trash2, Upload, X } from "lucide-react"
import { projectSchema, type Project } from "@dopamine-studio/schema"
import { studioDatabase, type ProjectRecord } from "@/project/database"
import { importProject } from "@/project/import"
import { useStudio } from "@/project/store"
import { Trans, useTranslation } from "react-i18next"
import { normalizeLanguage } from "@/appearanceStorage"
import "@/project/projects.css"

interface ProjectsDialogProps {
  onClose(): void
  onOpen(): void
}

const dateFormats = {
  en: new Intl.DateTimeFormat("en", { dateStyle: "medium" }),
  ja: new Intl.DateTimeFormat("ja", { dateStyle: "medium" }),
}

export function ProjectsDialog({ onClose, onOpen }: ProjectsDialogProps) {
  const { t, i18n } = useTranslation()
  const language = normalizeLanguage(i18n.resolvedLanguage)
  const headingId = useId()
  const nameId = useId()
  const dialog = useRef<HTMLDialogElement>(null)
  const fileInput = useRef<HTMLInputElement>(null)
  const restoreDeleteFocus = useRef<string>(null)
  const [projects, setProjects] = useState<ProjectRecord[] | null>()
  const [name, setName] = useState("")
  const [error, setError] = useState<"load" | "delete" | "format" | "import" | null>(null)
  const [importError, setImportError] = useState("")
  const [deleting, setDeleting] = useState<ProjectRecord | null>(null)
  const [busy, setBusy] = useState(false)

  const activeId = useStudio((state) => state.project?.id)
  const open = useStudio((state) => state.open)
  const remove = useStudio((state) => state.remove)
  const flush = useStudio((state) => state.flush)

  useEffect(() => {
    const element = dialog.current
    if (!element) return
    element.showModal()
    return () => element.close()
  }, [])

  useEffect(() => {
    let active = true
    void flush()
      .then(() => studioDatabase.listProjects())
      .then(
        (list) => {
          if (active) setProjects(list)
        },
        () => {
          if (active) {
            setProjects(null)
            setError("load")
          }
        },
      )
    return () => {
      active = false
    }
  }, [flush])

  function openProject(project: Project) {
    open(project)
    onOpen()
  }

  function dismiss() {
    dialog.current?.close()
    onClose()
  }

  function cancelDelete() {
    if (!deleting) return
    restoreDeleteFocus.current = deleting.id
    setDeleting(null)
  }

  function createProject(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) return
    openProject({
      schemaVersion: 1,
      id: crypto.randomUUID(),
      name: trimmed,
      trigger: "click",
      effects: [],
    })
  }

  async function importFile(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget
    const file = input.files?.[0]
    input.value = ""
    if (!file) return

    setBusy(true)
    setError(null)
    try {
      openProject(await importProject(file, language))
    } catch (cause) {
      setImportError(cause instanceof Error ? cause.message : t("projects.readError"))
      setError("import")
    } finally {
      setBusy(false)
    }
  }

  async function deleteProject(record: ProjectRecord) {
    setBusy(true)
    setError(null)
    try {
      await remove(record.id)
      setProjects((list) => list?.filter(({ id }) => id !== record.id) ?? [])
      setDeleting(null)
    } catch {
      setError("delete")
    } finally {
      setBusy(false)
    }
  }

  const errorText = {
    load: t("projects.loadError"),
    delete: t("projects.deleteError"),
    format: t("projects.unsupportedFormat"),
    import: importError,
  }

  return (
    <dialog
      ref={dialog}
      className="projects-dialog"
      aria-labelledby={headingId}
      onCancel={(event) => {
        event.preventDefault()
        if (busy) return
        if (deleting) cancelDelete()
        else dismiss()
      }}
    >
      <header className="projects-dialog__header">
        <h2 id={headingId}>{t("projects.projects")}</h2>
        <button
          type="button"
          aria-label={t("projects.closeProjects")}
          onClick={dismiss}
          disabled={busy}
        >
          <X size={16} aria-hidden="true" />
        </button>
      </header>

      <div className="projects-dialog__body">
        {deleting ? (
          <div className="projects-dialog__confirm">
            <p>
              <Trans
                t={t}
                i18nKey="projects.deleteConfirmation"
                components={{ projectName: <strong>{deleting.project.name}</strong> }}
              />
            </p>
            <div className="projects-dialog__actions">
              <button type="button" disabled={busy} onClick={cancelDelete} autoFocus>
                {t("projects.cancel")}
              </button>
              <button
                type="button"
                className="projects-dialog__danger"
                disabled={busy}
                onClick={() => void deleteProject(deleting)}
              >
                {t("projects.deleteProject")}
              </button>
            </div>
          </div>
        ) : (
          <>
            <form className="projects-dialog__form" onSubmit={createProject}>
              <label htmlFor={nameId}>{t("projects.projectName")}</label>
              <div className="projects-dialog__actions">
                <input
                  id={nameId}
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  maxLength={80}
                  placeholder={t("projects.untitledEffect")}
                  disabled={busy}
                />
                <button
                  className="projects-dialog__primary"
                  type="submit"
                  disabled={busy || !name.trim()}
                >
                  <Plus size={14} aria-hidden="true" />
                  {t("projects.createProject")}
                </button>
              </div>
            </form>
            <div className="projects-dialog__list-header">
              <h3>{t("projects.savedProjects")}</h3>
              <button type="button" onClick={() => fileInput.current?.click()} disabled={busy}>
                <Upload size={14} aria-hidden="true" />
                {t("projects.importJson")}
              </button>
              <input
                ref={fileInput}
                type="file"
                accept=".json,application/json"
                onChange={importFile}
                hidden
              />
            </div>
            {projects === undefined ? (
              <p role="status">{t("projects.loadingProjects")}</p>
            ) : projects?.length ? (
              <ul className="projects-dialog__list">
                {projects.map((record) => (
                  <li key={record.id}>
                    <button
                      type="button"
                      className="projects-dialog__open"
                      disabled={busy}
                      onClick={() => {
                        const parsed = projectSchema.safeParse(record.project)
                        if (parsed.success) openProject(parsed.data)
                        else setError("format")
                      }}
                    >
                      <FolderOpen size={16} aria-hidden="true" />
                      <span>{record.project.name}</span>
                      <small>
                        {record.id === activeId
                          ? t("projects.open")
                          : dateFormats[language].format(record.updatedAt)}
                      </small>
                    </button>
                    <button
                      type="button"
                      className="projects-dialog__remove"
                      aria-label={t("projects.deleteNamed", { name: record.project.name })}
                      disabled={busy}
                      ref={(button) => {
                        if (button && restoreDeleteFocus.current === record.id) {
                          restoreDeleteFocus.current = null
                          button.focus()
                        }
                      }}
                      onClick={() => {
                        setError(null)
                        setDeleting(record)
                      }}
                    >
                      <Trash2 size={15} aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              projects && <p>{t("projects.empty")}</p>
            )}
          </>
        )}
        {error && (
          <p className="projects-dialog__error" role="alert">
            {errorText[error]}
          </p>
        )}
      </div>
      <footer className="projects-dialog__footer">{t("projects.storageNotice")}</footer>
    </dialog>
  )
}
