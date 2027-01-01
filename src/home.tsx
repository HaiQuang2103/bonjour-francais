import {
  ArrowRight,
  ChevronRight,
  Check,
  Clock3,
  Target,
  BookOpen,
  RotateCcw,
  Flag,
  ChevronDown,
} from "lucide-react"
import { useState } from "react"
import { useApp, icons, Progress, Speak, Favorite } from "./ui"
import { dateKey, levels, names, Profile, activeErrors } from "./model"
import { course, lookup } from "../content"
export const pct = (p: Profile, l: string) =>
  Math.round((100 * course[l].filter((x) => p.best[x.id] >= 80).length) / course[l].length)
export const next = (p: Profile) =>
  course[p.level].find((x) => p.current === x.id && p.steps[x.id] < 9) ||
  course[p.level].find((x) => !(p.best[x.id] >= 80)) ||
  course[p.level][0]
export function Chart() {
  const { p } = useApp()
  const [period, change] = useState(1)
  const now = new Date()
  const data = Array.from({ length: 7 }, (_, i) => {
    if (period === -1) {
      const d = new Date(now.getFullYear(), now.getMonth() - 6 + i, 1)
      const prefix = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-"
      const seconds = Object.entries(p.days)
        .filter(([key]) => key.startsWith(prefix))
        .reduce((sum, [, day]) => sum + day.seconds, 0)
      return { label: "T" + (d.getMonth() + 1), m: Math.round(seconds / 60) }
    }
    const d = new Date()
    d.setDate(now.getDate() - (6 - i) * period)
    return {
      label:
        period === 1
          ? ["CN", "T2", "T3", "T4", "T5", "T6", "T7"][d.getDay()]
          : d.getDate() + "/" + (d.getMonth() + 1),
      m: Math.round(
        Array.from(
          { length: period },
          (_, j) => p.days[dateKey((i - 6) * period - j)]?.seconds || 0,
        ).reduce((a, b) => a + b, 0) / 60,
      ),
    }
  })
  return (
    <section>
      <div className="row">
        <h3>Hoạt động học tập</h3>
        <select aria-label="Khoảng thống kê" value={period} onChange={(e) => change(+e.target.value)}>
          <option value="1">7 ngày</option>
          <option value="7">7 tuần</option>
          <option value="30">7 kỳ 30 ngày</option>
          <option value="-1">7 tháng lịch</option>
        </select>
      </div>
      <p>{data.reduce((s, v) => s + v.m, 0)} phút học</p>
      <div className="chart">
        {data.map((v, i) => (
          <div key={i}>
            <small>{v.m}</small>
            <i style={{ height: Math.max(4, (v.m * 108) / Math.max(1, ...data.map((a) => a.m))) }} />
            <small>{v.label}</small>
          </div>
        ))}
      </div>
    </section>
  )
}
export function Home() {
  const { p, go } = useApp()
  const l = next(p),
    d = p.days[dateKey()],
    minutes = Math.floor((d?.seconds || 0) / 60),
    due = Object.values(p.memory).filter((c) => c.due <= Date.now()).length
  const stats = [
    { icon: Target, label: "Mục tiêu hôm nay", v: minutes, unit: "/ " + p.goal + " phút", to: 14 },
    { icon: BookOpen, label: "Từ đã học", v: Object.keys(p.memory).length, unit: "từ", to: 2 },
    { icon: RotateCcw, label: "Cần ôn tập", v: due, unit: "từ", to: 9 },
    { icon: Flag, label: "Tiến độ " + p.level, v: pct(p, p.level) + "%", unit: "", to: 1 },
  ]
  const errors = activeErrors(p),
    weak = lookup[errors[0]?.id]?.lesson
  const plan = [
    ["Ôn tập từ vựng", 2],
    ["Học bài mới", 15],
    ["Luyện ngữ pháp", 3],
    ["Luyện nghe", 5],
    ["Luyện nói", 6],
    ["Xem lại lỗi sai", 9],
  ] as const
  const tasks = plan.map(([title, id], i) => {
    const time =
      Math.round((p.goal * [2, 4, 6, 7, 8, 9][i]) / 9) - Math.round((p.goal * [0, 2, 4, 6, 7, 8][i]) / 9)
    return { title, id, time, done: (d?.work[id] || 0) >= time * 60 }
  })
  const idx = Number(dateKey().replaceAll("-", "")) % course[p.level].length
  const card = course[p.level][idx].cards[0]
  const scores = ["Từ vựng", "Ngữ pháp", "Đọc", "Nghe"]
    .map((skill) => {
      const attempts = p.attempts.filter((a) => !a.self && a.skill === skill)
      return {
        skill,
        n: attempts.length,
        rate: Math.round((100 * attempts.filter((a) => a.correct).length) / attempts.length),
      }
    })
    .filter((x) => x.n >= 3)
    .sort((a, b) => b.rate - a.rate)
  const phrase = course[p.level][idx].lines[0]
  return (
    <>
      <div className="hero">
        <img className="paris" src="/paris.webp" alt="Mèo đội beret ở Paris" />
        <svg className="flight" viewBox="0 0 185 90" fill="none">
          <path
            d="M1 68Q46 92 76 57C106 21 43 29 64 56Q93 86 144 29"
            stroke="#73aaed"
            strokeDasharray="6 6"
            strokeWidth="2"
          />
          <path fill="#699ff1" d="M128 21 179 4 156 47 149 30Z" />
          <path d="m149 30 30-26-36 23 2 13z" fill="#3975dc" />
        </svg>
        <div className="heroInfo">
          <div className="line">
            <span className="pill">
              <b className="france" />
              {p.level} · {names[levels.indexOf(p.level)]}
            </span>
            <strong>
              Chương {l.chapter} &nbsp;•&nbsp; Bài {l.no}
            </strong>
          </div>
          <h1>{l.title}</h1>
          <p>{l.fr}</p>
          <div className="line">
            <button className="primary big" onClick={() => go(15, l.id)}>
              Tiếp tục học <ArrowRight size={20} />
            </button>
            <span className="line time">
              <Clock3 size={17} />
              15 phút
            </span>
          </div>
        </div>
      </div>
      <div className="stats">
        {stats.map(({ icon: Icon, v, label, unit, to }, i) => (
          <button key={label} className={"stat c" + i} onClick={() => go(to)}>
            <span className="tile">
              <Icon />
            </span>
            <span>
              <small>{label}</small>
              <b>
                {v} <small>{unit}</small>
              </b>
              {i === 3 && <Progress value={pct(p, p.level)} />}
            </span>
          </button>
        ))}
      </div>
      <div className="columns">
        <div className="stack">
          <section className="plan">
            <div className="row">
              <h2>Kế hoạch hôm nay</h2>
              <button className="soft" onClick={() => go(14)}>
                <Clock3 size={16} />
                {p.goal} phút
                <ChevronDown size={15} />
              </button>
            </div>
            <div className="row planmeter">
              <Progress value={(tasks.filter((t) => t.done).length / 6) * 100} />
              <small>{tasks.filter((t) => t.done).length}/6 nhiệm vụ</small>
            </div>
            {tasks.map(({ title, id, time, done }, i) => {
              const Icon = icons[id]
              return (
                <button
                  key={id}
                  className={"task c" + [2, 0, 4, 1, 3, 5][i]}
                  onClick={() =>
                    go(id, id === 15 ? l.id : id === 2 && due ? "due" : id === 3 && weak ? weak.id : "")
                  }
                >
                  <span className="tile">
                    <Icon />
                  </span>
                  <strong>{title}</strong>
                  <small>{time} phút</small>
                  {done ? <Check className="green" /> : <ChevronRight size={19} />}
                </button>
              )
            })}
          </section>
          <section>
            <h2>Gợi ý cho bạn</h2>
            {scores.length > 1 && scores[0].rate > scores[scores.length - 1].rate && (
              <p>
                Điểm mạnh · {scores[0].skill} ({scores[0].rate}% đúng). Nên luyện thêm ·{" "}
                {scores[scores.length - 1].skill} ({scores[scores.length - 1].rate}% đúng).
              </p>
            )}
            <p>
              {weak
                ? "Dành 10 phút xem lại “" + weak.title + "” trong sổ tay lỗi sai."
                : "Tiếp tục với “" +
                  l.title +
                  "”. Sau đó, thử đọc to từng câu và nghe lại giọng của mình."}
            </p>
            <button className="link" onClick={() => go(15, weak?.id || l.id)}>
              Mở bài học <ArrowRight size={16} />
            </button>
          </section>
        </div>
        <div className="stack">
          <Chart />
          <section>
            <div className="row">
              <h3>Từ vựng hôm nay</h3>
              <Favorite id={card.fr} />
            </div>
            <h2 className="line blue">
              {card.fr} <Speak text={card.fr} />
            </h2>
            <p>{card.vi}</p>
            <hr />
            <h3>Câu giao tiếp hôm nay</h3>
            <p className="line">
              {phrase.fr} <Speak text={phrase.fr} />
            </p>
            <small>{phrase.vi}</small>
          </section>
        </div>
      </div>
    </>
  )
}
