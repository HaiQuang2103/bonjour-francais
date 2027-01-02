import { useEffect, useState, useRef } from "react"
import { models, practice } from "../content/practice"
import { allCards, course, lookup, questions, shuffle, Unit } from "../content"
import { align } from "../content/glossary"
import { readings } from "../content/reading"
import { Favorite, Level, Speak, useApp, Marks, Tabs, Progress } from "./ui"
import { normal, wordCount } from "./model"
import { Exercise } from "./exercise"
type Recognizer = {
  lang: string
  start: () => void
  abort: () => void
  onresult: (e: { results: { transcript: string }[][] }) => void
  onerror: () => void
  onend: () => void
}
export function Recorder({ target }: { target: string }) {
  const { toast, edit } = useApp(),
    [url, set] = useState(""),
    [busy, record] = useState(false),
    [transcript, transcribe] = useState(""),
    [listening, listen] = useState(false)
  const opening = useRef(false)
  const mic = useRef<MediaRecorder | null>(null),
    rec = useRef<Recognizer | null>(null),
    alive = useRef(true)
  const w = window as Window & {
    SpeechRecognition?: new () => Recognizer
    webkitSpeechRecognition?: new () => Recognizer
  }
  const Speech = target ? w.SpeechRecognition || w.webkitSpeechRecognition : undefined
  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
      rec.current?.abort()
      mic.current?.stream.getTracks().forEach((t) => t.stop())
    }
  }, [])
  useEffect(
    () => () => {
      if (url) URL.revokeObjectURL(url)
    },
    [url],
  )
  async function capture() {
    if (busy) {
      mic.current?.stop()
      return
    }
    if (opening.current) return
    opening.current = true
    let stream: MediaStream | undefined
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      if (!alive.current) {
        stream?.getTracks().forEach((t) => t.stop())
        return
      }
      if (!window.MediaRecorder) {
        stream?.getTracks().forEach((t) => t.stop())
        throw Error()
      }
      const r = new MediaRecorder(stream)
      mic.current = r
      const data: Blob[] = []
      r.ondataavailable = (e) => data.push(e.data)
      r.onstop = () => {
        stream?.getTracks().forEach((t) => t.stop())
        if (alive.current) {
          set(URL.createObjectURL(new Blob(data, { type: r.mimeType })))
          record(false)
        }
      }
      r.start()
      record(true)
    } catch {
      stream?.getTracks().forEach((t) => t.stop())
      toast("Không mở được micro. Kiểm tra quyền ghi âm trên localhost hoặc HTTPS.")
    } finally {
      opening.current = false
    }
  }
  function recognize() {
    if (!Speech) return
    try {
      const r = new Speech()
      rec.current = r
      r.lang = "fr-FR"
      r.onresult = (e) => {
        if (!alive.current) return
        const transcript = e.results[0][0].transcript
        transcribe(transcript)
        edit((d) => {
          ;(d.speech ??= []).push({ time: Date.now(), target, transcript })
        })
      }
      r.onerror = () => toast("Không nhận được lời nói. Bạn vẫn có thể tự ghi âm.")
      r.onend = () => listen(false)
      r.start()
      listen(true)
    } catch {
      listen(false)
      toast("Không thể nhận diện trên trình duyệt này.")
    }
  }
  const words = normal(target).split(" "),
    spoken = normal(transcript).split(" ")
  return (
    <div className="stack">
      <div className="line">
        <button className="outline" disabled={listening} onClick={capture}>
          {busy ? "Dừng ghi" : "Ghi âm"}
        </button>
        {Speech && (
          <button disabled={busy || listening} className="soft" onClick={recognize}>
            {listening ? "Đang nghe…" : "Nhận diện lời nói"}
          </button>
        )}
        {url && <audio controls src={url} />}
      </div>
      <small>
        Bản ghi chỉ nghe lại trên trang này.{" "}
        {Speech
          ? "Nhận diện có thể gửi âm thanh đến dịch vụ của trình duyệt. Chỉ so khớp từ đúng vị trí, không chấm chất lượng phát âm."
          : target
            ? "Trình duyệt chưa hỗ trợ nhận diện."
            : ""}
      </small>
      {transcript && (
        <p>
          {transcript} · Khớp{" "}
          {Math.round(
            (100 * words.filter((a, i) => a === spoken[i]).length) /
              Math.max(words.length, spoken.length),
          )}
          % với câu mẫu.
          <span className="line" style={{ marginTop: 12 }}>
            {words.map((w, i) => (
              <span className={w === spoken[i] ? "good" : "bad"} key={i}>
                {w}
              </span>
            ))}
          </span>
        </p>
      )}
    </div>
  )
}
function Dialogue({ l }: { l: Unit }) {
  const [role, pick] = useState(0),
    [turn, next] = useState(0),
    [show, hint] = useState(false)
  const { p } = useApp()
  const active = l.lines[turn]
  const mine = turn % 2 === role
  function move(i: number) {
    next(i)
    hint(false)
  }
  return (
    <div className="stack">
      <Tabs
        index={role}
        items={["Tôi nói lượt A", "Tôi nói lượt B"]}
        on={(i) => {
          pick(i)
          move(0)
        }}
      />
      <div className="row">
        <Progress value={(100 * turn) / l.lines.length} />
        <small>
          {turn}/{l.lines.length} lượt
        </small>
      </div>
      {l.lines.slice(0, turn).map((line, i) => (
        <div key={i} className={"bubble " + (i % 2 === role ? "mine" : "")}>
          <small>{i % 2 === role ? "Mẫu của bạn" : "Đối thoại"}</small>
          <p>{line.fr}</p>
        </div>
      ))}
      {active ? (
        <div key={turn} className="stack">
          <div className={"bubble " + (mine ? "mine" : "")}>
            <strong>{mine ? "Đến lượt bạn" : "Người đối thoại"}</strong>
            {mine ? (
              <p>{active.vi}</p>
            ) : (
              <>
                <p>{active.fr}</p>
                {p.translate && <small>{active.vi}</small>}
              </>
            )}
            {mine && (
              <button className="link" onClick={() => hint(!show)}>
                {show ? "Ẩn gợi ý" : "Xem lời gợi ý"}
              </button>
            )}
            {mine && show && <p>{active.fr}</p>}
            {(!mine || show) && (
              <div style={{ marginTop: 10 }}>
                <Speak label="Nghe mẫu" text={active.fr} />
              </div>
            )}
          </div>
          {mine && <Recorder target={active.fr} />}
          <div className="row">
            <button className="outline" onClick={() => move(0)}>
              Từ đầu
            </button>
            <button className="primary" onClick={() => move(turn + 1)}>
              {turn === l.lines.length - 1 ? "Kết thúc đối thoại" : mine ? "Tôi đã nói" : "Đến lượt tôi"}
            </button>
          </div>
        </div>
      ) : (
        <>
          <p className="good">
            Bạn đã đi hết đoạn hội thoại. Hãy đổi vai và thử lại khi không nhìn lời gợi ý.
          </p>
          <button
            className="primary"
            onClick={() => {
              pick(1 - role)
              move(0)
            }}
          >
            Đổi vai
          </button>
        </>
      )}
      <small>
        Hội thoại theo kịch bản · Có thể tự nói khi không có micro. Bản ghi tạm sẽ được bỏ khi chuyển
        lượt.
      </small>
    </div>
  )
}
function Speaking({ l }: { l: Unit }) {
  const [mode, choose] = useState(0)
  return (
    <div className="stack">
      <p>{l.task}</p>
      <Tabs items={["Nghe và nhại", "Đóng vai"]} index={mode} on={choose} />
      {mode === 0 ? <Shadow l={l} /> : <Dialogue l={l} />}
    </div>
  )
}
function Shadow({ l }: { l: Unit }) {
  const [target, select] = useState(l.lines.length - 1)
  return (
    <>
      {l.lines.map((a, i) => (
        <div key={i}>
          <div className="line">
            <Speak text={a.fr} />
            <strong>{a.fr}</strong>
          </div>
          <small>{a.vi}</small>
        </div>
      ))}
      <label>
        Câu luyện nhại
        <select value={target} onChange={(e) => select(+e.target.value)}>
          {l.lines.map((a, i) => (
            <option key={i} value={i}>
              {i + 1} · {a.fr}
            </option>
          ))}
        </select>
      </label>
      <Recorder key={target} target={l.lines[target].fr} />
    </>
  )
}
function Reading({ item, level }: { item: string[]; level: string }) {
  const { p, edit, toast } = useApp(),
    [translate, toggle] = useState(p.translate),
    [index, selectWord] = useState(-1),
    [answer, set] = useState(""),
    [opts] = useState(() => shuffle(item[4].split("/")))
  const [id, fr, vi, prompt, choices, why] = item,
    words = fr.split(" "),
    { entries, indices } = align(id, fr),
    selected = indices[index],
    phrase = entries[selected],
    card =
      index < 0
        ? undefined
        : allCards.find(
            (c) => normal(c.fr).replace(/^(la |le |les |un |une |l')/, "") === normal(words[index]),
          )
  function showMeaning(entry: { fr: string; vi: string }, label: string) {
    const saved = p.custom.some((x) => normal(x.fr) === normal(entry.fr))
    return (
      <div className="line">
        <span>
          <strong lang="fr">{entry.fr}</strong> · {entry.vi}
        </span>
        <Speak text={entry.fr} label="Nghe lại" />
        <button
          className="link"
          disabled={saved}
          onClick={() => {
            edit((d) => {
              if (!d.custom.some((x) => normal(x.fr) === normal(entry.fr)))
                d.custom.push({ level, ...entry, topic: "Từ bài đọc" })
            })
            toast("Đã lưu trong bộ Từ bài đọc.")
          }}
        >
          {saved ? "Đã lưu" : label}
        </button>
      </div>
    )
  }
  return (
    <>
      <div className="line">
        <Speak text={fr} label="Nghe đọc" />
        <button className="soft" onClick={() => toggle(!translate)}>
          {translate ? "Ẩn" : "Hiện"} bản dịch
        </button>
      </div>
      <small>Chọn một từ để xem nghĩa trong câu, nghe lại và lưu cụm từ.</small>
      <div className="reading" lang="fr">
        {words.map((w, i) => (
          <span key={i}>
            {/^[!?.,:;]+$/.test(w) ? (
              w
            ) : (
              <button aria-pressed={index >= 0 && indices[i] === selected} onClick={() => selectWord(i)}>
                {w}
              </button>
            )}{" "}
          </span>
        ))}
      </div>
      {phrase && (
        <div aria-live="polite" className="formula">
          {showMeaning(phrase, "＋ Lưu cụm từ")}
          {card && normal(phrase.fr) !== normal(card.fr) && showMeaning(card, "＋ Lưu thẻ")}
        </div>
      )}
      {translate && <p>{vi}</p>}
      <h3>{prompt}</h3>
      <div className="grid">
        {opts.map((o) => (
          <button
            className="outline"
            key={o}
            onClick={() => {
              set(o)
              edit((d) => {
                d.attempts.push({
                  id: id + "-read",
                  time: Date.now(),
                  skill: "Đọc",
                  answer: o,
                  correct: o === choices.split("/")[0],
                })
              })
            }}
          >
            {o}
          </button>
        ))}
      </div>
      {answer && (
        <div className={answer === choices.split("/")[0] ? "good" : "bad"}>
          {choices.split("/")[0]} · {why}
        </div>
      )}
      <label>
        Tóm tắt ý chính bằng lời của bạn
        <textarea
          value={p.drafts["read" + id] || ""}
          onChange={(e) =>
            edit((d) => {
              d.drafts["read" + id] = e.target.value
            })
          }
        />
      </label>
    </>
  )
}
function Writing({ l }: { l: Unit }) {
  const field = useRef<HTMLTextAreaElement>(null)
  const { p, edit, go } = useApp(),
    txt = p.drafts["write-" + l.id] || "",
    count = wordCount(txt)
  return (
    <>
      <h3>{practice[l.id][0]}</h3>
      <textarea
        ref={field}
        rows={8}
        placeholder="Écrivez ici…"
        value={txt}
        onChange={(e) =>
          edit((d) => {
            d.drafts["write-" + l.id] = e.target.value
          })
        }
      />
      <Marks
        on={(c) => {
          const el = field.current!
          const i = el.selectionStart,
            j = el.selectionEnd
          edit((d) => {
            d.drafts["write-" + l.id] = txt.slice(0, i) + c + txt.slice(j)
          })
          requestAnimationFrame(() => {
            el.focus()
            el.setSelectionRange(i + 1, i + 1)
          })
        }}
      />
      <div className="row">
        <small>
          {count} từ · Mục tiêu{" "}
          {
            ({ A0: "10–30", A1: "40–60", A2: "60–100", B1: "160–200" } as Record<string, string>)[
              l.level
            ]
          }{" "}
          từ · Tự lưu
        </small>
        <button disabled={!txt.trim()} className="soft" onClick={() => go(11, l.id)}>
          Nhờ gia sư sửa
        </button>
      </div>
      {txt && !/[.?!…]$/.test(txt.trim()) && <p>Kiểm tra dấu kết câu cuối.</p>}
      {[
        "Đã trả lời đủ các ý của đề",
        "Đã kiểm tra giống, số và chia động từ",
        "Đã đọc lại dấu và cách nối câu",
      ].map((t) => (
        <label className="line" key={t}>
          <input
            type="checkbox"
            checked={!!p.drafts["check-" + l.id + t]}
            onChange={(e) =>
              edit((d) => {
                d.drafts["check-" + l.id + t] = e.target.checked ? "yes" : ""
              })
            }
          />
          {t}
        </label>
      ))}
      {models[l.id] && (
        <details>
          <summary>Bài viết mẫu</summary>
          <p>{models[l.id]}</p>
          <small>{wordCount(models[l.id])} từ</small> <Speak text={models[l.id]} label="Nghe bài mẫu" />
        </details>
      )}
      <details>
        <summary>Câu gợi ý theo chủ đề</summary>
        <p>{l.lines.map((a) => a.fr).join(" ")}</p>
        {l.formula}
      </details>
    </>
  )
}
function Listening({ l }: { l: Unit }) {
  const { p, edit } = useApp(),
    [rate, set] = useState(p.speed),
    [times, repeat] = useState(1),
    [sub, show] = useState(false),
    [vi, translate] = useState(false),
    [done, end] = useState(0)
  return (
    <>
      <div className="line">
        <Speak
          label="Phát hội thoại"
          text={l.lines.map((a) => a.fr).join(" ")}
          rate={rate}
          times={times}
        />
        <select aria-label="Tốc độ" value={rate} onChange={(e) => set(+e.target.value)}>
          {[0.5, 0.75, 1, 1.25].map((i) => (
            <option key={i} value={i}>
              {i}×
            </option>
          ))}
        </select>
        <select aria-label="Lặp" value={times} onChange={(e) => repeat(+e.target.value)}>
          {[1, 2, 3, 5].map((i) => (
            <option key={i} value={i}>
              {i} lần
            </option>
          ))}
        </select>
      </div>
      <div className="line">
        <label className="line">
          <input type="checkbox" checked={sub} onChange={() => show(!sub)} />
          Phụ đề Pháp
        </label>
        <label className="line">
          <input type="checkbox" checked={vi} onChange={() => translate(!vi)} />
          Dịch Việt
        </label>
      </div>
      {l.lines.map((a, i) => (
        <div key={i} className="line">
          <Speak text={a.fr} rate={rate} times={times} label={"Câu " + (i + 1)} />
          {sub && a.fr}
          {vi && <small>{a.vi}</small>}
        </div>
      ))}
      {done === 2 ? (
        <button className="outline" onClick={() => end(0)}>
          Luyện lại
        </button>
      ) : (
        <Exercise
          key={done}
          q={done === 0 ? lookup[l.id + "-listen"] : questions(l)[4]}
          onAnswer={(a) =>
            edit((d) => {
              d.attempts.push(a)
            })
          }
          advance={() => end(done + 1)}
        />
      )}
    </>
  )
}
export function Practice({ mode }: { mode: number }) {
  const { p, keyId } = useApp(),
    [lv, set] = useState(
      Object.hasOwn(course, keyId)
        ? keyId
        : Object.values(course)
            .flat()
            .find((l) => l.id === keyId)?.level || p.level,
    ),
    [idx, choose] = useState(() =>
      Math.max(
        0,
        course[lv]
          .filter((l) => mode !== 7 || readings.some((a) => a[0] === l.id))
          .findIndex((l) => l.id === keyId),
      ),
    )
  const list = course[lv].filter((l) => mode !== 7 || readings.some((a) => a[0] === l.id)),
    l = list[idx] || list[0]
  return (
    <section className="stack reader">
      <div className="line">
        <Level
          value={lv}
          on={(v) => {
            set(v)
            choose(0)
          }}
        />
        <select aria-label="Chủ đề luyện tập" value={idx} onChange={(e) => choose(+e.target.value)}>
          {list.map((a, i) => (
            <option key={a.id} value={i}>
              {p.stars.includes(mode + "-" + a.id) ? "★ " : ""}
              {a.title}
            </option>
          ))}
        </select>
        <Favorite id={mode + "-" + l.id} />
      </div>
      <h2>{l.fr}</h2>
      {mode !== 8 && <small>Âm thanh dùng giọng tổng hợp fr-FR của thiết bị.</small>}
      {mode === 5 ? (
        <Listening key={l.id} l={l} />
      ) : mode === 6 ? (
        <Speaking key={l.id} l={l} />
      ) : mode === 7 ? (
        <Reading key={l.id} level={l.level} item={readings.find((a) => a[0] === l.id)!} />
      ) : (
        <Writing key={l.id} l={l} />
      )}
      <div className="row">
        <button className="outline" onClick={() => choose((idx + list.length - 1) % list.length)}>
          Bài trước
        </button>
        <button className="primary" onClick={() => choose((idx + 1) % list.length)}>
          Bài tiếp theo
        </button>
      </div>
    </section>
  )
}
