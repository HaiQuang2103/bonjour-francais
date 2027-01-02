import { useApp } from "./ui"
import { dateKey, Profile } from "./model"
import { lookup } from "../content"
export function bestStreak(p: Profile) {
  let best = 0,
    current = 0,
    last = 0
  for (const date of Object.keys(p.days).sort()) {
    const t = Date.parse(date + "T00:00:00Z")
    current = t - last === 86400000 ? current + 1 : 1
    best = Math.max(best, current)
    last = t
  }
  return best
}
export function Weekly() {
  const { p } = useApp()
  const start = (new Date(dateKey()).getUTCDay() + 6) % 7
  const days = Array.from({ length: start + 1 }, (_, i) => p.days[dateKey(-i)]).filter(Boolean)
  const tasks: [string, number, number][] = [
    ["Học đều", days.length, 5],
    ["Ôn thẻ", days.reduce((a, d) => a + d.reviews, 0), 40],
    ["Phút học", Math.floor(days.reduce((a, d) => a + d.seconds, 0) / 60), p.goal * 5],
  ]
  return (
    <section className="stack">
      <h2>Nhiệm vụ tuần này</h2>
      {tasks.map(([label, v, goal]) => (
        <div key={label}>
          <div className="row">
            <strong>{label}</strong>
            <small>
              {v} / {goal}
              {v >= goal ? " ✓" : ""}
            </small>
          </div>
          <div style={{ marginTop: 8 }}>
            <div className="progress">
              <i style={{ width: Math.min(100, (100 * v) / goal) + "%" }} />
            </div>
          </div>
        </div>
      ))}
      <small>Tuần bắt đầu vào thứ Hai · Chuỗi dài nhất {bestStreak(p)} ngày</small>
    </section>
  )
}
export function Balance() {
  const { p, go } = useApp()
  const rows = [
    ["Nghe", "5"],
    ["Nói", "6"],
    ["Đọc", "7"],
    ["Viết", "8"],
  ].map(([label, k]) => ({
    label,
    k,
    secs: Array.from({ length: 7 }, (_, i) => p.days[dateKey(-i)]?.work[k] || 0).reduce(
      (a, b) => a + b,
      0,
    ),
  }))
  const max = Math.max(60, ...rows.map((r) => r.secs))
  function point(i: number, r: number) {
    return [150 + [0, 1, 0, -1][i] * r, 132 + [-1, 0, 1, 0][i] * r]
  }
  const mistakes = new Map<string, number>()
  for (const a of p.attempts)
    if (!a.correct && lookup[a.id]) {
      const k = lookup[a.id].lesson.id
      mistakes.set(k, (mistakes.get(k) || 0) + 1)
    }
  const sorted = [...mistakes].sort((a, b) => b[1] - a[1]).slice(0, 5)
  return (
    <div className="grid">
      <section>
        <h2>Bốn kỹ năng · 7 ngày</h2>
        <small>Thời gian ở từng phòng luyện, không phải điểm năng lực.</small>
        <svg
          role="img"
          aria-label="Phân bố thời gian luyện bốn kỹ năng"
          viewBox="0 0 300 266"
          style={{ display: "block", maxWidth: 350, width: "100%", margin: "auto" }}
        >
          {[25, 50, 75, 100].map((n) => (
            <polygon
              key={n}
              fill="none"
              stroke="var(--border)"
              points={rows.map((_, i) => point(i, n).join(",")).join(" ")}
            />
          ))}
          <path d="M50 132H250M150 32V232" stroke="var(--border)" />
          <polygon
            fill="var(--accent)"
            fillOpacity=".15"
            stroke="var(--accent)"
            points={rows.map((r, i) => point(i, (100 * r.secs) / max).join(",")).join(" ")}
          />
          {rows.map((r, i) => (
            <g key={r.k}>
              <circle
                cx={point(i, (100 * r.secs) / max)[0]}
                cy={point(i, (100 * r.secs) / max)[1]}
                r={4}
                fill="var(--accent)"
              />
              <text
                textAnchor="middle"
                x={point(i, 124)[0]}
                y={point(i, 118)[1] + 5}
                fontSize="13"
                fill="currentColor"
              >
                {r.label}
              </text>
            </g>
          ))}
        </svg>
        <div className="row">
          {rows.map((r) => (
            <button key={r.k} className="link" onClick={() => go(+r.k)}>
              {r.label} · {Math.floor(r.secs / 60)}p {r.secs % 60}s
            </button>
          ))}
        </div>
      </section>
      <section>
        <h2>Chủ đề hay sai</h2>
        <p>
          <small>Tính cả những lần sai bạn đã sửa. Chọn chủ đề để luyện lại.</small>
        </p>
        {sorted.length ? (
          sorted.map(([id, n]) => (
            <button key={id} className="task" onClick={() => go(9, id)}>
              {lookup[id + "-mc"].lesson.title}
              <small>{n} lần</small>
            </button>
          ))
        ) : (
          <p>Chưa có câu sai.</p>
        )}
      </section>
    </div>
  )
}
