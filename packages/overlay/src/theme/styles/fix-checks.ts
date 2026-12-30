/** Fix checks strip between the thread strip and the panes. Colour marks only the status. */
export const fixChecks = /* css */ `
.qt-checks { list-style: none; margin: 0; padding: 4px 6px; flex: none; max-height: 112px; overflow-y: auto; border-bottom: 1px solid var(--border); }
.qt-check { display: grid; grid-template-columns: auto minmax(0, max-content) minmax(0, 1fr) auto; align-items: center; column-gap: 10px; min-height: 28px; padding: 0 0 0 8px; border-radius: 6px; font-size: 11.5px; }
.qt-check:hover { background: var(--hover); }
.qt-check .status { display: inline-flex; align-items: center; gap: 6px; color: var(--text-2); font-weight: 550; white-space: nowrap; }
.qt-check .status .dot { width: 7px; height: 7px; border-radius: 50%; background: var(--accent); }
.qt-check.waiting .status .dot { animation: qt-check-pulse 1.4s ease-in-out infinite; }
.qt-check.fixed .status { color: var(--good); }
.qt-check.fixed .status .dot { background: var(--good); }
.qt-check.still-slow .status { color: var(--poor); }
.qt-check.still-slow .status .dot { background: var(--poor); }
.qt-check.unverified .status { color: var(--warn); }
.qt-check.unverified .status .dot { background: var(--warn); }
.qt-check .title { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; text-align: left; color: var(--text); }
.qt-check .title:hover { text-decoration: underline; }
.qt-check .detail { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--text-3); }
.qt-check .tb-btn { width: 24px; height: 24px; }
.qt-check .tb-btn svg { width: 12px; height: 12px; }
.tb-btn[aria-pressed="true"] { color: var(--accent); }
@keyframes qt-check-pulse { 50% { opacity: 0.35; } }
@media (prefers-reduced-motion: reduce) { .qt-check.waiting .status .dot { animation: none; } }
`
