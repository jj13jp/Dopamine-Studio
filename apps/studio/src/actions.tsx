import { lazy, Suspense } from "react"
import { useNavigate } from "@tanstack/react-router"
import { presets } from "@dopamine-studio/presets"
import type { Project } from "@dopamine-studio/schema"
import { useTranslation } from "react-i18next"
import { useStudio } from "@/project/store"
const Export = lazy(async () => ({ default: (await import("@/export/ExportDialog")).ExportDialog }))
export function Share({ project, onClose }: { project: Project; onClose: () => void }) {
  const { t } = useTranslation()
  return (
    <Suspense fallback={t("shell.loadingExport")}>
      <Export project={project} onClose={onClose} />
    </Suspense>
  )
}
export function useOpen() {
  const open = useStudio((s) => s.open)
  const current = useStudio((s) => s.project)
  const navigate = useNavigate()
  return (preset?: Project) => {
    if (preset || !current) {
      const p = preset ?? presets[1].project
      open({ ...p, id: p.id + "_" + crypto.randomUUID() })
    }
    void navigate({ to: "/studio" })
  }
}
