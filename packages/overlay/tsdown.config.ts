import { defineConfig } from 'tsdown'

export default defineConfig({
  entry: ['src/index.ts'],
  format: 'esm',
  platform: 'browser',
  dts: true,
  fixedExtension: false,
  // Built in, so slow work in them is recognised as Quicktrace's own by its URL and never blamed on the app.
  // Each needs an entry in THIRD_PARTY_NOTICES.md.
  deps: { onlyBundle: ['preact', '@floating-ui/dom', '@floating-ui/core', '@floating-ui/utils'] },
})
