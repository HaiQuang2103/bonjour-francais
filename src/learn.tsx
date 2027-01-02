import { comparisons } from "../content/comparisons"
import { dualAux, conjugate } from "./verbs"
import type { VerbsInfo } from "french-verbs-lefff"
import { useState } from "react"
import {
  ArrowRight,
  Check,
  ChevronRight,
  Flag,
  Headphones,
  BookOpen,
  PenLine,
  Mic,
  Map,
  List,
} from "lucide-react"
import { lookup, course, Unit, questions, sounds, num } from "../content"
import { Favorite, Level, Progress, Speak, Tabs, useApp } from "./ui"
import { award, day, Profile } from "./model"
import { Exercise } from "./exercise"
import { next, pct } from "./home"
import { Recorder } from "./practice"
const chapterNames: Record<string, string[]> = {
  A0: ["Chữ và âm", "Làm quen", "Cuộc sống quanh ta", "Cấu trúc câu", "Giao tiếp ban đầu"],
  A1: ["Sinh hoạt hằng ngày", "Bạn bè và công việc", "Hẹn gặp và mua sắm"],
  A2: ["Xử lý tình huống", "Kết nối và kế hoạch", "Việc nhà và kỷ niệm"],
  B1: ["Kể và tường thuật", "Nêu chính kiến", "Thảo luận và đề xuất"],
}
function RouteMap({ list }: { list: Unit[] }) {
  const { p, go } = useApp()
  const suggested =
    list.find((l) => l.id === p.current && p.steps[l.id] < 9) || list.find((l) => !(p.best[l.id] >= 80))
  return (
    <div className="stack">
      {Array.from(new Set(list.map((l) => l.chapter))).map((ch) => {
        const group = list.filter((x) => x.chapter === ch)
        const lv = list[0].level,
          done = group.filter((x) => p.best[x.id] >= 80).length
        return (
          <section className="chapterMap" key={ch}>
            <div className="row">
              <div>
                <small>
                  Chương {ch} · {lv}
                </small>
                <h2>{chapterNames[lv]?.[ch - 1] || group[0].title}</h2>
              </div>
              <span className="pill">
                {done}/{group.length} bài đạt
              </span>
            </div>
            <div className="routeNodes">
              {group.map((l) => {
                const passed = p.best[l.id] >= 80,
                  selected = suggested === l
                return (
                  <button
                    key={l.id}
                    className={"routeNode " + (passed ? "clear " : selected ? "now " : "")}
                    onClick={() => go(15, l.id)}
                  >
                    <span>{passed ? <Check /> : l.no}</span>
                    <strong>{l.title}</strong>
                    <small>
                      {p.best[l.id] !== undefined
                        ? p.best[l.id] + "%"
                        : p.steps[l.id]
                          ? "Đang học"
                          : selected
                            ? "Đề xuất"
                            : l.fr}
                    </small>
                  </button>
                )
              })}
            </div>
            <div className="row">
              <button className="soft" onClick={() => go(9, lv + "-chapter-" + ch)}>
                Ôn tích lũy đến chương {ch}
              </button>
              <button className="link" onClick={() => go(10, lv + "-" + ch)}>
                <Flag size={17} /> Kiểm tra chương
              </button>
            </div>
          </section>
        )
      })}
    </div>
  )
}
export function Road() {
  const { p, go } = useApp(),
    [lv, set] = useState(p.level),
    list = course[lv],
    [mapMode, view] = useState(false)
  return (
    <div className="stack">
      <div className="row">
        <Tabs
          items={Object.keys(course)}
          index={Object.keys(course).indexOf(lv)}
          on={(i) => set(Object.keys(course)[i])}
        />
        <strong>{pct(p, lv)}% hoàn thành</strong>
      </div>
      <div className="row">
        <div className="line">
          <button className={mapMode ? "outline" : "primary"} onClick={() => view(false)}>
            <List size={18} /> Danh sách
          </button>
          <button className={mapMode ? "primary" : "outline"} onClick={() => view(true)}>
            <Map size={18} /> Bản đồ
          </button>
        </div>
        <small>
          {list.filter((l) => p.best[l.id] >= 80).length}/{list.length} bài đạt · Mỗi bài khoảng 15 phút
        </small>
      </div>
      {p.stars.length > 0 && (
        <section>
          <h3>Đã đánh dấu</h3>
          {Object.values(course)
            .flat()
            .filter((l) => p.stars.includes(l.id))
            .map((l) => (
              <button className="task" key={l.id} onClick={() => go(15, l.id)}>
                {l.level} · {l.title}
              </button>
            ))}
          <button className="link" onClick={() => go(2, "stars")}>
            Xem thẻ yêu thích
          </button>
        </section>
      )}
      {mapMode ? (
        <RouteMap list={list} />
      ) : (
        Array.from(new Set(list.map((l) => l.chapter))).map((ch) => (
          <section key={ch}>
            <div className="row">
              <h2>
                Chương {ch} · {chapterNames[lv]?.[ch - 1]}
              </h2>
              <button className="link" onClick={() => go(10, lv + "-" + ch)}>
                Kiểm tra chương <ArrowRight size={16} />
              </button>
            </div>
            {list
              .filter((l) => l.chapter === ch)
              .map((l) => (
                <div className="row" key={l.id}>
                  <button
                    className={"task c" + (p.best[l.id] >= 80 ? 1 : 0)}
                    style={{ flex: 1 }}
                    onClick={() => go(15, l.id)}
                  >
                    <span className="tile">{p.best[l.id] >= 80 ? <Check /> : l.no}</span>
                    <span>
                      {l.title}
                      <br />
                      <small>{l.fr}</small>
                    </span>
                    <small>
                      {p.best[l.id] !== undefined
                        ? p.best[l.id] + "%"
                        : p.steps[l.id]
                          ? "Học tiếp"
                          : next(p) === l
                            ? "Đề xuất"
                            : ""}
                    </small>
                    <ChevronRight size={16} />
                  </button>
                  <Favorite id={l.id} />
                </div>
              ))}
          </section>
        ))
      )}
      <button className="primary" onClick={() => go(10, lv)}>
        Kiểm tra cuối cấp {lv}
      </button>
    </div>
  )
}
export function Words({ l }: { l: Unit }) {
  return (
    <>
      {l.cards.map((c) => (
        <div className="row" key={c.fr}>
          <div>
            <strong>{c.fr}</strong>
            <p>{c.vi}</p>
          </div>
          <div className="line">
            <Speak text={c.fr} />
            <Favorite id={c.fr} />
          </div>
        </div>
      ))}
    </>
  )
}
export function Reference({ l }: { l: Unit }) {
  const list =
    l.id === "alphabet"
      ? [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"]
      : l.id === "numbers"
        ? Array.from({ length: 101 }, (_, i) => num(i))
        : l.id === "date"
          ? "lundi mardi mercredi jeudi vendredi samedi dimanche janvier février mars avril mai juin juillet août septembre octobre novembre décembre".split(
              " ",
            )
          : []
  return list.length ? (
    <div className="line">
      {list.map((a, i) => (
        <span className="line" key={a}>
          {l.id === "numbers" ? i + " · " : ""}
          {a}
          <Speak text={a} />
        </span>
      ))}
    </div>
  ) : null
}
export function Rule({ l }: { l: Unit }) {
  return (
    <>
      <p>{l.rule}</p>
      <div className="formula">{l.formula}</div>
      <p>
        <strong>Dễ nhầm</strong> · {l.tip}
      </p>
      <Reference l={l} />
    </>
  )
}
export function finish(p: Profile, l: Unit) {
  const score = (p.answers[l.id] || []).filter((a) => a.correct).length * 20
  ;(p.completions ??= []).push({ id: l.id, time: Date.now(), responses: [...(p.answers[l.id] || [])] })
  p.best[l.id] = Math.max(p.best[l.id] || 0, score)
  if (score >= 80) {
    award(p, l.id, 20)
    if (score === 100) award(p, l.id + "-perfect", 10)
  }
  p.steps[l.id] = 9
  p.current = ""
  return score
}
export function Lesson({ lesson: l }: { lesson: Unit }) {
  const { p, edit, go, toast } = useApp(),
    step = p.steps[l.id] || 0,
    qs = questions(l),
    answers = p.answers[l.id] || [],
    [idx, change] = useState(p.cursor[l.id] ?? Math.min(answers.length ? answers.length - 1 : 0, 4)),
    score = answers.filter((a) => a.correct).length * 20
  function to(s: number) {
    edit((d) => {
      d.current = l.id
      d.steps[l.id] = s
      day(d)
      if (s === 9) finish(d, l)
      if (s === 0) {
        d.answers[l.id] = []
        d.cursor[l.id] = 0
      }
    })
    if (s === 9 && score >= 80 && p.sound) {
      try {
        const ctx = new AudioContext(),
          osc = ctx.createOscillator(),
          gain = ctx.createGain()
        gain.gain.value = 0.045
        osc.frequency.value = 660
        osc.connect(gain).connect(ctx.destination)
        osc.start()
        osc.stop(ctx.currentTime + 0.13)
        osc.onended = () => ctx.close()
      } catch {
        toast("Đã hoàn thành bài học.")
      }
    }
    if (s === 0) change(0)
    window.scrollTo(0, 0)
  }
  return (
    <section className="stack reader">
      <div className="row">
        <button className="link" onClick={() => go(1)}>
          ← Lộ trình học
        </button>
        <span>
          {l.level} · Bài {l.no} · {step + 1}/10
        </span>
        <Favorite id={l.id} />
      </div>
      <Progress value={10 * (step + 1)} />
      <h2>
        {l.title} · {l.fr}
      </h2>
      <h3 className="blue">
        {
          [
            "Mục tiêu",
            "Từ vựng",
            "Kiến thức trọng tâm",
            "Ví dụ trong ngữ cảnh",
            "Nghe hội thoại",
            "Bài tập " + (idx + 1) + "/5",
            "Thực hành",
            "Tổng kết",
            "Kết quả",
            "Lịch ôn tập",
          ][step]
        }
      </h3>
      {step === 0 && (
        <>
          <p>{l.goal}</p>
          <div className="line">
            <button className="soft" onClick={() => go(5, l.id)}>
              <Headphones size={17} />
              Nghe
            </button>
            <button className="soft" onClick={() => go(6, l.id)}>
              <Mic size={17} />
              Nói
            </button>
            {lookup[l.id + "-read"] && (
              <button className="soft" onClick={() => go(7, l.id)}>
                <BookOpen size={17} />
                Đọc
              </button>
            )}
            <button className="soft" onClick={() => go(8, l.id)}>
              <PenLine size={17} />
              Viết
            </button>
          </div>
          <div className="formula">
            Khoảng 15 phút · Đạt từ 4/5 câu · +20 XP khi đạt lần đầu, thêm 10 XP khi đạt điểm tuyệt đối
            lần đầu.
          </div>
        </>
      )}
      {step === 1 && <Words l={l} />}
      {step === 2 && <Rule l={l} />}
      {(step === 3 || step === 4) && (
        <>
          {step === 4 && (
            <Speak label="Nghe toàn đoạn · giọng tổng hợp" text={l.lines.map((a) => a.fr).join(" ")} />
          )}
          {l.lines.map((a) => (
            <div key={a.fr}>
              <div className="line">
                <strong>{a.fr}</strong>
                <Speak text={a.fr} />
              </div>
              {p.translate && <small>{a.vi}</small>}
            </div>
          ))}
        </>
      )}
      {step === 5 && (
        <Exercise
          key={idx}
          q={qs[idx]}
          previous={answers[idx]}
          onAnswer={(a) =>
            edit((d) => {
              d.attempts.push(a)
              ;(d.answers[l.id] ??= [])[idx] = a
              d.current = l.id
            })
          }
          advance={() =>
            idx === 4
              ? to(6)
              : (() => {
                  edit((d) => {
                    d.cursor[l.id] = idx + 1
                  })
                  change(idx + 1)
                })()
          }
        />
      )}
      {step === 6 && (
        <>
          <p>{l.task}</p>
          <textarea
            rows={4}
            placeholder="Viết câu trả lời hoặc luyện nói bên dưới…"
            value={p.drafts[l.id] || ""}
            onChange={(e) =>
              edit((d) => {
                d.drafts[l.id] = e.target.value
              })
            }
          />
          <Recorder target={l.lines[0].fr} />
          <small>Tự đối chiếu với ví dụ. Phần mở không tính vào điểm.</small>
        </>
      )}
      {step === 7 && (
        <>
          <p>{l.goal}</p>
          <div className="line">
            <button className="soft" onClick={() => go(5, l.id)}>
              <Headphones size={17} />
              Nghe
            </button>
            <button className="soft" onClick={() => go(6, l.id)}>
              <Mic size={17} />
              Nói
            </button>
            {lookup[l.id + "-read"] && (
              <button className="soft" onClick={() => go(7, l.id)}>
                <BookOpen size={17} />
                Đọc
              </button>
            )}
            <button className="soft" onClick={() => go(8, l.id)}>
              <PenLine size={17} />
              Viết
            </button>
          </div>
          <Rule l={l} />
          <small>Hãy thử nhắc lại quy tắc mà không nhìn màn hình.</small>
        </>
      )}
      {step >= 8 && (
        <>
          <h1 className={score >= 80 ? "green" : ""}>
            {score}% · {score >= 80 ? "Rất tốt!" : "Cần luyện thêm"}
          </h1>
          {answers.map(
            (a, i) =>
              !a.correct && (
                <div key={i} className="bad">
                  {qs[i].prompt}
                  <p>
                    {a.answer} → {qs[i].answer}
                  </p>
                  {qs[i].why}
                </div>
              ),
          )}
          {step === 9 && (
            <>
              <p>
                Câu chưa đúng được lưu trong Sổ tay lỗi sai. Hãy tự đánh giá thẻ để lên lịch ôn từng từ.
              </p>
              <div className="line">
                <button className="outline" onClick={() => to(0)}>
                  Học lại
                </button>
                <button className="soft" onClick={() => go(2, l.id)}>
                  Ôn từ trong bài
                </button>
                <button className="soft" onClick={() => go(6, l.id)}>
                  Luyện nói
                </button>
                <button className="soft" onClick={() => go(8, l.id)}>
                  Viết theo chủ đề
                </button>
                <button className="primary" onClick={() => go(1)}>
                  Xem lộ trình
                </button>
              </div>
            </>
          )}
        </>
      )}
      {step !== 5 && step !== 9 && (
        <div className="row">
          {step > 0 ? (
            <button className="outline" onClick={() => to(step - 1)}>
              Quay lại
            </button>
          ) : (
            <span />
          )}
          <button className="primary" onClick={() => to(step + 1)}>
            {step === 0 ? "Bắt đầu học" : step === 8 ? "Hoàn thành bài học" : "Tiếp theo"}{" "}
            <ArrowRight size={17} />
          </button>
        </div>
      )}
    </section>
  )
}
function Comparisons() {
  const { go } = useApp()
  const [idx, choose] = useState(0)
  const c = comparisons[idx]
  return (
    <section className="stack">
      <div className="row">
        <h2>Phân biệt cách dùng</h2>
        <select aria-label="Cặp kiến thức" value={idx} onChange={(e) => choose(+e.target.value)}>
          {comparisons.map((row, i) => (
            <option key={row[0]} value={i}>
              {row[1]}
            </option>
          ))}
        </select>
      </div>
      <div className="grid">
        {[2, 5].map((i) => (
          <div className="formula" key={i}>
            <strong>{c[i]}</strong>
            <p>
              {c[i + 1]} <Speak text={c[i + 1]} />
            </p>
            <small>{c[i + 2]}</small>
          </div>
        ))}
      </div>
      <p>{c[8]}</p>
      <div className="line">
        <button className="soft" onClick={() => go(15, c[0])}>
          Xem bài liên quan
        </button>
        <button className="primary" onClick={() => go(9, c[0])}>
          Luyện phân biệt
        </button>
      </div>
    </section>
  )
}
let browserVerbs: VerbsInfo | undefined
export function Grammar() {
  const { p, keyId, go } = useApp(),
    [lv, set] = useState(
      Object.values(course)
        .flat()
        .find((a) => a.id === keyId)?.level || p.level,
    ),
    [selected, select] = useState(keyId || course[lv][0].id),
    [verb, change] = useState("être"),
    [gender, genderTo] = useState("M"),
    [aux, auxTo] = useState("etre"),
    [rows, show] = useState<string[][]>([]),
    [tense, choose] = useState("PRESENT"),
    [err, fail] = useState("")
  const l = course[lv].find((l) => l.id === selected) || course[lv][0]
  async function search() {
    try {
      if (process.env.NEXT_PUBLIC_STATIC_WEB === "1") {
        if (!browserVerbs) {
          const response = await fetch("/conjugations.json")
          if (!response.ok) throw Error()
          browserVerbs = (await response.json()) as VerbsInfo
        }
        show(conjugate(browserVerbs, verb, tense, gender === "F", aux === "avoir"))
        fail("")
        return
      }
      const r = await fetch(
        "/api/verb?v=" + encodeURIComponent(verb) + "&t=" + tense + "&gender=" + gender + "&aux=" + aux,
      )
      const list = await r.json()
      if (!r.ok) throw Error()
      show(list)
      fail("")
    } catch {
      show([])
      fail("Chưa tra được động từ này. Kiểm tra nguyên mẫu và kết nối với máy chủ.")
    }
  }
  return (
    <div className="stack">
      <section className="stack">
        <h2>Chia động từ</h2>
        <small>
          Nhập nguyên mẫu như parler, se lever, s’habiller. Bảng phản thân hỗ trợ một số động từ thông
          dụng.
        </small>
        <div className="line">
          <input
            value={verb}
            aria-label="Động từ"
            onChange={(e) => {
              change(e.target.value)
              auxTo("etre")
              show([])
            }}
          />
          <select
            aria-label="Thì hoặc thức"
            value={tense}
            onChange={(e) => {
              choose(e.target.value)
              show([])
            }}
          >
            {Object.entries({
              PRESENT: "Présent",
              PASSE_COMPOSE: "Passé composé",
              IMPARFAIT: "Imparfait",
              FUTUR: "Futur simple",
              PLUS_QUE_PARFAIT: "Plus-que-parfait",
              CONDITIONNEL_PRESENT: "Conditionnel présent",
              SUBJONCTIF_PRESENT: "Subjonctif présent",
              IMPERATIF_PRESENT: "Impératif",
              PROCHE: "Futur proche",
              RECENT: "Passé récent",
            }).map(([v, t]) => (
              <option key={v} value={v}>
                {t}
              </option>
            ))}
          </select>
          <select
            aria-label="Giống chủ ngữ"
            value={gender}
            onChange={(e) => {
              genderTo(e.target.value)
              show([])
            }}
          >
            <option value="M">Giống đực</option>
            <option value="F">Giống cái</option>
          </select>
          {dualAux.includes(verb.trim().toLowerCase()) &&
            ["PASSE_COMPOSE", "PLUS_QUE_PARFAIT"].includes(tense) && (
              <select
                aria-label="Cách dùng"
                value={aux}
                onChange={(e) => {
                  auxTo(e.target.value)
                  show([])
                }}
              >
                <option value="etre">Di chuyển · être</option>
                <option value="avoir">Có tân ngữ trực tiếp · avoir</option>
              </select>
            )}
          <button className="primary" onClick={search}>
            Tra cứu
          </button>
        </div>
        {err}
        {rows.map(([subject, stem, end]) => (
          <div className="row" key={subject}>
            {subject}
            <strong>
              {stem}
              <span className="blue">{end}</span>
            </strong>
          </div>
        ))}
        {rows.length > 0 && (
          <small>
            Lefff · Vous được hiểu là số nhiều. Mệnh lệnh dùng nhãn ngôi để tra cứu. Với phản thân, mẫu
            xét trường hợp không có tân ngữ trực tiếp khác đi kèm.
          </small>
        )}
      </section>
      <Comparisons />
      <section className="stack">
        <div className="line">
          <Level value={lv} on={set} />
          <select value={l.id} onChange={(e) => select(e.target.value)}>
            {course[lv].map((x) => (
              <option key={x.id} value={x.id}>
                {x.title}
              </option>
            ))}
          </select>
          <Favorite id={l.id} />
        </div>
        <Rule l={l} />
        {l.lines.map((a) => (
          <p key={a.fr}>
            {a.fr} · {a.vi}
          </p>
        ))}
        <button className="primary" onClick={() => go(9, l.id)}>
          Làm bài tập
        </button>
      </section>
    </div>
  )
}
export function Pronunciation() {
  return (
    <div className="stack">
      <section>
        <h2>Bảng chữ cái</h2>
        <Reference l={course.A0[0]} />
      </section>
      <section className="stack">
        <h2>Âm tiếng Pháp · IPA</h2>
        <small>Giọng tổng hợp. Một số cặp âm có thể trùng nhau tùy vùng, như /a/ và /ɑ/.</small>
        <div className="grid">
          {sounds.map((v) => (
            <div className="line" key={v}>
              <Speak text={v.split(" · ")[1]} />
              {v}
            </div>
          ))}
        </div>
        <Rule l={course.A0[2]} />
        <Rule l={course.A0[5]} />
        <Recorder target="Tu habites dans cette rue ?" />
      </section>
    </div>
  )
}
