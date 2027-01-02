import { createClient } from "@supabase/supabase-js"
import { existsSync } from "node:fs"
import assert from "node:assert/strict"

if (existsSync(".env.local")) process.loadEnvFile(".env.local")
const endpoint = process.env.NEXT_PUBLIC_SUPABASE_URL
const apikey =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
assert(endpoint && apikey, "Thiếu cấu hình Supabase")
const site = await fetch("https://hocphap.netlify.app/", {redirect:"manual"})
assert.equal(site.status, 200, "Trang chính phải được phục vụ trực tiếp trên Netlify")
assert.equal(site.url, "https://hocphap.netlify.app/")
const html=await site.text()
const script=html.match(/src="(\/app-[A-Z0-9]+\.js)"/)?.[1]
assert(script, "Không tìm thấy ứng dụng Bonjour Français")
const bundle=await fetch(new URL(script,site.url),{redirect:"error"})
assert(bundle.ok && (await bundle.text()).includes(new URL(site.url).origin), "Sai địa chỉ chuyển hướng trong bản web")
const client = createClient(endpoint, apikey, {
  auth: { flowType: "pkce", persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
})
const { data, error } = await client.auth.signInWithOAuth({
  provider: "google",
  options: { redirectTo: site.url, skipBrowserRedirect: true },
})
if (error) throw error
const url = new URL(data.url)
assert.equal(url.searchParams.get("redirect_to"), site.url)
assert.equal(url.searchParams.get("code_challenge_method")?.toLowerCase(), "s256")
console.log("Địa chỉ web và yêu cầu PKCE hợp lệ.")
const response = await fetch(new URL("/auth/v1/settings", endpoint), { headers: { apikey } })
assert(response.ok)
if (!(await response.json()).external?.google) {
  console.warn("Supabase chưa bật Google.")
  process.exitCode = 2
} else {
  const redirect = await fetch(url, { redirect: "manual" })
  assert([302, 303, 307].includes(redirect.status))
  const location = new URL(redirect.headers.get("location"))
  assert.equal(location.origin, "https://accounts.google.com")
  assert.equal(location.searchParams.get("redirect_uri"), new URL("/auth/v1/callback", endpoint).href)
  assert(location.searchParams.get("client_id")?.endsWith(".apps.googleusercontent.com"))
  console.log(
    "Supabase chuyển đến Google với đúng callback. Cần kiểm tra đăng nhập bằng tài khoản thật.",
  )
}
