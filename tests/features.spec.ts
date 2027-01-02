import { test, expect } from "@playwright/test"
test("nhập thẻ, xuất CSV và sao lưu hồ sơ", async ({ page }) => {
  await page.goto("/#2")
  await page.locator('input[type="file"]').setInputFiles({
    name: "mots.csv",
    mimeType: "text/csv",
    buffer: Buffer.from("fr,vi,topic,level\nle jardin,khu vườn,Nature,A1"),
  })
  await expect(page.locator(".flash")).toContainText("le jardin")
  const exportCsv = page.waitForEvent("download")
  await page.getByText("Xuất 1 thẻ CSV").click()
  expect((await exportCsv).suggestedFilename()).toBe("the-tu.csv")
  await page.goto("/#14")
  const backup = page.waitForEvent("download")
  await page.getByRole("button", { name: "Xuất bản sao", exact: true }).click()
  const file = await (await backup).path()
  page.on("dialog", (d) => d.accept())
  await page.getByText("Đặt lại tiến độ").click()
  await page.locator('input[accept=".json"]').setInputFiles(file)
  await page.waitForTimeout(350)
  await page.goto("/#2")
  await page.getByRole("button", { name: "Cá nhân", exact: true }).click()
  await expect(page.locator(".flash")).toContainText("le jardin")
})
test("luyện DELF rút gọn bốn phần", async ({ page }) => {
  await page.goto("/#10")
  await page.locator("main select").first().selectOption("B1")
  await page.getByText(/Luyện DELF B1 rút gọn/).click()
  for (let i = 0; i < 2; i++) {
    await page.locator("section .grid button").first().click()
    await page.getByText("Chuyển phần").click()
  }
  await page.locator("textarea").fill("Monsieur le Maire,")
  await page.reload()
  await expect(page.locator("textarea")).toHaveValue("Monsieur le Maire,")
  await page.getByText("Chuyển phần").click()
  await expect(page.getByText("Ghi chú chuẩn bị", { exact: false })).toBeVisible()
  await page.locator("textarea").fill("Plan personnel")
  await page.getByText("Bắt đầu nói").click()
  await expect(page.getByText("Plan personnel")).toBeVisible()
  await page.getByText("Nộp bài DELF").click()
  await page.locator("summary").first().click()
  await expect(page.locator("main")).toContainText("Monsieur le Maire,")
})
test("tra chia động từ qua máy chủ", async ({ request }) => {
  for (const [v, t, s] of [
    ["être", "PRESENT", "sommes"],
    ["aller", "PASSE_COMPOSE", "sont allés"],
    ["voir", "FUTUR", "verrai"],
    ["faire", "SUBJONCTIF_PRESENT", "fassiez"],
    ["parler", "RECENT", "viens de parler"],
  ]) {
    const r = await request.get("/api/verb", { params: { v, t } })
    expect(r.ok()).toBeTruthy()
    expect((await r.json()).map((row: string[]) => row.slice(1).join(""))).toContain(s)
  }
})
