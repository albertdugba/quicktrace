/**
 * An independent recorder: the browser's own performance entries, captured by
 * a plain observer installed before any app or tool code runs. Used as ground
 * truth for before/after numbers, overhead and accuracy checks.
 */
export const RAW_RECORDER = `
(() => {
  const R = (window.__RAW__ = { events: [], loaf: [], shifts: [], lcp: [], resources: [], fcp: null });
  const obs = (type, fn, extra) => {
    try { new PerformanceObserver((l) => l.getEntries().forEach(fn)).observe({ type, buffered: true, ...(extra || {}) }) } catch {}
  };
  const ev = (e) => { if (e.interactionId) R.events.push({ id: e.interactionId, name: e.name, start: e.startTime, duration: e.duration }) };
  obs('event', ev, { durationThreshold: 16 });
  obs('first-input', ev);
  obs('long-animation-frame', (e) => R.loaf.push({ start: e.startTime, duration: e.duration, blocking: e.blockingDuration }));
  obs('layout-shift', (e) => R.shifts.push({ start: e.startTime, value: e.value, recent: e.hadRecentInput }));
  obs('largest-contentful-paint', (e) => R.lcp.push({ start: e.startTime, size: e.size, tag: e.element && e.element.tagName }));
  obs('resource', (e) => R.resources.push({ name: e.name, bytes: e.encodedBodySize, blocking: e.renderBlockingStatus, type: e.initiatorType }));
  obs('paint', (e) => { if (e.name === 'first-contentful-paint') R.fcp = e.startTime });
})();
`

export interface Raw {
  events: Array<{ id: number; name: string; start: number; duration: number }>
  loaf: Array<{ start: number; duration: number; blocking: number }>
  shifts: Array<{ start: number; value: number; recent: boolean }>
  lcp: Array<{ start: number; size: number; tag: string }>
  resources: Array<{ name: string; bytes: number; blocking?: string; type: string }>
  fcp: number | null
  images: Array<{ src: string; natural: number; shown: number }>
}

/** Interaction latency per interaction (max over its events), longest first. */
export function interactions(raw: Raw): number[] {
  const by = new Map<number, number>()
  for (const e of raw.events) by.set(e.id, Math.max(by.get(e.id) ?? 0, e.duration))
  return [...by.values()].sort((a, b) => b - a)
}

export const metrics = {
  worstInteraction: (r: Raw) => interactions(r)[0] ?? 0,
  cls: (r: Raw) => r.shifts.filter((s) => !s.recent).reduce((a, s) => a + s.value, 0),
  lcp: (r: Raw) => r.lcp.at(-1)?.start ?? 0,
  blockingTime: (r: Raw) => r.loaf.reduce((a, f) => a + f.blocking, 0),
  fcp: (r: Raw) => r.fcp ?? 0,
  imageRatio: (r: Raw) => Math.max(0, ...r.images.map((i) => i.natural / Math.max(1, i.shown))),
  imageBytes: (r: Raw) => Math.max(0, ...r.resources.filter((x) => x.type === 'img').map((x) => x.bytes)),
}
