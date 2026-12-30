import { defineConfig } from '@playwright/test'

export const PORTS = { quicktrace: 5301, reactscan: 5302, none: 5303 } as const

export default defineConfig({
  testDir: 'e2e',
  workers: 1,
  fullyParallel: false,
  timeout: 30 * 60_000,
  reporter: [['list']],
  use: {
    channel: 'chromium',
    headless: true,
    viewport: { width: 1280, height: 800 },
  },
  webServer: Object.entries(PORTS).map(([tool, port]) => ({
    command: `BENCH_TOOL=${tool} BENCH_PORT=${port} pnpm exec vite`,
    port,
    reuseExistingServer: false,
    timeout: 60_000,
  })),
})
