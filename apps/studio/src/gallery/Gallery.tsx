import { useEffect, useState } from "react"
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
import { Share, useOpen } from "@/actions"
import { Target, theme } from "@/gallery/Target"
import { Wave } from "@/gallery/Wave"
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
      aria-label={hero ? "Try effect" : "Play " + project.name}
      onClick={() => {
        set(true)
        play()
      }}
    >
      {hero ? (
        <>
          {playing ? <Check /> : <Sparkles fill="white" />}
          {playing ? "Played!" : "Try it out"}
        </>
      ) : (
        <Target project={project} />
      )}
      <span className="sr-only" role="status">
        {playing ? "Playing " + project.name : ""}
      </span>
    </button>
  )
}
const categories = ["All", ...new Set(presets.map((p) => p.category)), "Saved"]
export function Gallery() {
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
      [p.project.name, p.category, ...p.tags]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  )
  return (
    <main className="wrap home">
      {status.startsWith("Could not") && (
        <p role="alert">{status}. Export JSON to keep a backup.</p>
      )}
      <section className="hero">
        <div>
          <h1>
            Make interfaces
            <br />
            <em>feel alive.</em>
          </h1>
          <p>
            Design, preview, and export micro-interactions
            <br className="wide" /> for your apps. No code required.
          </p>
        </div>
        <div className="art">
          <Wave />
          <Preview project={demo} hero />
        </div>
      </section>
      <section aria-label="Preset gallery">
        <div className="galleryHead">
          <h2>
            Presets <small>{items.length}</small>
          </h2>
          <label className="search">
            <Search />
            <input
              type="search"
              placeholder="Search presets…"
              aria-label="Search presets"
              value={query}
              onChange={(e) => search(e.target.value)}
            />
          </label>
        </div>
        <div className="categories">
          {categories.map((c) => (
            <button type="button" key={c} aria-pressed={category === c} onClick={() => filter(c)}>
              {c === "Saved" && <Bookmark />}
              {c}
            </button>
          ))}
        </div>
        <div className="cards">
          {items.map(({ project, tags }) => {
            const { id, name } = project
            const saved = favorites.includes(id)
            return (
              <article key={id} style={theme(project).style}>
                <div className="stage">
                  <button
                    type="button"
                    className="icon favorite"
                    aria-label={"Favorite " + name}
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
                    aria-label={"Edit " + name}
                    onClick={() => open(project)}
                  >
                    {name}
                    <ArrowUpRight />
                  </button>
                  <button
                    type="button"
                    className="icon"
                    title="Export"
                    aria-label={"Export " + name}
                    onClick={() => share(project)}
                  >
                    <CodeXml />
                  </button>
                  <div className="tags">{tags.join("  ·  ")}</div>
                </footer>
              </article>
            )
          })}
        </div>
        {!items.length && (
          <p className="empty">
            No matching presets.{" "}
            <button
              type="button"
              onClick={() => {
                filter("All")
                search("")
              }}
            >
              Show all
            </button>
          </p>
        )}
      </section>
      <section className="steps">
        <div>
          <Play />
          Play a preset
        </div>
        <div>
          <SlidersHorizontal />
          Edit layers in Studio
        </div>
        <div>
          <CodeXml />
          Export React, JSON or instructions for your AI agent
        </div>
        <a className="underline" href="/examples/runtime/">
          Runtime example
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
