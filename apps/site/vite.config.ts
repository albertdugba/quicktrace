import { defaultClientConditions, defineConfig } from 'vite'

// The showcase renders the overlay from its sources, so the site always shows the current panel.
export default defineConfig({
  resolve: { conditions: ['source', ...defaultClientConditions] },
})
