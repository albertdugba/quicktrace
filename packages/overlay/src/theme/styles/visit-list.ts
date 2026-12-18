/** The new panel's issue list and the parts of its inspector it adds. */
export const visitList = /* css */ `
.qt-vtabs { display: flex; align-items: center; gap: 2px; height: var(--bar); padding: 0 6px 0 8px; flex: none; border-bottom: 1px solid var(--border); }
/* A tab hangs 1px past the strip so its underline lies on the strip's rule instead of above it. */
.qt-vtabs [role="tab"] { align-self: flex-start; height: var(--bar); padding: 0 8px; font-size: 12px; font-weight: 550; color: var(--text-3); box-shadow: inset 0 -2px 0 transparent; }
.qt-vtabs [role="tab"]:hover { color: var(--text); }
.qt-vtabs [role="tab"].on { color: var(--text); box-shadow: inset 0 -2px 0 var(--text); }
.qt-vtabs .count { margin-left: 5px; font-weight: 500; color: var(--text-3); }
.qt-vtabs .tb-search { margin-left: 6px; }

.qt-rows { flex: 1; overflow: auto; padding: 2px 6px 10px; outline: none; scrollbar-width: thin; scrollbar-color: var(--border-2) transparent; }
.qt-rgroup + .qt-rgroup { margin-top: 4px; }
.qt-rgroup-head { display: flex; align-items: center; gap: 8px; padding: 12px 10px 6px; font-size: 11.5px; font-weight: 600; color: var(--text-3); }
.qt-rgroup-head .n { margin-left: auto; font-weight: 500; letter-spacing: 0; }

/* Subject and value on the first line; kind, time, place and fix status on the second; the budget note under the value. */
.qt-row { position: relative; display: grid; grid-template-columns: 26px minmax(0, 1fr) auto; grid-template-areas: "tile t v" "tile m b"; column-gap: 10px; row-gap: 2px; align-items: center; padding: 8px 10px; border-radius: 8px; cursor: pointer; outline: none; }
.qt-row:hover { background: var(--hover); }
.qt-row:focus-visible { box-shadow: inset 0 0 0 1px var(--accent); }
.qt-row.sel { background: color-mix(in srgb, var(--accent) 9%, transparent); }
.qt-row.sel::before { content: ""; position: absolute; left: 0; top: 8px; bottom: 8px; width: 2px; border-radius: 2px; background: var(--accent); }
.qt-row .tile { grid-area: tile; display: grid; place-items: center; width: 26px; height: 26px; color: var(--k, var(--text-2)); }
.qt-row .tile svg { width: 16px; height: 16px; }
.qt-row.fixed .tile { opacity: 0.6; }
.qt-row .t { grid-area: t; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 12.5px; font-weight: 550; color: var(--text); }
.qt-row .v { grid-area: v; text-align: right; font-size: 13px; font-weight: 600; font-variant-numeric: tabular-nums; color: var(--text-2); }
.qt-row .v.poor { color: var(--poor); }
.qt-row .v.needs-improvement { color: var(--warn); }
.qt-row .m { grid-area: m; display: flex; align-items: center; gap: 0; min-width: 0; overflow: hidden; white-space: nowrap; font-size: 11.5px; color: var(--text-3); }
.qt-row .m > span:not(.pill) { flex: none; }
.qt-row .m > span:not(.pill):last-of-type { flex: 0 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; }
.qt-row .m > span:not(.pill) + span:not(.pill)::before { content: "·"; margin: 0 5px; }
.qt-row .m .mono { font-size: 11px; letter-spacing: 0; }
.qt-row .m .pill { margin-left: 8px; }
.qt-row .m .pill:first-child { margin-left: 0; margin-right: 8px; }
.qt-row .b { grid-area: b; text-align: right; font-size: 11px; font-variant-numeric: tabular-nums; color: var(--text-3); white-space: nowrap; }
.qt-row .pill { display: inline-flex; align-items: center; gap: 5px; flex: none; height: 17px; padding: 0 7px; border-radius: 999px; font-size: 10.5px; font-weight: 550; }
.qt-row .pill.checking { color: var(--accent); background: color-mix(in srgb, var(--accent) 12%, transparent); }
.qt-row .pill.checking i { width: 5px; height: 5px; border-radius: 50%; background: currentColor; animation: qt-check-pulse 1.4s ease-in-out infinite; }
.qt-row .pill.still-slow { color: var(--poor); background: color-mix(in srgb, var(--poor) 11%, transparent); }
.qt-row .pill.fixed { color: var(--good); background: color-mix(in srgb, var(--good) 12%, transparent); }

/* A symptom is one quiet line under its cause, joined by a short elbow. */
.qt-row.symptom { grid-template-columns: minmax(0, 1fr) auto; grid-template-areas: "t v"; margin-left: 36px; padding: 4px 10px; }
.qt-row.symptom::after { content: ""; position: absolute; left: -14px; top: -4px; height: 15px; width: 9px; border-left: 1px solid var(--border-2); border-bottom: 1px solid var(--border-2); border-bottom-left-radius: 5px; }
.qt-row.symptom .t { font-size: 12px; font-weight: 400; color: var(--text-2); }
.qt-row.symptom .note { color: var(--text-3); }
.qt-row.symptom .v { font-size: 11.5px; font-weight: 500; }
.qt-row.symptom.sel::before { top: 4px; bottom: 4px; }

.qt-row.fixed { cursor: default; }
.qt-row.fixed:hover { background: none; }
.qt-row.fixed .t { color: var(--text-2); }
.qt-row.fixed .v { color: var(--good); }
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
