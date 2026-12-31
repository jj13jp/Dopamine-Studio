import { describe, expect, it } from "vitest"
import type { Project } from "@dopamine-studio/schema"
import { importProject, maxImportBytes } from "@/project/import"

const project: Project = {
  schemaVersion: 1,
  id: "shared-project",
  name: "Shared project",
  trigger: "click",
  effects: [],
}

describe("project JSON import", () => {
  it("makes a local copy with a new id", async () => {
    const file = new Blob([JSON.stringify(project)])
    const imported = await importProject(file)
    expect(imported.id).not.toBe(project.id)
    expect({ ...imported, id: project.id }).toEqual(project)
  })

  it.each(["like", "like_previous"])("keeps the preview identity of %s", async (id) => {
    const file = new Blob([JSON.stringify({ ...project, id })])
    const imported = await importProject(file)
    expect(imported.id).toMatch(/^like_[0-9a-f-]{36}$/)
    expect(imported.id).not.toBe(id)
  })

  it("rejects oversized, malformed, or unsupported JSON", async () => {
    await expect(importProject(new Blob(["x".repeat(maxImportBytes + 1)]))).rejects.toThrow("1 MB")
    await expect(importProject(new Blob(["{"]))).rejects.toThrow("valid JSON")
    await expect(
      importProject(new Blob([JSON.stringify({ ...project, schemaVersion: 2 })])),
    ).rejects.toThrow("schema version")
    await expect(
      importProject(new Blob([JSON.stringify({ ...project, effects: Array(25).fill({}) })])),
    ).rejects.toThrow("invalid")
  })
})

it("localized import errors keep schema paths in the requested UI language", async () => {
  await expect(importProject(new Blob(["{"]), "ja")).rejects.toThrow(
    "ファイルの内容が有効な JSON ではありません。",
  )
  await expect(
    importProject(new Blob([JSON.stringify({ ...project, trigger: "invalid" })]), "ja"),
  ).rejects.toThrow("プロジェクト内の「trigger」が無効です。")
})
