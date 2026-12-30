import quicktrace from '@quicktrace/unplugin/vite'
import vue from '@vitejs/plugin-vue'
import { defaultClientConditions, defineConfig } from 'vite'

export default defineConfig({
  plugins: [quicktrace(), vue()],
  resolve: { conditions: ['source', ...defaultClientConditions] },
  server: { port: 5202 },
})
