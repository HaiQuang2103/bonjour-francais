import { useEffect, useState } from "react"
import { practice } from "../content/practice"
import { Corrections } from "./corrections"
import { Weekly, Balance, bestStreak } from "./insights"
import { Delf } from "./delf"
import { Trophy } from "lucide-react"
import { activeErrors, award, dateKey, download, fresh, levels, Profile, streak } from "./model"
import { Level, useApp } from "./ui"
import legacy from "../content/legacy-ids.json"
import { bank, course, lessons, lookup, shuffle } from "../content"
import { format } from "../content/reading"
import { Chart, pct } from "./home"
import { Exercise } from "./exercise"
import { merge } from "./merge"
import { useIdentity } from "./auth"
import { imageData, client } from "./cloud"
import { Cloud, validate } from "./sync"
export function Tests() {
  const { p, go, keyId, edit } = useApp(),
    [lv, set] = useState(levels.includes(keyId.split("-")[0]) ? keyId.split("-")[0] : p.level),
    [clock, tick] = useState(Date.now()),
    [timed, check] = useState(true)
  useEffect(() => {
    if (keyId === "entry" && !p.exam && !p.mock) start("entry")
  }, [])
  const exam = p.exam,
    remaining = exam?.end ? Math.max(0, Math.ceil((exam.end - clock) / 1000)) : 0
  function finish() {
    edit((d) => {
      const x = d.exam
      if (!x) return
      const score = Math.round((x.answers.filter((a) => a.correct).length * 100) / x.ids.length)
      d.tests.unshift({ name: x.title, score, time: Date.now(), responses: x.answers })
      if (x.answers.length === x.ids.length) award(d, "test" + x.title, 50)
      d.exam = null
    })
  }
  useEffect(() => {
    if (!exam?.end) return
    const interval = setInterval(() => {
      tick(Date.now())
      if (Date.now() >= exam.end) finish()
    }, 1000)
    return () => clearInterval(interval)
  }, [exam?.end])
  function start(scope: string) {
    const entry = scope === "entry",
      ch = scope.split("-")[1]
    const items = entry
      ? levels.flatMap((s) =>
          shuffle(bank.filter((q) => q.lesson.level === s && q.kind === "Chọn đáp án")).slice(0, 3),
        )
      : shuffle(
          bank.filter(
            (q) =>
              q.lesson.level === lv &&
              !q.kind.startsWith("Dịch sang") &&
              (!ch || q.lesson.chapter === +ch),
          ),
        ).slice(0, ch ? 8 : 15)
    tick(Date.now())
    edit((d) => {
      d.exam = {
        title: entry ? "Đầu vào" : lv + (ch ? " · Chương " + ch : " · Cuối cấp"),
        ids: items.map((a) => a.id),
        answers: [],
        end: timed ? Date.now() + items.length * 60000 : 0,
      }
    })
  }
  if (exam) {
    const i = exam.answers.length,
      q = lookup[exam.ids[i]]
    return (
      <section className="stack reader">
        <div className="row">
          <h2>{exam.title}</h2>
          <strong>
            {i}/{exam.ids.length} ·{" "}
            {exam.end
              ? Math.floor(remaining / 60) + ":" + String(remaining % 60).padStart(2, "0")
              : "Tự luyện"}
          </strong>
        </div>
        {q ? (
          <Exercise
            key={i}
            q={q}
            exam
            onAnswer={(a) =>
              edit((d) => {
                d.exam?.answers.push(a)
                d.attempts.push(a)
              })
            }
            advance={() => tick(Date.now())}
          />
        ) : (
          <p>Đã trả lời hết câu hỏi.</p>
        )}
        <button
          className="outline"
          onClick={() => {
            if (!q || confirm("Nộp bài ngay? Câu trống tính 0 điểm.")) finish()
          }}
        >
          Nộp bài
        </button>
      </section>
    )
  }
  return (
    <div className="stack">
      <section className="stack">
        <div className="row">
          <h2>Kiểm tra năng lực</h2>
          <Level value={lv} on={set} />
        </div>
        <label className="line">
          <input type="checkbox" checked={timed} onChange={() => check(!timed)} />
          Đếm ngược · 1 phút mỗi câu kiểm tra, theo từng phần với DELF
        </label>
        <div className="line">
          <button className="primary" onClick={() => start("entry")}>
            Kiểm tra đầu vào
          </button>
          {Array.from(new Set(course[lv].map((l) => l.chapter))).map((ch) => (
            <button className="outline" key={ch} onClick={() => start(lv + "-" + ch)}>
              Chương {ch}
            </button>
          ))}
          <button className="soft" onClick={() => start(lv)}>
            Cuối cấp {lv}
          </button>
        </div>
        <small>
          Đề chọn từ ngân hàng bài tập. Kết quả chỉ để tham khảo, không xác nhận trình độ CEFR.
        </small>
      </section>
      {(format[lv] || p.mock || p.mocks.length > 0) && (
        <section className="stack">
          <Delf level={lv} timed={timed} />
          {format[lv] && (
            <>
              <h2>Luyện kỹ năng DELF {lv}</h2>
              <p>{format[lv]}</p>
              <p>
                <a
                  className="blue"
                  href={
                    "https://www.france-education-international.fr/diplome/delf-tout-public/niveau-" +
                    lv.toLowerCase()
                  }
                  target="_blank"
                  rel="noreferrer"
                >
                  Cấu trúc thi của France Éducation international
                </a>
              </p>
              <small>
                Bản rút gọn có 2 câu nghe, 2 câu đọc, tự đánh giá viết và nói. Khi bật đồng hồ, mỗi đoạn
                nghe có 2 lượt phát và bạn có 10 phút chuẩn bị nói.
              </small>
              <div className="line">
                {["Nghe", "Đọc", "Viết", "Nói"].map((x, i) => (
                  <button key={x} className="soft" onClick={() => go([5, 7, 8, 6][i], lv)}>
                    {x}
                  </button>
                ))}
              </div>
            </>
          )}
        </section>
      )}
      <section>
        <h2>Lịch sử kiểm tra</h2>
        {!p.tests.length && <p>Chưa có bài đã nộp.</p>}
        {p.tests.map((t, i) => (
          <details key={t.time} open={i === 0}>
            <summary>
              {t.name} · {t.score}% · {new Date(t.time).toLocaleDateString("vi-VN")}
            </summary>
            {levels.map((l) => {
              const a = t.responses.filter((r) => lookup[r.id]?.lesson.level === l)
              return a.length ? (
                <p key={l}>
                  {l} · đúng {a.filter((r) => r.correct).length}/{a.length} câu đã trả lời
                </p>
              ) : null
            })}
            {t.responses.map((a) => {
              const q = lookup[a.id]
              return (
                q && (
                  <div key={q.id}>
                    <hr />
                    <strong>{q.prompt}</strong>
                    <p>
                      {a.correct ? "✓" : "✗"} {a.answer} → {q.answer}
                    </p>
                    {q.why}{" "}
                    {!a.correct && (
                      <button className="link" onClick={() => go(15, q.lesson.id)}>
                        Học lại {q.lesson.title}
                      </button>
                    )}
                  </div>
                )
              )
            })}
          </details>
        ))}
      </section>
    </div>
  )
}
export function Tutor() {
  const { p, edit, keyId, toast } = useApp(),
    [mode, set] = useState(keyId ? "Sửa bài viết" : p.tutorMode || "Hỏi đáp kiến thức"),
    [lang, choose] = useState(p.tutorLang || "Tiếng Việt"),
    [text, type] = useState(p.drafts["write-" + keyId] || ""),
    [status, show] = useState("Đang kiểm tra cấu hình…"),
    [busy, wait] = useState(false)
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_STATIC_WEB === "1") {
      show("Bản web chưa bật gia sư AI. Bạn vẫn có thể học, ôn tập và tự đối chiếu bài viết mẫu.")
      return
    }
    fetch("/api/tutor")
      .then((r) => r.json())
      .then((v) =>
        show(
          v.enabled
            ? ""
            : "Gia sư AI chưa được cấu hình. Bạn vẫn có thể học, ôn tập và làm bài kiểm tra.",
        ),
      )
      .catch(() => show("Không kết nối được máy chủ gia sư."))
  }, [])
  async function send() {
    wait(true)
    const chat = [...p.chat, { role: "user", content: text }]
    try {
      const token = (await client?.auth.getSession())?.data.session?.access_token
      const r = await fetch("/api/tutor", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: "Bearer " + token } : {}),
        },
        body: JSON.stringify({
          mode,
          lang,
          level: lessons.find((l) => l.id === keyId)?.level || p.level,
          prompt: mode === "Sửa bài viết" ? practice[keyId]?.[0] : undefined,
          chat: chat.slice(-10),
          errors: activeErrors(p)
            .slice(0, 4)
            .map((a) => lookup[a.id]?.lesson.title),
        }),
      })
      if (r.status === 429) {
        toast("Đã đạt giới hạn 12 lượt mỗi phút. Hãy thử lại sau một phút.")
        return
      }
      if (!r.ok) throw Error()
      const res = await r.json()
      edit((d) => {
        d.chat = [...chat, { role: "assistant", content: res.text, issues: res.issues }]
      })
      type("")
    } catch {
      toast("Không nhận được phản hồi. Kiểm tra kết nối và thử lại.")
    } finally {
      wait(false)
    }
  }
  return (
    <section className="stack reader">
      <div className="line">
        <select
          value={mode}
          onChange={(e) => {
            set(e.target.value)
            edit((d) => {
              d.tutorMode = e.target.value
            })
          }}
        >
          {[
            "Hỏi đáp kiến thức",
            "Luyện hội thoại",
            "Sửa bài viết",
            "Tạo bài tập",
            "Phân tích câu",
            "Luyện thi DELF",
          ].map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
        <select
          value={lang}
          onChange={(e) => {
            choose(e.target.value)
            edit((d) => {
              d.tutorLang = e.target.value
            })
          }}
        >
          {["Tiếng Việt", "Song ngữ Pháp - Việt", "Français"].map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </div>
      {status && <div className="formula">{status}</div>}
      {mode === "Sửa bài viết" && practice[keyId] && <div className="formula">{practice[keyId][0]}</div>}
      {p.chat.length > 0 && (
        <button
          className="soft"
          onClick={() =>
            edit((d) => {
              ;(d.savedChats ??= []).push({ time: Date.now(), messages: [...d.chat] })
            })
          }
        >
          Lưu hội thoại
        </button>
      )}
      {p.savedChats?.map((c) => (
        <details key={c.time}>
          <summary>{new Date(c.time).toLocaleString("vi-VN")}</summary>
          {c.messages.map((m, j) => (
            <p key={j}>{m.content}</p>
          ))}
        </details>
      ))}
      {p.chat.map((c, i) => (
        <div key={i}>
          {c.issues?.length && i > 0 ? (
            <Corrections text={p.chat[i - 1].content} issues={c.issues} />
          ) : null}
          <p className={c.role === "user" ? "blue" : ""}>{c.content}</p>
        </div>
      ))}
      <textarea
        rows={5}
        value={text}
        placeholder="Đặt câu hỏi cho gia sư…"
        onChange={(e) => type(e.target.value)}
      />
      <small>
        Khi gửi, đề bài liên quan, 10 tin gần nhất, trình độ và chủ đề hay sai sẽ được chuyển đến nhà
        cung cấp AI đã cấu hình.
      </small>
      <div className="row">
        <button
          className="outline"
          disabled={!p.chat.length || busy}
          onClick={() =>
            edit((d) => {
              d.chat = []
            })
          }
        >
          Xóa hội thoại
        </button>
        <button className="primary" disabled={busy || !!status || !text.trim()} onClick={send}>
          {busy ? "Đang trả lời…" : "Gửi"}
        </button>
      </div>
    </section>
  )
}
export function Stats() {
  const { p, go } = useApp()
  const acc = (xs: Profile["attempts"]) =>
    xs.length ? Math.round((100 * xs.filter((a) => a.correct).length) / xs.length) + "%" : "—"
  const wrong = activeErrors(p)
  const completed = lessons.filter((l) => p.best[l.id] >= 80).length
  return (
    <div className="stack">
      <div className="grid">
        <Chart />
        <section className="stack">
          <h2>Tổng quan</h2>
          <div>
            Tỷ lệ đúng · {acc(p.attempts.filter((a) => !a.self))} trên{" "}
            {p.attempts.filter((a) => !a.self).length} lượt
          </div>
          <div>
            Đã học {Object.keys(p.memory).length} từ · Nhớ 3 lượt liên tiếp{" "}
            {Object.values(p.memory).filter((m) => m.run >= 3).length} từ
          </div>
          {levels.map((l) => (
            <div className="row" key={l}>
              {l}
              <progress value={pct(p, l)} max="100" />
              {pct(p, l)}%
            </div>
          ))}
        </section>
      </div>
      <section>
        <h2>Lịch học · 12 tuần qua</h2>
        <div className="heat">
          {Array.from({ length: 84 }, (_, i) => {
            const date = dateKey(i - 83),
              n = p.days[date]?.seconds || 0
            return (
              <i
                key={i}
                title={date + " · " + Math.floor(n / 60) + " phút"}
                style={{
                  background: n ? "var(--accent)" : "var(--border)",
                  opacity: n ? 0.3 + 0.7 * Math.min(n / 60 / p.goal, 1) : 1,
                }}
              />
            )
          })}
        </div>
        <p>
          {completed}/{lessons.length} bài đạt từ 80%. Với 15 phút mỗi bài, cần khoảng{" "}
          {Math.ceil(((lessons.length - completed) * 15) / p.goal)} ngày nếu dùng toàn bộ {p.goal}{" "}
          phút/ngày cho bài mới. Đây chỉ là ước tính cho kho hiện có.
        </p>
        {p.target && <p>Ngày mục tiêu B1 của bạn · {p.target}</p>}
      </section>
      <Balance />
      <section>
        <h2>Kết quả theo dạng bài</h2>
        {["Từ vựng", "Ngữ pháp", "Nghe", "Đọc"].map((s) => (
          <p key={s}>
            {s} · {acc(p.attempts.filter((a) => !a.self && a.skill === s))}
          </p>
        ))}
        {wrong.length > 0 && (
          <button className="link" onClick={() => go(9)}>
            Ôn lại {wrong.length} câu sai
          </button>
        )}
        <details>
          <summary>Tỷ lệ đúng theo chủ đề</summary>
          {lessons.map((l) => {
            const a = p.attempts.filter((x) => !x.self && lookup[x.id]?.lesson.id === l.id)
            return a.length ? (
              <p key={l.id}>
                {l.title} · {acc(a)} ({a.length} lượt)
              </p>
            ) : null
          })}
        </details>
        <hr />
        <button className="soft" onClick={() => go(10)}>
          Xem lịch sử kiểm tra ({p.tests.length})
        </button>
      </section>
    </div>
  )
}
export function Badges() {
  const { p } = useApp(),
    s = streak(p),
    longest = bestStreak(p),
    n = Object.keys(p.memory).length,
    xp = Object.values(p.days).reduce((a, b) => a + b.xp, 0)
  const badges: [string, boolean][] = [
    ["Bước chân đầu tiên", Object.values(p.best).some((v) => v >= 80)],
    ["7 ngày chăm chỉ", longest >= 7],
    ["30 ngày kiên trì", longest >= 30],
    ["Chinh phục 100 từ", n >= 100],
    ["Chinh phục 1.000 từ", n >= 1000],
    [
      "10 câu ngữ pháp",
      new Set(p.attempts.filter((a) => a.correct && a.skill === "Ngữ pháp").map((a) => a.id)).size >= 10,
    ],
    ...levels.map((l): [string, boolean] => ["Hoàn thành kho " + l, pct(p, l) === 100]),
    ...levels
      .filter((l) =>
        course[l].filter((x) => legacy.lessons.includes(x.id)).every((x) => p.best[x.id] >= 80),
      )
      .map((l): [string, boolean] => ["Hoàn thành kho " + l + " · bản 0.1", true]),
  ]
  return (
    <div className="stack">
      <section>
        <h2>
          Cấp XP {Math.floor(xp / 100) + 1} · {xp} XP
        </h2>
        <p>
          Chuỗi học {s} ngày · Mục tiêu tuần này{" "}
          {
            Array.from(
              { length: ((new Date(dateKey()).getUTCDay() + 6) % 7) + 1 },
              (_, i) => p.days[dateKey(-i)],
            ).filter(Boolean).length
          }
          /7 ngày
        </p>
        <small>
          +30 XP khi đủ số phút hôm nay · +10 XP khi ôn 10 thẻ · +50 XP lần đầu hoàn tất mỗi loại kiểm
          tra.
        </small>
      </section>
      <Weekly />
      <div className="grid">
        {badges.map(([label, yes]) => (
          <section className="line" key={label}>
            <Trophy color={yes ? "orange" : "var(--muted)"} />
            {label}
            <small>{yes ? "Đã đạt" : "Chưa đạt"}</small>
          </section>
        ))}
      </div>
    </div>
  )
}
export function Settings() {
  const { user } = useIdentity()
  const { p, edit, replace, toast } = useApp(),
    [voices, set] = useState<SpeechSynthesisVoice[]>([])
  useEffect(() => {
    function update() {
      set(window.speechSynthesis?.getVoices().filter((v) => v.lang.startsWith("fr")) || [])
    }
    update()
    window.speechSynthesis?.addEventListener("voiceschanged", update)
    return () => window.speechSynthesis?.removeEventListener("voiceschanged", update)
  }, [])
  return (
    <div className="stack">
      <section className="stack">
        <h2>Hồ sơ cá nhân</h2>
        <small>
          Tự động lưu trên trình duyệt này · {p.level} · {p.goal} phút/ngày
        </small>
        <div className="grid">
          <label>
            Tên hiển thị
            <input
              maxLength={40}
              value={p.name}
              onChange={(e) =>
                edit((d) => {
                  d.name = e.target.value
                })
              }
            />
          </label>
          <label>
            Ảnh đại diện (tối đa 500 KB)
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={(e) => {
                const f = e.target.files?.[0]
                if (!f) return
                if (f.size > 500000) return toast("Ảnh quá lớn.")
                imageData(f)
                  .then((data) =>
                    edit((d) => {
                      d.avatar = data
                    }),
                  )
                  .catch(() => toast("Ảnh không hợp lệ."))
              }}
            />
          </label>
          <label>
            Trình độ
            <Level
              value={p.level}
              on={(v) =>
                edit((d) => {
                  d.level = v
                })
              }
            />
          </label>
          <label>
            Múi giờ tính ngày học
            <select
              value={p.zone || "Asia/Ho_Chi_Minh"}
              onChange={(e) =>
                edit((d) => {
                  d.zone = e.target.value
                })
              }
            >
              {Array.from(
                new Set(["Asia/Ho_Chi_Minh", "UTC", ...(Intl.supportedValuesOf?.("timeZone") || [])]),
              ).map((z) => (
                <option key={z}>{z}</option>
              ))}
            </select>
          </label>
          <label>
            Mục tiêu học
            <input
              value={p.purpose}
              onChange={(e) =>
                edit((d) => {
                  d.purpose = e.target.value
                })
              }
            />
          </label>
          <label>
            Thời gian mỗi ngày
            <select
              value={p.goal}
              onChange={(e) =>
                edit((d) => {
                  d.goal = +e.target.value
                })
              }
            >
              {Array.from(new Set([10, 15, 30, 45, 60, 90, p.goal])).map((n) => (
                <option key={n} value={n}>
                  {n} phút
                </option>
              ))}
            </select>
          </label>
          <label>
            Ngày mục tiêu B1
            <input
              type="date"
              value={p.target}
              onChange={(e) =>
                edit((d) => {
                  d.target = e.target.value
                })
              }
            />
          </label>
          <label>
            Cỡ chữ
            <select
              value={p.size}
              onChange={(e) =>
                edit((d) => {
                  d.size = +e.target.value
                })
              }
            >
              {[14, 16, 18, 20].map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
          </label>
          <label>
            Tốc độ đọc
            <select
              value={p.speed}
              onChange={(e) =>
                edit((d) => {
                  d.speed = +e.target.value
                })
              }
            >
              {[0.5, 0.75, 1, 1.25].map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
          </label>
          <label>
            Giọng tổng hợp
            <select
              value={p.voice}
              onChange={(e) =>
                edit((d) => {
                  d.voice = e.target.value
                })
              }
            >
              <option value="">Mặc định fr-FR</option>
              {voices.map((v) => (
                <option key={v.voiceURI}>{v.name}</option>
              ))}
            </select>
          </label>
          <label>
            Nhắc học khi mở ứng dụng
            <input
              type="time"
              value={p.remind}
              onChange={(e) => {
                edit((d) => {
                  d.remind = e.target.value
                })
                if (e.target.value && "Notification" in window && Notification.permission === "default")
                  Notification.requestPermission()
              }}
            />
          </label>
          {(["dark", "strict", "translate", "sound"] as const).map((k, i) => (
            <label className="line" key={k}>
              <input
                type="checkbox"
                checked={p[k]}
                onChange={() =>
                  edit((d) => {
                    d[k] = !d[k]
                  })
                }
              />
              {["Chế độ tối", "Chấm nghiêm ngặt về dấu", "Hiện bản dịch", "Âm thanh hoàn thành"][i]}
            </label>
          ))}
        </div>
      </section>
      <section className="stack">
        <h2>Dữ liệu cá nhân</h2>
        <small>
          Tiến độ được lưu riêng trên từng trình duyệt. Để chuyển sang thiết bị khác, hãy xuất bản sao,
          chuyển tệp cho chính mình rồi nhập trên thiết bị mới. Tệp có thể chứa bài viết và hội thoại của
          bạn.
        </small>
        <div className="line">
          <button
            className="soft"
            onClick={() =>
              download(
                JSON.stringify(
                  user
                    ? { ...p, account: { id: user.id, email: user.email, created_at: user.created_at } }
                    : p,
                ),
                "bonjour-" + dateKey() + ".json",
              )
            }
          >
            Xuất bản sao
          </button>
          <label>
            Nhập bản sao JSON
            <input
              type="file"
              accept=".json"
              onChange={async (e) => {
                const f = e.target.files?.[0]
                if (f)
                  try {
                    const v = validate(JSON.parse(await f.text()))
                    if (
                      confirm(
                        user
                          ? "Hợp nhất bản sao vào tài khoản và đồng bộ lên cloud?"
                          : "Thay toàn bộ dữ liệu cục bộ bằng bản sao?",
                      )
                    )
                      replace(user ? merge(fresh(), v, p, true) : v)
                  } catch {
                    toast("Dữ liệu không hợp lệ.")
                  }
              }}
            />
          </label>
          {!user && (
            <button
              className="danger"
              onClick={() => {
                if (confirm("Xóa toàn bộ tiến độ, cài đặt và hồ sơ cục bộ?")) replace(fresh())
              }}
            >
              Đặt lại tiến độ
            </button>
          )}
        </div>
      </section>
      <Cloud />
    </div>
  )
}
