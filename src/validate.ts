import { fresh, Profile, levels } from "./model"
import { lookup } from "../content"
function validAttempt(a: Profile["attempts"][number]) {
  return (
    !!a &&
    typeof a.id === "string" &&
    Object.hasOwn(lookup, a.id) &&
    typeof a.answer === "string" &&
    typeof a.correct === "boolean" &&
    Number.isFinite(a.time) &&
    typeof a.skill === "string"
  )
}
function validMock(m: Profile["mocks"][number]) {
  return (
    !!m &&
    (m.notes === undefined || typeof m.notes === "string") &&
    (m.plays === undefined ||
      (Array.isArray(m.plays) && m.plays.length === 2 && m.plays.every((n) => [0, 1, 2].includes(n)))) &&
    ["A1", "A2", "B1"].includes(m.lv) &&
    [0, 1, 2, 3].includes(m.phase) &&
    Number.isFinite(m.end) &&
    Number.isFinite(m.time) &&
    Array.isArray(m.answers) &&
    m.answers.length === 4 &&
    m.answers.every((a) => typeof a === "string") &&
    Array.isArray(m.checks) &&
    m.checks.length === 10 &&
    m.checks.every((x) => typeof x === "boolean") &&
    Array.isArray(m.texts) &&
    m.texts.length === (m.lv === "B1" ? 1 : 2) &&
    m.texts.every((x) => typeof x === "string")
  )
}
export function validate(v: Profile) {
  if (
    !v ||
    typeof v.name !== "string" ||
    v.name.length > 100 ||
    typeof v.avatar !== "string" ||
    v.avatar.length > 700000 ||
    !v.awards?.every((x) => typeof x === "string") ||
    (v.completions &&
      !v.completions.every((x) => Array.isArray(x.responses) && x.responses.every(validAttempt))) ||
    v.version !== 1 ||
    !levels.includes(v.level) ||
    ![14, 16, 18, 20].includes(v.size) ||
    !Number.isInteger(v.goal) ||
    v.goal < 1 ||
    v.goal > 1440 ||
    !Object.entries(fresh()).every(([k, value]) => {
      const x = v[k as keyof Profile]
      return (
        k === "exam" ||
        k === "mock" ||
        (x !== null && typeof x === typeof value && Array.isArray(x) === Array.isArray(value))
      )
    }) ||
    (v.exam &&
      (!Array.isArray(v.exam.answers) ||
        !v.exam.answers.every(validAttempt) ||
        !Array.isArray(v.exam.ids) ||
        !v.exam.ids.length ||
        !v.exam.ids.every((id) => Object.hasOwn(lookup, id)) ||
        v.exam.answers.length > v.exam.ids.length ||
        !Number.isFinite(v.exam.end) ||
        typeof v.exam.title !== "string")) ||
    (v.mock && !validMock(v.mock)) ||
    !v.mocks.every(validMock) ||
    v.tests.some(
      (x) =>
        !Number.isFinite(x.time) ||
        !Number.isFinite(x.score) ||
        typeof x.name !== "string" ||
        !Array.isArray(x.responses) ||
        !x.responses.every(validAttempt),
    ) ||
    Object.values(v.cursor).some((i) => !Number.isInteger(i) || i < 0 || i > 4) ||
    Object.values(v.steps).some((i) => !Number.isInteger(i) || i < 0 || i > 9) ||
    Object.entries(v.answers).some(
      ([id, rows]) =>
        !Array.isArray(rows) ||
        rows.length > 5 ||
        !rows.every((a) => validAttempt(a) && lookup[a.id].lesson.id === id),
    ) ||
    Object.values(v.memory).some((m) => ![m.due, m.run, m.ease, m.interval].every(Number.isFinite)) ||
    Object.values(v.drafts).some((t) => typeof t !== "string") ||
    v.chat.some(
      (m) =>
        typeof m.content !== "string" ||
        !["user", "assistant"].includes(m.role) ||
        (m.issues !== undefined &&
          (!Array.isArray(m.issues) ||
            m.issues.some(
              (i) => !i || ![i.quote, i.replacement, i.reason].every((s) => typeof s === "string"),
            ))),
    ) ||
    v.custom.some((c) => ![c.fr, c.vi, c.level, c.topic].every((s) => typeof s === "string")) ||
    v.custom.some((c) => !c.fr || !c.vi) ||
    Object.values(v.days).some(
      (d) => !d.work || ![d.seconds, d.reviews, d.xp, ...Object.values(d.work)].every(Number.isFinite),
    ) ||
    (v.speech !== undefined &&
      (!Array.isArray(v.speech) ||
        v.speech.some(
          (s) =>
            !Number.isFinite(s.time) || typeof s.target !== "string" || typeof s.transcript !== "string",
        ))) ||
    (v.savedChats !== undefined &&
      (!Array.isArray(v.savedChats) ||
        v.savedChats.some(
          (c) =>
            !Number.isFinite(c.time) ||
            !Array.isArray(c.messages) ||
            c.messages.some(
              (m) => typeof m.content !== "string" || !["assistant", "user"].includes(m.role),
            ),
        ))) ||
    (v.rewardDays !== undefined &&
      Object.values(v.rewardDays).some((x) => !/^\d{4}-\d\d-\d\d$/.test(x))) ||
    !v.attempts.every(validAttempt) ||
    (v.avatar && !/^data:image\/(jpeg|png|webp);base64,/.test(v.avatar))
  )
    throw Error()
  return v
}
