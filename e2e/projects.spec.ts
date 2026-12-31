import { readFile } from "node:fs/promises"
import { expect, test, type Locator, type Page } from "@playwright/test"

async function showProjects(page: Page) {
  await page.getByRole("button", { name: "Projects", exact: true }).click()
  const dialog = page.getByRole("dialog", { name: "Projects", exact: true })
  await expect(dialog).toBeVisible()
  return dialog
}

async function openFileChooser(page: Page, dialog: Locator) {
  const chooser = page.waitForEvent("filechooser")
  await dialog.getByRole("button", { name: "Import JSON" }).click()
  return chooser
}

async function downloadJson(page: Page, dialog: Locator, path: string) {
  await dialog.getByRole("button", { name: "JSON", exact: true }).click()
  const download = page.waitForEvent("download")
  await dialog.getByRole("button", { name: "Download" }).click()
  const file = await download
  expect(file.suggestedFilename()).toMatch(/\.json$/)
  await file.saveAs(path)
  const data: unknown = JSON.parse(await readFile(path, "utf8"))
  if (!data || typeof data !== "object" || !("id" in data) || typeof data.id !== "string") {
    throw new Error("Expected a project object with an ID in the downloaded JSON")
  }
  return { ...data, id: data.id }
}

test("favorite presets survive reloading the gallery", async ({ page }) => {
  await page.goto("/")
  const favorite = page.getByRole("button", { name: "Favorite Success Burst" })
  await favorite.click()
  await page.getByRole("button", { name: "Saved", exact: true }).click()
  await expect(page.getByRole("article")).toHaveCount(1)
  await expect(favorite).toHaveAttribute("aria-pressed", "true")

  await page.reload()
  await expect(favorite).toHaveAttribute("aria-pressed", "true")
  await page.getByRole("button", { name: "Saved", exact: true }).click()
  await expect(page.getByRole("article")).toHaveCount(1)
  await favorite.click()
  await expect(page.getByText("No matching presets.")).toBeVisible()
  await page.reload()
  await expect(favorite).toHaveAttribute("aria-pressed", "false")
})

test("closing project management returns focus to its launch button", async ({ page }) => {
  await page.goto("/")
  const launcher = page.getByRole("button", { name: "Projects", exact: true })
  await expect(launcher).toBeEnabled()
  await launcher.press("Enter")
  const dialog = page.getByRole("dialog", { name: "Projects", exact: true })
  await expect(dialog).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(launcher).toBeFocused()
  await launcher.press("Enter")
  await dialog.getByRole("button", { name: "Close projects" }).press("Enter")
  await expect(launcher).toBeFocused()
})

test("downloaded JSON re-imports as an equivalent local project", async ({ page }, testInfo) => {
  await page.goto("/")
  await page.getByRole("button", { name: "Export Success Burst" }).click()
  const exportDialog = page.getByRole("dialog", { name: "Export effect" })
  const originalPath = testInfo.outputPath("preset.json")
  const original = await downloadJson(page, exportDialog, originalPath)
  expect(original).toMatchObject({ schemaVersion: 1, name: "Success Burst" })
  await exportDialog.getByRole("button", { name: "Close export" }).click()

  const projects = await showProjects(page)
  const invalidChooser = await openFileChooser(page, projects)
  await invalidChooser.setFiles({
    name: "unsupported.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify({ ...original, schemaVersion: 999 })),
  })
  await expect(projects.getByRole("alert")).toContainText("schema version")
  const chooser = await openFileChooser(page, projects)
  await chooser.setFiles(originalPath)
  await expect(projects).toBeHidden()
  await expect(page.getByText("Saved locally", { exact: true })).toBeVisible()

  await page.reload()
  await page.getByRole("button", { name: "Export", exact: true }).click()
  const copy = await downloadJson(page, exportDialog, testInfo.outputPath("re-imported.json"))
  expect(copy.id).toMatch(/^success_/)
  expect({ ...copy, id: original.id }).toEqual(original)
})

test("projects can be created, reopened, and deleted with confirmation", async ({ page }) => {
  await page.goto("/")
  for (const name of ["First draft", "Second draft"]) {
    const projects = await showProjects(page)
    await projects.getByRole("textbox", { name: "Project name" }).fill(name)
    await projects.getByRole("button", { name: "Create project" }).click()
    await expect(projects).toBeHidden()
    await expect(page.getByText("Saved locally", { exact: true })).toBeVisible()
  }

  const projects = await showProjects(page)
  await projects.getByRole("button", { name: /^First draft/ }).click()
  await expect(projects).toBeHidden()
  await expect(page.getByText("Saved locally", { exact: true })).toBeVisible()

  await showProjects(page)
  await expect(projects.getByRole("button", { name: "First draft Open" })).toBeVisible()
  const deleteFirst = projects.getByRole("button", { name: "Delete First draft" })
  await deleteFirst.click()
  await expect(projects.getByText("Delete First draft from this browser?")).toBeVisible()
  await projects.getByRole("button", { name: "Cancel", exact: true }).click()
  await expect(deleteFirst).toBeFocused()
  await deleteFirst.press("Enter")
  await page.keyboard.press("Escape")
  await expect(deleteFirst).toBeFocused()
  await deleteFirst.click()
  await projects.getByRole("button", { name: "Delete project", exact: true }).click()
  await expect(deleteFirst).toHaveCount(0)
  await expect(projects.getByRole("button", { name: /^Second draft/ })).toBeVisible()

  await page.reload()
  await showProjects(page)
  await expect(deleteFirst).toHaveCount(0)
  await expect(projects.getByRole("button", { name: /^Second draft/ })).toBeVisible()
})

test.describe("mobile", () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test("the gallery fits the screen and remains searchable on touch devices", async ({ page }) => {
    await page.goto("/")
    const gallery = page.getByRole("region", { name: "Preset gallery" })
    const cards = gallery.getByRole("article")
    await expect(cards).toHaveCount(10)
    const first = await cards.nth(0).boundingBox()
    const second = await cards.nth(1).boundingBox()
    if (!first || !second) throw new Error("Expected the first two preset cards to have a layout")
    expect(second.x).toBe(first.x)
    expect(second.y).toBeGreaterThanOrEqual(first.y + first.height)
    expect(first.x + first.width).toBeLessThanOrEqual(await page.evaluate(() => innerWidth))

    await gallery.getByRole("searchbox").fill("success")
    await expect(cards).toHaveCount(1)
    await gallery.getByRole("button", { name: "Favorite Success Burst" }).tap()
    await expect(gallery.getByRole("button", { name: "Favorite Success Burst" })).toHaveAttribute(
      "aria-pressed",
      "true",
    )
    const projects = await showProjects(page)
    await expect(projects.getByRole("button", { name: "Import JSON" })).toBeInViewport()
    await projects.getByRole("button", { name: "Close projects" }).tap()
    await expect(projects).toBeHidden()
  })
})
