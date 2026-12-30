import { expect, test } from "@playwright/test"

test("paints particles in a browser, releases the canvas, and enables native audio on request", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const start = OscillatorNode.prototype.start
    OscillatorNode.prototype.start = function (this: OscillatorNode, when?: number) {
      start.call(this, when)
      document.documentElement.dataset.audioState = this.context.state
    }
  })
  await page.goto("/")
  const play = page.getByRole("button", { name: "Play Success Burst" })
  const canvas = page.locator('body > canvas[aria-hidden="true"]')
  const html = page.locator("html")
  await play.click()
  await expect
    .poll(() =>
      canvas.evaluateAll((elements) => {
        const surface = elements[0]
        if (!(surface instanceof HTMLCanvasElement)) return false
        const frame = surface.getContext("2d")?.getImageData(0, 0, surface.width, surface.height)
        return frame?.data.some((value, index) => index % 4 === 3 && value !== 0) ?? false
      }),
    )
    .toBe(true)
  await expect(canvas).toHaveCount(0)
  await expect(html).not.toHaveAttribute("data-audio-state", /.+/)

  await page.getByRole("button", { name: "Enable sound" }).click()
  await play.click()
  await expect(html).toHaveAttribute("data-audio-state", "running")
  await expect(play.getByRole("status")).toBeEmpty()
  await expect(canvas).toHaveCount(0)
})

test("honors the operating system reduced-motion preference", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/")
  const play = page.getByRole("button", { name: "Play Success Burst" })
  const status = play.getByRole("status")
  await play.click()
  await expect(status).toContainText("Playing Success Burst")
  await expect(page.locator('body > canvas[aria-hidden="true"]')).toHaveCount(0)
  await expect(status).toBeEmpty()
  await expect(play).not.toHaveAttribute("style", /transform:/)
})

test("replays the same seeded particle frame at the same timeline position", async ({ page }) => {
  const time = new Date("2026-12-31T00:00:00Z")
  await page.clock.install({ time })
  await page.goto("/")
  const play = page.getByRole("button", { name: "Play Success Burst" })
  await expect(play).toBeVisible()
  await page.clock.pauseAt(new Date(time.getTime() + 10000))
  const canvas = page.locator('body > canvas[aria-hidden="true"]')

  async function sample() {
    await play.evaluate((button: HTMLButtonElement) => button.click())
    await page.clock.runFor(240)
    return canvas.evaluate((surface: HTMLCanvasElement) => {
      const frame = surface.getContext("2d")?.getImageData(0, 0, surface.width, surface.height)
      if (!frame) return null
      let checksum = 0
      for (const value of frame.data) checksum = (Math.imul(checksum, 31) + value) >>> 0
      return checksum
    })
  }

  const first = await sample()
  expect(first).toBeTruthy()
  expect(await sample()).toBe(first)
})

test("changing sound cancels the active preview indicator", async ({ page }) => {
  await page.goto("/")
  const demo = page.getByLabel("Try effect")
  await demo.click()
  await page.getByLabel("Enable sound").click()
  await expect(demo).toContainText("Try it out", { timeout: 1500 })
})
