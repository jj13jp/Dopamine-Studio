// @vitest-environment jsdom
import { useEffectPlayer } from "@dopamine-studio/react"
import type { Project } from "@dopamine-studio/schema"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { StrictMode } from "react"
import { afterEach, expect, it, vi } from "vitest"

const effect: Project = {
  schemaVersion: 1,
  id: "effect",
  name: "Effect",
  trigger: "click",
  effects: [
    {
      id: "motion",
      name: "Motion",
      type: "motion",
      enabled: true,
      startMs: 0,
      durationMs: 400,
      config: { property: "scale", keyframes: [1, 2], easing: "linear" },
    },
  ],
}

function Example({ onProgress }: { onProgress: (ms: number) => void }) {
  const { ref, play } = useEffectPlayer<HTMLButtonElement>(effect, { onProgress })
  return (
    <button type="button" ref={ref} onClick={play}>
      Go
    </button>
  )
}

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

it("updates callback props in Strict Mode and releases the player on unmount", () => {
  const requested = new Map<number, FrameRequestCallback>()
  let id = 0
  vi.spyOn(window.performance, "now").mockReturnValue(0)
  vi.spyOn(window, "requestAnimationFrame").mockImplementation((callback) => {
    requested.set(++id, callback)
    return id
  })
  vi.spyOn(window, "cancelAnimationFrame").mockImplementation((frame) => {
    requested.delete(frame)
  })
  const first = vi.fn()
  const second = vi.fn()
  const view = render(
    <StrictMode>
      <Example onProgress={first} />
    </StrictMode>,
  )
  const button = screen.getByRole("button", { name: "Go" })
  fireEvent.click(button)
  expect(first).toHaveBeenCalledWith(0)
  view.rerender(
    <StrictMode>
      <Example onProgress={second} />
    </StrictMode>,
  )
  const [pending] = requested.values()
  requested.clear()
  pending?.(200)
  expect(second).toHaveBeenCalledWith(200)
  expect(button.style.transform).toContain("scale(1.5)")
  view.unmount()
  expect(requested.size).toBe(0)
  expect(button.style.transform).toBe("")
})
