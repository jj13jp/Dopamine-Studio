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
import {
  Volume2,
  VolumeX,
  ArrowUpRight,
  FolderOpen,
  Activity,
  Grid2X2,
  Moon,
  Sun,
} from "lucide-react"
import { useOpen } from "@/actions"
import {
  localize,
  syncPreferencesToDocument,
  updatePreferences,
  useLanguage,
  useTheme,
} from "@/preferences"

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
  const language = useLanguage()
  const t = (en: string, ja: string) => localize(language, en, ja)
  const theme = useTheme()
  const nextTheme = theme === "dark" ? "light" : "dark"
  const nextLanguage = language === "en" ? "ja" : "en"
  const languageLabel = t("Switch to Japanese", "英語に切り替える")
  const themeLabel =
    nextTheme === "light"
      ? t("Switch to light mode", "ライトモードに切り替える")
      : t("Switch to dark mode", "ダークモードに切り替える")
  const reduceLabel = t("Reduce motion", "動きを抑える")

  const studio = useRouterState({ select: (s) => s.location.pathname === "/studio" })
  const [projects, setProjects] = useState(false)
  const init = useStudio((s) => s.init),
    ready = useStudio((s) => s.ready)
  const sound = useStudio((s) => s.sound),
    toggleSound = useStudio((s) => s.toggleSound)
  const soundLabel = sound ? t("Mute sound", "音を消す") : t("Enable sound", "音を有効にする")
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
              {t("Presets", "プリセット")}
            </Link>
            <button type="button" disabled={!ready} onClick={() => setProjects(true)}>
              <FolderOpen />
              {t("Projects", "プロジェクト")}
            </button>
          </nav>
          <div className="tools">
            <button
              type="button"
              className="icon"
              title={reduceLabel}
              aria-label={reduceLabel}
              aria-pressed={reduced}
              onClick={toggleMotion}
            >
              <Activity />
            </button>
            <button
              type="button"
              className="icon"
              title={soundLabel}
              aria-label={soundLabel}
              aria-pressed={sound}
              onClick={toggleSound}
            >
              {sound ? <Volume2 /> : <VolumeX />}
            </button>
            <button
              type="button"
              className="icon language-toggle"
              title={languageLabel}
              aria-label={languageLabel}
              onClick={() => updatePreferences({ language: nextLanguage })}
            >
              <span lang={nextLanguage}>{nextLanguage === "ja" ? "日本語" : "EN"}</span>
            </button>
            <button
              type="button"
              className="icon"
              title={themeLabel}
              aria-label={themeLabel}
              onClick={() => updatePreferences({ theme: nextTheme })}
            >
              {nextTheme === "light" ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}
            </button>
          </div>
          {!studio && (
            <Button className="studio-cta" disabled={!ready} onClick={() => open()}>
              {t("Open Studio", "スタジオを開く")} <ArrowUpRight />
            </Button>
          )}
        </div>
      </header>
      {ready ? (
        <Outlet />
      ) : (
        <p role="status">{t("Loading projects…", "プロジェクトを読み込み中…")}</p>
      )}
      {projects && (
        <Suspense fallback={t("Loading projects…", "プロジェクトを読み込み中…")}>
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
function StudioRoute() {
  const language = useLanguage()
  return (
    <Suspense fallback={localize(language, "Loading studio…", "スタジオを読み込み中…")}>
      <Editor />
    </Suspense>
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
      component: StudioRoute,
    }),
  ]),
})
const unsubscribe = syncPreferencesToDocument()
import.meta.hot?.dispose(unsubscribe)
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
)
