/** The issue list: buckets, rows, gauges, fixes and mini pictures. */
export const tree = /* css */ `
.qt-tree { flex: 1; overflow: auto; padding: 2px 0 6px; outline: none; scrollbar-width: thin; scrollbar-color: var(--border-2) transparent; }
.qt-none, .qt-nothing { padding: 20px 16px; color: var(--text-3); font-size: 12px; text-align: center; }
.qt-nothing { margin: auto; }

/* Tree: buckets with a tinted tile, severity pips, an indent guide and budget gauges. */
.qt-treehead { display: flex; align-items: center; gap: 8px; height: var(--bar); padding: 0 8px 0 14px; flex: none; border-bottom: 1px solid var(--border); font-size: 11px; color: var(--text-3); }
.qt-treehead .by { font-size: 10.5px; }
.qt-seg { display: inline-flex; padding: 2px; gap: 1px; border-radius: 6px; background: var(--active); }
.qt-seg button { height: 20px; padding: 0 8px; border-radius: 4px; font-size: 11px; font-weight: 500; color: var(--text-2); transition: background 120ms ease, color 120ms ease, box-shadow 120ms ease; }
.qt-seg button:hover { color: var(--text); }
.qt-seg button[aria-checked="true"] { background: var(--bg); color: var(--text); box-shadow: 0 1px 2px rgb(0 0 0 / 0.08), 0 0 0 1px var(--border); }

.qt-bucket { position: relative; padding-bottom: 2px; }
.qt-bucket.open::before { content: ""; position: absolute; left: 23px; top: 34px; bottom: 10px; width: 1px; background: var(--border); }
.qt-group { display: flex; align-items: center; gap: 8px; width: 100%; height: 34px; padding: 0 12px 0 8px; color: var(--text); font-size: 12.5px; font-weight: 550; }
.qt-group:hover { background: var(--hover); }
.qt-group .caret { display: grid; place-items: center; width: 10px; flex: none; color: var(--text-3); transition: transform 140ms var(--ease); }
.qt-group .caret.open { transform: rotate(90deg); }
.qt-group .tile { display: grid; place-items: center; width: 16px; height: 16px; flex: none; color: var(--k, var(--text-2)); }
.qt-group .tile svg { width: 15px; height: 15px; }
.qt-group .tile.comp { --k: var(--comp); }
.qt-group .tile.file { --k: var(--text-3); }
.qt-group .tile.net { --k: #3e93f0; }
.qt-group .glabel { flex: none; max-width: 55%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.qt-group .glabel.comp { color: var(--comp); font-family: inherit; font-size: 12.5px; }
.qt-group .gsub { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 10.5px; font-weight: 400; color: var(--text-3); }
.qt-group .gpeek { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 11px; font-weight: 400; color: var(--text-3); text-align: left; }
.qt-group .pips { margin-left: auto; display: inline-flex; gap: 8px; font-size: 11px; font-weight: 500; }
.qt-group .pip { display: inline-flex; align-items: center; gap: 4px; color: var(--text-2); }
.qt-group .pip i { width: 6px; height: 6px; border-radius: 2px; }
.qt-group .pip.poor i { background: var(--poor); }
.qt-group .pip.needs-improvement i { background: var(--warn); }

.qt-node { position: relative; display: grid; grid-template-columns: minmax(0, auto) minmax(0, 1fr) 44px 58px; align-items: center; gap: 10px; width: calc(100% - 12px); height: 32px; margin: 0 6px; padding: 0 8px 0 30px; border-radius: 8px; white-space: nowrap; }
.qt-node:hover { background: var(--hover); }
/* Severity edge, sitting on the indent guide. */
.qt-node::before { content: ""; position: absolute; left: 16px; top: 10px; bottom: 10px; width: 3px; border-radius: 2px; background: var(--warn); }
.qt-node.sev-poor::before { background: var(--poor); }
.qt-node .name { display: block; min-width: 0; overflow: hidden; text-overflow: ellipsis; font-size: 12px; color: var(--text); }
.qt-node .name { font-size: 12.5px; }
.qt-node .name.comp { color: var(--comp); }
.qt-node .kicon { display: inline-block; margin-right: 6px; vertical-align: -2px; color: var(--k); }
.qt-node .kicon svg { width: 13px; height: 13px; display: block; }
.qt-node .angle { color: var(--text-3); }
.qt-node .key { color: var(--attr); }
.qt-node .where { overflow: hidden; text-overflow: ellipsis; font-size: 10.5px; color: var(--text-3); }
.qt-node .val { text-align: right; font-size: 11.5px; font-weight: 500; color: var(--text); }
.qt-node .val .unit { margin-left: 1px; font-weight: 400; }

.gauge { position: relative; height: 4px; border-radius: 2px; background: var(--active); overflow: visible; }
.gauge { --g: var(--warn); }
.gauge.poor { --g: var(--poor); }
.gauge .fill { position: absolute; inset: 0 auto 0 0; border-radius: 2px; background: var(--g); transform-origin: left; animation: qt-grow 500ms var(--ease) both; }
.gauge.over .fill { background: linear-gradient(90deg, var(--g) 78%, color-mix(in srgb, var(--g) 30%, transparent)); }
.gauge .tick { position: absolute; left: 40%; top: -3px; bottom: -3px; width: 1.5px; border-radius: 1px; background: var(--text-2); }

.qt-node.selected, .qt-node.selected:hover { background: color-mix(in srgb, var(--accent) 11%, transparent); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--accent) 28%, transparent); }
.qt-tree:focus-visible .qt-node.selected { outline: 1px solid var(--accent); outline-offset: -1px; }

/* Fixes: the default list. */
.qt-fixhead { padding: 12px 14px 10px; }
.qt-fixhead .big { font-size: 13.5px; font-weight: 600; letter-spacing: -0.01em; }
.qt-fixhead .sub { margin-top: 1px; font-size: 12px; color: var(--text-3); }
.qt-fixhead .sub b { color: var(--accent); font-weight: 600; }
.qt-fixsect { display: flex; justify-content: space-between; padding: 8px 14px 4px; font-size: 11px; font-weight: 600; color: var(--text-3); }
.qt-fixsect .num { font-weight: 500; }
.qt-fix { display: grid; grid-template-columns: 64px minmax(0, 1fr) auto; gap: 12px; align-items: center; width: calc(100% - 12px); margin: 2px 6px; padding: 9px 8px; border-radius: 10px; text-align: left; }
.qt-fix:hover { background: var(--hover); }
.qt-fix.selected { background: color-mix(in srgb, var(--accent) 9%, transparent); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--accent) 28%, transparent); }
.qt-fix .tx { display: flex; flex-direction: column; min-width: 0; }
.qt-fix .t { font-size: 12.5px; font-weight: 550; line-height: 1.35; color: var(--text); }
.qt-fix .t code { font: 500 11.5px var(--mono); padding: 0 3px; border-radius: 4px; background: var(--active); }
.qt-fix .s { margin-top: 2px; font-size: 11.5px; color: var(--text-3); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.qt-fix .s .mono { font-size: 11px; }
.qt-fix .pay { display: flex; flex-direction: column; align-items: flex-end; gap: 1px; }
.qt-fix .pay b { font-size: 13px; font-weight: 650; color: var(--accent); white-space: nowrap; }
.qt-fix .pay i { font-style: normal; font-size: 10.5px; color: var(--text-3); white-space: nowrap; }
.qt-fix .merged { margin-top: 3px; padding: 1px 6px; border-radius: 99px; font-size: 9.5px; font-weight: 600; color: var(--text-2); background: var(--active); white-space: nowrap; }
.qt-also h4 code { font: 500 11px var(--mono); padding: 0 3px; border-radius: 4px; background: var(--active); color: var(--text); }

/* Mini pictures */
.qt-mini { --bad: var(--warn); display: block; }
.qt-mini.poor { --bad: var(--poor); }
.qt-mini .m-q { fill: var(--active); }
.qt-mini .m-mid { fill: color-mix(in srgb, var(--text-3) 55%, transparent); }
.qt-mini .m-bad { fill: var(--bad); }
.qt-mini .m-tick { stroke: rgb(255 255 255 / 0.45); stroke-width: 1; }
.qt-mini .m-budget { stroke: var(--text-2); stroke-width: 1.4; stroke-dasharray: 2 2; }
.qt-mini .m-frame { fill: none; stroke: color-mix(in srgb, var(--text-3) 55%, transparent); stroke-width: 1; }
.qt-mini .m-arrow { stroke: var(--text-3); stroke-width: 1.6; stroke-linecap: round; }
.qt-mini .m-blank { fill: color-mix(in srgb, var(--bad) 16%, transparent); stroke: color-mix(in srgb, var(--bad) 55%, transparent); stroke-width: 1; stroke-dasharray: 2 2; }
.qt-treehead > .num { white-space: nowrap; }
`
