import { expect, test, type Page } from "@playwright/test"

async function mockAudio(page: Page) {
  await page.addInitScript(() => {
    const parameter = { setValueAtTime() {}, linearRampToValueAtTime() {} }
    let starts = 0
    let stops = 0
    class AudioContextStub {
      state = "running"
      currentTime = 0
      destination = {}
      createGain() {
        return { gain: parameter, connect() {}, disconnect() {} }
      }
      createOscillator() {
        return {
          frequency: parameter,
          connect() {},
          disconnect() {},
          start(at: number) {
            document.documentElement.dataset.audioStarts = String(++starts)
            document.documentElement.dataset.audioStartTime = String(at)
          },
          stop(at?: number) {
            if (at === undefined) document.documentElement.dataset.audioStops = String(++stops)
          },
        }
      }
      async close() {
        this.state = "closed"
      }
    }
    Object.defineProperty(window, "AudioContext", { value: AudioContextStub })
  })
}

test("an audio-only preview explains mute and waits for explicit playback", async ({ page }) => {
  await mockAudio(page)
  await page.goto("/")
  await page.getByRole("button", { name: "Projects", exact: true }).click()
  const projects = page.getByRole("dialog")
  await projects.getByRole("textbox", { name: "Project name" }).fill("Audio only")
  await projects.getByRole("button", { name: "Create project" }).click()
  await page.getByLabel("Add layer").selectOption("sound")

  const preview = page.locator(".preview")
  const play = preview.getByRole("button", { name: "Play", exact: true })
  const html = page.locator("html")
  await expect(play).toBeDisabled()
  await expect(preview).toContainText("Preview sound is muted")
  await preview.getByRole("button", { name: "Enable sound", exact: true }).click()
  await expect(play).toBeEnabled()
  await expect(html).not.toHaveAttribute("data-audio-starts", /.+/)
  await play.click()
  await expect(html).toHaveAttribute("data-audio-starts", "1")
  await preview.getByRole("button", { name: "Mute sound", exact: true }).click()
  await expect(play).toBeDisabled()
})

test("a selected sound can be auditioned immediately and stopped without changing its timing", async ({
  page,
}) => {
  await mockAudio(page)
  await page.goto("/")
  await page.getByRole("button", { name: "Open Studio" }).click()
  await page.getByLabel("Add layer").selectOption("sound")
  const inspector = page.locator(".inspector")
  const start = inspector.getByRole("spinbutton", { name: "Start (ms)" })
  await start.fill("2000")
  await start.press("Enter")
  const duration = inspector.getByRole("spinbutton", { name: "Duration (ms)" })
  await duration.fill("5000")
  await duration.press("Enter")

  const html = page.locator("html")
  await inspector.getByRole("button", { name: "Enable sound" }).click()
  await expect(html).not.toHaveAttribute("data-audio-starts", /.+/)
  const audition = inspector.getByRole("button", { name: "Audition sound" })
  await audition.click()
  await expect(html).toHaveAttribute("data-audio-starts", "1")
  await expect(html).toHaveAttribute("data-audio-start-time", "0")
  await expect(start).toHaveValue("2000")
  await inspector.getByRole("button", { name: "Stop audition" }).click()
  await expect(html).toHaveAttribute("data-audio-stops", "1")
  await expect(audition).toBeVisible()
  await audition.click()
  await expect(html).toHaveAttribute("data-audio-starts", "2")
  await page.getByRole("banner").getByRole("button", { name: "Mute sound" }).click()
  await expect(html).toHaveAttribute("data-audio-stops", "2")
  await expect(inspector.getByRole("button", { name: "Enable sound" })).toBeVisible()

  const volume = inspector.getByRole("spinbutton", { name: "Volume" })
  await volume.fill("0")
  await volume.press("Enter")
  await expect(inspector).toContainText("Raise the volume above 0 to audition this layer.")
  await expect(inspector.getByRole("button", { name: "Enable sound" })).toHaveCount(0)
})
