import { resolve } from "node:path"
import ts from "typescript"
import { describe, expect, it } from "vitest"
import { exportEffect, supportsCss } from "@dopamine-studio/exporter"
import { createLayer, projectSchema, type Project } from "@dopamine-studio/schema"

const project: Project = {
  schemaVersion: 1,
  id: "task-finish",
  name: "Task finish",
  trigger: "success",
  effects: [
    {
      id: "move",
      name: "Lift",
      enabled: true,
      type: "motion",
      startMs: 120,
      durationMs: 300,
      config: { property: "y", keyframes: [0, -8, 0], easing: "ease-out" },
    },
  ],
}

describe("exportEffect", () => {
  it("returns a deterministic re-importable JSON file", () => {
    const file = exportEffect(project, "json")
    expect(file.filename).toBe("task-finish.json")
    expect(projectSchema.parse(JSON.parse(file.content))).toEqual(project)
    expect(exportEffect(project, "json")).toEqual(file)
  })

  it("includes target, trigger, complete settings and integration instructions in Markdown", () => {
    const options = { target: "Complete button", trigger: "error", framework: "vanilla" } as const
    const file = exportEffect(project, "markdown", options)
    expect(file.content).toContain('## Target\n\n"Complete button"')
    expect(file.content).toContain("Only after the action fails")
    expect(file.content).toContain("createEffectPlayer")
    expect(file.content).toContain("existing business logic")
    const json = file.content.split("```json\n")[1].split("\n```")[0]
    expect(projectSchema.parse(JSON.parse(json))).toEqual({ ...project, trigger: "error" })
    expect(exportEffect(project, "markdown", options)).toEqual(file)
  })

  it("localizes the instructions and adds detail without requiring the runtime", () => {
    const file = exportEffect(project, "markdown", {
      language: "ja",
      runtime: false,
      detail: "detailed",
    })
    expect(file.content).toContain("実装対象")
    expect(file.content).toContain("Web Animations API")
    expect(file.content).toContain("120–420 ms")
    expect(file.content).not.toContain("@dopamine-studio/runtime")
  })

  it("generates valid, type-checked React code even with hostile strings in project names", () => {
    const title = 'X";\n</script>{weird}'
    const file = exportEffect({ ...project, name: title }, "react", { trigger: "error" })
    expect(file.filename).toBe("task-finish.tsx")
    expect(file.content).toMatch(/^"use client"\n/)
    expect(file.content).toContain('import { useEffectPlayer } from "@dopamine-studio/react"\n')
    expect(file.content).not.toMatch(/;$/m)
    expect(file.content).toContain('playOn("error")')
    expect(file.content).toContain(JSON.stringify(title))
    const fileName = resolve("packages/react/src/__generated_export.tsx")
    const options: ts.CompilerOptions = {
      module: ts.ModuleKind.ESNext,
      moduleResolution: ts.ModuleResolutionKind.Bundler,
      target: ts.ScriptTarget.ES2023,
      strict: true,
      customConditions: ["source"],
      jsx: ts.JsxEmit.ReactJSX,
      types: [],
      skipLibCheck: true,
      noEmit: true,
    }
    const host = ts.createCompilerHost(options)
    const readFile = host.readFile.bind(host)
    const fileExists = host.fileExists.bind(host)
    host.readFile = (path) => (path === fileName ? file.content : readFile(path))
    host.fileExists = (path) => path === fileName || fileExists(path)
    const compilation = ts.createProgram([fileName], options, host)
    expect(
      ts
        .getPreEmitDiagnostics(compilation)
        .map((item) => ts.flattenDiagnosticMessageText(item.messageText, "\n")),
    ).toEqual([])
  })

  it("supports CSS for a single enabled motion layer and includes reduced-motion handling", () => {
    const layer = project.effects[0]
    const withDisabled = {
      ...project,
      effects: [layer, { ...layer, id: "off", enabled: false }],
    }
    expect(supportsCss(withDisabled)).toBe(true)
    const file = exportEffect(withDisabled, "css")
    expect(file.content).toContain("50% { transform: translateY(-8px); }")
    expect(file.content).toContain("300ms ease-out 120ms")
    expect(file.content).toContain("animation-composition: add;")
    expect(file.content).toContain("@media (prefers-reduced-motion: reduce)")
    const multiple = { ...project, effects: [layer, { ...layer, id: "other" }] }
    expect(supportsCss(multiple)).toBe(false)
    expect(() => exportEffect(multiple, "css")).toThrow(/single enabled motion layer/i)
  })

  it("validates the project before exporting", () => {
    expect(() => exportEffect({ ...project, id: "break}out" }, "json")).toThrow()
  })

  it("exports only motion to CSS when the other enabled layers are sounds", () => {
    const withSound = { ...project, effects: [...project.effects, createLayer("sound")] }
    const withGlow = { ...withSound, effects: [...withSound.effects, createLayer("glow")] }
    expect(supportsCss(withSound)).toBe(true)
    expect(exportEffect(withSound, "css")).toEqual(exportEffect(project, "css"))
    expect(supportsCss(withGlow)).toBe(false)
  })
})
