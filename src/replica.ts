import { database, fresh, Profile, revision, readProfile, writeProfile } from "./model"
import { lookup, questions } from "../content"
import { client } from "./cloud"
import { merge } from "./merge"
import { validate } from "./validate"

export type Row = {
  version: number
  payload: Profile
  user_id: string
  updated_at: string
  generation: number
  avatar_path?: string
}
export type Ticket = { event: string; at: number }
type Snapshot = {
  base?: Row
  queued?: Ticket
  local: Profile
  flight?: { ticket: Ticket; profile: Profile }
  migration?: string
}
export async function inspect(uid: string): Promise<Snapshot> {
  const d = await database(),
    t = d.transaction("profiles", "readonly")
  const [local, base, queued, flight, migration] = await Promise.all(
    [uid, "base:" + uid, "pending:" + uid, "flight:" + uid, "migration:" + uid].map((k) =>
      t.store.get(k),
    ),
  )
  return { local: local || fresh(), base, queued, flight, migration }
}
export async function stageGuest(uid: string, guest: Profile) {
  const d = await database(),
    t = d.transaction("profiles", "readwrite"),
    s = t.store
  const old = (await s.get(uid)) || fresh(),
    prior = await s.get("guest-claim")
  if (prior && prior !== uid) {
    await t.done
    throw Error("Hồ sơ khách đã được liên kết với tài khoản khác.")
  }
  if (revision((await s.get("local")) || fresh()) !== revision(guest)) {
    await t.done
    throw Error("Hồ sơ khách vừa thay đổi. Hãy tải lại trang.")
  }
  const event = crypto.randomUUID()
  const p = { ...merge(fresh(), guest, old, true), revisionId: event, updated: Date.now() }
  await s.put({ guest, old }, "backup:" + uid + ":" + event)
  await s.put(uid, "guest-claim")
  await s.put(event, "migration:" + uid)
  await s.put(p, uid)
  await s.put({ event, at: p.updated }, "pending:" + uid)
  await t.done
  return p
}
export async function candidate(uid: string) {
  const db = await database()
  if ((await db.get("profiles", "guest-claim")) || (await db.get("profiles", "choice:" + uid))) return
  const guest = await readProfile()
  if (guest.updated || guest.attempts.length || guest.custom.length || Object.keys(guest.days).length)
    return guest
}
export async function commitLocal(uid: string, expected: string, row: Row, ack?: Ticket) {
  const db = await database(),
    t = db.transaction("profiles", "readwrite"),
    s = t.store
  const local: Profile = (await s.get(uid)) || fresh()
  const pending: Ticket | undefined = await s.get("pending:" + uid)
  if (
    row.user_id !== uid ||
    revision(local) !== expected ||
    (pending && (!ack || pending.event !== ack.event))
  ) {
    await t.done
    return false
  }
  const p = { ...row.payload, revisionId: crypto.randomUUID() }
  await s.put(p, uid)
  await s.put({ ...row, payload: p }, "base:" + uid)
  if (ack) {
    await s.delete("pending:" + uid)
    await s.delete("flight:" + uid)
    if (await s.get("migration:" + uid)) {
      await s.put(row.version, "choice:" + uid)
      await s.delete("migration:" + uid)
    }
  }
  await t.done
  return p
}
function hydrate(row: Row) {
  row.payload = validate(Object.assign(fresh(), { name: "" }, row.payload))
  return row
}
async function loadRemote(uid: string) {
  const { data, error } = await client!
    .from("user_progress")
    .select("*")
    .eq("user_id", uid)
    .maybeSingle()
  if (error) throw error
  if (!data) return
  if (data.avatar_path) {
    if (!data.avatar_path.startsWith(uid + "/")) throw Error()
    const { data: blob, error: e } = await client!.storage.from("avatars").download(data.avatar_path)
    if (e || !blob || blob.size > 500000) throw Error()
    data.payload.avatar = await new Promise<string>((ok, fail) => {
      const reader = new FileReader()
      reader.onload = () => ok(String(reader.result))
      reader.onerror = fail
      reader.readAsDataURL(blob)
    })
  }
  return hydrate(data)
}
async function upload(uid: string, p: Profile, prev?: Row) {
  if (!p.avatar) return null
  if (prev?.avatar_path && prev.payload.avatar === p.avatar) return prev.avatar_path
  const blob = await (await fetch(p.avatar)).blob()
  if (blob.size > 500000) throw Error()
  const bytes = new Uint8Array(await crypto.subtle.digest("SHA-256", await blob.arrayBuffer()))
  const path = uid + "/" + Array.from(bytes, (x) => x.toString(16).padStart(2, "0")).join("")
  const { error } = await client!.storage
    .from("avatars")
    .upload(path, blob, { upsert: true, contentType: blob.type })
  if (error) throw error
  return path
}
// Older versions kept only a flat answer history after restarting a lesson.
export function withHistory(p: Profile) {
  const completions = [...(p.completions || [])]
  const known = new Set(completions.map((c) => c.id + ":" + c.time))
  const runs = new Map<string, Profile["attempts"]>()
  for (const a of p.attempts) {
    const lesson = lookup[a.id]?.lesson
    if (!lesson || !(lesson.id in p.best)) continue
    const qs = questions(lesson)
    const run = runs.get(lesson.id) || []
    const index = qs.findIndex((q) => q.id === a.id)
    if (index < 0) continue
    if (index === 0) run.length = 0
    if (index !== run.length) continue
    run.push(a)
    runs.set(lesson.id, run)
    if (
      run.length === 5 &&
      !known.has(lesson.id + ":" + a.time) &&
      !completions.some((c) => c.id === lesson.id && c.responses.at(-1)?.time === a.time)
    ) {
      completions.push({ id: lesson.id, time: a.time, responses: [...run] })
      known.add(lesson.id + ":" + a.time)
    }
  }
  return { ...p, completions }
}
export async function syncOnce(uid: string) {
  const db = await database()
  const state = await inspect(uid)
  const { base, local, queued } = state
  const { data: active, error: accessError } = await client!.rpc("bf_active")
  if (accessError) throw accessError
  if (!active) {
    if ((await client!.auth.getSession()).data.session?.user.id === uid)
      await client!.auth.signOut({ scope: "local" })
    throw Error("session")
  }
  const remote = await loadRemote(uid)
  if (!remote && base) throw Error("missing")
  if (!queued) {
    if (!remote) {
      const { data, error } = await client!
        .from("learner_snapshots")
        .select("profile")
        .eq("owner", uid)
        .maybeSingle()
      if (error && !["PGRST205", "42P01"].includes(error.code)) throw error
      if (!data?.profile) return
      const profile = validate({ ...data.profile, revisionId: crypto.randomUUID(), updated: Date.now() })
      await writeProfile(profile, revision(local), uid)
      return false
    }
    if (remote.version === base?.version) return
    return await commitLocal(uid, revision(local), remote)
  }
  if (remote && remote.generation !== (base?.generation ?? 0)) {
    await db.put("profiles", local, "backup:" + uid + ":" + queued.event)
    throw Error("reset")
  }
  // Keep an immutable in-flight checkpoint until its receipt is known, even across a crash.
  if (state.flight) {
    const { data, error } = await client!
      .from("user_sync_events")
      .select("event_id")
      .eq("user_id", uid)
      .eq("event_id", state.flight.ticket.event)
      .maybeSingle()
    if (error) throw error
    if (data) {
      if (!remote) throw Error()
      const confirmed = await loadRemote(uid)
      if (!confirmed) throw Error()
      if (queued.event === state.flight.ticket.event)
        return await commitLocal(uid, revision(local), confirmed, queued)
      const tx = db.transaction("profiles", "readwrite")
      if ((await tx.store.get("flight:" + uid))?.ticket.event === state.flight.ticket.event) {
        await tx.store.put({ ...confirmed, payload: state.flight.profile, version: -1 }, "base:" + uid)
        await tx.store.delete("flight:" + uid)
      }
      await tx.done
      return false
    }
  }
  let payload = local
  if (remote && remote.version !== base?.version)
    payload = merge(base?.payload || fresh(), local, remote.payload)
  const tx = db.transaction("profiles", "readwrite")
  if ((await tx.store.get("pending:" + uid))?.event !== queued.event) {
    await tx.done
    return false
  }
  await tx.store.put({ profile: local, ticket: queued }, "flight:" + uid)
  await tx.done
  const avatar = await upload(uid, payload, remote)
  const { data, error } = await client!.rpc("save_learning", {
    p_user: uid,
    p_version: remote?.version || 0,
    p_event: queued.event,
    p_payload: { ...withHistory(payload), avatar: "" },
    p_avatar: avatar,
  })
  if (error) throw error
  if (!data || data.conflict || data.user_id !== uid) return false
  const confirmed = await loadRemote(uid)
  if (!confirmed || confirmed.version < data.version) throw Error()
  return await commitLocal(uid, revision(local), confirmed, queued)
}
export async function clearDevice(uid: string) {
  const db = await database(),
    tx = db.transaction("profiles", "readwrite")
  for (const key of await tx.store.getAllKeys())
    if (
      typeof key === "string" &&
      (key === uid || key.endsWith(":" + uid) || key.startsWith("backup:" + uid + ":"))
    )
      await tx.store.delete(key)
  await tx.done
  sessionStorage.removeItem("bonjour-inflight:" + uid)
  sessionStorage.removeItem("bonjour-recovery:" + uid)
}
