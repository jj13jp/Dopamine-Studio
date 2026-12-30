import { StrictMode, useEffect, useState, lazy, Suspense } from "react"
import { createRoot } from "react-dom/client"
import {
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
  Outlet,
  Link,
  useNavigate,
  useRouterState,
  createHashHistory,
} from "@tanstack/react-router"
import { Volume2, VolumeX, ArrowUpRight, FolderOpen, Activity, Grid2X2 } from "lucide-react"
import { useOpen } from "@/actions"

import { useStudio } from "@/project/store"
import { Gallery } from "@/gallery/Gallery"
import { Button } from "@/ui/Button"
import "@fontsource-variable/geist"
import "@fontsource-variable/geist-mono"
import "@/style.css"

const Projects = lazy(async () => ({
  default: (await import("@/project/ProjectsDialog")).ProjectsDialog,
}))
const Editor = lazy(async () => ({ default: (await import("@/editor/Editor")).Editor }))
function Shell() {
  const studio = useRouterState({ select: (s) => s.location.pathname === "/studio" })
  const [projects, setProjects] = useState(false)
  const init = useStudio((s) => s.init),
    ready = useStudio((s) => s.ready)
  const sound = useStudio((s) => s.sound),
    toggleSound = useStudio((s) => s.toggleSound)
  const reduced = useStudio((s) => s.reducedMotion),
    toggleMotion = useStudio((s) => s.toggleMotion)
  const open = useOpen()
  const navigate = useNavigate()
  useEffect(() => {
    void init()
  }, [init])
  return (
    <>
      <header>
        <div className="wrap nav">
          <Link to="/" className="brand">
            <svg viewBox="0 0 40 40" width="34" aria-hidden="true">
              {Array.from({ length: 12 }, (_, i) => (
                <rect
                  key={i}
                  x="17.6"
                  width="4.8"
                  height="14"
                  rx="2.4"
                  fill="#a582ff"
                  transform={`rotate(${30 * i} 20 20)`}
                />
              ))}
            </svg>
            Dopamine <span>Studio</span>
          </Link>
          <nav>
            <Link className={!studio ? "active" : ""} to="/">
              <Grid2X2 />
              Presets
            </Link>
            <button type="button" disabled={!ready} onClick={() => setProjects(true)}>
              <FolderOpen />
              Projects
            </button>
          </nav>
          <div className="tools">
            <button
              type="button"
              className="icon"
              title="Reduce motion"
              aria-label="Reduce motion"
              aria-pressed={reduced}
              onClick={toggleMotion}
            >
              <Activity />
            </button>
            <button
              type="button"
              className="icon"
              title={sound ? "Mute sound" : "Enable sound"}
              aria-label={sound ? "Mute sound" : "Enable sound"}
              aria-pressed={sound}
              onClick={toggleSound}
            >
              {sound ? <Volume2 /> : <VolumeX />}
            </button>
            {!studio && (
              <Button disabled={!ready} onClick={() => open()}>
                Open Studio <ArrowUpRight />
              </Button>
            )}
          </div>
        </div>
      </header>
      {ready ? <Outlet /> : <p role="status">Loading projects…</p>}
      {projects && (
        <Suspense fallback="Loading projects…">
          <Projects
            onOpen={() => {
              setProjects(false)
              void navigate({ to: "/studio" })
            }}
            onClose={() => setProjects(false)}
          />
        </Suspense>
      )}
    </>
  )
}
const root = createRootRoute({ component: Shell })
const router = createRouter({
  history: createHashHistory(),
  routeTree: root.addChildren([
    createRoute({ getParentRoute: () => root, path: "/", component: Gallery }),
    createRoute({
      getParentRoute: () => root,
      path: "/studio",
      component: () => (
        <Suspense fallback="Loading studio…">
          <Editor />
        </Suspense>
      ),
    }),
  ]),
})
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
)
