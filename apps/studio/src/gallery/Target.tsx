import {
  Heart,
  Check,
  Zap,
  Star,
  PartyPopper,
  TriangleAlert,
  Bell,
  ChevronsUp,
  MousePointer2,
  Sparkles,
} from "lucide-react"
import { localize, useLanguage } from "@/preferences"
import type { Project } from "@dopamine-studio/schema"
import { presets } from "@dopamine-studio/presets"
import type { CSSProperties } from "react"
export function theme(project: Project) {
  const id = project.id.split("_")[0]
  const color = presets.find((p) => p.project.id === id)?.color ?? "#ac88ff"
  return { className: "target " + id, style: { "--tint": color } as CSSProperties }
}
export function Target({ project }: { project: Project }) {
  const language = useLanguage()
  const counter = project.effects.find((l) => l.enabled && l.type === "counter")
  const value =
    counter?.type === "counter" ? <span data-counter="">{counter.config.from}</span> : null
  if (value)
    return (
      <>
        <Zap fill="currentColor" />
        {value} {project.id.startsWith("level") ? "LV" : "XP"}
      </>
    )
  switch (project.id.split("_")[0]) {
    case "like":
      return <Heart fill="currentColor" />
    case "success":
      return <Check strokeWidth={3.6} />
    case "error":
      return (
        <>
          <TriangleAlert />
          {localize(language, "Retry", "再試行")}
        </>
      )
    case "star":
      return <Star fill="currentColor" />
    case "ping":
      return <Bell fill="currentColor" />
    case "spring":
      return (
        <>
          <MousePointer2 fill="currentColor" />
          {localize(language, "Press me", "押してみる")}
        </>
      )
    case "confetti":
      return (
        <>
          <PartyPopper />
          {localize(language, "Celebrate", "お祝いする")}
        </>
      )
    case "level":
      return <ChevronsUp />
    default:
      return (
        <>
          <Sparkles />
          {localize(language, "Activate", "実行")}
        </>
      )
  }
}
