import { defineConfig } from "vitest/config"
import { resolve } from "node:path"
export default defineConfig({
  ssr: { resolve: { conditions: ["source", "node", "import"] } },
  resolve: { alias: { "@": resolve("apps/studio/src") }, conditions: ["source", "node", "import"] },
  test: { include: ["{apps,packages}/**/src/**/*.test.{ts,tsx}"] },
})
