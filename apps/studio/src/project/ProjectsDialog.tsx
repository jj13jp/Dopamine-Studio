import { useEffect, useId, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { FolderOpen, Plus, Trash2, Upload, X } from 'lucide-react'
import { projectSchema, type Project } from '@dopamine-studio/schema'
import { studioDatabase, type ProjectRecord } from '@/project/database'
import { importProject } from '@/project/import'
import { useStudio } from '@/project/store'
import '@/project/projects.css'

interface ProjectsDialogProps {
  onClose(): void
  onOpen(): void
}

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' })

export function ProjectsDialog({ onClose, onOpen }: ProjectsDialogProps) {
  const headingId = useId()
  const nameId = useId()
  const dialog = useRef<HTMLDialogElement>(null)
  const fileInput = useRef<HTMLInputElement>(null)
  const [projects, setProjects] = useState<ProjectRecord[] | null>()
  const [name, setName] = useState('')
  const [error, setError] = useState('')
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
            setError('Could not load saved projects.')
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

  function createProject(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) return
    openProject({
      schemaVersion: 1,
      id: crypto.randomUUID(),
      name: trimmed,
      trigger: 'click',
      effects: [],
    })
  }

  async function importFile(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget
    const file = input.files?.[0]
    input.value = ''
    if (!file) return

    setBusy(true)
    setError('')
    try {
      openProject(await importProject(file))
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not read the JSON file.')
    } finally {
      setBusy(false)
    }
  }

  async function deleteProject(record: ProjectRecord) {
    setBusy(true)
    setError('')
    try {
      await remove(record.id)
      setProjects((list) => list?.filter(({ id }) => id !== record.id) ?? [])
      setDeleting(null)
    } catch {
      setError('Could not delete the project.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <dialog
      ref={dialog}
      className="projects-dialog"
      aria-labelledby={headingId}
      onCancel={(event) => {
        event.preventDefault()
        if (busy) return
        if (deleting) setDeleting(null)
        else onClose()
      }}
    >
      <header className="projects-dialog__header">
        <h2 id={headingId}>Projects</h2>
        <button type="button" aria-label="Close projects" onClick={onClose} disabled={busy}>
          <X size={16} aria-hidden="true" />
        </button>
      </header>

      <div className="projects-dialog__body">
        {deleting ? (
          <div className="projects-dialog__confirm">
            <p>
              Delete <strong>{deleting.project.name}</strong> from this browser?
            </p>
            <div className="projects-dialog__actions">
              <button type="button" disabled={busy} onClick={() => setDeleting(null)} autoFocus>
                Cancel
              </button>
              <button
                type="button"
                className="projects-dialog__danger"
                disabled={busy}
                onClick={() => void deleteProject(deleting)}
              >
                Delete project
              </button>
            </div>
          </div>
        ) : (
          <>
            <form className="projects-dialog__form" onSubmit={createProject}>
              <label htmlFor={nameId}>Project name</label>
              <div className="projects-dialog__actions">
                <input
                  id={nameId}
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  maxLength={80}
                  placeholder="Untitled effect"
                  disabled={busy}
                />
                <button
                  className="projects-dialog__primary"
                  type="submit"
                  disabled={busy || !name.trim()}
                >
                  <Plus size={14} aria-hidden="true" />
                  Create project
                </button>
              </div>
            </form>
            <div className="projects-dialog__list-header">
              <h3>Saved projects</h3>
              <button type="button" onClick={() => fileInput.current?.click()} disabled={busy}>
                <Upload size={14} aria-hidden="true" />
                Import JSON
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
              <p role="status">Loading projects…</p>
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
                        else setError('This saved project uses an unsupported format.')
                      }}
                    >
                      <FolderOpen size={16} aria-hidden="true" />
                      <span>{record.project.name}</span>
                      <small>
                        {record.id === activeId ? 'Open' : dateFormat.format(record.updatedAt)}
                      </small>
                    </button>
                    <button
                      type="button"
                      className="projects-dialog__remove"
                      aria-label={`Delete ${record.project.name}`}
                      disabled={busy}
                      onClick={() => {
                        setError('')
                        setDeleting(record)
                      }}
                    >
                      <Trash2 size={15} aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              projects && <p>No saved projects yet.</p>
            )}
          </>
        )}
        {error && (
          <p className="projects-dialog__error" role="alert">
            {error}
          </p>
        )}
      </div>
      <footer className="projects-dialog__footer">
        Projects are stored in this browser. Clearing site data removes them. Export JSON to keep a
        backup.
      </footer>
    </dialog>
  )
}
