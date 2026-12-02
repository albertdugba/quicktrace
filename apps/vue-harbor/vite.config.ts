import quicktrace from '@quicktrace/unplugin/vite'
import vue from '@vitejs/plugin-vue'
import { defaultClientConditions, defineConfig } from 'vite'

/** Harbor: a Vue 3 ops console with planted performance bugs, for trying Quicktrace outside React. */
export default defineConfig({
  plugins: [quicktrace(), vue()],
  resolve: { conditions: ['source', ...defaultClientConditions] },
  server: { port: 5202 },
})
