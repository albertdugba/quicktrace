/** The panel's tabs, and the diagrams and code of its right pane. */
export const visitList = /* css */ `
.qt-vtabs { display: flex; align-items: center; gap: 2px; height: var(--bar); padding: 0 6px 0 8px; flex: none; border-bottom: 1px solid var(--border); }
/* A tab hangs 1px past the strip so its underline lies on the strip's rule instead of above it. */
.qt-vtabs [role="tab"] { align-self: flex-start; height: var(--bar); padding: 0 8px; font-size: 12px; font-weight: 550; color: var(--text-3); box-shadow: inset 0 -2px 0 transparent; }
.qt-vtabs [role="tab"]:hover { color: var(--text); }
.qt-vtabs [role="tab"].on { color: var(--text); box-shadow: inset 0 -2px 0 var(--text); }
.qt-vtabs .count { margin-left: 5px; font-weight: 500; color: var(--text-3); }
.qt-vtabs .tb-search { margin-left: 6px; }

@keyframes qt-check-pulse { 50% { opacity: 0.35; } }

.qt-visit .qt-section h4 { display: flex; align-items: center; font-size: 12.5px; font-weight: 600; }

/* "Inside that moment": one rounded bar, neutral work in grey, the slow part tinted and named. */
.qt-visit .qt-track { gap: 0; height: 24px; }
/* The ends are rounded on the segments, not the track: a bar can stop short of the track's end. */
.qt-visit .qt-track .seg { border-radius: 0; }
.qt-visit .qt-track .seg:first-child { border-top-left-radius: 6px; border-bottom-left-radius: 6px; }
.qt-visit .qt-track .seg:not(:has(~ .seg)) { border-top-right-radius: 6px; border-bottom-right-radius: 6px; }
.qt-visit .qt-track .seg.quiet, .qt-visit .qt-track .seg.mid { background: var(--active); box-shadow: none; }
.qt-visit .qt-track .seg.bad { background: color-mix(in srgb, var(--poor) 13%, transparent); }
.qt-visit .qt-story.needs-improvement .qt-track .seg.bad { background: color-mix(in srgb, var(--warn) 15%, transparent); }
.qt-visit .qt-track .seg-label { font-weight: 550; }
.qt-visit .seg.bad > .seg-label { color: var(--poor); }
.qt-visit .qt-story.needs-improvement .seg.bad > .seg-label { color: var(--warn); }
.qt-visit .qt-blank { gap: 0; height: 24px; }
.qt-visit .qt-blank .blank { border-radius: 6px 0 0 6px; }
.qt-visit .qt-blank .painted { border-radius: 0 6px 6px 0; box-shadow: none; background: var(--active); }
.qt-visit .qt-track-ends { font-family: var(--mono); font-size: 10px; }

.qt-visit .qt-code { padding: 8px 0; border-radius: 8px; box-shadow: inset 0 0 0 1px var(--border); }
.qt-visit .qt-line { line-height: 19px; }

`
