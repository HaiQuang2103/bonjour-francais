import { type Profile, fresh, dateKey } from "./model"
import { validate } from "./validate"
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)
function union<T>(a: T[], b: T[], id: (x: T) => string = JSON.stringify) {
  return [...new Map([...a, ...b].map((x) => [id(x), x])).values()]
}
function history<T extends { time: number }>(a: T[] = [], b: T[] = []) {
  return union(a, b, (x) =>
    JSON.stringify([
      x.time,
      "id" in x ? x.id : "name" in x ? x.name : "",
      "answer" in x ? x.answer : null,
    ]),
  ).sort((x, y) => x.time - y.time)
}
function fields<T>(base: Record<string, T>, mine: Record<string, T>, theirs: Record<string, T>) {
  const out = { ...theirs }
  for (const k of Object.keys({ ...base, ...mine })) {
    if (["__proto__", "prototype", "constructor"].includes(k)) continue
    if (!same(mine[k], base[k]) && same(theirs[k], base[k])) {
      if (Object.hasOwn(mine, k)) out[k] = mine[k]
      else delete out[k]
    }
  }
  return out
}
export function points(k: string) {
  return k.startsWith("daily")
    ? 30
    : k.startsWith("cards") || k.endsWith("-perfect")
      ? 10
      : k.startsWith("test")
        ? 50
        : 20
}
export function total(p: Profile) {
  return Object.values(p.days).reduce((a, b) => a + b.xp, 0)
}
// Three-way merge. Remote wins simultaneous scalar edits. Retain both divergent drafts.
export function merge(base: Profile, m: Profile, r: Profile, guest = false): Profile {
  const out: Profile = structuredClone(r)
  for (const k of Object.keys(m) as (keyof Profile)[]) {
    if (
      !Object.hasOwn(fresh(), k) &&
      !["setup", "fullName", "zone", "language", "tutorMode", "tutorLang"].includes(k)
    )
      continue
    if (!same(m[k], base[k]) && same(r[k], base[k]) && (!guest || !r.setup || k === "current"))
      Object.assign(out, { [k]: m[k] })
  }
  out.best = { ...r.best }
  for (const [k, v] of Object.entries(m.best)) out.best[k] = Math.max(r.best[k] || 0, v)
  out.attempts = history(r.attempts, m.attempts)
  out.completions = history(r.completions, m.completions)
  out.tests = history(r.tests, m.tests).reverse()
  out.mocks = history(r.mocks, m.mocks).reverse()
  out.speech = history(r.speech, m.speech)
  out.savedChats = history(r.savedChats, m.savedChats)
  out.chat = same(r.chat, base.chat) ? m.chat : same(m.chat, base.chat) ? r.chat : union(r.chat, m.chat)
  out.custom = union(r.custom, m.custom, (c) => c.fr.normalize("NFC").toLowerCase())
  out.reports = union(r.reports, m.reports)
  out.stars = union(r.stars, m.stars).filter(
    (k) => !base.stars.includes(k) || (r.stars.includes(k) && m.stars.includes(k)),
  )
  out.drafts = fields(base.drafts, m.drafts, r.drafts)
  for (const [k, v] of Object.entries(m.drafts))
    if (v && v !== base.drafts[k] && out.drafts[k] !== v) out.drafts[k + "-copy-" + m.updated] = v
  out.memory = fields(base.memory, m.memory, r.memory)
  for (const [k, v] of Object.entries(m.memory))
    if (!same(base.memory[k], v) && r.memory[k] && v.due > r.memory[k].due) out.memory[k] = v
  out.steps = { ...r.steps }
  out.cursor = { ...r.cursor }
  out.answers = { ...r.answers }
  const progress = (p: Profile, k: string) => [p.steps[k], p.cursor[k], p.answers[k]]
  for (const k of Object.keys(m.steps)) {
    const rank = (p: Profile) =>
      (p.steps[k] || 0) * 100 + (p.cursor[k] || 0) * 10 + (p.answers[k]?.length || 0)
    if (
      !same(progress(m, k), progress(base, k)) &&
      (same(progress(r, k), progress(base, k)) || rank(m) > rank(r))
    ) {
      out.steps[k] = m.steps[k]
      out.cursor[k] = m.cursor[k] ?? 0
      out.answers[k] = m.answers[k] || []
    }
  }
  out.days = structuredClone(r.days)
  for (const [k, d] of Object.entries(m.days)) {
    const other = r.days[k],
      before = base.days[k]
    if (!other) {
      out.days[k] = { ...structuredClone(d), xp: 0 }
      continue
    }
    const combine = (a = 0, b = 0, c = 0) => (guest ? Math.max(a, b) : Math.max(a, b, a + b - c))
    const work = { ...other.work }
    for (const [s, n] of Object.entries(d.work)) work[s] = combine(n, other.work[s], before?.work[s])
    out.days[k] = {
      xp: other.xp,
      seconds: combine(d.seconds, other.seconds, before?.seconds),
      reviews: combine(d.reviews, other.reviews, before?.reviews),
      work,
    }
  }
  out.awards = union(r.awards, m.awards)
  out.rewardDays = { ...m.rewardDays, ...r.rewardDays }
  for (const key of m.awards)
    if (!r.awards.includes(key)) {
      const when = m.rewardDays?.[key] || Object.keys(m.days).find((k) => m.days[k].xp > 0) || dateKey()
      if (out.days[when]) out.days[when].xp += points(key)
      out.rewardDays[key] = when
    }
  out.updated = Math.max(m.updated, r.updated)
  return validate(out)
}
