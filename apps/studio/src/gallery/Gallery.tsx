import { useEffect, useState } from "react"
import { localize, useLanguage } from "@/preferences"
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
const japanesePresetNames: Record<string, string> = {
  like: "いいねポップ",
  success: "成功バースト",
  reward: "報酬 XP",
  spring: "スプリングボタン",
  error: "エラーシェイク",
  confetti: "紙吹雪",
  star: "回転する星",
  pulse: "ネオンパルス",
  level: "レベルアップ",
  ping: "やさしいチャイム",
}

const japaneseCategories: Record<string, string> = {
  All: "すべて",
  Social: "ソーシャル",
  Feedback: "フィードバック",
  Rewards: "報酬",
  Buttons: "ボタン",
  Saved: "お気に入り",
}

const japaneseTags: Record<string, string> = {
  motion: "モーション",
  particles: "パーティクル",
  glow: "発光",
  sound: "サウンド",
  counter: "カウンター",
}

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
  const language = useLanguage()
  const name = localize(language, project.name, japanesePresetNames[project.id] ?? project.name)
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
      aria-label={
        hero
          ? localize(language, "Try effect", "エフェクトを試す")
          : localize(language, "Play " + name, name + "を再生")
      }
      onClick={() => {
        set(true)
        play()
      }}
    >
      {hero ? (
        <>
          {playing ? <Check /> : <Sparkles fill="white" />}
          {playing
            ? localize(language, "Played!", "再生しました！")
            : localize(language, "Try it out", "試してみる")}
        </>
      ) : (
        <Target project={project} />
      )}
      <span className="sr-only" role="status">
        {playing ? localize(language, "Playing " + name, name + "を再生中") : ""}
      </span>
    </button>
  )
}
const categories = ["All", ...new Set(presets.map((p) => p.category)), "Saved"]
export function Gallery() {
  const language = useLanguage()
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
        japanesePresetNames[p.project.id],
        japaneseCategories[p.category],
        ...p.tags.map((tag) => japaneseTags[tag]),
      ]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  )
  return (
    <main className="wrap home">
      {status.startsWith("Could not") && (
        <p role="alert">
          {localizeProjectStatus(language, status)}
          {localize(
            language,
            ". Export JSON to keep a backup.",
            "。JSON を書き出してバックアップしてください。",
          )}
        </p>
      )}
      <section className="hero">
        <div>
          <h1>
            {localize(language, "Make interfaces", "インターフェースに")}
            <br />
            <em>{localize(language, "feel alive.", "動きと手応えを。")}</em>
          </h1>
          <p>
            {localize(
              language,
              "Design, preview, and export micro-interactions",
              "操作に応える小さな演出を作成し、プレビュー。",
            )}
            <br className="wide" />{" "}
            {localize(
              language,
              "for your apps. No code required.",
              "コードを書かずにアプリ向けに書き出せます。",
            )}
          </p>
        </div>
        <div className="art">
          <Wave />
          <Preview project={demo} hero />
        </div>
      </section>
      <section aria-label={localize(language, "Preset gallery", "プリセットギャラリー")}>
        <div className="galleryHead">
          <h2>
            {localize(language, "Presets", "プリセット")} <small>{items.length}</small>
          </h2>
          <label className="search">
            <Search />
            <input
              type="search"
              placeholder={localize(language, "Search presets…", "プリセットを検索…")}
              aria-label={localize(language, "Search presets", "プリセットを検索")}
              value={query}
              onChange={(e) => search(e.target.value)}
            />
          </label>
        </div>
        <div className="categories">
          {categories.map((c) => (
            <button type="button" key={c} aria-pressed={category === c} onClick={() => filter(c)}>
              {c === "Saved" && <Bookmark />}
              {localize(language, c, japaneseCategories[c] ?? c)}
            </button>
          ))}
        </div>
        <div className="cards">
          {items.map(({ project, tags }) => {
            const { id } = project
            const name = localize(language, project.name, japanesePresetNames[id] ?? project.name)
            const saved = favorites.includes(id)
            return (
              <article key={id} style={theme(project).style}>
                <div className="stage">
                  <button
                    type="button"
                    className="icon favorite"
                    aria-label={localize(language, "Favorite " + name, name + "のお気に入り")}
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
                    aria-label={localize(language, "Edit " + name, name + "を編集")}
                    onClick={() => open(project)}
                  >
                    {name}
                    <ArrowUpRight />
                  </button>
                  <button
                    type="button"
                    className="icon"
                    title={localize(language, "Export", "書き出し")}
                    aria-label={localize(language, "Export " + name, name + "を書き出す")}
                    onClick={() => share(project)}
                  >
                    <CodeXml />
                  </button>
                  <div className="tags">
                    {tags
                      .map((tag) => localize(language, tag, japaneseTags[tag] ?? tag))
                      .join("  ·  ")}
                  </div>
                </footer>
              </article>
            )
          })}
        </div>
        {!items.length && (
          <p className="empty">
            {localize(language, "No matching presets.", "一致するプリセットがありません。")}{" "}
            <button
              type="button"
              onClick={() => {
                filter("All")
                search("")
              }}
            >
              {localize(language, "Show all", "すべて表示")}
            </button>
          </p>
        )}
      </section>
      <section className="steps">
        <div>
          <Play />
          {localize(language, "Play a preset", "プリセットを再生")}
        </div>
        <div>
          <SlidersHorizontal />
          {localize(language, "Edit layers in Studio", "Studio でレイヤーを編集")}
        </div>
        <div>
          <CodeXml />
          {localize(
            language,
            "Export React, JSON or instructions for your AI agent",
            "React、JSON、AI エージェント向けの指示を書き出す",
          )}
        </div>
        <a className="underline" href="/examples/runtime/">
          {localize(language, "Runtime example", "ランタイムのサンプル")}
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
