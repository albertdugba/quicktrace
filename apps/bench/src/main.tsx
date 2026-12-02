// react-scan must load before React, so the app is imported after it.
if (import.meta.env.VITE_BENCH_TOOL === 'reactscan') {
  const { scan } = await import('react-scan')
  type Agg = { count: number; time: number; unnecessary: number }
  const renders = new Map<string, Agg>()
  ;(globalThis as { __RS_RENDERS__?: Map<string, Agg> }).__RS_RENDERS__ = renders
  scan({
    enabled: true,
    showToolbar: true,
    onRender(_fiber, list) {
      for (const r of list) {
        const name = r.componentName ?? '(anonymous)'
        const a = renders.get(name) ?? { count: 0, time: 0, unnecessary: 0 }
        a.count += r.count
        a.time += r.time ?? 0
        if (r.unnecessary) a.unnecessary++
        renders.set(name, a)
      }
    },
  })
}
await import('./app')
