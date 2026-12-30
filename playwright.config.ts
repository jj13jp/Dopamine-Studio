import { defineConfig } from "@playwright/test"

const built = Boolean(process.env.CI || process.env.TEST_BUILD)
const port = built ? 5193 : 5192
const baseURL = "http://127.0.0.1:" + port
export default defineConfig({
  testDir: "e2e",
  use: { baseURL, trace: "retain-on-failure" },
  webServer: {
    command: `pnpm --filter studio exec vite ${built ? "preview" : ""} --host 127.0.0.1 --port ${port} --strictPort`,
    url: baseURL,
    reuseExistingServer: !process.env.CI,
  },
})
