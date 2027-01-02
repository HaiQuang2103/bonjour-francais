import { createClient } from "@supabase/supabase-js"
import { parseFeedback } from "../../../corrections"
const { AI_KEY, AI_URL, AI_MODEL } = process.env
const enabled = !!(AI_KEY && AI_URL && AI_MODEL)
const recent: number[] = []
export function GET() {
  return Response.json({ enabled })
}
export async function POST(r: Request) {
  if (!enabled || !AI_URL) return Response.json({ enabled: false }, { status: 503 })
  const origin = r.headers.get("origin"),
    host = r.headers.get("host")
  if (
    !r.headers.get("content-type")?.startsWith("application/json") ||
    !host ||
    !origin ||
    !["http://" + host, "https://" + host].includes(origin)
  )
    return new Response(null, { status: 403 })
  // This endpoint serves a single private installation. No public API key is sent to the browser.
  if (
    !/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host) &&
    origin !== process.env.AI_ALLOWED_ORIGIN
  )
    return new Response(null, { status: 403 })
  try {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL,
      key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    if (url || origin === process.env.AI_ALLOWED_ORIGIN) {
      const token = r.headers.get("authorization")?.match(/^Bearer (.+)$/)?.[1]
      if (!token || !url || !key) return new Response(null, { status: 401 })
      const { data, error } = await createClient(url, key, {
        auth: { persistSession: false },
      }).auth.getUser(token)
      if (error || !data.user) return new Response(null, { status: 401 })
    }
    const body = await r.text()
    if (body.length > 32000) return new Response(null, { status: 413 })
    const { chat, level, mode, lang, errors, prompt } = JSON.parse(body)
    if (
      !["A0", "A1", "A2", "B1"].includes(level) ||
      !Array.isArray(chat) ||
      !chat.length ||
      chat.at(-1)?.role !== "user" ||
      chat.some((m) => !m || typeof m.content !== "string" || !["user", "assistant"].includes(m.role)) ||
      !Array.isArray(errors) ||
      ![
        "Hỏi đáp kiến thức",
        "Luyện hội thoại",
        "Sửa bài viết",
        "Tạo bài tập",
        "Phân tích câu",
        "Luyện thi DELF",
      ].includes(mode) ||
      !["Tiếng Việt", "Song ngữ Pháp - Việt", "Français"].includes(lang)
    )
      return new Response(null, { status: 400 })
    const now = Date.now()
    while (recent.length && now - recent[0] >= 60000) recent.shift()
    if (recent.length >= 12) return new Response(null, { status: 429, headers: { "Retry-After": "60" } })
    recent.push(now)
    const writing = mode === "Sửa bài viết"
    const messages = [
      {
        role: "system",
        content: `Bạn là gia sư tiếng Pháp cho người Việt trình độ ${level}. Chế độ ${mode}. Ngôn ngữ trả lời ${lang}. Gợi ý trước nếu người học yêu cầu. ${writing ? 'Đánh giá bài mới nhất theo đề, nhận xét từ vựng, ngữ pháp, mạch lạc, mức độ hoàn thành và cho bài mẫu. Chỉ trả JSON dạng {"feedback":"nhận xét và mẫu","issues":[{"quote":"đoạn sai nguyên văn duy nhất trong bài","replacement":"đoạn đã sửa","reason":"lý do"}]}. Mỗi trích dẫn giữ nguyên dấu, không chồng lấn, có đủ ngữ cảnh để xác định vị trí. Không bịa lỗi. Đưa các giải thích quan trọng vào feedback.' : ""}`,
      },
      {
        role: "user",
        content: JSON.stringify({
          chude: errors.slice(0, 4),
          debai: typeof prompt === "string" ? prompt.slice(0, 1000) : "",
        }),
      },
      ...chat.slice(-10).map((m) => ({ role: m.role, content: m.content })),
    ]
    const res = await fetch(AI_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + AI_KEY },
      body: JSON.stringify({ model: AI_MODEL, messages, max_tokens: 1800 }),
      signal: AbortSignal.timeout(60000),
      redirect: "error",
    })
    if (!res.ok) throw Error()
    const s = (await res.json()).choices?.[0]?.message?.content
    if (typeof s !== "string" || !s.trim()) throw Error()
    return Response.json(writing ? parseFeedback(s, chat.at(-1).content) : { text: s })
  } catch {
    return new Response(null, { status: 502 })
  }
}
