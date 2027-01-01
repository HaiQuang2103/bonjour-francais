import { it, expect } from "vitest"
import { allCards, bank, lessons, lookup } from "../content"
import legacy from "../content/legacy-ids.json"
import { tasks } from "../src/delf"
import { fresh, wordCount, grade, dateKey, day } from "../src/model"
import { bestStreak } from "../src/insights"
import { validate } from "../src/sync"
import { models } from "../content/practice"
import { comparisons } from "../content/comparisons"
it("bảo toàn ID của phiên bản 0.1", () => {
  expect(legacy.questions).toHaveLength(308)
  expect(legacy.cards).toHaveLength(200)
  expect(legacy.lessons).toHaveLength(50)
  for (const id of legacy.questions) expect(lookup[id].id).toBe(id)
  for (const id of legacy.lessons) expect(lessons.some((l) => l.id === id)).toBe(true)
  for (const key of legacy.cards) expect(allCards.some((c) => c.fr === key)).toBe(true)
})
it("giữ đúng đề rút gọn đã lưu khi thêm bài đọc", () => {
  for (const [lv, first, second] of [
    ["A1", "logement", "loisir"],
    ["A2", "voyage", "sport"],
    ["B1", "debattre", "eco"],
  ]) {
    const t = tasks(lv)
    expect(t).toHaveLength(4)
    expect(lookup[first + "-read"].prompt).toContain(t[2][0])
    expect(lookup[second + "-read"].prompt).toContain(t[3][0])
  }
})
it("mọi bài có mẫu và đủ bốn cặp khác nhau", () => {
  for (const l of lessons) {
    expect(wordCount(models[l.id])).toBeGreaterThanOrEqual(10)
    expect(new Set(l.cards.map((c) => c.vi)).size).toBe(4)
    expect(lookup[l.id + "-pairs"].answer.split("\n")).toHaveLength(4)
  }
  for (const c of comparisons) expect(lookup[c[0] + "-mc"]).toBeDefined()
  expect(new Set(bank.map((q) => q.id)).size).toBe(bank.length)
})
it("loại dấu câu rời khỏi số từ và chấp nhận bản dịch thay thế", () => {
  expect(wordCount("  L’été, est-ce que tu viens ? ")).toBe(5)
  expect(grade("Vous pouvez répéter ?", lookup["repet-drill-vn"].answer, true).correct).toBe(true)
})
it("giữ huy hiệu kể cả sau một khoảng nghỉ", () => {
  const p = fresh()
  for (let i = 20; i < 27; i++) p.days[dateKey(-i)] = day(p)
  expect(bestStreak(p)).toBe(7)
})
it("từ chối bản sao sai mà không biến đổi hồ sơ", () => {
  const v = fresh()
  expect(validate(v)).toBe(v)
  expect(() => validate({ ...v, cursor: { alphabet: 9 } })).toThrow()
  expect(() => validate({ ...v, days: { bad: {} as never } })).toThrow()
  expect(() => validate({ ...v, mocks: [{} as never] })).toThrow()
  expect(Object.keys(v.days)).toHaveLength(0)
})
