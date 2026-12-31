import type { TFunction } from "i18next"
import { en, i18n, hasKey } from "@/i18n"
import { useEffect, useState } from "react"
import { useTranslation } from "react-i18next"
import {
  Bookmark,
  Search,
  ArrowUpRight,
  CodeXml,
  Sparkles,
  SlidersHorizontal,
  Play,
  Check,
} from "lucide-react"
import { presets } from "@dopamine-studio/presets"
import { useEffectPlayer } from "@dopamine-studio/react"
import type { Project } from "@dopamine-studio/schema"
import { useStudio } from "@/project/store"
import { localizeProjectStatus } from "@/project/status"
import { Share, useOpen } from "@/actions"
import { Target, theme } from "@/gallery/Target"
import { Wave } from "@/gallery/Wave"
function presetName(t: TFunction, project: Project) {
  return hasKey(en.gallery.presetNames, project.id)
    ? t(`gallery.presetNames.${project.id}`)
    : project.name
}
function categoryName(t: TFunction, category: string) {
  return hasKey(en.gallery.categories, category) ? t(`gallery.categories.${category}`) : category
}
const japanese = i18n.getFixedT("ja")
const repository: string | undefined = import.meta.env.VITE_REPOSITORY_URL
const demo: Project = {
  ...presets[1].project,
  effects: presets[1].project.effects.map((l) =>
    l.type === "particles"
      ? { ...l, config: { ...l.config, count: 120, color: "#bd91ff", speed: 330, shape: "star" } }
      : l.type === "glow"
        ? { ...l, config: { ...l.config, color: "#9862ff" } }
        : l,
  ),
}
function Preview({ project, hero = false }: { project: Project; hero?: boolean }) {
  const { t } = useTranslation()
  const name = presetName(t, project)
  const sound = useStudio((s) => s.sound),
    reducedMotion = useStudio((s) => s.reducedMotion)
  const [playing, set] = useState(false)
  useEffect(() => set(false), [sound, reducedMotion, project])
  const { play, ref } = useEffectPlayer<HTMLButtonElement>(project, {
    sound,
    reducedMotion,
    onComplete: () => set(false),
  })
  return (
    <button
      {...(hero ? { className: "try" } : theme(project))}
      ref={ref}
      aria-label={hero ? t("gallery.tryEffect") : t("gallery.playPreset", { name })}
      onClick={() => {
        set(true)
        play()
      }}
    >
      {hero ? (
        <>
          {playing ? <Check /> : <Sparkles fill="white" />}
          {playing ? t("gallery.played") : t("gallery.tryItOut")}
        </>
      ) : (
        <Target project={project} />
      )}
      <span className="sr-only" role="status">
        {playing ? t("gallery.playingPreset", { name }) : ""}
      </span>
    </button>
  )
}
const categories = ["All", ...new Set(presets.map((p) => p.category)), "Saved"]
export function Gallery() {
  const { t } = useTranslation()
  const [category, filter] = useState("All"),
    [query, search] = useState("")
  const [shared, share] = useState<Project>()
  const favorites = useStudio((s) => s.favorites),
    toggle = useStudio((s) => s.toggleFavorite)
  const open = useOpen()
  const status = useStudio((s) => s.status)
  const items = presets.filter(
    (p) =>
      (category === "All" ||
        p.category === category ||
        (category === "Saved" && favorites.includes(p.project.id))) &&
      [
        p.project.name,
        p.category,
        ...p.tags,
        presetName(japanese, p.project),
        categoryName(japanese, p.category),
        ...p.tags.map((tag) => japanese(`layers.types.${tag}`)),
      ]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  )
  return (
    <main className="wrap home">
      {status.startsWith("Could not") && (
        <p role="alert">
          {localizeProjectStatus(t, status)}
          {t("gallery.backupHint")}
        </p>
      )}
      <section className="hero">
        <div>
          <h1>
            {t("gallery.makeInterfaces")}
            <br />
            <em>{t("gallery.feelAlive")}</em>
          </h1>
          <p>
            {t("gallery.heroDescription")}
            <br className="wide" /> {t("gallery.heroDescriptionEnd")}
          </p>
        </div>
        <div className="art">
          <Wave />
          <Preview project={demo} hero />
        </div>
      </section>
      <section aria-label={t("gallery.presetGallery")}>
        <div className="galleryHead">
          <h2>
            {t("gallery.presets")} <small>{items.length}</small>
          </h2>
          <label className="search">
            <Search />
            <input
              type="search"
              placeholder={t("gallery.search")}
              aria-label={t("gallery.searchPresets")}
              value={query}
              onChange={(e) => search(e.target.value)}
            />
          </label>
        </div>
        <div className="categories">
          {categories.map((c) => (
            <button type="button" key={c} aria-pressed={category === c} onClick={() => filter(c)}>
              {c === "Saved" && <Bookmark />}
              {categoryName(t, c)}
            </button>
          ))}
        </div>
        <div className="cards">
          {items.map(({ project, tags }) => {
            const { id } = project
            const name = presetName(t, project)
            const saved = favorites.includes(id)
            return (
              <article key={id} style={theme(project).style}>
                <div className="stage">
                  <button
                    type="button"
                    className="icon favorite"
                    aria-label={t("gallery.favoritePreset", { name })}
                    aria-pressed={saved}
                    onClick={() => toggle(id)}
                  >
                    <Bookmark fill={saved ? "currentColor" : "none"} />
                  </button>
                  <div className="dust" aria-hidden="true">
                    {Array.from({ length: 24 }, (_, i) => (
                      <i
                        key={i}
                        style={{
                          transform: `rotate(${i * 137}deg) translateX(${46 + (i % 6) * 10}px) scale(${0.4 + (i % 4) * 0.25})`,
                        }}
                      />
                    ))}
                  </div>
                  <Preview project={project} />
                </div>
                <footer>
                  <button
                    type="button"
                    className="cardTitle"
                    aria-label={t("gallery.editPreset", { name })}
                    onClick={() => open(project)}
                  >
                    {name}
                    <ArrowUpRight />
                  </button>
                  <button
                    type="button"
                    className="icon"
                    title={t("gallery.export")}
                    aria-label={t("gallery.exportPreset", { name })}
                    onClick={(event) => {
                      event.currentTarget.focus({ preventScroll: true })
                      share(project)
                    }}
                  >
                    <CodeXml />
                  </button>
                  <div className="tags">
                    {tags.map((tag) => t(`layers.types.${tag}`)).join("  ·  ")}
                  </div>
                </footer>
              </article>
            )
          })}
        </div>
        {!items.length && (
          <p className="empty">
            {t("gallery.noMatchingPresets")}{" "}
            <button
              type="button"
              onClick={() => {
                filter("All")
                search("")
              }}
            >
              {t("gallery.showAll")}
            </button>
          </p>
        )}
      </section>
      <section className="steps">
        <div>
          <Play />
          {t("gallery.playAPreset")}
        </div>
        <div>
          <SlidersHorizontal />
          {t("gallery.editLayersInStudio")}
        </div>
        <div>
          <CodeXml />
          {t("gallery.exportInstructions")}
        </div>
        <a className="underline" href="/examples/runtime/">
          {t("gallery.runtimeExample")}
        </a>
        {repository && /^https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/?$/.test(repository) && (
          <a className="underline" href={repository}>
            GitHub
          </a>
        )}
      </section>
      {shared && <Share project={shared} onClose={() => share(undefined)} />}
    </main>
  )
}
