for (const key of [
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
]) {
  if (!key || key.startsWith("sb_publishable_")) continue
  let role
  try {
    role = JSON.parse(Buffer.from(key.split(".")[1], "base64url").toString()).role
  } catch {}
  if (role !== "anon") throw Error("Chỉ dùng publishable key hoặc anon key cho Supabase.")
}
export default {
  devIndicators: false,
  // Avoid reusing stale extracted CSS between local production builds on Windows.
  webpack(config, { dev }) {
    if (!dev) config.cache = false
    return config
  },
  poweredByHeader: false,
  experimental: { cpus: 3 },
  outputFileTracingRoot: process.cwd(),
  outputFileTracingIncludes: {
    "/api/verb": ["./node_modules/french-verbs-lefff/dist/conjugations.json"],
  },
}
