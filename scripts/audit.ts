import { practice, models } from "../content/practice"
import { mocks } from "../content/delf"
import { allCards, lessons, bank, course } from "../content"
import { align } from "../content/glossary"
import { readings } from "../content/reading"
import { normal } from "../src/model"
import assert from "node:assert/strict"
function unique(list: string[]) {
  const seen = new Set()
  for (const x of list) {
    assert(x && x.trim(), "Thiếu dữ liệu")
    const k = normal(x)
    assert(!seen.has(k), "Trùng " + x)
    seen.add(k)
  }
}
unique(lessons.map((l) => l.id))
unique(allCards.map((c) => c.fr))
unique(bank.map((q) => q.id))
unique(bank.map((q) => q.prompt + " " + (q.sound || "")))
unique(readings.map((r) => r[1]))
unique(lessons.map((l) => practice[l.id][0]))
unique(lessons.map((l) => l.task))
unique(lessons.map((l) => models[l.id]))
for (const l of lessons) {
  const count = models[l.id].split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length
  const [min, max] = (
    { A0: [10, 30], A1: [40, 60], A2: [60, 100], B1: [160, 200] } as Record<string, number[]>
  )[l.level]
  assert(count >= min && count <= max, l.id + " · độ dài mẫu " + count)
}
unique(allCards.map((c) => c.example!))
for (const c of allCards) assert(c.vi && c.topic && c.level && c.example && c.translation && c.pos, c.fr)
for (const l of lessons) {
  assert(
    l.goal && l.rule && l.formula && l.title && l.fr && l.task && l.tip && l.lines.length >= 2,
    l.id,
  )
  for (const line of l.lines) assert(line.fr && line.vi, l.id)
}
for (const q of bank) {
  assert(q.lesson && q.answer && q.why && q.prompt, q.id)
  if (q.options) {
    unique(q.options)
    assert(q.options.length === 4 && q.options.includes(q.answer), q.id)
  }
}
let glossCount = 0
unique(readings.map((r) => r[0]))
for (const a of readings) {
  const { entries, indices } = align(a[0], a[1])
  assert(
    entries.every((e) => e.fr && e.vi),
    a[0],
  )
  assert.equal(normal(entries.map((e) => e.fr).join(" ")), normal(a[1]), a[0])
  for (const [i, w] of a[1].split(" ").entries()) {
    assert(entries[indices[i]], a[0])
    if (normal(w)) assert(normal(entries[indices[i]].fr).split(" ").includes(normal(w)), a[0] + " " + w)
  }
  glossCount += entries.length
  assert(a.length === 6 && lessons.some((l) => l.id === a[0]))
  unique(a[4].split("/"))
}
for (const m of Object.values(mocks))
  for (const row of m.audio) {
    assert(row.length === 4)
    unique(row[2].split("/"))
  }
console.table(
  Object.entries(course).map(([level, list]) => ({
    level,
    lessons: list.length,
    cards: list.flatMap((l) => l.cards).length,
    questions: bank.filter((q) => q.lesson.level === level).length,
  })),
)
console.log({
  lessons: lessons.length,
  cards: allCards.length,
  questions: bank.length,
  extraMockAudio: Object.values(mocks).flatMap((a) => a.audio).length,
  writingSamples: Object.keys(models).length,
  readings: readings.length,
  glossCount,
  examples: allCards.filter((c) => c.example).length,
})
