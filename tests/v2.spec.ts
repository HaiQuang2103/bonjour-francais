import { test, expect } from "@playwright/test"
import { course, lookup } from "../content"
import { fresh } from "../src/model"
test("nâng cấp một hồ sơ 0.1 đang học dở", async ({ page }) => {
  const v = fresh()
  v.name = "Mai"
  v.memory["le prénom"] = { interval: 6, run: 2, due: 123456, ease: 2.5 }
  v.current = "alphabet"
  v.steps.alphabet = 5
  v.cursor.alphabet = 1
  v.best.salut = 100
  v.days["2025-10-11"] = { work: {}, seconds: 500, reviews: 1, xp: 30 }
  v.drafts["write-intro"] = "Bonjour, je m’appelle Mai."
  const a = { id: "alphabet-mc", answer: "J", skill: "Ngữ pháp", time: 55, correct: true }
  v.attempts = [a]
  v.answers.alphabet = [a]
  await page.goto("/")
  await page.locator(".greet").waitFor()
  await page.evaluate(async (v) => {
    await new Promise<void>((resolve, reject) => {
      const req = indexedDB.open("bonjour-francais", 1)
      req.onsuccess = () => {
        const t = req.result.transaction("profiles", "readwrite")
        t.objectStore("profiles").put(v, "local")
        t.oncomplete = () => resolve()
        t.onerror = reject
      }
    })
  }, v)
  await page.reload()
  await expect(page.locator(".greet")).toContainText("Mai")
  await expect(page.locator(".tools")).toContainText("30 XP")
  await page.getByText("Tiếp tục học").click()
  await expect(page.getByText("Bài tập 2/5")).toBeVisible()
  await page.locator(".choice").filter({ hasText: "họ hoặc tên" }).click()
  await page.reload()
  await expect(page.locator(".good")).toBeVisible()
  await page.goto("/#8/intro")
  await expect(page.locator("textarea")).toHaveValue(v.drafts["write-intro"])
  await page.goto("/#2")
  await expect(page.locator("section").first()).toContainText("Chuỗi đúng 2")
})
test("ngăn tab cũ ghi đè", async ({ page, context }) => {
  const b = await context.newPage()
  for (const t of [page, b]) {
    await t.goto("/#14")
    await t.getByLabel("Tên hiển thị").waitFor()
  }
  await page.getByLabel("Tên hiển thị").fill("Chủ hồ sơ")
  await page.reload()
  await expect(page.getByLabel("Tên hiển thị")).toHaveValue("Chủ hồ sơ")
  await b.getByLabel("Tên hiển thị").fill("Tab khác")
  await expect(b.getByText("Tiến độ đã thay đổi ở tab khác")).toBeVisible()
  await b.getByRole("button", { name: "Mở lại bản đã lưu" }).click()
  await expect(b.getByLabel("Tên hiển thị")).toHaveValue("Chủ hồ sơ")
})
test("ghép bốn cặp và đối chiếu bản dịch", async ({ page }) => {
  await page.goto("/#9")
  await page.getByText("Luyện ngay").click()
  const prompt = await page.locator("section h2").innerText()
  const lesson = course.A0.find((l) => prompt.endsWith(l.title))!
  await expect(page.locator(".pair-grid")).toHaveCSS("display", "grid")
  for (const c of lesson.cards) {
    await page.locator(".pair-grid").getByRole("button", { name: c.fr, exact: true }).click()
    await page.locator(".pair-grid").getByRole("button", { name: c.vi, exact: true }).click()
  }
  await page.getByText("Kiểm tra các cặp").click()
  await expect(page.locator(".good")).toContainText("Chính xác")
  await page.getByText("← Ôn tập").click()
  await page.getByLabel("Dạng bài").selectOption("Dịch sang tiếng Pháp")
  await page.getByText("Luyện ngay").click()
  await page.getByPlaceholder("Nhập câu trả lời").fill("Auriez-vous la gentillesse de répéter ?")
  await page.locator("section").getByRole("button", { name: "Kiểm tra", exact: true }).click()
  await page.getByText("Đúng ý", { exact: true }).click()
  await expect(page.locator(".good")).toContainText("Tự đánh giá")
})
test("hội thoại nhiều lượt, viết và thống kê", async ({ page }) => {
  await page.goto("/#6/repet")
  await page.getByText("Đóng vai", { exact: true }).click()
  await page.getByText("Xem lời gợi ý").click()
  await expect(page.locator(".bubble")).toContainText("Vous pouvez répéter")
  for (const name of ["Tôi đã nói", "Đến lượt tôi", "Tôi đã nói", "Kết thúc đối thoại"])
    await page.getByText(name, { exact: true }).click()
  await page.getByText("Đổi vai", { exact: true }).click()
  await page.goto("/#8/nuance")
  await page.getByText("Bài viết mẫu").click()
  await expect(page.locator("main")).toContainText("Je comprends pourquoi")
  await page.getByText("Đã trả lời đủ các ý của đề").click()
  await page.reload()
  await expect(page.getByLabel("Đã trả lời đủ các ý của đề")).toBeChecked()
  await page.goto("/#12")
  await page.getByLabel("Khoảng thống kê").selectOption("-1")
  await expect(page.getByRole("img", { name: /Phân bố/ })).toBeVisible()
})
test("chia động từ phản thân, giới và trợ động từ", async ({ request }) => {
  for (const [v, t, i, expected, aux] of [
    ["s’habiller", "PASSE_COMPOSE", 5, "se sont habillées", ""],
    ["se lever", "PRESENT", 0, "me lève", ""],
    ["se lever", "IMPERATIF_PRESENT", 0, "lève-toi", ""],
    ["se parler", "PASSE_COMPOSE", 5, "se sont parlé", ""],
    ["se laver", "PROCHE", 4, "allez vous laver", ""],
    ["sortir", "PASSE_COMPOSE", 2, "est sortie", ""],
    ["sortir", "PASSE_COMPOSE", 2, "a sorti", "avoir"],
    ["être", "PASSE_COMPOSE", 5, "ont été", ""],
    ["manger", "PASSE_COMPOSE", 5, "ont mangé", ""],
    ["aller", "PLUS_QUE_PARFAIT", 5, "étaient allées", ""],
    ["marcher", "PASSE_COMPOSE", 3, "avons marché", ""],
  ] as const) {
    const res = await request.get("/api/verb", { params: { v, t, gender: "F", aux } })
    expect(res.ok(), v).toBe(true)
    const rows = await res.json()
    expect(rows[i].slice(1).join(""), v).toBe(expected)
  }
})
test("bài mới có đọc hiểu, có thể sửa lỗi sau khi tải lại", async ({ page }) => {
  await page.goto("/#7/nuance")
  const q = lookup["nuance-read"]
  await page.getByText(q.options![1], { exact: true }).click()
  await page.goto("/#9")
  await page.reload()
  await page.getByText("Làm lại", { exact: true }).click()
  await page.locator(".choice").filter({ hasText: q.answer }).click()
  await expect(page.locator(".good")).toBeVisible()
})

test("nghĩa theo ngữ cảnh và thẻ từ bài đọc", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 })
  await page.goto("/#7/repet")
  const selected = page.locator(".reading button[aria-pressed=true]")
  await page.locator(".reading").getByText("comprend", { exact: true }).click()
  await expect(selected).toHaveCount(4)
  await expect(selected.first()).toHaveCSS("border-radius", "4px")
  await expect(page.locator(".formula")).toContainText("Mai không hiểu (comprendre)")
  await page.getByText("＋ Lưu cụm từ").click()
  await expect(page.getByText("Đã lưu", { exact: true })).toBeDisabled()
  await page.reload()
  await page.locator(".reading").getByText("comprend", { exact: true }).click()
  await expect(page.getByText("Đã lưu", { exact: true })).toBeDisabled()
  await page.goto("/#2")
  await page.getByRole("button", { name: "Cá nhân", exact: true }).click()
  await expect(page.locator(".flash")).toContainText("Mai ne comprend pas")
  await page.locator(".flash").click()
  await expect(page.locator(".flash")).toContainText("Mai không hiểu (comprendre)")
  await page.goto("/#7/nuance")
  await page.locator(".reading").getByText("voient", { exact: true }).click()
  await expect(page.locator(".formula")).toContainText("coi đó là")
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375)
})
