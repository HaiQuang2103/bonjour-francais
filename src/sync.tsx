import { useEffect, useRef, useState, createContext, useContext } from "react"
import { Cloud as Icon, CloudOff, RefreshCw, CloudAlert, CloudUpload } from "lucide-react"
import { database, download, Profile, revision, streak, levels, defaultZone } from "./model"
import { useApp } from "./ui"
import { useIdentity, Password, checkPassword } from "./auth"
import { client, authError, imageData } from "./cloud"
import { candidate, clearDevice, inspect, stageGuest, syncOnce } from "./replica"
import { total } from "./merge"
export { validate } from "./validate"
export function useReplica(
  uid: string,
  ready: boolean,
  rev: string,
  accept: (p: Profile, old: string) => void,
) {
  const online = uid !== "local"
  const [status, label] = useState(online ? "Đang đồng bộ" : "Khách"),
    [last, time] = useState(""),
    [guest, offer] = useState<Profile>(),
    [checking, check] = useState(online),
    [confirmed, mark] = useState(""),
    trigger = useRef<() => void>(() => {})
  const busy = useRef(false),
    requested = useRef(false),
    first = useRef(true),
    latest = useRef(rev)
  latest.current = rev
  const retry = () => trigger.current()
  useEffect(() => {
    if (!ready || !online) return
    let alive = true
    let timer = 0
    const process = async () => {
      if (!alive) return
      if (!navigator.onLine) {
        label("Đang ngoại tuyến")
        check(false)
        return
      }
      if (busy.current) {
        requested.current = true
        return
      }
      busy.current = true
      label("Đang đồng bộ")
      try {
        const before = await inspect(uid)
        const result = await syncOnce(uid)
        if (!alive) return
        if (result === false) {
          label("Có dữ liệu chờ đồng bộ")
          timer = window.setTimeout(process, 600)
          return
        }
        if (result) {
          accept(result, revision(before.local))
          latest.current = revision(result)
        }
        const state = await inspect(uid)
        if (!alive) return
        if (!state.queued && latest.current !== revision(state.local)) {
          accept(state.local, latest.current)
          latest.current = revision(state.local)
        }
        if (state.queued) {
          label("Có dữ liệu chờ đồng bộ")
          timer = window.setTimeout(process, 700)
          return
        }
        if (first.current) {
          const old = await candidate(uid)
          if (alive) {
            offer(old)
            first.current = false
          }
        }
        if (!alive) return
        if (state.base) {
          mark(revision(state.local))
          time(new Date().toLocaleString("vi-VN"))
          label("Đã đồng bộ")
        } else label("Chưa lưu hồ sơ")
        check(false)
      } catch (e) {
        if (alive) {
          label(
            !navigator.onLine
              ? "Đang ngoại tuyến"
              : e instanceof Error && e.message === "reset"
                ? "Tiến độ đã được đặt lại trên thiết bị khác"
                : "Đồng bộ thất bại",
          )
          check(false)
        }
      } finally {
        busy.current = false
        if (requested.current) {
          requested.current = false
          retry()
        }
      }
    }
    function refresh() {
      if (!document.hidden) void process()
    }
    function offline() {
      label("Đang ngoại tuyến")
    }
    window.addEventListener("online", refresh)
    window.addEventListener("offline", offline)
    window.addEventListener("focus", refresh)
    document.addEventListener("visibilitychange", refresh)
    const interval = setInterval(refresh, 45000)
    trigger.current = () => void process()
    void process()
    return () => {
      alive = false
      clearInterval(interval)
      clearTimeout(timer)
      window.removeEventListener("online", refresh)
      window.removeEventListener("offline", offline)
      window.removeEventListener("focus", refresh)
      document.removeEventListener("visibilitychange", refresh)
    }
  }, [ready, uid, online])
  useEffect(() => {
    if (!online || !ready || rev === "0") return
    let active = true
    const timer = setTimeout(async () => {
      if ((await inspect(uid)).queued && active) {
        if (navigator.onLine) label("Có dữ liệu chờ đồng bộ")
        else label("Đang ngoại tuyến")
        retry()
      }
    }, 450)
    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [rev, online, ready, uid])
  return {
    status: status === "Đã đồng bộ" && confirmed !== rev ? "Có dữ liệu chờ đồng bộ" : status,
    last,
    guest,
    offer,
    checking,
    retry,
  }
}
export const SyncState = createContext<ReturnType<typeof useReplica>>(null!)
export function CloudIcon() {
  const { status, retry } = useContext(SyncState)
  const IconType =
    status === "Đang đồng bộ"
      ? RefreshCw
      : status === "Đã đồng bộ"
        ? Icon
        : status === "Đang ngoại tuyến"
          ? CloudOff
          : status.includes("thất bại")
            ? CloudAlert
            : CloudUpload
  const { go } = useApp()
  return (
    <button
      title={status}
      aria-label={status}
      onClick={() => {
        go(14, "cloud")
        retry()
      }}
    >
      <IconType className={status === "Đang đồng bộ" ? "spinning" : ""} size={21} />
    </button>
  )
}
function Summary({ p }: { p: Profile }) {
  return (
    <p>
      {Object.values(p.best).filter((v) => v >= 80).length} bài đã hoàn thành ·{" "}
      {Object.keys(p.memory).length} từ đã học · {total(p)} XP · Chuỗi {streak(p)} ngày ·{" "}
      {Math.floor(Object.values(p.days).reduce((a, x) => a + x.seconds, 0) / 60)} phút
    </p>
  )
}
export function Setup({ cancel }: { cancel: () => void }) {
  const { user } = useIdentity(),
    { p, edit, go, toast } = useApp()
  const [step, next] = useState(0),
    [name, set] = useState(
      p.name || user?.user_metadata.display_name || user?.user_metadata.full_name || "",
    ),
    [avatar, photo] = useState(p.avatar),
    [level, lv] = useState(p.level),
    [goal, minutes] = useState(p.goal),
    [target, day] = useState(p.target),
    [purpose, pick] = useState(p.purpose === "Giao tiếp" ? "Giao tiếp hằng ngày" : p.purpose)
  const options = [
    "Giao tiếp hằng ngày",
    "Học tập tại trường đại học",
    "Du học",
    "Công việc",
    "Thi chứng chỉ DELF B1",
    "Sở thích cá nhân",
  ]
  return (
    <section className="stack reader">
      <small>Thiết lập hồ sơ · {step + 1}/5</small>
      <progress value={step + 1} max={5} />
      <h2>
        {
          [
            "Bạn muốn được gọi là gì?",
            "Trình độ tiếng Pháp",
            "Mục tiêu của bạn",
            "Thời gian học mỗi ngày",
            "Ngày dự kiến đạt B1",
          ][step]
        }
      </h2>
      {step === 0 && (
        <>
          {avatar && <img className="avatar" src={avatar} alt="Ảnh đại diện" />}
          <label>
            Tên hiển thị
            <input maxLength={40} value={name} onChange={(e) => set(e.target.value)} />
          </label>
          <label>
            Ảnh đại diện · tối đa 500 KB
            <input
              type="file"
              accept="image/jpeg,image/webp,image/png"
              onChange={(e) => {
                const f = e.target.files?.[0]
                if (f)
                  imageData(f)
                    .then(photo)
                    .catch(() => toast("Ảnh không hợp lệ hoặc lớn hơn 500 KB."))
              }}
            />
          </label>
        </>
      )}
      {step === 1 &&
        [...levels, "Kiểm tra đầu vào"].map((x) => (
          <button key={x} className={level === x ? "primary" : "outline"} onClick={() => lv(x)}>
            {x === "A0" ? "A0 · Chưa biết gì" : x}
          </button>
        ))}
      {step === 2 &&
        Array.from(new Set([...options, purpose]))
          .filter(Boolean)
          .map((x) => (
            <button key={x} className={purpose === x ? "primary" : "outline"} onClick={() => pick(x)}>
              {x}
            </button>
          ))}
      {step === 3 && (
        <>
          <div className="line">
            {[10, 15, 30, 45, 60].map((x) => (
              <button className={goal === x ? "primary" : "soft"} key={x} onClick={() => minutes(x)}>
                {x} phút
              </button>
            ))}
          </div>
          <label>
            Tùy chỉnh (phút)
            <input
              type="number"
              min={1}
              max={1440}
              value={goal || ""}
              onChange={(e) => minutes(+e.target.value)}
            />
          </label>
        </>
      )}
      {step === 4 && (
        <label>
          Không bắt buộc
          <input type="date" value={target} onChange={(e) => day(e.target.value)} />
        </label>
      )}
      <div className="line">
        <button className="link" onClick={() => (step ? next(step - 1) : cancel())}>
          {step ? "Quay lại" : "Để sau"}
        </button>
        <button
          className="primary"
          disabled={
            !name.trim() || name.length > 40 || !Number.isInteger(goal) || goal < 1 || goal > 1440
          }
          onClick={() => {
            if (step < 4) return next(step + 1)
            edit((d) => {
              d.name = name.trim()
              d.fullName = user?.user_metadata.full_name || d.fullName || d.name
              d.avatar = avatar
              d.setup = true
              d.goal = goal
              d.level = levels.includes(level) ? level : "A0"
              d.target = target
              d.purpose = purpose
              d.zone = d.zone || defaultZone
              d.language = "vi"
            })
            cancel()
            if (!levels.includes(level)) go(10, "entry")
            else go(0)
          }}
        >
          {step === 4 ? (target ? "Hoàn tất" : "Bỏ qua và hoàn tất") : "Tiếp theo"}
        </button>
      </div>
    </section>
  )
}
export function Introduction({ children }: { children: React.ReactNode }) {
  const { guest, offer, checking, retry, status } = useContext(SyncState),
    { p, toast, keyId, go } = useApp(),
    { user, logout } = useIdentity()
  const [skip, later] = useState(false),
    [busy, wait] = useState(false)
  if (!user) return children
  if (checking) return <section>Đang tải hồ sơ…</section>
  if (!p.revisionId && !p.setup && status !== "Chưa lưu hồ sơ" && !guest && !skip)
    return (
      <section className="stack">
        {status}
        <button onClick={retry}>Thử lại</button>
        <button onClick={() => logout().catch((e) => toast(authError(e)))}>Đăng xuất</button>
      </section>
    )
  if (guest)
    return (
      <section className="stack reader">
        <h2>
          Chúng tôi tìm thấy dữ liệu học tập trên thiết bị này. Bạn có muốn đồng bộ dữ liệu vào tài khoản
          hiện tại không?
        </h2>
        <Summary p={guest} />
        <strong>Tài khoản nhận · {user.email}</strong>
        <p>
          Bản khách vẫn còn trên máy. Khi hợp nhất, ứng dụng sao lưu cả hai hồ sơ trước khi gửi. Bản sao
          không chứa âm thanh.
        </p>
        <button
          className="primary"
          disabled={busy || !navigator.onLine}
          onClick={async () => {
            wait(true)
            try {
              await stageGuest(user.id, guest)
              location.reload()
            } catch {
              toast("Chưa thể hợp nhất. Hãy tải lại trang để kiểm tra hồ sơ.")
              wait(false)
            }
          }}
        >
          Hợp nhất dữ liệu
        </button>
        <button
          className="outline"
          disabled={busy}
          onClick={async () => {
            await (await database()).put("profiles", "cloud", "choice:" + user.id)
            offer(undefined)
          }}
        >
          Sử dụng dữ liệu trên cloud
        </button>
        <button disabled={busy} onClick={() => offer(undefined)}>
          Giữ dữ liệu khách riêng và quyết định sau
        </button>
      </section>
    )
  if (keyId === "setup" || (!skip && !p.setup))
    return (
      <Setup
        cancel={() => {
          later(true)
          if (keyId === "setup") go(14)
        }}
      />
    )
  return children
}
export function Cloud() {
  const { p, go, toast, keyId } = useApp(),
    { user, login, logout } = useIdentity(),
    { status, last, retry } = useContext(SyncState)
  const [email, address] = useState(""),
    [pass, set] = useState(""),
    [again, repeat] = useState(""),
    [busy, wait] = useState(false)
  const box = useRef<HTMLElement>(null)
  useEffect(() => {
    if (keyId === "cloud" || keyId === "account") box.current?.scrollIntoView()
  }, [keyId])
  if (!user || !client)
    return (
      <section ref={box} className="stack">
        <h3>Chế độ khách</h3>
        <p>
          {client
            ? "Đăng nhập để đồng bộ giữa các thiết bị."
            : "Chưa cấu hình Supabase. Dữ liệu được lưu trong IndexedDB trên thiết bị này."}
        </p>
        <button className="primary" onClick={login}>
          Đăng nhập / Đăng ký
        </button>
      </section>
    )
  const db = client,
    uid = user.id
  async function run(job: () => Promise<void>) {
    wait(true)
    try {
      await job()
    } catch (e) {
      toast(authError(e))
    } finally {
      wait(false)
    }
  }
  async function destroy(remove: boolean) {
    const word = remove ? "XÓA TÀI KHOẢN" : "ĐẶT LẠI"
    if (
      prompt(
        "Thao tác sẽ xóa " +
          (remove ? "tài khoản và toàn bộ dữ liệu" : "tiến độ học") +
          " trên cloud. Không thể hoàn tác. Hãy xuất bản sao trước. Đăng nhập lại trong 5 phút gần nhất rồi nhập " +
          word,
      ) !== word
    )
      return
    await run(async () => {
      const { data, error } = await db.rpc("recent_login")
      if (error || !data) return toast("Hãy đăng xuất và đăng nhập lại trước khi thực hiện.")
      const state = await inspect(uid)
      if (state.queued || !navigator.onLine || (!state.base && !remove))
        return toast("Hãy đồng bộ xong trước khi tiếp tục.")
      if (remove) {
        for (;;) {
          const { data: files, error } = await db.storage.from("avatars").list(uid)
          if (error) throw error
          if (!files.length) break
          const result = await db.storage.from("avatars").remove(files.map((f) => uid + "/" + f.name))
          if (result.error || !result.data.length) throw Error()
        }
      }
      const result = await db.rpc("erase_learning", {
        p_user: uid,
        p_delete: remove,
        p_version: state.base?.version ?? 0,
      })
      if (result.error) throw result.error
      await clearDevice(uid)
      if (remove) await logout()
      location.reload()
    })
  }
  return (
    <section className="stack" ref={box}>
      <h2>Quản lý tài khoản</h2>
      <strong>
        {p.name} · {user.email}
      </strong>
      <small>
        Tham gia {new Date(user.created_at).toLocaleDateString("vi-VN")} · {p.level} ·{" "}
        {p.zone || defaultZone}
      </small>
      <Summary p={p} />
      <div className="line">
        <button className="soft" onClick={() => go(13)}>
          Bộ sưu tập huy hiệu
        </button>
        <button className="soft" onClick={() => go(14, "setup")}>
          Thiết lập lại hồ sơ
        </button>
      </div>
      <h3>Đồng bộ dữ liệu</h3>
      <div role="status">
        {status} · Lần gần nhất {last || "chưa xác nhận"}
      </div>
      <div className="line">
        <button className="outline" onClick={retry}>
          Thử lại
        </button>
        <button
          className="soft"
          onClick={async () => {
            const row = (await inspect(uid)).base
            if (row) download(JSON.stringify(row.payload), "bonjour-cloud.json")
            else toast("Chưa có bản đã xác nhận.")
          }}
        >
          Tải bản cloud đã xác nhận
        </button>
        <button
          className="link"
          onClick={async () => {
            const d = await database()
            const ids = (await d.getAllKeys("profiles")).filter((k) =>
              String(k).startsWith("backup:" + uid + ":"),
            )
            if (ids.length)
              download(JSON.stringify(await d.get("profiles", ids.at(-1)!)), "bonjour-backup.json")
            else toast("Chưa có bản sao trước hợp nhất.")
          }}
        >
          Bản sao trước hợp nhất
        </button>
      </div>
      {status.includes("đặt lại") && (
        <button
          className="danger"
          onClick={async () => {
            download(JSON.stringify(p), "bonjour-offline.json")
            if (confirm("Đã tải bản sao. Dùng bản sau khi đặt lại từ máy khác?")) {
              await clearDevice(uid)
              location.reload()
            }
          }}
        >
          Sao lưu và nhận bản mới
        </button>
      )}
      <label>
        Email mới
        <input type="email" value={email} onChange={(e) => address(e.target.value)} />
      </label>
      <button
        className="outline"
        disabled={busy || !email}
        onClick={() =>
          run(async () => {
            const { error } = await db.auth.updateUser(
              { email },
              { emailRedirectTo: location.origin + "/" },
            )
            if (error) throw error
            toast("Kiểm tra email cũ và mới để xác nhận.")
          })
        }
      >
        Đổi email
      </button>
      <Password newPass label="Mật khẩu mới" value={pass} change={set} />
      <Password newPass label="Xác nhận mật khẩu mới" value={again} change={repeat} />
      <button
        disabled={busy}
        className="outline"
        onClick={() =>
          run(async () => {
            const errorText = checkPassword(pass, again)
            if (errorText) return toast(errorText)
            const { error } = await db.auth.updateUser({ password: pass })
            if (error) throw error
            set("")
            repeat("")
            toast("Đã đổi mật khẩu.")
          })
        }
      >
        Đổi mật khẩu
      </button>
      <div className="line">
        <button className="soft" disabled={busy} onClick={() => run(() => logout())}>
          Đăng xuất
        </button>
        <button className="outline" disabled={busy} onClick={() => run(() => logout(true))}>
          Đăng xuất tất cả thiết bị
        </button>
      </div>
      <div className="line">
        <button disabled={busy} className="danger" onClick={() => destroy(false)}>
          Đặt lại tiến độ
        </button>
        <button disabled={busy} className="danger" onClick={() => destroy(true)}>
          Xóa tài khoản
        </button>
      </div>
    </section>
  )
}
