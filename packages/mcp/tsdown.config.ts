import { defineConfig } from 'tsdown'

export default defineConfig({
  entry: ['src/index.ts', 'src/stdio.ts'],
  format: 'esm',
  platform: 'node',
  dts: true,
  fixedExtension: false,
})
