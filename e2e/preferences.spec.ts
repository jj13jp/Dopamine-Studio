import { expect, test } from "@playwright/test"

test("applies and restores Japanese and light mode across Studio screens", async ({ page }) => {
  await page.goto("/")
  await page.getByRole("button", { name: "Settings", exact: true }).click()
  const preferences = page.getByRole("dialog", { name: "Settings" })
  await preferences.getByRole("combobox", { name: "Language", exact: true }).selectOption("ja")
  const settings = page.getByRole("dialog", { name: "設定" })
  await settings.getByRole("combobox", { name: "テーマ", exact: true }).selectOption("light")
  const root = page.locator("html")
  await expect(root).toHaveAttribute("lang", "ja")
  await expect(root).toHaveAttribute("data-theme", "light")
  await expect(root).toHaveCSS("color-scheme", "light")
  await settings.getByRole("button", { name: "閉じる" }).click()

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
  await page.getByRole("button", { name: "設定", exact: true }).click()
  await settings.getByRole("combobox", { name: "テーマ", exact: true }).selectOption("dark")
  await settings.getByRole("combobox", { name: "言語", exact: true }).selectOption("en")
  await expect(root).toHaveAttribute("lang", "en")
  await expect(root).toHaveCSS("color-scheme", "dark")
  await page.keyboard.press("Escape")
  await expect(page.getByRole("dialog")).toHaveCount(0)
})

test.describe("Japanese light mode on mobile", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true })

  test("settings and project management fit the viewport", async ({ page }) => {
    await page.goto("/")
    const settingsButton = page.getByRole("button", { name: "Settings", exact: true })
    await settingsButton.click()
    await page.getByRole("combobox", { name: "Theme", exact: true }).selectOption("light")
    await page.getByRole("combobox", { name: "Language", exact: true }).selectOption("ja")
    await page.getByRole("button", { name: "閉じる", exact: true }).click()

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
