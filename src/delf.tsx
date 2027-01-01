import { useEffect, useState } from "react"
import { mocks } from "../content/delf"
import { readings } from "../content/reading"
import { shuffle } from "../content"
import { useApp, Speak } from "./ui"
import { wordCount } from "./model"
import { Recorder } from "./practice"
export type Mock = {
  lv: string
  preparing?: boolean
  notes?: string
  plays?: number[]
  phase: number
  end: number
  answers: string[]
  texts: string[]
  checks: boolean[]
  time: number
}
const names = ["Nghe", "Đọc", "Viết", "Nói"]
const criteria = [
  [
    "Hoàn thành đủ yêu cầu và số từ",
    "Đúng đối tượng và cách xưng hô",
    "Trình tự rõ ràng",
    "Từ vựng phù hợp",
    "Đã kiểm tra chia động từ và hòa hợp",
  ],
  [
    "Trả lời đủ ba phần",
    "Diễn đạt dễ hiểu",
    "Phản hồi phù hợp với tình huống",
    "Dùng từ và cấu trúc phù hợp",
    "Nói liền mạch và tự sửa lỗi",
  ],
]
// Preserve the exact order used by v0.1 saved attempts even when the library grows.
const readingIds: Record<string, string[]> = {
  A1: ["logement", "loisir"],
  A2: ["voyage", "sport"],
  B1: ["debattre", "eco"],
}
export function tasks(lv: string) {
  return [
    ...mocks[lv].audio,
    ...readingIds[lv]
      .map((id) => readings.find((r) => r[0] === id)!)
      .map((r) => [r[1], r[3], r[4], r[5]]),
  ]
}
function Item({
  data,
  audio,
  answer,
  remaining,
  onPlayed,
  on,
}: {
  data: string[]
  remaining?: number
  onPlayed: () => void
  audio: boolean
  answer: string
  on: (s: string) => void
}) {
  const [opts] = useState(() => shuffle(data[2].split("/")))
  return (
    <div className="stack">
      {audio ? (
        <Speak
          label={
            remaining === undefined
              ? "Nghe giọng tổng hợp × 2"
              : "Giọng tổng hợp · còn " + remaining + " lượt"
          }
          limit={remaining}
          onPlayed={onPlayed}
          text={data[0]}
          times={remaining === undefined ? 2 : 1}
        />
      ) : (
        <p>{data[0]}</p>
      )}
      <strong>{data[1]}</strong>
      <div className="grid">
        {opts.map((o) => (
          <button className={answer === o ? "primary" : "outline"} key={o} onClick={() => on(o)}>
            {o}
          </button>
        ))}
      </div>
    </div>
  )
}
function Summary({ m }: { m: Mock }) {
  const list = tasks(m.lv)
  return (
    <details>
      <summary>
        {m.lv} · {new Date(m.time).toLocaleString("vi-VN")}
      </summary>
      {names.map((s, i) => (
        <p key={i}>
          {s} ·{" "}
          {i < 2
            ? list.slice(2 * i, 2 * i + 2).filter((q, j) => q[2].split("/")[0] === m.answers[i * 2 + j])
                .length + "/2 đúng"
            : m.checks.slice((i - 2) * 5, (i - 1) * 5).filter(Boolean).length +
              "/5 tiêu chí tự đánh giá"}
        </p>
      ))}
      {list.map(([fr, q, o, why], i) => (
        <div key={q}>
          <hr />
          <small>{fr}</small>
          <p>{q}</p>
          <p>
            {m.answers[i] || "Bỏ trống"} → {o.split("/")[0]}
          </p>
          {why}
        </div>
      ))}
      {m.texts.map((s, i) => (
        <p key={i}>{s}</p>
      ))}
    </details>
  )
}
export function Delf({ level, timed }: { level: string; timed: boolean }) {
  const { p, edit } = useApp(),
    m = p.mock,
    [now, tick] = useState(Date.now())
  function advance() {
    edit((d) => {
      const a = d.mock
      if (!a || a.phase !== m?.phase || a.preparing !== m?.preparing) return
      if (a.preparing) {
        a.preparing = false
        a.end = Date.now() + mocks[a.lv].minutes[3] * 60000
        return
      }
      if (a.phase === 3) {
        d.mocks.unshift({ ...a, time: Date.now() })
        d.mock = null
      } else {
        a.phase++
        if (a.end) {
          a.preparing = a.phase === 3
          a.end = Date.now() + (a.preparing ? 10 : mocks[a.lv].minutes[a.phase]) * 60000
        }
      }
    })
  }
  useEffect(() => {
    if (!m?.end) return
    const t = setInterval(() => {
      tick(Date.now())
      if (Date.now() >= m.end) advance()
    }, 1000)
    return () => clearInterval(t)
  }, [m?.end])
  if (!m)
    return (
      <div className="stack">
        {mocks[level] && (
          <button
            className="primary"
            onClick={() => {
              tick(Date.now())
              edit((d) => {
                d.mock = {
                  lv: level,
                  time: Date.now(),
                  phase: 0,
                  plays: [0, 0],
                  notes: "",
                  answers: Array(4).fill(""),
                  texts: mocks[level].writing.map(() => ""),
                  checks: Array(10).fill(false),
                  end: timed ? Date.now() + mocks[level].minutes[0] * 60000 : 0,
                }
              })
            }}
          >
            Luyện DELF {level} rút gọn · {timed ? "Có giờ" : "Tự do"}
          </button>
        )}
        {p.mocks.length > 0 && <h3>Kết quả luyện DELF</h3>}
        {p.mocks.map((x) => (
          <Summary m={x} key={x.time} />
        ))}
      </div>
    )
  const i = m.phase,
    mat = mocks[m.lv],
    left = Math.max(0, Math.ceil((m.end - now) / 1000))
  return (
    <div className="stack">
      <div className="row">
        <h2>
          {m.lv} · {m.preparing ? "Chuẩn bị nói" : names[i]} ({i + 1}/4)
        </h2>
        {m.end > 0 && (
          <strong>
            {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}
          </strong>
        )}
      </div>
      {i < 2 ? (
        tasks(m.lv)
          .slice(i * 2, i * 2 + 2)
          .map((q, j) => (
            <Item
              key={q[1]}
              data={q}
              audio={i === 0}
              remaining={m.end ? Math.max(0, 2 - (m.plays?.[j] || 0)) : undefined}
              onPlayed={() =>
                edit((d) => {
                  if (d.mock?.time === m.time && d.mock.phase === 0) {
                    const plays = (d.mock.plays ??= [0, 0])
                    plays[j] = Math.min(2, plays[j] + 1)
                  }
                })
              }
              answer={m.answers[i * 2 + j]}
              on={(s) =>
                edit((d) => {
                  d.mock!.answers[i * 2 + j] = s
                })
              }
            />
          ))
      ) : i === 2 ? (
        mat.writing.map((s, j) => (
          <label key={s}>
            {s}
            <textarea
              rows={5}
              value={m.texts[j]}
              onChange={(e) =>
                edit((d) => {
                  d.mock!.texts[j] = e.target.value
                })
              }
            />
            <small>{wordCount(m.texts[j])} từ</small>
          </label>
        ))
      ) : (
        <>
          {mat.oral.map((s, k) =>
            m.preparing && k < (m.lv === "B1" ? 2 : 1) ? null : (
              <p key={s}>
                {k + 1}. {s}
              </p>
            ),
          )}
          {m.preparing ? (
            <label>
              Ghi chú chuẩn bị · 10 phút
              <textarea
                rows={4}
                value={m.notes || ""}
                onChange={(e) =>
                  edit((d) => {
                    if (d.mock) d.mock.notes = e.target.value
                  })
                }
              />
            </label>
          ) : (
            <>
              {m.notes && <p className="formula">{m.notes}</p>}
              <Recorder target="" />
            </>
          )}
        </>
      )}
      {i >= 2 && !m.preparing && (
        <>
          <h3>Tự đánh giá</h3>
          {criteria[i - 2].map((s, j) => {
            const n = (i - 2) * 5 + j
            return (
              <label className="line" key={s}>
                <input
                  type="checkbox"
                  checked={m.checks[n]}
                  onChange={() =>
                    edit((d) => {
                      d.mock!.checks[n] = !m.checks[n]
                    })
                  }
                />
                {s}
              </label>
            )
          })}
        </>
      )}
      <div className="row">
        <button
          className="outline"
          onClick={() => {
            if (confirm("Bỏ lượt luyện DELF này?"))
              edit((d) => {
                d.mock = null
              })
          }}
        >
          Hủy lượt
        </button>
        <button className="primary" onClick={advance}>
          {m.preparing ? "Bắt đầu nói" : i === 3 ? "Nộp bài DELF" : "Chuyển phần"}
        </button>
      </div>
    </div>
  )
}
