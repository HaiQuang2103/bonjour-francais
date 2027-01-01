import { it, expect } from "vitest"
import { award, grade, day, record, schedule, fresh, activeErrors } from "../src/model"
import { course, questions, num } from "../content"
import { finish } from "../src/learn"
it("chuẩn hóa dấu nháy, khoảng trắng và dấu kết câu", () => {
  expect(grade(" J' ai   vingt ans !", "J’ai vingt ans.", true).correct).toBe(true)
  expect(grade("ca va", "Ça va ?")).toEqual({ correct: true, accent: true })
  expect(grade("ecole", "école", true).correct).toBe(false)
  expect(grade("thé", "thé", true).correct).toBe(true)
  expect(grade("salut", "bonjour|salut").correct).toBe(true)
})
it("SM-2", () => {
  const m = schedule(undefined, 2, 0)
  expect(m.interval).toBe(1)
  const b = schedule(m, 2, 0)
  expect(b.interval).toBe(6)
  expect(schedule(b, 2, 0).interval).toBe(15)
  expect(schedule(b, 0, 0).due).toBe(600000)
  expect(schedule(b, 0).run).toBe(0)
})
it("thưởng một lần khi đạt 80% rồi hoàn hảo", () => {
  const l = course.A0[0],
    p = fresh()
  p.answers[l.id] = questions(l).map((q, i) => ({
    id: q.id,
    answer: q.answer,
    correct: i < 3,
    time: 0,
    skill: q.skill,
  }))
  finish(p, l)
  expect(day(p).xp).toBe(0)
  p.answers[l.id][3].correct = true
  finish(p, l)
  finish(p, l)
  expect(day(p).xp).toBe(20)
  p.answers[l.id][4].correct = true
  finish(p, l)
  finish(p, l)
  expect(day(p).xp).toBe(30)
})
it("ghi nhận và sửa lỗi", () => {
  const p = fresh(),
    a = { id: "intro-mc", skill: "Ngữ pháp", answer: "x", correct: false, time: 1 }
  p.attempts.push(a, a)
  expect(activeErrors(p)).toHaveLength(1)
  p.attempts.push({ ...a, correct: true })
  expect(activeErrors(p)).toHaveLength(0)
})
it("mục tiêu ngày không thưởng trùng", () => {
  const p = fresh()
  record(p, "2", 2700)
  record(p, "2", 10)
  award(p, "x", 10)
  award(p, "x", 10)
  expect(day(p).xp).toBe(40)
})
it("đọc số", () => {
  expect([21, 71, 80, 81, 99, 100].map(num)).toEqual([
    "vingt et un",
    "soixante et onze",
    "quatre-vingts",
    "quatre-vingt-un",
    "quatre-vingt-dix-neuf",
    "cent",
  ])
})
