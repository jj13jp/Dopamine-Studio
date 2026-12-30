// @vitest-environment jsdom
import { render, fireEvent, screen, within, cleanup } from "@testing-library/react"
import { afterEach, expect, test, vi } from "vitest"
import { createLayer } from "@dopamine-studio/schema"
import { Inspector } from "@/editor/Inspector"
import { updatePreferences } from "@/preferences"
afterEach(cleanup)
test("rejects invalid keyframes, applies valid values", () => {
  const change = vi.fn()
  render(<Inspector layer={createLayer("motion")} change={change} />)
  const input = screen.getByLabelText("Keyframes")
  fireEvent.change(input, { target: { value: "1,9,1" } })
  fireEvent.blur(input)
  expect(change).not.toHaveBeenCalled()
  expect(screen.getByRole("alert")).toBeTruthy()
  fireEvent.change(input, { target: { value: "1,2,1" } })
  fireEvent.blur(input)
  expect(change.mock.calls[0][0].config.keyframes).toEqual([1, 2, 1])
})

test("translates option labels without changing their stored values or user names", () => {
  updatePreferences({ language: "ja" })
  const change = vi.fn()
  const layer = { ...createLayer("motion"), name: "Chosen by user" }
  const view = render(<Inspector layer={layer} change={change} />)
  try {
    expect(screen.getByRole("heading", { name: "インスペクター" })).toBeTruthy()
    const property = screen.getByRole("combobox", { name: "プロパティ" })
    expect(within(property).getByRole("option", { name: "回転" }).getAttribute("value")).toBe(
      "rotate",
    )
    expect(screen.getByRole<HTMLInputElement>("textbox", { name: "レイヤー名" }).value).toBe(
      layer.name,
    )
    fireEvent.change(property, { target: { value: "rotate" } })
    expect(change).toHaveBeenCalledWith(
      expect.objectContaining({
        name: layer.name,
        config: expect.objectContaining({ property: "rotate" }),
      }),
    )
  } finally {
    view.unmount()
    updatePreferences({ language: "en" })
  }
})
