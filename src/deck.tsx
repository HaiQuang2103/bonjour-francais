import { useState, useEffect } from "react"
import Papa from "papaparse"
import { allCards, bank, course, lessons, lookup, shuffle } from "../content"
import { activeErrors, award, Card, dateKey, day, download, plain, schedule } from "./model"
import { Favorite, Level, Speak, Tabs, useApp } from "./ui"
import { Exercise } from "./exercise"
export function Deck() {
  const { p, edit, keyId, toast } = useApp(),
    [lv, set] = useState(lessons.find((l) => l.id === keyId)?.level || p.level),
    [tab, tabTo] = useState(keyId === "due" ? 1 : keyId === "hard" ? 2 : keyId === "stars" ? 3 : 0),
    [term, search] = useState(""),
    [topic, pick] = useState(lessons.find((l) => l.id === keyId)?.title || ""),
    [flip, turn] = useState(false),
    [rev, reverse] = useState(false),
    [idx, change] = useState(0),
    [auto, toggle] = useState(true),
    [fr, french] = useState(""),
    [vi, viet] = useState(""),
    [group, name] = useState("Cá nhân")
  const all = [...allCards, ...p.custom.filter((a) => !allCards.some((c) => a.fr === c.fr))],
    filtered = (tab === 4 ? p.custom : all).filter((c) => {
      const m = p.memory[c.fr]
      return (
        [
          c.level === lv,
          m && m.due <= Date.now(),
          m && (m.run === 0 || m.ease < 2.35),
          p.stars.includes(c.fr),
          p.custom.includes(c),
        ][tab] &&
        (!topic || c.topic === topic) &&
        plain(c.fr + " " + c.vi).includes(plain(term))
      )
    })
  const c = filtered[idx % filtered.length],
    m = c && p.memory[c.fr]
  function move(to: number) {
    change((to + filtered.length) % filtered.length)
    turn(false)
  }
  function reset() {
    change(0)
    turn(false)
  }
  function add(rows: Partial<Card>[]) {
    const seen = new Set(all.map((a) => a.fr.toLowerCase().normalize("NFC"))),
      added: Card[] = []
    for (const row of rows) {
      const fr = row.fr?.trim(),
        vi = row.vi?.trim()
      if (!fr || !vi || seen.has(fr.toLowerCase().normalize("NFC"))) continue
      seen.add(fr.toLowerCase().normalize("NFC"))
      added.push({
        fr,
        vi,
        topic: row.topic?.trim() || group || "Cá nhân",
        level: course[row.level || ""] ? row.level! : lv,
      })
    }
    if (added.length) {
      edit((d) => {
        d.custom.unshift(...added)
      })
      tabTo(4)
      pick("")
      search("")
      french("")
      viet("")
      reset()
    }
    toast("Đã thêm " + added.length + " thẻ. Bỏ qua thẻ trùng hoặc thiếu dữ liệu.")
  }
  function rate(n: number) {
    const mem = schedule(m, n)
    edit((d) => {
      d.memory[c.fr] = mem
      const today = day(d)
      today.reviews++
      if (today.reviews >= 10) award(d, "cards" + dateKey(), 10)
    })
    toast(n === 0 ? "Ôn lại sau 10 phút" : "Ôn lại sau " + mem.interval + " ngày")
    if (auto) move(idx + (tab === 1 ? 0 : 1))
    else turn(false)
  }
  return (
    <div className="stack">
      <Tabs
        items={["Theo cấp", "Đến hạn", "Từ khó", "Yêu thích", "Cá nhân"]}
        index={tab}
        on={(i) => {
          tabTo(i)
          pick("")
          reset()
        }}
      />
      <div className="line">
        {tab === 0 && (
          <Level
            value={lv}
            on={(s) => {
              set(s)
              pick("")
              reset()
            }}
          />
        )}
        <input
          placeholder="Tìm từ hoặc nghĩa…"
          value={term}
          onChange={(e) => {
            search(e.target.value)
            reset()
          }}
        />
        <select
          aria-label="Chủ đề"
          value={topic}
          onChange={(e) => {
            pick(e.target.value)
            reset()
          }}
        >
          <option value="">Tất cả chủ đề</option>
          {[
            ...new Set(
              (tab === 4 ? p.custom : all)
                .filter((c) => (tab === 0 ? c.level === lv : tab === 4 ? p.custom.includes(c) : true))
                .map((c) => c.topic),
            ),
          ].map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
        <button
          className="soft"
          onClick={() => {
            reverse(!rev)
            turn(false)
          }}
        >
          {rev ? "Việt → Pháp" : "Pháp → Việt"}
        </button>
      </div>
      {c ? (
        <section className="stack reader">
          <div className="row">
            <span className="pill">
              {c.level} · {c.topic}
            </span>
            <small>
              {(idx % filtered.length) + 1} / {filtered.length}
            </small>
            <Favorite id={c.fr} />
          </div>
          <button className="flash" onClick={() => turn(!flip)}>
            <h1>{rev ? c.vi : c.fr}</h1>
            {!rev && c.ipa}
            {flip ? (
              <>
                <h2 className="blue">{rev ? c.fr : c.vi}</h2>
                <small>
                  {c.pos} {c.plural && " · " + c.plural}
                </small>
                {c.example && (
                  <div>
                    {c.example}
                    <br />
                    <small>{c.translation}</small>
                  </div>
                )}
              </>
            ) : (
              <small>Chạm để lật thẻ</small>
            )}
          </button>
          <div className="row">
            <button className="link" onClick={() => move(idx - 1)}>
              ← Trước
            </button>
            <div className="line">
              <Speak text={c.fr} label="Nghe" />
              <Speak text={c.fr} label="Chậm" rate={0.6} />
            </div>
            <button className="link" onClick={() => move(idx + 1)}>
              Sau →
            </button>
          </div>
          {flip && (
            <div className="line">
              {["Quên", "Khó", "Nhớ", "Dễ"].map((s, i) => (
                <button
                  key={s}
                  style={{ flex: 1 }}
                  className={["danger", "outline", "primary", "good"][i]}
                  onClick={() => rate(i)}
                >
                  {s}
                </button>
              ))}
            </div>
          )}
          <div className="row">
            <label className="line">
              <input type="checkbox" checked={auto} onChange={() => toggle(!auto)} />
              Tự chuyển thẻ
            </label>
            <small>
              {m
                ? "Chuỗi đúng " + m.run + " · Ôn " + new Date(m.due).toLocaleString("vi-VN")
                : "Chưa học"}{" "}
              · Giọng tổng hợp
            </small>
          </div>
        </section>
      ) : (
        <section>
          Không có thẻ phù hợp.{" "}
          <button
            className="link"
            onClick={() => {
              tabTo(0)
              pick("")
              search("")
              reset()
            }}
          >
            Xem thẻ theo cấp
          </button>
        </section>
      )}
      <section className="stack">
        <h3>Bộ thẻ cá nhân</h3>
        <div className="line">
          <input placeholder="Tiếng Pháp" value={fr} onChange={(e) => french(e.target.value)} />
          <input placeholder="Nghĩa tiếng Việt" value={vi} onChange={(e) => viet(e.target.value)} />
          <input aria-label="Tên bộ" value={group} onChange={(e) => name(e.target.value)} />
          <button
            className="primary"
            disabled={!fr.trim() || !vi.trim()}
            onClick={() => add([{ fr, vi }])}
          >
            Thêm thẻ
          </button>
        </div>
        <div className="row">
          <label>
            Nhập CSV · fr,vi,topic,level
            <input
              type="file"
              accept=".csv"
              onChange={async (e) => {
                const f = e.target.files?.[0]
                if (f) add(Papa.parse<Card>(await f.text(), { header: true, skipEmptyLines: true }).data)
              }}
            />
          </label>
          <button
            className="outline"
            disabled={!filtered.length}
            onClick={() =>
              download(
                "\uFEFF" +
                  Papa.unparse(
                    filtered.map(({ fr, vi, topic, level }) => ({ fr, vi, topic, level })),
                    { escapeFormulae: true },
                  ),
                "the-tu.csv",
              )
            }
          >
            Xuất {filtered.length} thẻ CSV
          </button>
        </div>
      </section>
    </div>
  )
}
export function Review() {
  const { p, go, keyId, edit } = useApp(),
    [active, start] = useState<string[]>(() => {
      const [level, kind, chapter] = keyId.split("-")
      if (kind === "chapter") {
        const current = shuffle(
          bank.filter((q) => q.lesson.level === level && q.lesson.chapter === +chapter),
        )
        const earlier = shuffle(
          bank.filter((q) => q.lesson.level === level && q.lesson.chapter < +chapter),
        )
        return shuffle([...current.slice(0, earlier.length ? 6 : 10), ...earlier.slice(0, 4)]).map(
          (q) => q.id,
        )
      }
      return bank.filter((q) => q.lesson.id === keyId).map((q) => q.id)
    }),
    [index, change] = useState(0),
    [lv, set] = useState(p.level),
    [topic, choose] = useState(""),
    [kind, setKind] = useState("Ghép cặp")
  const errors = activeErrors(p),
    q = lookup[active[index]]
  useEffect(() => {
    change(0)
  }, [active])
  if (q)
    return (
      <section className="stack reader">
        <div className="row">
          <button className="link" onClick={() => start([])}>
            ← Ôn tập
          </button>
          {index + 1}/{active.length}
        </div>
        <Exercise
          key={q.id}
          q={q}
          onAnswer={(a) =>
            edit((d) => {
              d.attempts.push(a)
              day(d)
            })
          }
          advance={() => change(index + 1)}
        />
      </section>
    )
  return (
    <div className="stack">
      {active.length > 0 && <p className="good">Đã ôn hết lượt này.</p>}
      <section className="stack">
        <h2>Ôn tập hôm nay</h2>
        <button
          className="soft"
          onClick={() => {
            const weak = new Set(errors.map((a) => lookup[a.id]?.lesson.id))
            const pool = bank.filter((q) => q.lesson.level === lv)
            const focused = shuffle(pool.filter((q) => weak.has(q.lesson.id)))
            const rest = shuffle(pool.filter((q) => !weak.has(q.lesson.id)))
            start([...focused.slice(0, 6), ...rest, ...focused.slice(6)].slice(0, 10).map((q) => q.id))
          }}
        >
          Ôn tích lũy · 10 câu {lv}
        </button>
        <small>Ưu tiên chủ đề còn lỗi, sau đó xen kẽ các bài trong cùng cấp.</small>
        <div className="line">
          <button className="primary" onClick={() => go(2, "due")}>
            Thẻ đến hạn
          </button>
          <button className="outline" onClick={() => go(2, "hard")}>
            Từ khó
          </button>
          <button
            className="outline"
            onClick={() =>
              start(
                shuffle(bank.filter((a) => a.lesson.level === lv))
                  .slice(0, 10)
                  .map((x) => x.id),
              )
            }
          >
            Ngẫu nhiên · {lv}
          </button>
          <button className="outline" onClick={() => go(10, lv)}>
            Ôn trước kỳ thi
          </button>
        </div>
        <div className="line">
          <Level
            value={lv}
            on={(v) => {
              set(v)
              choose("")
            }}
          />
          <select value={topic} onChange={(e) => choose(e.target.value)}>
            <option value="">Chọn chủ đề</option>
            {course[lv].map((x) => (
              <option value={x.id} key={x.id}>
                {x.title}
              </option>
            ))}
          </select>
          <button
            className="soft"
            disabled={!topic}
            onClick={() => start(bank.filter((q) => q.lesson.id === topic).map((x) => x.id))}
          >
            Ôn chủ đề
          </button>
        </div>
      </section>
      <section className="stack">
        <h2>Luyện theo dạng bài · {lv}</h2>
        <div className="line">
          <select aria-label="Dạng bài" value={kind} onChange={(e) => setKind(e.target.value)}>
            {[...new Set(bank.map((x) => x.kind))].map((k) => (
              <option value={k} key={k}>
                {k} ({bank.filter((x) => x.kind === k && x.lesson.level === lv).length})
              </option>
            ))}
          </select>
          <button
            className="primary"
            onClick={() =>
              start(
                shuffle(bank.filter((x) => x.kind === kind && x.lesson.level === lv))
                  .slice(0, 10)
                  .map((x) => x.id),
              )
            }
          >
            Luyện ngay
          </button>
        </div>
        <small>Tối đa 10 câu mỗi lượt. Đổi trình độ ở phần ôn chủ đề.</small>
      </section>
      <section>
        <div className="row">
          <h2>Sổ tay lỗi sai · {errors.length}</h2>
          {errors.length > 0 && (
            <button className="primary" onClick={() => start(errors.map((e) => e.id))}>
              Ôn câu sai
            </button>
          )}
        </div>
        {!errors.length && (
          <p>Chưa có lỗi cần sửa. Câu trả lời đúng khi làm lại sẽ đưa lỗi ra khỏi danh sách này.</p>
        )}
        {errors.map((a) => {
          const z = lookup[a.id]
          return (
            z && (
              <div key={z.id}>
                <hr />
                <small>
                  {z.lesson.title} · Sai {p.attempts.filter((t) => !t.correct && t.id === a.id).length}{" "}
                  lần
                </small>
                <h3>{z.prompt}</h3>
                <p>
                  {a.answer} → {z.answer}
                </p>
                <p>{z.why}</p>
                <button className="soft" onClick={() => start([z.id])}>
                  Làm lại
                </button>
              </div>
            )
          )
        })}
      </section>
    </div>
  )
}
