/** The page summary that fills an empty inspector, labelled header buttons, and rows that just arrived. */
export const arrivals = /* css */ `
.qt-summary-pane { display: flex; flex-direction: column; padding: 18px 6px 14px; }
.qt-sumhead { padding: 0 14px 10px; }
.qt-sumhead h3 { margin: 0; font-size: 15px; font-weight: 650; letter-spacing: -0.01em; color: var(--text); }
.qt-sumhead p { margin: 4px 0 0; font-size: 12.5px; color: var(--text-2); }
.qt-summary-pane .qt-fixes { display: flex; flex-direction: column; }
.qt-sumfoot { margin: auto 0 0; padding: 14px 14px 0; font-size: 12px; color: var(--text-3); }

/* Header buttons say what they do where the header is wide enough; narrow, they fall back to icons. */
.qt-ihead { container-type: inline-size; }
.tb-btn.labelled { width: auto; display: inline-flex; gap: 6px; padding: 0 8px; font-size: 12px; font-weight: 500; }
@container (max-width: 440px) { .tb-btn.labelled { width: 28px; padding: 0; justify-content: center; } .tb-text { display: none; } }

/* A new row slides in on an accent wash; a row that got slower pulses its value, in its own severity. */
.qt-row.arrive-new { animation: qt-row-in 360ms var(--ease) both, qt-row-wash 1.8s ease-out both; }
.qt-row.arrive-worse .v, .qt-row.arrive-again .v { animation: qt-value-bump 900ms var(--ease) both; }
.qt-row.arrive-worse .v { animation-iteration-count: 2; }
.qt-vtabs .fresh { margin-left: 5px; padding: 0 5px; border-radius: 99px; font-size: 10.5px; font-weight: 650; color: var(--accent-text); background: var(--accent); animation: qt-row-in 240ms var(--ease) both; }
@keyframes qt-row-in { from { opacity: 0; transform: translateY(-4px); } }
@keyframes qt-row-wash { 0%, 30% { background: color-mix(in srgb, var(--accent) 16%, transparent); } 100% { background: transparent; } }
@keyframes qt-value-bump { 40% { transform: scale(1.14); } }
.qt-row .v { transform-origin: right center; }
.qt-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
`
