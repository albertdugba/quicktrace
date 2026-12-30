/** The new panel: frame and header. */
export const visitShell = /* css */ `
.qt-panel.qt-visit { height: var(--qt-h, min(620px, calc(100vh - 120px))); max-height: var(--qt-hmax, min(760px, calc(100vh - 120px))); }
.qt-panel-wrap:has(.qt-visit) { width: min(var(--qt-w, 860px), calc(100vw - 24px)); }

.qt-vhead { display: flex; align-items: center; gap: 2px; height: 44px; padding: 0 8px; flex: none; background: var(--bg); border-bottom: 1px solid var(--divider); }
.qt-vhead .qt-routebtn { height: 28px; padding: 0 8px; border-radius: 7px; font-weight: 600; }
.qt-vhead .qt-routebtn .path { font-size: 12.5px; max-width: 140px; font-family: inherit; }
.qt-vhead .btn-icon { width: 26px; height: 24px; border-radius: 4px; color: var(--text-2); }
.qt-vhead { container-type: inline-size; }
.qt-vhead > .tb-btn.labelled { gap: 6px; height: 28px; padding: 0 10px 0 8px; color: var(--text); box-shadow: inset 0 0 0 1px var(--card-edge); }
/* Progress reads as a win, so it takes the good colour; the issue count beside it stays neutral. */
.qt-progress { display: inline-flex; align-items: center; height: 20px; margin-left: 8px; padding: 0 8px; border-radius: 999px; font-size: 11.5px; font-weight: 550; color: var(--good); background: color-mix(in srgb, var(--good) 12%, transparent); font-variant-numeric: tabular-nums; white-space: nowrap; }
/* The agent's status sits by the controls; its dot pulses only while it is working. */
.qt-agent { display: inline-flex; align-items: center; gap: 6px; height: 22px; margin-right: 6px; padding: 0 9px; border-radius: 999px; font-size: 11.5px; font-weight: 500; color: var(--text-3); box-shadow: inset 0 0 0 1px var(--border); white-space: nowrap; }
.qt-agent i { width: 6px; height: 6px; border-radius: 50%; background: var(--text-3); }
.qt-agent.active { color: var(--text); }
.qt-agent.active i { background: var(--accent); animation: qt-check-pulse 1.4s ease-in-out infinite; }
.qt-hvitals { display: flex; align-items: center; gap: 16px; min-width: 0; margin-left: 8px; padding-left: 14px; border-left: 1px solid var(--border); }
.qt-hvitals .vital { display: inline-flex; align-items: center; gap: 6px; font-size: 12px; color: var(--text-3); white-space: nowrap; cursor: default; }
.qt-hvitals .dot { flex: none; width: 7px; height: 7px; border-radius: 50%; background: var(--border-2); }
.qt-hvitals .good .dot { background: var(--good); }
.qt-hvitals .needs-improvement .dot { background: var(--warn); }
.qt-hvitals .poor .dot { background: var(--poor); }
.qt-hvitals b { font-weight: 600; color: var(--text); font-variant-numeric: tabular-nums; }
.qt-hvitals .none b { color: var(--text-3); }
.qt-hvitals .poor b { color: var(--poor); }
.qt-hvitals .change { font-size: 11px; font-weight: 550; font-variant-numeric: tabular-nums; }
.qt-hvitals .change.better { color: var(--good); }
.qt-hvitals .change.worse { color: var(--poor); }
@container (max-width: 700px) { .qt-hvitals .change { display: none; } }
@container (max-width: 600px) { .qt-progress, .qt-agent, .qt-hvitals .name { display: none; } .qt-hvitals { gap: 12px; } }
`
