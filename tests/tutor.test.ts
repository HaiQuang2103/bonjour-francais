import { it, expect, vi, afterEach } from "vitest"
import { parseFeedback } from "../src/corrections"
afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  vi.resetModules()
})
const issue = { quote: "je aime", replacement: "j’aime", reason: "Lược âm" }
it("chỉ đánh dấu trích dẫn duy nhất và đúng vị trí", () => {
  const json = JSON.stringify({
    feedback: "Sửa",
    issues: [issue, issue, { ...issue, quote: "je" }, { ...issue, quote: "ngữ liệu lạ" }],
  })
  expect(parseFeedback(json, "je aime Paris")).toEqual({ text: "Sửa", issues: [issue] })
  expect(parseFeedback(json, "je aime et je aime").issues).toEqual([])
  expect(parseFeedback("Trả lời dạng văn bản", "")).toEqual({ text: "Trả lời dạng văn bản" })
})
it("kiểm tra API gia sư bằng dịch vụ mô phỏng, không chuyển khóa xuống client", async () => {
  vi.stubEnv("AI_KEY", "test-token-only")
  vi.stubEnv("AI_URL", "https://example.invalid")
  vi.stubEnv("AI_MODEL", "test")
  const fetcher = vi.fn(async () =>
    Response.json({
      choices: [{ message: { content: JSON.stringify({ feedback: "Sửa", issues: [issue] }) } }],
    }),
  )
  vi.stubGlobal("fetch", fetcher)
  const { POST } = await import("../src/app/api/tutor/route")
  const send = (origin = "http://localhost:3000") =>
    POST(
      new Request("http://localhost:3000/api/tutor", {
        method: "POST",
        headers: { origin, host: "localhost:3000", "content-type": "application/json" },
        body: JSON.stringify({
          level: "A1",
          lang: "Tiếng Việt",
          mode: "Sửa bài viết",
          errors: [],
          chat: [{ role: "user", content: "je aime Paris" }],
        }),
      }),
    )
  expect((await send("https://example.invalid")).status).toBe(403)
  const r = await send()
  expect(await r.json()).toEqual({ text: "Sửa", issues: [issue] })
  for (let i = 1; i < 12; i++) expect((await send()).status).toBe(200)
  expect((await send()).status).toBe(429)
  expect(fetcher).toHaveBeenCalledTimes(12)
})
