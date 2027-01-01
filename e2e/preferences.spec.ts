import { expect, test } from "@playwright/test"

test.use({ actionTimeout: 5000 })

test("the shared header stays above the gallery and mobile editor while scrolling", async ({
  page,
}) => {
  await page.goto("/")
  const header = page.getByRole("banner")
  const content = page.getByRole("main")
  async function checkHeader(width: number) {
    await page.setViewportSize({ width, height: 568 })
    await expect(content).toBeVisible()
    await page.evaluate(() => window.scrollTo(0, 0))
    const bottom = await header.evaluate((el) => el.getBoundingClientRect().bottom)
    expect((await content.boundingBox())?.y).toBeCloseTo(bottom, 0)
    await page.evaluate(() => window.scrollTo(0, 300))
    expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(0)
    expect((await header.boundingBox())?.y).toBe(0)
  }

  await checkHeader(1280)
  await header.getByRole("button", { name: "Switch to Japanese" }).click()
  await header.getByRole("button", { name: "スタジオを開く" }).click()
  await expect(page.getByRole("heading", { name: "タイムライン" })).toBeVisible()
  await checkHeader(320)
})

test("applies and restores Japanese and light mode across Studio screens", async ({ page }) => {
  await page.goto("/")
  const header = page.getByRole("banner")
  const language = header.getByRole("button", { name: "Switch to Japanese" })
  await expect(language).toHaveText("en")
  await language.click()
  await expect(header.getByRole("button", { name: "英語に切り替える" })).toHaveText("ja")
  await header.getByRole("button", { name: "ライトモードに切り替える" }).click()
  const root = page.locator("html")
  await expect(root).toHaveAttribute("lang", "ja")
  await expect(root).toHaveAttribute("data-theme", "light")
  await expect(root).toHaveCSS("color-scheme", "light")

  await expect(page.getByRole("navigation").getByRole("link", { name: "プリセット" })).toBeVisible()
  await page.getByRole("button", { name: "スタジオを開く" }).click()
  await expect(page.getByRole("heading", { name: "タイムライン" })).toBeVisible()
  await page.reload()
  await expect(root).toHaveAttribute("lang", "ja")
  await expect(root).toHaveAttribute("data-theme", "light")
  await expect(page.getByRole("heading", { name: "タイムライン" })).toBeVisible()

  await page.getByRole("button", { name: "書き出し", exact: true }).click()
  await expect(page.getByRole("dialog", { name: "エフェクトを書き出す" })).toBeVisible()
  await page.keyboard.press("Escape")
  await header.getByRole("button", { name: "ダークモードに切り替える" }).click()
  await header.getByRole("button", { name: "英語に切り替える" }).click()
  await expect(root).toHaveAttribute("lang", "en")
  await expect(language).toHaveText("en")
  await expect(root).toHaveCSS("color-scheme", "dark")
  await expect(page.getByRole("dialog")).toHaveCount(0)
})

test.describe("Japanese light mode on mobile", () => {
  test.use({ viewport: { width: 320, height: 844 }, hasTouch: true })

  test("header controls and project management fit the viewport", async ({ page }) => {
    await page.goto("/")
    const header = page.getByRole("banner")
    await header.getByRole("button", { name: "Switch to light mode" }).tap()
    await header.getByRole("button", { name: "Switch to Japanese" }).tap()
    await expect(header.getByRole("button", { name: "スタジオを開く" })).toBeInViewport()

    await page.getByRole("button", { name: "プロジェクト", exact: true }).click()
    const dialog = page.getByRole("dialog", { name: "プロジェクト", exact: true })
    await expect(dialog.getByRole("button", { name: "プロジェクトを作成" })).toBeVisible()
    const widths = await page.evaluate(() => ({
      content: document.documentElement.scrollWidth,
      viewport: document.documentElement.clientWidth,
    }))
    expect(widths.content).toBeLessThanOrEqual(widths.viewport)
  })
})

test("searches both preset languages and preserves names while the UI language changes", async ({
  page,
}) => {
  await page.goto("/")
  const search = page.getByRole("searchbox", { name: "Search presets" })
  await search.fill("いいねポップ")
  await expect(page.getByRole("button", { name: "Edit Like Pop" })).toBeVisible()
  await page.getByRole("button", { name: "Switch to Japanese" }).click()
  await expect(page.getByRole("button", { name: "いいねポップを編集" })).toBeVisible()
  await page.getByRole("searchbox", { name: "プリセットを検索" }).fill("Like Pop")
  await page.getByRole("button", { name: "いいねポップを編集" }).click()
  await expect(page.getByRole("textbox", { name: "プロジェクト", exact: true })).toHaveValue(
    "Like Pop",
  )
})
