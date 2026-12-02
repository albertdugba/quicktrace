import { defineConfig } from '@playwright/test'

/** One dev server per tool, so the tools never measure each other. */
export const PORTS = { quicktrace: 5301, reactscan: 5302, none: 5303 } as const

export default defineConfig({
  testDir: 'e2e',
  workers: 1,
  fullyParallel: false,
  timeout: 30 * 60_000,
  reporter: [['list']],
  use: {
    // Full Chromium in new headless mode: real rendering, real input events.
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
