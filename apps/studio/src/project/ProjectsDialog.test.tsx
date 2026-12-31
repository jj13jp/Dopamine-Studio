// @vitest-environment jsdom
import "fake-indexeddb/auto"
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react"
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest"
import { ProjectsDialog } from "@/project/ProjectsDialog"
import { studioDatabase } from "@/project/database"
import { i18n } from "@/i18n"

beforeAll(() => {
  // jsdom does not implement native dialog presentation.
  Object.defineProperties(HTMLDialogElement.prototype, {
    showModal: {
      configurable: true,
      value(this: HTMLDialogElement) {
        this.open = true
      },
    },
    close: {
      configurable: true,
      value(this: HTMLDialogElement) {
        this.open = false
      },
    },
  })
})

afterEach(async () => {
  cleanup()
  await studioDatabase.projects.clear()
  await i18n.changeLanguage("en")
})

describe("ProjectsDialog", () => {
  it("creates a named project and opens it in the editor", async () => {
    const onOpen = vi.fn()
    render(<ProjectsDialog onOpen={onOpen} onClose={vi.fn()} />)
    fireEvent.change(screen.getByRole("textbox", { name: "Project name" }), {
      target: { value: "A new success effect" },
    })
    fireEvent.click(screen.getByRole("button", { name: "Create project" }))
    await waitFor(() => expect(onOpen).toHaveBeenCalledOnce())
    await waitFor(async () => {
      expect((await studioDatabase.listProjects())[0]?.project.name).toBe("A new success effect")
    })
  })

  it("confirms before deleting a saved project", async () => {
    await studioDatabase.saveProject({
      schemaVersion: 1,
      id: "saved",
      name: "Saved effect",
      trigger: "click",
      effects: [],
    })
    render(<ProjectsDialog onOpen={vi.fn()} onClose={vi.fn()} />)
    const dialog = screen.getByRole("dialog", { name: "Projects" })
    fireEvent.click(await within(dialog).findByRole("button", { name: "Delete Saved effect" }))
    expect(await studioDatabase.projects.get("saved")).toBeDefined()
    fireEvent.click(within(dialog).getByRole("button", { name: "Cancel" }))
    expect(await studioDatabase.projects.get("saved")).toBeDefined()
    fireEvent.click(within(dialog).getByRole("button", { name: "Delete Saved effect" }))
    fireEvent.click(within(dialog).getByRole("button", { name: "Delete project" }))
    await within(dialog).findByText("No saved projects yet.")
    expect(await studioDatabase.projects.get("saved")).toBeUndefined()
  })
})

it("localizes the confirmation around an unchanged user project name", async () => {
  const name = "<img src=x> & {{name}}"
  await studioDatabase.saveProject({
    schemaVersion: 1,
    id: "markup",
    name,
    trigger: "click",
    effects: [],
  })
  render(<ProjectsDialog onOpen={vi.fn()} onClose={vi.fn()} />)
  const dialog = screen.getByRole("dialog", { name: "Projects" })
  fireEvent.click(await within(dialog).findByRole("button", { name: "Delete " + name }))
  const strong = dialog.querySelector("strong")
  expect(strong?.textContent).toBe(name)
  expect(strong?.parentElement?.textContent).toBe("Delete " + name + " from this browser?")
  expect(dialog.querySelector("img")).toBeNull()
  await act(async () => {
    await i18n.changeLanguage("ja")
  })
  expect(dialog.querySelector("strong")?.parentElement?.textContent).toBe(
    "このブラウザーから " + name + " を削除しますか？",
  )
  expect(dialog.querySelector("img")).toBeNull()
})
