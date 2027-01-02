"use client"
import { useEffect, useState, useRef } from "react"
import { produce } from "immer"
import { Bell, Menu, Moon, Sun, X, ChevronDown, Flame, Zap } from "lucide-react"
import { Context, pages, icons } from "../ui"
import {
  download,
  revision,
  fresh,
  Profile,
  readProfile,
  writeProfile,
  record,
  streak,
  dateKey,
} from "../model"
import { Home, next } from "../home"
import { Road, Lesson, Grammar, Pronunciation } from "../learn"
import { Deck, Review } from "../deck"
import { Practice } from "../practice"
import { Tests, Tutor, Settings, Stats, Badges } from "../more"
import { Gate, useIdentity } from "../auth"
import { useReplica, SyncState, Introduction, CloudIcon } from "../sync"
import { authError } from "../cloud"
import { scoped, setZone } from "../model"
import { lessons } from "../../content"
export default function App() {
  return <Gate>{(owner) => <Workspace key={owner} owner={owner} />}</Gate>
}
function Workspace({ owner }: { owner: string }) {
  const { user, logout, login } = useIdentity()
  const [account, openAccount] = useState(false)
  const [p, set] = useState<Profile>(fresh),
    [ready, load] = useState(false),
    [error, fail] = useState(false),
    [conflict, block] = useState(false),
    [recovery, offer] = useState(false),
    [path, nav] = useState("0"),
    [menu, show] = useState(false),
    [bell, ring] = useState(false),
    [msg, say] = useState("")
  const current = useRef(p),
    timer = useRef(0),
    [page, key = ""] = path.split("/"),
    id = Number(page),
    keyId = decodeURIComponent(key)
  function toast(s: string) {
    say(s)
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => say(""), 4400)
  }
  const pending = useRef<Profile | null>(null)
  const stopped = useRef(false),
    parents = useRef(new Set<string>())
  const replica = useReplica(owner, ready && !conflict && !error, revision(p), (v, old) => {
    if (revision(current.current) !== old || pending.current) return
    current.current = v
    set(v)
  })
  setZone(p.zone)
  function replace(v: Profile) {
    if (stopped.current) return
    const expected = revision(current.current)
    const copy = { ...v, updated: Date.now(), revisionId: crypto.randomUUID() }
    parents.current.add(expected)
    pending.current = copy
    current.current = copy
    set(copy)
    writeProfile(copy, expected, owner)
      .then((ok) => {
        if (!ok) {
          stopped.current = true
          pending.current = null
          block(true)
          return
        }
        parents.current.delete(expected)
        if (pending.current === copy) pending.current = null
      })
      .catch(() => fail(true))
  }
  useEffect(() => {
    function flush() {
      if (pending.current) {
        try {
          sessionStorage.setItem(
            scoped("bonjour-inflight", owner),
            JSON.stringify({ profile: pending.current, parents: [...parents.current] }),
          )
        } catch {
          fail(true)
        }
      }
    }
    window.addEventListener("pagehide", flush)
    return () => window.removeEventListener("pagehide", flush)
  }, [])
  function edit(fn: (p: Profile) => void) {
    replace(
      produce(current.current, (d) => {
        fn(d)
        d.updated = Date.now()
      }),
    )
  }
  function go(to: number, k = "") {
    const route = to + (k ? "/" + encodeURIComponent(k) : "")
    window.location.hash = route
    openAccount(false)
    nav(route)
    show(false)
    ring(false)
    window.scrollTo(0, 0)
  }
  useEffect(() => {
    function sync() {
      const s = location.hash.slice(1)
      nav(/^([0-9]|1[0-5])(\/[\w.-]+)?$/.test(s) ? s : "0")
      openAccount(false)
      show(false)
      ring(false)
      window.scrollTo(0, 0)
    }
    sync()
    window.addEventListener("hashchange", sync)
    readProfile(owner)
      .then((v) => {
        if (user && !v.revisionId && !v.updated) v.name = ""
        current.current = v
        set(v)
        try {
          offer(!!sessionStorage.getItem(scoped("bonjour-recovery", owner)))
        } catch {
          /* unavailable */
        }
      })
      .catch(() => {
        stopped.current = true
        fail(true)
      })
      .finally(() => load(true))
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production")
      navigator.serviceWorker.register("/sw.js").catch(() => toast("Không thể bật chế độ ngoại tuyến."))
    return () => window.removeEventListener("hashchange", sync)
  }, [])
  useEffect(() => {
    document.documentElement.dataset.theme = p.dark ? "dark" : "light"
    document.documentElement.style.fontSize = p.size + "px"
  }, [p.dark, p.size])
  useEffect(() => {
    if (
      !ready ||
      replica.checking ||
      replica.guest ||
      ![2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 15].includes(id)
    )
      return
    let last = Date.now(),
      start = Date.now()
    function active() {
      last = Date.now()
    }
    function tick() {
      const secs = Math.min(10, Math.floor((Date.now() - start) / 1000))
      start = Date.now()
      if (secs && Date.now() - last < 120000 && !document.hidden)
        edit((d) => record(d, String(id), secs))
    }
    const int = setInterval(tick, 5000)
    window.addEventListener("pointerdown", active)
    window.addEventListener("keydown", active)
    window.addEventListener("pagehide", tick)
    return () => {
      clearInterval(int)
      window.removeEventListener("pointerdown", active)
      window.removeEventListener("keydown", active)
      window.removeEventListener("pagehide", tick)
      tick()
    }
  }, [ready, id, replica.checking, replica.guest])
  useEffect(() => {
    if (!p.remind) return
    const t = setInterval(() => {
      if (
        new Date().toTimeString().slice(0, 5) === p.remind &&
        localStorage.getItem(scoped("reminded", owner)) !== dateKey()
      ) {
        localStorage.setItem(scoped("reminded", owner), dateKey())
        toast("Đến giờ học tiếng Pháp!")
        if ("Notification" in window && Notification.permission === "granted")
          new Notification("Bonjour Français", { body: "Đến giờ học tiếng Pháp!" })
      }
    }, 20000)
    return () => clearInterval(t)
  }, [p.remind])
  if (conflict || error)
    return (
      <div className="loading">
        <section className="stack reader" role="alert">
          <h2>{conflict ? "Tiến độ đã thay đổi ở tab khác" : "Không thể lưu tiến độ"}</h2>
          <p>
            Đã tạm dừng ghi để bảo vệ dữ liệu. Bạn có thể tải bản của tab này xuống trước khi mở lại bản
            đã lưu.
          </p>
          <div className="line">
            <button className="primary" onClick={() => download(JSON.stringify(p), "bonjour-tab.json")}>
              Xuất bản của tab này
            </button>
            <button className="outline" onClick={() => location.reload()}>
              Mở lại bản đã lưu
            </button>
          </div>
        </section>
      </div>
    )
  if (!ready)
    return (
      <div className="loading">
        <img src="/cat.svg" width="74" alt="Bonjour Français" />
      </div>
    )
  const xp = Object.values(p.days).reduce((s, x) => s + x.xp, 0),
    hour = new Date().getHours(),
    due = Object.values(p.memory).filter((m) => m.due <= Date.now()).length
  function item(i: number) {
    const Icon = icons[i]
    return (
      <button
        key={i}
        className={"nav " + ((id === 15 ? 1 : id) === i ? "selected" : "")}
        onClick={() => go(i)}
      >
        <Icon size={20} />
        {pages[i]}
        {i === 9 && due > 0 && <b className="pill">{due}</b>}
      </button>
    )
  }
  const Page =
    [
      Home,
      Road,
      Deck,
      Grammar,
      Pronunciation,
      Practice,
      Practice,
      Practice,
      Practice,
      Review,
      Tests,
      Tutor,
      Stats,
      Badges,
      Settings,
      Lesson,
    ][id] || Home
  return (
    <SyncState.Provider value={replica}>
      <Context.Provider value={{ p, edit, go, toast, keyId, replace }}>
        {menu && <button aria-label="Đóng menu" className="overlay" onClick={() => show(false)} />}
        <aside className={menu ? "open" : ""}>
          <button className="brand" onClick={() => go(0)}>
            <img src="/cat.svg" width="49" alt="" />
            <span>
              Bonjour
              <br />
              <em>Français</em>
            </span>
          </button>
          <button className="icon close" onClick={() => show(false)} aria-label="Đóng">
            <X />
          </button>
          {[
            [0, 1, 2, 3, 4],
            [5, 6, 7, 8],
            [9, 10, 11],
            [12, 13, 14],
          ].map((a, i) => (
            <div className="group" key={i}>
              {i > 0 && i < 3 && <div className="groupLabel">{i === 1 ? "Kỹ năng" : "Ôn luyện"}</div>}
              {a.map(item)}
            </div>
          ))}
        </aside>
        <main>
          <div className="wrap">
            <header>
              <div className="greet">
                <h2>
                  {id ? (
                    pages[id]
                  ) : (
                    <>
                      Chào buổi {hour < 11 ? "sáng" : hour < 14 ? "trưa" : hour < 18 ? "chiều" : "tối"},{" "}
                      {p.name || "bạn"}! 👋
                    </>
                  )}
                </h2>
                {!id && (
                  <small>
                    {new Date().toLocaleDateString("vi-VN", {
                      weekday: "long",
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                    })}
                  </small>
                )}
              </div>
              <div className="tools">
                <button title="Chuỗi ngày học" onClick={() => go(13)}>
                  <Flame fill="#ff851f" color="#ff7514" />
                  {streak(p)} <span>ngày</span>
                </button>
                <button onClick={() => go(12)}>
                  <Zap color="#f6ae05" fill="#ffc62b" />
                  {xp} XP
                </button>
                <i />
                <button
                  title="Sáng / tối"
                  onClick={() =>
                    edit((d) => {
                      d.dark = !p.dark
                    })
                  }
                >
                  {p.dark ? <Sun /> : <Moon />}
                </button>
                <button
                  title="Thông báo"
                  onClick={() => {
                    openAccount(false)
                    ring(!bell)
                  }}
                >
                  <Bell />
                  {due > 0 && <b />}
                </button>
                {user && <CloudIcon />}
                <button
                  aria-label="Hồ sơ"
                  aria-expanded={account}
                  onClick={() => {
                    if (!user) go(14)
                    openAccount(!account)
                    ring(false)
                  }}
                >
                  {p.avatar ? (
                    <img className="avatar" src={p.avatar} alt="" />
                  ) : (
                    <span className="avatar">{(p.name || "B")[0].toUpperCase()}</span>
                  )}
                  {user && <span className="accountName">{p.name || "Hồ sơ"}</span>}
                  <ChevronDown size={16} />
                </button>
              </div>
              {account && (
                <section className="popover stack userMenu">
                  <button onClick={() => go(14, "account")}>Hồ sơ cá nhân</button>
                  <button onClick={() => go(14)}>Chỉnh sửa thông tin</button>
                  <button onClick={() => go(13)}>Thành tích</button>
                  <button onClick={() => go(12)}>Thống kê học tập</button>
                  <button onClick={() => go(14, "account")}>Quản lý tài khoản</button>
                  <button onClick={() => go(14)}>Cài đặt</button>
                  <button onClick={() => go(14, "cloud")}>Đồng bộ dữ liệu</button>
                  {user ? (
                    <button onClick={() => logout().catch((e) => toast(authError(e)))}>Đăng xuất</button>
                  ) : (
                    <button className="primary" onClick={login}>
                      Đăng nhập
                    </button>
                  )}
                </section>
              )}
              {bell && (
                <section className="popover">
                  <div className="row">
                    <h3>Thông báo</h3>
                    <button onClick={() => ring(false)}>
                      <X />
                    </button>
                  </div>
                  <p>
                    {due
                      ? due + " từ đến hạn ôn tập."
                      : "Hôm nay bạn còn " +
                        Math.max(0, p.goal - Math.floor((p.days[dateKey()]?.seconds || 0) / 60)) +
                        " phút để đạt mục tiêu."}
                  </p>
                  <button className="link" onClick={() => go(due ? 9 : 15, due ? "" : next(p).id)}>
                    Học ngay
                  </button>
                </section>
              )}
            </header>
            {recovery && (
              <section className="stack">
                <p>Một bản ghi dở ở tab này khác với tiến độ đã lưu.</p>
                <button
                  className="soft"
                  onClick={() => {
                    download(
                      sessionStorage.getItem(scoped("bonjour-recovery", owner)) || "",
                      "bonjour-phuc-hoi.json",
                    )
                    sessionStorage.removeItem(scoped("bonjour-recovery", owner))
                    offer(false)
                  }}
                >
                  Tải bản ghi dở
                </button>
              </section>
            )}
            <Introduction>
              <Page key={path} mode={id} lesson={lessons.find((l) => l.id === keyId) || next(p)} />
            </Introduction>
          </div>
        </main>
        <nav>
          {[0, 1, 2, 9].map(item)}
          <button className="nav" onClick={() => show(true)}>
            <Menu />
            Thêm
          </button>
        </nav>
        {msg && (
          <div className="toast" role="status">
            {msg}
          </div>
        )}
      </Context.Provider>
    </SyncState.Provider>
  )
}
