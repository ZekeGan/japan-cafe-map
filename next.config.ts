import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // 不讓 Next.js 自動改寫 AGENTS.md，避免 AI 每次開場多讀內容
  agentRules: false,
  experimental: { agentUpgrade: false },
  // 只有 pnpm dev:google 會在開發時使用真的 Google 地圖（會計入用量）
  env: {
    REAL_GOOGLE_MAPS:
      process.env.npm_lifecycle_event === 'dev:google' ? '1' : '',
  },
  redirects: async () => [
    { source: '/', destination: '/map', permanent: false },
  ],
  headers: async () => [
    {
      source: '/:path*',
      headers: [
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'X-Frame-Options', value: 'DENY' },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      ],
    },
  ],
}

export default nextConfig
