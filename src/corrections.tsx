export type Issue = { quote: string; replacement: string; reason: string }
export function locate(text: string, issues: Issue[]) {
  const found: { start: number; end: number; issue: Issue }[] = []
  for (const issue of issues) {
    const start = text.indexOf(issue.quote),
      end = start + issue.quote.length
    if (
      !issue.quote ||
      start < 0 ||
      text.indexOf(issue.quote, start + 1) >= 0 ||
      found.some((f) => start < f.end && end > f.start)
    )
      continue
    found.push({ start, end, issue })
  }
  return found.sort((a, b) => a.start - b.start)
}
export function parseFeedback(content: string, original: string) {
  try {
    const candidate = JSON.parse(
      content
        .trim()
        .replace(/^```(?:json)?\s*/i, "")
        .replace(/\s*```$/, ""),
    )
    if (
      typeof candidate.feedback !== "string" ||
      !candidate.feedback.trim() ||
      !Array.isArray(candidate.issues)
    )
      return { text: content }
    const valid = candidate.issues
      .filter(
        (x: Issue) =>
          x &&
          typeof x.quote === "string" &&
          typeof x.replacement === "string" &&
          typeof x.reason === "string",
      )
      .slice(0, 30)
    return { text: candidate.feedback, issues: locate(original, valid).map((f) => f.issue) }
  } catch {
    return { text: content }
  }
}
export function Corrections({ text, issues }: { text: string; issues: Issue[] }) {
  const found = locate(text, issues)
  if (!found.length) return null
  let cursor = 0
  const parts = found.map(({ start, end, issue }, i) => {
    const before = text.slice(cursor, start)
    cursor = end
    return (
      <span key={i}>
        {before}
        <mark title={issue.reason}>
          {issue.quote} [{i + 1}]
        </mark>
      </span>
    )
  })
  return (
    <div className="formula">
      <strong>Đề xuất của gia sư · Hãy đối chiếu với ngữ cảnh</strong>
      <p>
        {parts}
        {text.slice(cursor)}
      </p>
      {found.map(({ issue }, i) => (
        <p key={i}>
          <strong>
            [{i + 1}] {issue.quote} → {issue.replacement || "Bỏ phần này"}
          </strong>
          <br />
          {issue.reason}
        </p>
      ))}
    </div>
  )
}
