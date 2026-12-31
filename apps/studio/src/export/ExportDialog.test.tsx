// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { createLayer, type Project } from "@dopamine-studio/schema"
import { ExportDialog } from "@/export/ExportDialog"
import { i18n } from "@/i18n"
import { updateTheme } from "@/preferences"

const project: Project = {
  schemaVersion: 1,
  id: "task-finish",
  name: "Task finish",
  trigger: "success",
  effects: [],
}

beforeEach(() => {
  if (!HTMLDialogElement.prototype.showModal) {
    Object.defineProperties(HTMLDialogElement.prototype, {
      showModal: {
        configurable: true,
        value() {
          this.setAttribute("open", "")
        },
      },
      close: {
        configurable: true,
        value() {
          this.removeAttribute("open")
        },
      },
    })
  }
})

afterEach(async () => {
  cleanup()
  await i18n.changeLanguage("en")
  updateTheme("dark")
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  Reflect.deleteProperty(navigator, "clipboard")
})

describe("ExportDialog", () => {
  it("translates dialog controls independently of the output language", async () => {
    await i18n.changeLanguage("ja")
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    })

    render(<ExportDialog project={project} onClose={vi.fn()} />)
    expect(screen.getByRole("dialog", { name: "エフェクトを書き出す" })).toBeDefined()
    expect(screen.getByLabelText<HTMLSelectElement>("出力言語").value).toBe("en")
    fireEvent.click(screen.getByRole("button", { name: "コピー" }))
    expect(await screen.findByText("クリップボードにコピーしました。")).toBeDefined()
    expect(writeText).toHaveBeenCalledWith(expect.stringContaining("Implementation"))
  })

  it("copies the updated context and reports success", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    })
    render(<ExportDialog project={project} onClose={vi.fn()} />)

    const dialog = screen.getByRole("dialog", { name: "Export effect" })
    expect(dialog.hasAttribute("open")).toBe(true)
    fireEvent.change(screen.getByLabelText("Implementation target"), {
      target: { value: "Complete task button" },
    })
    fireEvent.change(screen.getByLabelText("Trigger"), { target: { value: "error" } })
    fireEvent.click(screen.getByRole("button", { name: "Copy" }))

    await waitFor(() => expect(screen.getByRole("status").textContent).toMatch(/copied/i))
    expect(writeText).toHaveBeenCalledWith(expect.stringContaining("Complete task button"))
    expect(writeText).toHaveBeenCalledWith(expect.stringContaining("Only after the action fails"))
  })

  it("explains in both languages that CSS omits the enabled sound layers", async () => {
    const withSound = { ...project, effects: [createLayer("motion"), createLayer("sound")] }
    render(<ExportDialog project={withSound} onClose={vi.fn()} />)
    const css = screen.getByRole<HTMLButtonElement>("button", { name: "CSS" })
    expect(css.disabled).toBe(false)
    expect(screen.queryByText("Sound layers are omitted from CSS exports.")).toBeNull()
    fireEvent.click(css)
    expect(screen.getByText("Sound layers are omitted from CSS exports.")).toBeDefined()
    await i18n.changeLanguage("ja")
    expect(await screen.findByText("CSS 書き出しでは音声レイヤーを省略します。")).toBeDefined()
  })

  it("switches formats, offers a JSON download after copy fails and closes with Escape", async () => {
    const onClose = vi.fn()
    const writeText = vi.fn().mockRejectedValue(new Error("Clipboard unavailable"))
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    })
    const createObjectURL = vi.fn().mockReturnValue("blob:export")
    const revokeObjectURL = vi.fn()
    vi.stubGlobal("URL", Object.assign(class extends URL {}, { createObjectURL, revokeObjectURL }))
    const download = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      expect(this.download).toBe("task-finish.json")
    })

    render(<ExportDialog project={project} onClose={onClose} />)
    expect(screen.getByRole<HTMLButtonElement>("button", { name: "CSS" }).disabled).toBe(true)
    fireEvent.click(screen.getByRole("button", { name: "JSON" }))
    expect(screen.queryByLabelText("Implementation target")).toBeNull()
    fireEvent.click(screen.getByRole("button", { name: "Copy" }))
    await waitFor(() => expect(screen.getByRole("status").textContent).toMatch(/could not copy/i))
    expect(JSON.parse(writeText.mock.calls[0][0])).toEqual(project)

    fireEvent.click(screen.getByRole("button", { name: "Download" }))
    expect(createObjectURL).toHaveBeenCalledWith(expect.any(Blob))
    expect(download).toHaveBeenCalledOnce()
    await waitFor(() => expect(revokeObjectURL).toHaveBeenCalledWith("blob:export"))

    fireEvent(screen.getByRole("dialog"), new Event("cancel", { cancelable: true }))
    expect(onClose).toHaveBeenCalledOnce()
  })
})
