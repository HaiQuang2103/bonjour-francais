import { test, expect } from "@playwright/test"
test("trang chủ và điều hướng", async ({ page }) => {
  const errors: string[] = []
  page.on("pageerror", (e) => errors.push(e.message))
  page.on("console", (e) => {
    if (e.type() === "error") errors.push(e.text())
  })
  await page.goto("/")
  await expect(page.locator("h1")).toContainText("Bảng chữ")
  await page.waitForTimeout(600)
  await page.screenshot({ path: "test-results/home.png" })
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 960 })
    for (let i = 0; i <= 14; i++) {
      await page.goto("/#" + i)
      await page.waitForTimeout(330)
      if (width === 390 && i === 0) await page.screenshot({ path: "test-results/mobile.png" })
      await expect(page.locator("main header h2")).toBeVisible()
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
        String(i),
      ).toBeLessThanOrEqual(width)
    }
  }
  expect(errors).toEqual([])
})
