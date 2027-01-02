import { it, expect } from "vitest"
import { fresh, award, dateKey, day, type Profile } from "../src/model"
import { merge, total } from "../src/merge"
import { validate } from "../src/validate"
import { checkPassword } from "../src/auth"
it("ngày tính theo múi giờ Việt Nam", () => {
  const n = new Date("2026-12-31T17:05:00Z")
  expect(dateKey(0, n)).toBe("2027-01-01")
  expect(dateKey(-1, n)).toBe("2026-12-31")
  expect(dateKey(0, n, "Europe/Paris")).toBe("2026-12-31")
})
it("không nhân đôi XP hoặc lịch sử khi nhập lại", () => {
  const p = fresh()
  award(p, "alphabet", 20)
  p.attempts.push({ time: 5, answer: "J", correct: true, id: "alphabet-mc", skill: "Ngữ pháp" })
  p.custom.push({ fr: "miel", vi: "mật", topic: "Đồ ăn", level: "A1" })
  const result = merge(fresh(), p, p, true)
  expect(total(result)).toBe(20)
  expect(result.attempts.length).toBe(1)
  expect(result.custom.length).toBe(1)
})
it("ghép tiến độ và lưu cả hai bài viết khi xung đột", () => {
  const base = fresh()
  day(base).seconds = 100
  const a = structuredClone(base),
    b = structuredClone(base)
  day(a).seconds += 10
  day(b).seconds += 25
  a.drafts.x = "texte A"
  b.drafts.x = "texte B"
  a.steps.alphabet = 5
  a.cursor.alphabet = 2
  b.steps.alphabet = 5
  b.cursor.alphabet = 4
  a.best.alphabet = 80
  b.best.alphabet = 100
  award(a, "alphabet", 20)
  award(b, "alphabet", 20)
  award(b, "alphabet-perfect", 10)
  const p = merge(base, a, b)
  expect(total(p)).toBe(30)
  expect(day(p).seconds).toBe(135)
  expect(p.cursor.alphabet).toBe(4)
  expect(p.best.alphabet).toBe(100)
  expect(Object.values(p.drafts).sort()).toEqual(["texte A", "texte B"])
})
it("đọc bản cũ và mục tiêu tùy chỉnh", () => {
  const p: Profile = fresh()
  p.goal = 23
  expect(validate(p)).toEqual(p)
  expect(checkPassword("1234567", "1234567")).toContain("8")
  expect(checkPassword("12345678", "1234")).toContain("khớp")
})
import { authError } from "../src/cloud"
it("phân biệt giới hạn đăng ký, gửi thư và đăng nhập", () => {
  expect(authError({ status: 429, code: "over_email_send_rate_limit" }, "register")).toContain(
    "giới hạn gửi email",
  )
  expect(authError({ status: 429 }, "register")).toContain("đăng ký")
  expect(authError({ status: 429 }, "login")).toContain("Đăng nhập")
  expect(authError({ code: "email_address_not_authorized" })).toContain("chưa hỗ trợ")
})
