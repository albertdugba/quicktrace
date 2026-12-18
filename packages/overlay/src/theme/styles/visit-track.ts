/**
 * The visit timeline under the vitals: three thin lanes on one squeezed time
 * axis. Marks are neutral unless they went over budget; a mark you can open
 * gets a hover ring, and the selected issue's mark stays lit.
 */
export const visitTrack = /* css */ `
.qt-vtimeline { display: grid; grid-template-columns: 84px minmax(0, 1fr); flex: none; padding: 8px 14px 6px 14px; border-bottom: 1px solid var(--divider); background: var(--bg); }
.qt-vtimeline .names { display: grid; grid-template-rows: repeat(3, 14px); row-gap: 3px; font-size: 10.5px; line-height: 14px; color: var(--text-3); white-space: nowrap; }
.qt-vtimeline .plot { position: relative; display: grid; grid-template-rows: repeat(3, 14px) 16px; row-gap: 3px; min-width: 0; }
.qt-vtimeline .lane { position: relative; border-radius: 3px; background: var(--hover); }

.qt-vtimeline .mark { position: absolute; top: 3px; bottom: 3px; min-width: 3px; padding: 0; border: 0; border-radius: 2px; background: var(--border-2); }
.qt-vtimeline .mark.needs-improvement { background: var(--warn); }
.qt-vtimeline .mark.poor { background: var(--poor); }
.qt-vtimeline .mark.point { top: 2px; bottom: auto; width: 10px; height: 10px; min-width: 0; translate: -50% 0; rotate: 45deg; border-radius: 2px; scale: 0.7; }
.qt-vtimeline .mark.linked { cursor: pointer; transition: box-shadow 120ms ease, filter 120ms ease; }
.qt-vtimeline .mark.linked:hover { box-shadow: 0 0 0 2px var(--bg), 0 0 0 3px var(--text-3); }
.qt-vtimeline .mark.selected { box-shadow: 0 0 0 2px var(--bg), 0 0 0 3px var(--text); }
.qt-vtimeline .mark:focus-visible { outline: 2px solid var(--text-3); outline-offset: 2px; }

/* Paints run through every lane: the moments a visitor first saw something. */
.qt-vtimeline .paint-line { position: absolute; top: -2px; bottom: 16px; width: 0; border-left: 1px dashed var(--accent); pointer-events: none; }
.qt-vtimeline .break { position: absolute; top: 0; bottom: 16px; width: 6px; translate: -50% 0; pointer-events: none; background: repeating-linear-gradient(135deg, transparent 0 2px, var(--border-2) 2px 3px); border-radius: 2px; opacity: 0.8; }

.qt-vtimeline .axis { position: relative; font-size: 10.5px; line-height: 16px; color: var(--text-3); font-variant-numeric: tabular-nums; white-space: nowrap; }
.qt-vtimeline .axis span { position: absolute; top: 0; translate: -50% 0; }
.qt-vtimeline .axis span.start { translate: 0 0; }
.qt-vtimeline .axis span.end { translate: -100% 0; }
.qt-vtimeline .axis .paint { color: var(--accent); }

@container (max-width: 520px) { .qt-vtimeline { grid-template-columns: 0 minmax(0, 1fr); } .qt-vtimeline .names { visibility: hidden; } }
`
