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
