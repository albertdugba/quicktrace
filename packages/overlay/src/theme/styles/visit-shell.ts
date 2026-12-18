/** The new panel: frame and plain-language vitals header. */
export const visitShell = /* css */ `
.qt-panel.qt-visit { height: var(--qt-h, min(620px, calc(100vh - 120px))); max-height: var(--qt-hmax, min(760px, calc(100vh - 120px))); }
.qt-panel-wrap:has(.qt-visit) { width: min(var(--qt-w, 860px), calc(100vw - 24px)); }

.qt-vhead { display: flex; align-items: center; gap: 2px; height: 40px; padding: 0 6px; flex: none; background: var(--bg); border-bottom: 1px solid var(--divider); }
.qt-vhead .qt-routebtn { height: 28px; padding: 0 8px; border-radius: 7px; font-weight: 600; }
.qt-vhead .qt-routebtn .path { font-size: 12.5px; max-width: 140px; font-family: inherit; }
.qt-vhead .btn-icon { width: 26px; height: 24px; border-radius: 4px; color: var(--text-2); }
.qt-vhead { container-type: inline-size; }
.qt-vhead > .tb-btn.labelled { gap: 6px; height: 28px; padding: 0 10px 0 8px; color: var(--text); box-shadow: inset 0 0 0 1px var(--card-edge); }
.qt-vhead-sep { width: 1px; height: 18px; margin: 0 6px; background: var(--border); }
/* The panel only fills while the page runs; the pulse says it is listening. */
.qt-watching { display: inline-flex; align-items: center; gap: 7px; margin-left: 2px; font-size: 12.5px; color: var(--text-2); white-space: nowrap; }
.qt-watching .live { width: 7px; height: 7px; border-radius: 50%; background: var(--accent); animation: qt-live 2.4s ease-out infinite; }
@keyframes qt-live { 0% { box-shadow: 0 0 0 0 color-mix(in srgb, var(--accent) 55%, transparent); } 70%, 100% { box-shadow: 0 0 0 5px transparent; } }
.qt-watch-count { font-size: 12px; color: var(--text-3); white-space: nowrap; }
.qt-watch-count::before { content: "·"; margin-right: 6px; }
/* Progress reads as a win, so it takes the good colour; the issue count beside it stays neutral. */
.qt-progress { display: inline-flex; align-items: center; height: 20px; margin-left: 8px; padding: 0 8px; border-radius: 999px; font-size: 11.5px; font-weight: 550; color: var(--good); background: color-mix(in srgb, var(--good) 12%, transparent); font-variant-numeric: tabular-nums; white-space: nowrap; }
/* The agent's status sits by the controls; its dot pulses only while it is working. */
.qt-agent { display: inline-flex; align-items: center; gap: 6px; height: 22px; margin-right: 6px; padding: 0 9px; border-radius: 999px; font-size: 11.5px; font-weight: 500; color: var(--text-3); box-shadow: inset 0 0 0 1px var(--border); white-space: nowrap; }
.qt-agent i { width: 6px; height: 6px; border-radius: 50%; background: var(--text-3); }
.qt-agent.active { color: var(--text); }
.qt-agent.active i { background: var(--accent); animation: qt-check-pulse 1.4s ease-in-out infinite; }
@container (max-width: 520px) { .qt-watching, .qt-watch-count, .qt-vhead-sep, .qt-progress, .qt-agent { display: none; } }
/* One strip, a cell per vital: the band used to take a third of a short panel. */
.qt-vband { container-type: inline-size; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); height: 40px; flex: none; background: var(--bg-2); border-bottom: 1px solid var(--divider); }
.qt-vcard { display: flex; align-items: center; gap: 8px; min-width: 0; padding: 0 14px; cursor: default; }
.qt-vcard + .qt-vcard { box-shadow: inset 1px 0 0 var(--border); }
.qt-vcard:hover { background: var(--hover); }
.qt-vcard .dot { flex: none; width: 7px; height: 7px; border-radius: 50%; background: var(--text-3); }
.qt-vcard.good .dot { background: var(--good); }
.qt-vcard.needs-improvement .dot { background: var(--warn); }
.qt-vcard.poor .dot { background: var(--poor); }
.qt-vcard .name { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 12px; color: var(--text-2); }
.qt-vcard b { flex: none; font-size: 13.5px; font-weight: 600; letter-spacing: -0.01em; color: var(--text); font-variant-numeric: tabular-nums; }
.qt-vcard.poor b { color: var(--poor); }
/* The pending text gives way before the vital's name does. */
.qt-vcard .pending { flex: 0 100 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 12px; color: var(--text-3); }
.qt-vcard .metric { flex: none; font: 10.5px var(--mono); color: var(--text-3); }
/* Better or worse than your last visit: colour only on the arrow's direction, the number stays readable. */
.qt-vcard .change { flex: none; font-size: 11px; font-weight: 550; font-variant-numeric: tabular-nums; white-space: nowrap; cursor: default; }
.qt-vcard .change.better { color: var(--good); }
.qt-vcard .change.worse { color: var(--poor); }
/* The meter's zones stay neutral; only the marker carries the rating colour. */
.qt-vcard .meter { position: relative; display: flex; gap: 2px; flex: 1; min-width: 28px; max-width: 120px; height: 3px; margin-left: auto; }
.qt-vcard .meter .zone { height: 100%; border-radius: 2px; background: var(--border-2); }
.qt-vcard .meter i { position: absolute; top: 50%; width: 8px; height: 8px; border-radius: 50%; translate: -4px -50%; background: var(--text-2); box-shadow: 0 0 0 2px var(--bg-2); }
.qt-vcard .meter i.good { background: var(--good); }
.qt-vcard .meter i.needs-improvement { background: var(--warn); }
.qt-vcard .meter i.poor { background: var(--poor); }
/* Narrow, the metric's short name stands in for the plain one, then the meter goes. */
@container (max-width: 620px) { .qt-vcard .name { display: none; } .qt-vcard { padding: 0 10px; } }
@container (max-width: 400px) { .qt-vcard .meter { display: none; } }
`
