import { useState } from "react"
import { createClient } from "@supabase/supabase-js"
import { fresh, Profile, levels } from "./model"
import { useApp } from "./ui"
import { lookup } from "../content"
const url = process.env.NEXT_PUBLIC_SUPABASE_URL,
  key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
const client =
  url && key
    ? createClient(url, key, { auth: { persistSession: false, detectSessionInUrl: false } })
    : null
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
    v.version !== 1 ||
    !levels.includes(v.level) ||
    ![14, 16, 18, 20].includes(v.size) ||
    ![15, 30, 45, 60, 90].includes(v.goal) ||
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
    !v.attempts.every(validAttempt) ||
    (v.avatar && !/^data:image\/(jpeg|png|webp);base64,/.test(v.avatar))
  )
    throw Error()
  return v
}
type Row = { owner: string; revision: number; profile: Profile }
export function Cloud() {
  const { p, replace, toast } = useApp(),
    [email, set] = useState(""),
    [password, pass] = useState(""),
    [row, show] = useState<Row>(),
    [busy, wait] = useState(false)
  if (!client)
    return (
      <section>
        <h3>Chế độ cá nhân</h3>
        <p>Chưa cấu hình Supabase. Dữ liệu được lưu trong IndexedDB trên thiết bị này.</p>
      </section>
    )
  const db = client
  async function sign(register = false) {
    wait(true)
    try {
      const { data, error } = await (register
        ? db.auth.signUp({ email, password })
        : db.auth.signInWithPassword({ email, password }))
      if (error || !data.user) throw Error()
      if (!data.session) return toast("Kiểm tra email xác nhận rồi đăng nhập.")
      const { data: result, error: err } = await db
        .from("learner_snapshots")
        .select("*")
        .eq("owner", data.user.id)
        .maybeSingle()
      if (err) throw Error()
      show(
        result
          ? { ...result, profile: validate(result.profile) }
          : { owner: data.user.id, revision: 0, profile: fresh() },
      )
      pass("")
    } catch {
      toast("Kiểm tra thông tin đăng nhập, email và cấu hình Supabase.")
    } finally {
      wait(false)
    }
  }
  async function upload() {
    if (!row || !confirm("Dùng dữ liệu trên máy thay cho bản trên đám mây?")) return
    wait(true)
    try {
      const next = { owner: row.owner, revision: row.revision + 1, profile: p }
      const table = db.from("learner_snapshots")
      const { error, data } = await (
        row.revision
          ? table.update(next).eq("owner", row.owner).eq("revision", row.revision)
          : table.insert(next)
      )
        .select()
        .single()
      if (error || !data) throw Error()
      show(next)
      toast("Đã lưu trên đám mây.")
    } catch {
      toast("Không thể ghi hoặc bản lưu đã thay đổi. Đăng nhập lại để xem phiên bản mới.")
    } finally {
      wait(false)
    }
  }
  return (
    <section className="stack">
      <h2>Đồng bộ Supabase</h2>
      <p>
        Chọn bản cần giữ sau khi đăng nhập. Dữ liệu trên trình duyệt vẫn còn khi đăng xuất. Chỉ dùng trên
        thiết bị cá nhân.
      </p>
      {row ? (
        <>
          <p>
            {email} · Máy này {p.attempts.length} lượt làm bài · Đám mây {row.profile.attempts.length}{" "}
            lượt, phiên bản {row.revision}
          </p>
          <div className="line">
            <button disabled={busy} className="soft" onClick={upload}>
              Tải lên
            </button>
            <button
              className="outline"
              disabled={!row.revision || busy}
              onClick={() => {
                if (confirm("Thay toàn bộ hồ sơ trên máy bằng bản đám mây?")) replace(row.profile)
              }}
            >
              Khôi phục về máy
            </button>
            <button
              className="outline"
              onClick={() => {
                db.auth.signOut({ scope: "local" })
                show(undefined)
              }}
            >
              Đăng xuất
            </button>
          </div>
        </>
      ) : (
        <div className="line">
          <input type="email" placeholder="Email" value={email} onChange={(e) => set(e.target.value)} />
          <input
            type="password"
            placeholder="Mật khẩu"
            value={password}
            onChange={(e) => pass(e.target.value)}
          />
          <button className="primary" disabled={busy} onClick={() => sign()}>
            Đăng nhập
          </button>
          <button disabled={busy} className="outline" onClick={() => sign(true)}>
            Đăng ký
          </button>
        </div>
      )}
    </section>
  )
}
