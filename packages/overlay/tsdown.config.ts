import { defineConfig } from 'tsdown'

export default defineConfig({
  entry: ['src/index.ts'],
  format: 'esm',
  platform: 'browser',
  dts: true,
  fixedExtension: false,
  // Bundled so their slow work is recognised as Quicktrace's own. List each in THIRD_PARTY_NOTICES.md.
  deps: { onlyBundle: ['preact', '@floating-ui/dom', '@floating-ui/core', '@floating-ui/utils'] },
})
