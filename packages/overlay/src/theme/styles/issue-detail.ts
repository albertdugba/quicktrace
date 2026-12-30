/**
 * One fix, answer first. Each fact appears once; headings stay quiet and the
 * severity colour sits only on the part over budget.
 */
export const issueDetail = /* css */ `
.qt-detail .qt-section { padding: 16px 18px 18px; }
.qt-detail .qt-section h4 { margin: 0 0 12px; font-size: 12px; font-weight: 600; color: var(--text); }

.qt-dhero { padding: 18px 18px 16px; }
.qt-dhero .todo { margin: 0; font-size: 18px; font-weight: 600; line-height: 1.3; letter-spacing: -0.02em; text-wrap: balance; color: var(--text); }
.qt-dhero .todo code { font: 550 16px var(--mono); letter-spacing: -0.03em; }
.qt-dhero .why { margin: 8px 0 0; font-size: 13px; line-height: 1.5; color: var(--text-2); }
.qt-dhero .why .payoff { font-weight: 600; color: var(--good); white-space: nowrap; font-variant-numeric: tabular-nums; }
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
.qt-dbrowser code, .qt-dtips code, .qt-dcode .advice code { font: 11.5px var(--mono); padding: 0 3px; border-radius: 4px; background: var(--active); color: var(--text); }

.qt-freeze { margin-top: 16px; }
.qt-freeze .line { display: flex; gap: 2px; height: 10px; }
.qt-freeze .line i { flex: 1 1 0; min-width: 3px; background: var(--border-2); }
.qt-freeze .line i:first-child { border-radius: 4px 0 0 4px; }
.qt-freeze .line i:last-child { border-radius: 0 4px 4px 0; }
.qt-freeze .line i:only-child { border-radius: 4px; }
.qt-freeze .line .poor { background: var(--poor); }
.qt-freeze .line .needs-improvement { background: var(--warn); }
.qt-freeze ul { display: flex; flex-wrap: wrap; gap: 8px 22px; margin: 10px 0 0; padding: 0; list-style: none; }
.qt-freeze li { display: grid; gap: 1px; font-size: 11.5px; color: var(--text-3); }
.qt-freeze li b { font-size: 13px; font-weight: 600; color: var(--text); font-variant-numeric: tabular-nums; }
.qt-freeze li.poor b { color: var(--poor); }
.qt-freeze li.needs-improvement b { color: var(--warn); }

.qt-dcode { display: grid; gap: 8px; padding: 0 18px 18px; }
.qt-dcode .qt-code { margin: 0; }
.qt-dcode .cost { position: sticky; right: 0; margin: 0 -12px 0 auto; padding: 0 12px 0 16px; background: color-mix(in srgb, var(--poor) 12%, var(--bg-2)); font-weight: 600; color: var(--poor); }
.qt-dcode .advice { margin: 4px 0 0; font-size: 12.5px; line-height: 1.55; color: var(--text-2); }

.qt-also button { display: grid; grid-template-columns: 22px minmax(0, 1fr) auto; align-items: center; gap: 8px; width: calc(100% + 16px); height: 32px; margin: 0 -8px; padding: 0 8px; border-radius: 7px; text-align: left; font-size: 12.5px; color: var(--text-2); }
.qt-also button:hover { background: var(--hover); color: var(--text); }
.qt-also .tile { display: grid; place-items: center; color: var(--k); }
.qt-also .tile svg { width: 15px; height: 15px; }
.qt-also .t { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.qt-also .v { font-weight: 550; font-variant-numeric: tabular-nums; }
.qt-also .v.poor { color: var(--poor); }
.qt-also .v.needs-improvement { color: var(--warn); }

.qt-evidence { border-top: 1px solid var(--border); }
.qt-evidence > summary { display: flex; align-items: center; gap: 7px; height: 44px; padding: 0 18px; list-style: none; cursor: pointer; font-size: 12.5px; font-weight: 550; color: var(--text); }
.qt-evidence > summary::-webkit-details-marker { display: none; }
.qt-evidence > summary:hover { background: var(--hover); }
.qt-evidence > summary svg { width: 14px; height: 14px; color: var(--text-3); transition: transform 160ms var(--ease); }
.qt-evidence[open] > summary svg { transform: rotate(90deg); }
.qt-evidence > summary .meta { font-weight: 400; color: var(--text-3); }
.qt-evidence .qt-raw { border: 0; }
.qt-evidence .qt-raw .raw-block { padding: 0 0 14px; }

.qt-dtips { display: grid; gap: 5px; margin: 0; padding-left: 16px; font-size: 12.5px; line-height: 1.5; color: var(--text-2); }

.qt-checkline { display: flex; align-items: baseline; gap: 8px; margin: 0; padding: 9px 18px; flex: none; border-top: 1px solid var(--border); font-size: 12.5px; line-height: 1.45; color: var(--text); }
.qt-checkline i { flex: none; width: 7px; height: 7px; border-radius: 50%; background: var(--accent); }
.qt-checkline.waiting i { animation: qt-check-pulse 1.4s ease-in-out infinite; }
.qt-checkline.still-slow i { background: var(--poor); }
.qt-checkline.unverified i { background: var(--warn); }
.qt-checkline.fixed i { background: var(--good); }
.qt-checkline + .qt-vactions { border-top: 0; padding-top: 0; }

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
