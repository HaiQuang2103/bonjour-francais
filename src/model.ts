import type { Mock } from "./delf"
import { openDB } from "idb"
export const levels = ["A0", "A1", "A2", "B1"]
export const names = ["Nhập môn", "Sơ cấp", "Sơ trung cấp", "Trung cấp"]
export type Card = {
  fr: string
  vi: string
  topic: string
  level: string
  example?: string
  translation?: string
  ipa?: string
  pos?: string
  plural?: string
}
export type Memory = { due: number; interval: number; ease: number; run: number }
export type Attempt = {
  self?: boolean
  id: string
  answer: string
  correct: boolean
  time: number
  skill: string
}
export type Day = { seconds: number; work: Record<string, number>; xp: number; reviews: number }
export type Test = { name: string; score: number; time: number; responses: Attempt[] }
export type Session = { ids: string[]; title: string; answers: Attempt[]; end: number }
export type Profile = ReturnType<typeof fresh> & {
  revisionId?: string
  setup?: boolean
  fullName?: string
  zone?: string
  language?: string
  rewardDays?: Record<string, string>
  completions?: { id: string; time: number; responses: Attempt[] }[]
  speech?: { time: number; target: string; transcript: string }[]
  tutorMode?: string
  tutorLang?: string
  savedChats?: { time: number; messages: Profile["chat"] }[]
}
export function fresh() {
  return {
    mock: null as Mock | null,
    mocks: [] as Mock[],
    version: 1,
    updated: 0,
    name: process.env.NEXT_PUBLIC_STATIC_WEB === "1" ? "" : "Quang",
    avatar: "",
    goal: 45,
    level: "A0",
    dark: false,
    size: 16,
    speed: 1,
    voice: "",
    strict: false,
    translate: true,
    sound: true,
    target: "",
    purpose: "Giao tiếp",
    remind: "",
    current: "",
    cursor: {} as Record<string, number>,
    steps: {} as Record<string, number>,
    best: {} as Record<string, number>,
    answers: {} as Record<string, Attempt[]>,
    attempts: [] as Attempt[],
    memory: {} as Record<string, Memory>,
    custom: [] as Card[],
    stars: [] as string[],
    reports: [] as string[],
    days: {} as Record<string, Day>,
    awards: [] as string[],
    drafts: {} as Record<string, string>,
    tests: [] as Test[],
    exam: null as Session | null,
    chat: [] as { role: string; content: string; issues?: import("./corrections").Issue[] }[],
  }
}
export const defaultZone = "Asia/Ho_Chi_Minh"
let zone = defaultZone
export function setZone(value = defaultZone) {
  try {
    new Intl.DateTimeFormat("en", { timeZone: value })
    zone = value
  } catch {
    zone = defaultZone
  }
}
export function dateKey(offset = 0, now = new Date(), timeZone = zone) {
  const [y, m, d] = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  })
    .formatToParts(now)
    .filter((v) => ["year", "month", "day"].includes(v.type))
    .sort((a, b) => ["year", "month", "day"].indexOf(a.type) - ["year", "month", "day"].indexOf(b.type))
    .map((v) => Number(v.value))
  return new Date(Date.UTC(y, m - 1, d + offset)).toISOString().slice(0, 10)
}
export function day(p: Profile) {
  return (p.days[dateKey()] ??= { seconds: 0, xp: 0, reviews: 0, work: {} })
}
export function award(p: Profile, key: string, xp: number) {
  if (!p.awards.includes(key)) {
    p.awards.push(key)
    ;(p.rewardDays ??= {})[key] = dateKey()
    day(p).xp += xp
  }
}
export function record(p: Profile, skill: string, secs = 0) {
  const d = day(p)
  d.seconds += secs
  d.work[skill] = (d.work[skill] || 0) + secs
  if (d.seconds >= 60 * p.goal) award(p, "daily" + dateKey(), 30)
}
export function schedule(old: Memory | undefined, rating: number, time = Date.now()) {
  const { ease = 2.5, run = 0, interval = 0 } = old || {}
  const quality = [1, 3, 4, 5][rating]
  const nextEase = Math.max(1.3, ease + 0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02))
  const days = rating === 0 ? 0 : run === 0 ? 1 : run === 1 ? 6 : Math.round(interval * ease)
  return {
    due: time + (days ? days * 86400000 : 600000),
    interval: days,
    ease: nextEase,
    run: rating === 0 ? 0 : run + 1,
  }
}
export function wordCount(text: string) {
  return text
    .trim()
    .split(/\s+/)
    .filter((w) => /[\p{L}\p{N}]/u.test(w)).length
}
export function normal(s: string) {
  return s
    .normalize("NFC")
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/[.!?…,:;«»"]/g, " ")
    .replace(/\s+/g, " ")
    .replace(/\s*'\s*/g, "'")
    .trim()
}
export function plain(s: string) {
  return normal(s)
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replaceAll("œ", "oe")
    .replaceAll("æ", "ae")
    .replaceAll("đ", "d")
}
export function grade(value: string, solution: string, strict = false) {
  const opts = solution.split("|"),
    exact = opts.some((a) => normal(a) === normal(value)),
    accent = !exact && opts.some((a) => plain(a) === plain(value))
  return { correct: exact || (!strict && accent), accent }
}
export function activeErrors(p: Profile) {
  const errors = new Map<string, Attempt>()
  for (const a of p.attempts) {
    if (a.correct) errors.delete(a.id)
    else errors.set(a.id, a)
  }
  return [...errors.values()].reverse()
}
export function streak(p: Profile) {
  let n = 0
  const i = p.days[dateKey()] ? 0 : 1
  while (p.days[dateKey(-i - n)]) n++
  return n
}
let db: ReturnType<typeof connect> | undefined
export function database() {
  return (db ??= connect())
}
function connect() {
  return openDB("bonjour-francais", 1, {
    upgrade(d) {
      d.createObjectStore("profiles")
    },
  })
}
export function revision(p: Profile) {
  return p.revisionId || String(p.updated)
}
export async function readProfile(owner = "local"): Promise<Profile> {
  const d = await (db ??= connect())
  const persisted: Profile = (await d.get("profiles", owner)) || fresh()
  if (owner === "local")
    try {
      const raw = localStorage.getItem("bonjour-pending")
      if (raw) {
        const pending: Profile = JSON.parse(raw)
        if (!persisted.revisionId && pending.updated > persisted.updated) {
          if (!(await writeProfile(pending, revision(persisted)))) return readProfile()
          localStorage.removeItem("bonjour-pending")
          return pending
        }
        localStorage.removeItem("bonjour-pending")
      }
    } catch {}
  const result = { ...fresh(), ...persisted }
  // A rapid reload may interrupt several writes. Only replay a descendant of the committed state.
  try {
    const raw = sessionStorage.getItem(scoped("bonjour-inflight", owner))
    if (raw) {
      const { profile, parents } = JSON.parse(raw) as { profile: Profile; parents: string[] }
      if (parents.includes(revision(result)) && (await writeProfile(profile, revision(result), owner))) {
        sessionStorage.removeItem(scoped("bonjour-inflight", owner))
        return profile
      }
      if (revision(profile) !== revision(result))
        sessionStorage.setItem(scoped("bonjour-recovery", owner), JSON.stringify(profile))
      sessionStorage.removeItem(scoped("bonjour-inflight", owner))
    }
  } catch {
    /* session storage is optional */
  }
  return result
}
export function scoped(key: string, owner: string) {
  return owner === "local" ? key : key + ":" + owner
}
export async function writeProfile(p: Profile, expected: string, owner = "local", queue = true) {
  const d = await (db ??= connect())
  const tx = d.transaction("profiles", "readwrite")
  const prior: Profile = (await tx.store.get(owner)) || fresh()
  if (revision(prior) !== expected) {
    await tx.done
    return false
  }
  await tx.store.put(p, owner)
  if (owner !== "local" && queue)
    await tx.store.put({ event: p.revisionId, at: p.updated }, "pending:" + owner)
  await tx.done
  return true
}
export function download(data: string, name: string) {
  const a = document.createElement("a")
  a.href = URL.createObjectURL(new Blob([data]))
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
