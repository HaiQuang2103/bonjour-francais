import { createClient } from "@supabase/supabase-js"
export const endpoint = process.env.NEXT_PUBLIC_SUPABASE_URL
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
const remember = "bf:remember"
export function rememberMe(on: boolean) {
  sessionStorage.setItem(remember, on ? "1" : "0")
}
export const callback = () => new URL("/", process.env.NEXT_PUBLIC_SITE_URL || location.origin).href
export const client =
  typeof window !== "undefined" && endpoint && key
    ? createClient(endpoint, key, {
        auth: {
          autoRefreshToken: true,
          persistSession: true,
          detectSessionInUrl: false,
          flowType: "pkce",
          storageKey: "bf:" + new URL(endpoint).hostname,
          storage: {
            getItem(k) {
              return sessionStorage.getItem(k) ?? localStorage.getItem(k)
            },
            setItem(k, v) {
              const permanent = k.endsWith("-code-verifier") || sessionStorage.getItem(remember) !== "0"
              ;(permanent ? localStorage : sessionStorage).setItem(k, v)
              ;(permanent ? sessionStorage : localStorage).removeItem(k)
            },
            removeItem(k) {
              sessionStorage.removeItem(k)
              localStorage.removeItem(k)
            },
          },
        },
      })
    : null
// Capture the one-use PKCE code only once, including under React Strict Mode.
const code = typeof location === "undefined" ? null : new URLSearchParams(location.search).get("code")
export const exchange =
  client && code
    ? client.auth
        .exchangeCodeForSession(code)
        .then(({ data, error }) => (error ? null : data))
        .catch(() => null)
    : null
export async function googleAvailable(signal: AbortSignal) {
  if (!endpoint || !key) return false
  const response = await fetch(new URL("/auth/v1/settings", endpoint), {
    headers: { apikey: key },
    cache: "no-store",
    signal,
  })
  if (!response.ok) return false
  return (await response.json()).external?.google === true
}
export function authError(e: unknown, action = "") {
  const a = e as { code?: string; status?: number; message?: string }
  if ((typeof navigator !== "undefined" && navigator.onLine === false) || /fetch|network/i.test(a?.message || ""))
    return "Không có kết nối Internet."
  if (a?.code === "over_email_send_rate_limit" || /email rate limit exceeded/i.test(a?.message || ""))
    return "Đã đạt giới hạn gửi email. Hãy kiểm tra hộp thư và thư rác trước khi yêu cầu lại. Nếu chưa có thư, hãy thử lại sau."
  if (a?.code === "email_address_not_authorized")
    return "Dịch vụ gửi thư chưa hỗ trợ địa chỉ này. Vui lòng báo cho quản trị viên hoặc tiếp tục học với tư cách khách."
  if (a?.status === 429 || a?.code?.startsWith("over_")) {
    if (action === "register") return "Có quá nhiều yêu cầu đăng ký. Vui lòng đợi rồi thử lại."
    if (action === "resend" || action === "forgot")
      return "Bạn đã yêu cầu gửi thư quá nhiều lần. Vui lòng đợi rồi thử lại."
    if (action === "login") return "Đăng nhập quá nhiều lần, vui lòng thử lại sau."
    return "Có quá nhiều yêu cầu. Vui lòng thử lại sau."
  }
  if (a?.status === 401 || a?.code === "session_not_found") return "Phiên đăng nhập đã hết hạn."
  switch (a?.code) {
    case "email_not_confirmed":
      return "Vui lòng xác nhận email."
    case "invalid_credentials":
      return "Email hoặc mật khẩu không chính xác."
    case "weak_password":
      return "Mật khẩu chưa đủ mạnh."
    case "otp_expired":
    case "bad_code_verifier":
      return "Liên kết không hợp lệ hoặc đã hết hạn."
    case "email_address_invalid":
      return "Email không hợp lệ."
    default:
      return "Không thể hoàn thành yêu cầu. Vui lòng kiểm tra thông tin và thử lại."
  }
}
export async function imageData(file: File) {
  if (!["image/png", "image/jpeg", "image/webp"].includes(file.type) || file.size > 500000)
    throw Error("Chọn ảnh PNG, JPG hoặc WebP tối đa 500 KB.")
  const image = await createImageBitmap(file)
  const canvas = document.createElement("canvas")
  canvas.width = canvas.height = 256
  const side = Math.min(image.width, image.height)
  canvas
    .getContext("2d")!
    .drawImage(image, (image.width - side) / 2, (image.height - side) / 2, side, side, 0, 0, 256, 256)
  image.close()
  return canvas.toDataURL("image/jpeg", 0.88)
}
