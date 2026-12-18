/**
 * One issue, as sections. Each fact appears once; headings stay quiet and the
 * severity colour sits only on the part over budget.
 */
export const issueDetail = /* css */ `
.qt-detail .qt-section { padding: 16px 18px 18px; }
.qt-detail .qt-section h4 { margin: 0 0 12px; font-size: 12px; font-weight: 600; color: var(--text); }

.qt-dhero { padding: 18px 18px 16px; }
.qt-dhero .when { display: flex; align-items: center; gap: 7px; margin: 0 0 8px; font-size: 11.5px; color: var(--text-3); }
.qt-dhero .when i { flex: none; width: 6px; height: 6px; border-radius: 50%; background: var(--accent); }
.qt-dhero h3 { margin: 0; font-size: 15.5px; font-weight: 600; line-height: 1.35; letter-spacing: -0.015em; text-wrap: balance; }
.qt-dhero .measure { display: flex; align-items: baseline; flex-wrap: wrap; gap: 4px 10px; margin-top: 12px; font-size: 12.5px; color: var(--text-3); }
.qt-dhero .big { font-size: 26px; font-weight: 600; letter-spacing: -0.03em; line-height: 1; color: var(--text); }
.qt-dhero .big .unit { margin-left: 2px; font-size: 14px; font-weight: 450; }
.qt-dhero .over { font-weight: 550; font-variant-numeric: tabular-nums; }
.qt-dhero .over.poor { color: var(--poor); }
.qt-dhero .over.needs-improvement { color: var(--warn); }
.qt-dhero .qt-cost { margin-top: 14px; }

.qt-cost .line { position: relative; height: 12px; }
.qt-cost .line::before { content: ""; position: absolute; inset: 5px 0 auto; height: 2px; border-radius: 1px; background: var(--active); }
.qt-cost .within, .qt-cost .past { position: absolute; top: 5px; left: 0; height: 2px; border-radius: 1px; background: var(--border-2); }
.qt-cost.poor .past { background: var(--poor); }
.qt-cost.needs-improvement .past { background: var(--warn); }
.qt-cost .tick { position: absolute; top: 1px; width: 1px; height: 10px; background: var(--text-3); }
.qt-cost .tick.value { background: var(--text); }
.qt-cost .labels { position: relative; height: 16px; margin-top: 4px; font-size: 11px; color: var(--text-3); font-variant-numeric: tabular-nums; white-space: nowrap; }
.qt-cost .labels span { position: absolute; }
.qt-cost .labels .budget { translate: -50% 0; }
.qt-cost .labels .value { translate: -100% 0; color: var(--text-2); }

/* What the browser was doing: part of the story, set apart by a rule rather than a box. */
.qt-dbrowser { margin-top: 16px; padding-top: 14px; border-top: 1px solid var(--border); }
.qt-dbrowser .label { display: block; margin-bottom: 4px; font-size: 11.5px; font-weight: 550; color: var(--text-3); }
.qt-dbrowser p { margin: 0; font-size: 12.5px; line-height: 1.55; color: var(--text-2); }
.qt-dbrowser code, .qt-dtips code, .qt-dfix code { font: 11.5px var(--mono); padding: 0 3px; border-radius: 4px; background: var(--active); color: var(--text); }

.qt-dcode { display: grid; gap: 8px; margin-top: 12px; }

/* The specific change leads, with its payoff; the general advice for the kind follows. */
.qt-dfix { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; padding: 10px 12px; border-radius: 8px; box-shadow: inset 0 0 0 1px var(--border-2); }
.qt-dfix .action { font-size: 13px; font-weight: 550; line-height: 1.4; color: var(--text); }
.qt-dfix .payoff { flex: none; font-size: 12.5px; font-weight: 600; color: var(--accent); font-variant-numeric: tabular-nums; }
.qt-dtips { display: grid; gap: 5px; margin: 12px 0 0; padding-left: 16px; font-size: 12.5px; line-height: 1.5; color: var(--text-2); }

.qt-check-steps { display: grid; gap: 2px; margin: 0; padding: 6px 12px; list-style: none; border-radius: 8px; box-shadow: inset 0 0 0 1px var(--border); }
.qt-check-steps li { display: grid; grid-template-columns: 20px minmax(0, 1fr) auto; align-items: center; gap: 10px; min-height: 36px; font-size: 12.5px; color: var(--text-2); }
.qt-check-steps .mark { display: grid; place-items: center; width: 18px; height: 18px; border-radius: 50%; font-size: 10px; font-weight: 700; box-shadow: inset 0 0 0 1.5px var(--border-2); color: var(--text-3); }
.qt-check-steps .done .mark, .qt-check-steps .fixed .mark { background: var(--good); box-shadow: none; color: var(--bg); }
.qt-check-steps .now { color: var(--text); }
.qt-check-steps .now .mark { box-shadow: inset 0 0 0 1.5px var(--accent); color: var(--accent); }
.qt-check-steps .fixed, .qt-check-steps .still-slow { color: var(--text); }
.qt-check-steps .still-slow .mark { background: color-mix(in srgb, var(--poor) 16%, transparent); box-shadow: none; color: var(--poor); }
.qt-check-steps .btn { height: 26px; padding: 0 10px; font-size: 12px; }
.qt-check-steps .pill { display: inline-flex; align-items: center; gap: 6px; height: 22px; padding: 0 10px; border-radius: 999px; font-size: 11.5px; font-weight: 550; color: var(--accent); background: color-mix(in srgb, var(--accent) 12%, transparent); }
.qt-check-steps .pill i { width: 6px; height: 6px; border-radius: 50%; background: currentColor; animation: qt-check-pulse 1.4s ease-in-out infinite; }

.qt-vactions { display: flex; gap: 8px; padding: 10px 14px; flex: none; border-top: 1px solid var(--border); background: var(--bg); }
.qt-vactions .btn.primary { background: var(--accent); color: var(--accent-text); }
.qt-vactions .btn.secondary:hover { background: var(--hover); }
.qt-vactions svg { flex: none; width: 14px; height: 14px; }
/* In a narrow pane the file name gives way, never the agent button: each stays one line. */
.qt-vactions .btn { white-space: nowrap; }
.qt-vactions .btn.primary { flex: none; }
.qt-vactions .btn.secondary { min-width: 0; }
.qt-vactions .btn .label { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
.btn.secondary:hover { background: var(--hover); }
`
