import { expect, test } from "@playwright/test"

test.use({ viewport: { width: 320, height: 640 }, hasTouch: true, actionTimeout: 5000 })

test("Japanese gallery categories and header controls stay usable on a narrow phone", async ({
  page,
}) => {
  await page.goto("/")
  const header = page.getByRole("banner")
  await header.getByRole("button", { name: "Switch to Japanese" }).tap()
  const categories = page.locator(".categories")
  await expect(categories.getByRole("button", { name: "お気に入り", exact: true })).toBeInViewport()
  const dimensions = await categories.evaluate((element) => ({
    content: element.scrollWidth,
    available: element.clientWidth,
    heights: Array.from(element.querySelectorAll("button"), (button) => button.offsetHeight),
  }))
  expect(dimensions.content).toBe(dimensions.available)
  expect(Math.max(...dimensions.heights)).toBeLessThan(56)
  const button = await header.getByRole("button", { name: "英語に切り替える" }).boundingBox()
  expect(button?.width).toBeCloseTo(44, 1)
  expect(button?.height).toBeCloseTo(44, 1)
})

test("mobile Studio exposes layer creation, inspection, and preview", async ({
  page,
  browserName,
}) => {
  await page.goto("/")
  await page.getByRole("button", { name: "Open Studio" }).tap()
  await expect(page.getByRole("button", { name: "Play preview" })).toBeInViewport()
  const panels = await page.locator(".workspace").evaluate((element) => {
    function bounds(selector: string) {
      const panel = element.querySelector(selector)?.getBoundingClientRect()
      return { top: panel?.top ?? -1, bottom: panel?.bottom ?? -1, width: panel?.width ?? 0 }
    }
    return { preview: bounds(".playback-panel"), layers: bounds(".layers-panel") }
  })
  expect(panels.preview.width).toBeCloseTo(320, 1)
  expect(panels.layers.width).toBeCloseTo(320, 1)
  expect(panels.layers.top).toBeGreaterThanOrEqual(panels.preview.bottom - 0.1)
  await page.getByRole("button", { name: "Export", exact: true }).focus()
  // WebKit uses Option-Tab to include all controls in keyboard navigation.
  await page.keyboard.press(browserName === "webkit" ? "Alt+Tab" : "Tab")
  await expect(page.getByRole("button", { name: "Play preview" })).toBeFocused()
  await page.getByLabel("Add layer").selectOption("counter")
  const inspector = page.locator(".inspector")
  const to = inspector.getByRole("spinbutton", { name: "To", exact: true })
  await to.fill("240")
  await to.press("Enter")
  await expect(to).toHaveValue("240")
  await page.getByRole("button", { name: "Undo" }).tap()
  await expect(to).toHaveValue("100")
})

test("Japanese project actions and export controls fit a short phone display", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 })
  await page.goto("/")
  await page.getByRole("button", { name: "Switch to Japanese" }).tap()
  await page.getByRole("button", { name: "プロジェクト", exact: true }).tap()
  const projects = page.getByRole("dialog", { name: "プロジェクト", exact: true })
  await projects.getByRole("textbox", { name: "プロジェクト名" }).fill("スマホのプロジェクト")
  await expect(projects.getByRole("button", { name: "プロジェクトを作成" })).toBeInViewport()
  expect(await projects.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
  await projects.getByRole("button", { name: "プロジェクトを作成" }).tap()

  await page.getByRole("button", { name: "書き出し", exact: true }).tap()
  const output = page.getByRole("dialog", { name: "エフェクトを書き出す" })
  const copy = output.getByRole("button", { name: "コピー", exact: true })
  await expect(copy).toBeInViewport({ ratio: 1 })
  await output.getByRole("button", { name: "JSON", exact: true }).tap()
  const editor = output.locator(".cm-editor")
  await expect(editor).toBeAttached()
  const widths = await output.evaluate((el) => ({
    dialog: el.clientWidth,
    code: el.querySelector(".cm-editor")?.clientWidth ?? Infinity,
  }))
  expect(widths.code).toBeLessThanOrEqual(widths.dialog)
  await expect(output.getByRole("button", { name: "ダウンロード", exact: true })).toBeInViewport({
    ratio: 1,
  })
})
