import { expect, test } from '@playwright/test'
test('vanilla integration only plays after a successful action', async ({ page }) => {
  await page.goto('/examples/runtime/')
  await page.getByLabel('Simulate failure').check({ timeout: 3000 })
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByRole('status')).toHaveText('Save failed')
  await expect(page.locator('canvas')).toHaveCount(0)
  await page.getByLabel('Simulate failure').uncheck()
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByRole('status')).toHaveText('Saved')
  await expect(page.locator('canvas')).toBeVisible()
  await expect(page.locator('canvas')).toHaveCount(0)
})
