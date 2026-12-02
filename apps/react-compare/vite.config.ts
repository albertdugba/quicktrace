import quicktrace from '@quicktrace/unplugin/vite'
import react from '@vitejs/plugin-react'
import { defaultClientConditions, defineConfig } from 'vite'

// Same demos as the playground, in React, with react-scan and Quicktrace side by side.
export default defineConfig({
  plugins: [quicktrace(), react()],
  resolve: { conditions: ['source', ...defaultClientConditions] },
  server: { port: 5200 },
})
