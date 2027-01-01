import { useRef, useState } from "react"
import { Question, shuffle } from "../content"
import { Attempt, grade } from "./model"
import { useApp, Speak, Marks } from "./ui"
function PairGrid({ q, submit }: { q: Question; submit: (s: string) => void }) {
  const [options] = useState(() => shuffle(q.lesson.cards.map((c) => c.vi)))
  const [matches, match] = useState<Record<number, string>>({})
  const [active, select] = useState(0)
  const cards = q.lesson.cards
  function pick(i: number) {
    const next = { ...matches }
    delete next[i]
    match(next)
    select(i)
  }
  function assign(value: string) {
    const copy = { ...matches, [active]: value }
    match(copy)
    const next = cards.findIndex((_, i) => !copy[i])
    select(next)
  }
  return (
    <div className="stack">
      <small>Chọn từ tiếng Pháp rồi chọn nghĩa tương ứng. Nhấn lại từ đã ghép để thay đổi.</small>
      <div className="pair-grid">
        <div>
          {cards.map((c, i) => (
            <button
              key={c.fr}
              className={active === i ? "primary" : "outline"}
              aria-pressed={active === i}
              onClick={() => pick(i)}
            >
              {c.fr}
              {matches[i] && <span>→ {matches[i]}</span>}
            </button>
          ))}
        </div>
        <div>
          {options.map((o) => (
            <button
              key={o}
              disabled={active < 0 || Object.values(matches).includes(o)}
              className="soft"
              onClick={() => assign(o)}
            >
              {o}
            </button>
          ))}
        </div>
      </div>
      <button
        className="primary"
        disabled={Object.keys(matches).length !== cards.length}
        onClick={() => submit(cards.map((c, i) => c.fr + " → " + matches[i]).join("\n"))}
      >
        Kiểm tra các cặp
      </button>
    </div>
  )
}
export function Exercise({
  q,
  previous,
  onAnswer,
  advance,
  exam = false,
  last = false,
}: {
  q: Question
  previous?: Attempt
  onAnswer: (a: Attempt) => void
  advance: () => void
  exam?: boolean
  last?: boolean
}) {
  const { p, edit, toast } = useApp(),
    [result, set] = useState(previous),
    [value, change] = useState(""),
    [pool] = useState(() => shuffle(q.options || q.answer.split(" ").filter(Boolean))),
    [order, place] = useState<number[]>([]),
    [show, reveal] = useState(false)
  const ref = useRef<HTMLInputElement>(null)
  const translation = q.kind.startsWith("Dịch sang")
  const [compare, ask] = useState(false)
  function submit(answer: string, decision?: boolean) {
    if (result || !answer.trim()) return
    const correct = grade(answer, q.answer, p.strict || !!q.options || q.kind === "Ghép cặp").correct
    if (translation && !correct && decision === undefined && !exam) {
      ask(true)
      return
    }
    ask(false)
    const a = {
      id: q.id,
      answer,
      time: Date.now(),
      correct: decision ?? correct,
      skill: q.skill,
      ...(decision !== undefined ? { self: true } : {}),
    }
    set(a)
    onAnswer(a)
  }
  return (
    <div className="stack">
      <div className="row">
        <span className="pill">{q.kind}</span>
        <button
          className="muted"
          onClick={() => {
            edit((d) => {
              if (!d.reports.includes(q.id)) d.reports.push(q.id)
            })
            toast("Đã lưu báo lỗi " + q.id + " trong bản sao dữ liệu cá nhân.")
          }}
        >
          Báo lỗi câu hỏi
        </button>
      </div>
      <h2>{q.prompt}</h2>
      {q.kind === "Sắp xếp câu" && <small>Ghép lại nguyên văn câu mẫu đã học, kể cả dấu câu.</small>}
      {q.sound && (
        <div className="line">
          <Speak text={q.sound} label="Nghe giọng tổng hợp" />
          <Speak text={q.sound} rate={0.65} label="Nghe chậm" />
          {!exam && (
            <button className="link" onClick={() => reveal(!show)}>
              Phụ đề
            </button>
          )}
          {show && q.sound}
        </div>
      )}
      {!result && compare && (
        <div className="stack formula">
          <strong>Đối chiếu bản dịch</strong>
          <p>{value}</p>
          <p>Gợi ý · {q.answer.split("|").join(" / ")}</p>
          <p>{q.why}</p>
          <small>
            Ứng dụng chưa thể xác minh cách diễn đạt khác. Hãy tự so sánh nghĩa và cấu trúc. Lượt tự đánh
            giá được lưu riêng.
          </small>
          <div className="line">
            <button className="soft" onClick={() => submit(value, true)}>
              Đúng ý
            </button>
            <button className="outline" onClick={() => submit(value, false)}>
              Cần ôn lại
            </button>
            <button className="link" onClick={() => ask(false)}>
              Sửa bản dịch
            </button>
          </div>
        </div>
      )}
      {!result && !compare && q.kind === "Ghép cặp" && <PairGrid q={q} submit={submit} />}
      {!result &&
        !compare &&
        q.kind !== "Ghép cặp" &&
        (q.options ? (
          <div className="grid">
            {pool.map((o, i) => (
              <button key={o} className="outline choice" onClick={() => submit(o)}>
                <span>{String.fromCharCode(65 + i)}</span>
                {o}
              </button>
            ))}
          </div>
        ) : (
          <>
            {q.kind === "Sắp xếp câu" ? (
              <>
                <div className="line box">
                  {order.map((i) => (
                    <button className="soft" key={i} onClick={() => place(order.filter((n) => n !== i))}>
                      {pool[i]}
                    </button>
                  ))}
                </div>
                <div className="line">
                  {pool.map((o, i) => (
                    <button
                      key={i}
                      className="outline"
                      disabled={order.includes(i)}
                      onClick={() => place([...order, i])}
                    >
                      {o}
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <>
                <input
                  ref={ref}
                  placeholder="Nhập câu trả lời"
                  autoComplete="off"
                  value={value}
                  onChange={(e) => change(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") submit(value)
                  }}
                />
                <Marks
                  on={(c) => {
                    const el = ref.current!,
                      i = el.selectionStart ?? value.length
                    change(value.slice(0, i) + c + value.slice(el.selectionEnd ?? i))
                    requestAnimationFrame(() => {
                      el.focus()
                      el.setSelectionRange(i + 1, i + 1)
                    })
                  }}
                />
              </>
            )}
            <button
              className="primary"
              disabled={!value.trim() && order.length !== pool.length}
              onClick={() => submit(value || order.map((i) => pool[i]).join(" "))}
            >
              {exam ? "Ghi đáp án" : "Kiểm tra"}
            </button>
          </>
        ))}
      {result && (
        <>
          {!exam ? (
            <div className={result.correct ? "good" : "bad"}>
              <h3>
                {result.self
                  ? result.correct
                    ? "Tự đánh giá đúng ý"
                    : "Đã lưu để ôn lại"
                  : result.correct
                    ? "Chính xác!"
                    : "Chưa đúng"}
              </h3>
              <p>Bạn chọn “{result.answer}”</p>
              {grade(result.answer, q.answer).accent && <p>Chú ý dấu và ký tự tiếng Pháp.</p>}
              <b>Đáp án · {q.answer.split("|").join(" / ")}</b>
              <p>{q.why}</p>
            </div>
          ) : (
            <p>Đã ghi câu trả lời.</p>
          )}
          <div className="row">
            {!exam && (
              <button
                className="outline"
                onClick={() => {
                  set(undefined)
                  change("")
                  place([])
                }}
              >
                Thử lại
              </button>
            )}
            <button className="primary" onClick={advance}>
              {last ? "Xem kết quả" : "Tiếp theo"}
            </button>
          </div>
        </>
      )}
    </div>
  )
}
