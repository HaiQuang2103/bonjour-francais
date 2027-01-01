import { test, expect } from "@playwright/test"
test("bản đồ và ôn tích lũy ở A2", async ({ page }) => {
  await page.goto("/#1")
  await page.getByRole("button", { name: "A2", exact: true }).click()
  await page.getByText("Bản đồ", { exact: true }).click()
  await expect(page.locator(".routeNode")).toHaveCount(15)
  await expect(page.locator(".routeNodes").first()).toHaveCSS("display", "grid")
  await page.screenshot({ path: "test-results/map.png", animations: "disabled" })
  await page.setViewportSize({ width: 375, height: 800 })
  await expect(page.locator(".routeNode").last()).toBeVisible()
  await expect(page.locator(".routeNode").last()).toHaveCSS("display", "grid")
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375)
  await page.getByText("Ôn tích lũy đến chương 3").click()
  await expect(page.locator("main")).toContainText("1/10")
})
test("giới hạn lượt phát, tiếp tục đề sau khi tải lại", async ({ page }) => {
  await page.addInitScript(() => {
    class TestUtterance {
      onstart?: () => void
      onend?: () => void
    }
    Object.defineProperty(window, "SpeechSynthesisUtterance", { value: TestUtterance })
    Object.defineProperty(window, "speechSynthesis", {
      value: {
        getVoices: () => [],
        cancel: () => {},
        speak: (u: TestUtterance) => {
          u.onstart?.()
          u.onend?.()
        },
      },
    })
  })
  await page.goto("/#10")
  await page.locator("main select").first().selectOption("A1")
  await page.getByText(/Luyện DELF A1 rút gọn/).click()
  await page
    .getByText(/còn 2 lượt/)
    .first()
    .click()
  await page.getByText(/còn 1 lượt/).click()
  await page.reload()
  await expect(page.getByText(/còn 0 lượt/)).toBeDisabled()
  await expect(page.getByText(/còn 2 lượt/)).toBeEnabled()
})
test("bảng so sánh, chọn giống và trợ động từ", async ({ page }) => {
  await page.goto("/#3")
  await page.getByLabel("Cặp kiến thức").selectOption({ label: "COD và COI" })
  await expect(page.getByText("Je téléphone à Nina. Je lui téléphone.")).toBeVisible()
  await page.getByLabel("Động từ", { exact: true }).fill("sortir")
  await page.getByLabel("Thì hoặc thức").selectOption("PASSE_COMPOSE")
  await page.getByLabel("Giống chủ ngữ").selectOption("F")
  await page.getByText("Tra cứu", { exact: true }).click()
  await expect(page.getByText("est sortie", { exact: true })).toBeVisible()
  await page.getByLabel("Cách dùng").selectOption("avoir")
  await page.getByText("Tra cứu", { exact: true }).click()
  await expect(page.getByText("a sorti", { exact: true })).toBeVisible()
})
