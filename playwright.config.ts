import { defineConfig } from "@playwright/test"
export default defineConfig({
  testDir: "tests",
  testMatch: "*.spec.ts",
  workers: 1,
  timeout: 45000,
  use: { channel: "chrome", baseURL: "http://localhost:3000", viewport: { width: 1440, height: 960 } },
})
