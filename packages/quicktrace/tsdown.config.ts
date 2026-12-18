import { defineConfig } from 'tsdown'

export default defineConfig({
  entry: ['src/index.ts', 'src/auto.ts', 'src/panel.ts'],
  format: 'esm',
  platform: 'browser',
  dts: true,
  fixedExtension: false,
})
