export const moments = /* css */ `
.qt-moments { flex: 1; overflow: auto; outline: none; scrollbar-width: thin; scrollbar-color: var(--border-2) transparent; }
.qt-moment { padding: 14px 6px 8px; }
.qt-moment + .qt-moment { border-top: 1px solid var(--border); }
.qt-moment .head { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 3px 10px; padding: 0 10px 8px; }
.qt-moment .name { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 13px; font-weight: 600; letter-spacing: -0.01em; color: var(--text); }
.qt-moment .cost { font-size: 12.5px; font-weight: 600; font-variant-numeric: tabular-nums; white-space: nowrap; }
.qt-moment .cost.poor { color: var(--poor); }
.qt-moment .cost.needs-improvement { color: var(--warn); }
.qt-moment .when { grid-column: 1 / -1; font-size: 11.5px; color: var(--text-3); font-variant-numeric: tabular-nums; }
.qt-moment .bar { grid-column: 1 / -1; display: flex; height: 4px; margin-top: 5px; border-radius: 2px; overflow: hidden; background: var(--hover); }
.qt-moment .bar i { height: 100%; background: var(--text-3); }
.qt-moment .bar .poor { background: var(--poor); }
.qt-moment .bar .needs-improvement { background: var(--warn); }
.qt-moment .bar .won { background: var(--border-2); }

.qt-fixrow { position: relative; display: grid; grid-template-columns: 24px minmax(0, 1fr) auto; grid-template-areas: "tile action payoff" "tile sub per"; column-gap: 9px; row-gap: 2px; align-items: center; padding: 8px 10px; border-radius: 8px; cursor: pointer; outline: none; }
.qt-fixrow:hover { background: var(--hover); }
.qt-fixrow:focus-visible { box-shadow: inset 0 0 0 1px var(--accent); }
.qt-fixrow.sel { background: color-mix(in srgb, var(--accent) 10%, transparent); }
.qt-fixrow .tile { position: relative; grid-area: tile; align-self: start; display: grid; place-items: center; width: 24px; height: 20px; color: var(--k, var(--text-2)); }
.qt-fixrow .tile > svg { width: 16px; height: 16px; }
.qt-fixrow .action { grid-area: action; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 12.5px; font-weight: 550; color: var(--text); }
.qt-fixrow .action code { font: 550 12px var(--mono); letter-spacing: -0.02em; }
.qt-fixrow .payoff { grid-area: payoff; text-align: right; font-size: 12.5px; font-weight: 600; color: var(--good); font-variant-numeric: tabular-nums; white-space: nowrap; }
.qt-fixrow .sub { grid-area: sub; display: flex; align-items: center; min-width: 0; overflow: hidden; white-space: nowrap; font-size: 11.5px; color: var(--text-3); }
.qt-fixrow .sub > span { flex: none; }
.qt-fixrow .sub > span:last-child { flex: 0 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; }
.qt-fixrow .sub > span:not(.pill) + span:not(.pill)::before { content: "·"; margin: 0 5px; }
.qt-fixrow .sub .mono { font-size: 11px; letter-spacing: 0; }
.qt-fixrow .per { grid-area: per; text-align: right; font-size: 11px; color: var(--text-3); white-space: nowrap; }
.qt-fixrow .pill { display: inline-flex; align-items: center; gap: 5px; height: 17px; margin-right: 8px; padding: 0 7px; border-radius: 999px; font-size: 10.5px; font-weight: 550; }
.qt-fixrow .pill.checking { color: var(--accent); background: color-mix(in srgb, var(--accent) 12%, transparent); }
.qt-fixrow .pill.checking i { width: 5px; height: 5px; border-radius: 50%; background: currentColor; animation: qt-check-pulse 1.4s ease-in-out infinite; }
.qt-fixrow .pill.unverified { color: var(--warn); background: color-mix(in srgb, var(--warn) 11%, transparent); }
.qt-fixrow .pill.still-slow { color: var(--poor); background: color-mix(in srgb, var(--poor) 11%, transparent); }

.qt-fixrow.proved .tile > svg { opacity: 0.55; }
.qt-fixrow.proved .action { font-weight: 450; color: var(--text-2); }
.qt-fixrow .tick { position: absolute; right: -1px; bottom: -3px; display: grid; place-items: center; width: 11px; height: 11px; border-radius: 50%; background: var(--good); color: var(--bg); box-shadow: 0 0 0 1.5px var(--bg); }
.qt-fixrow .tick svg { width: 8px; height: 8px; stroke-width: 3; }

.qt-proof .body { display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 24px 28px; text-align: center; }
.qt-proof h3 { margin: 14px 0 0; font-size: 20px; font-weight: 600; letter-spacing: -0.02em; color: var(--text); }
.qt-proof .body p { margin: 6px 0 0; font-size: 13px; line-height: 1.5; color: var(--text-2); }
.qt-proof .bars { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: center; gap: 10px 12px; width: 100%; max-width: 340px; margin-top: 26px; font-size: 12.5px; }
.qt-proof .bars .label { text-align: left; color: var(--text-3); }
.qt-proof .bars .line { height: 10px; border-radius: 4px; overflow: hidden; background: var(--hover); }
.qt-proof .bars .line i { display: block; height: 100%; min-width: 2px; border-radius: 4px; background: var(--text-3); }
.qt-proof .bars .line .after { background: var(--good); }
.qt-proof .bars b { text-align: right; font-weight: 600; color: var(--text-2); font-variant-numeric: tabular-nums; }
.qt-proof .bars b.good { color: var(--good); }
.qt-proof .bars .budget { grid-column: 2; text-align: left; font-size: 11.5px; color: var(--text-3); }
.qt-vactions .btn.primary.next { flex: 0 1 auto; min-width: 0; }
.qt-vactions .next code { font: inherit; }
`
