/** The new panel's Components tab: a React DevTools-style tree with plain-language badges. */
export const visitTree = /* css */ `
.qt-ctree { flex: 1; overflow: auto; padding: 6px 6px 0; outline: none; display: flex; flex-direction: column; scrollbar-width: thin; scrollbar-color: var(--border-2) transparent; }
.qt-cnode { position: relative; display: flex; align-items: center; gap: 4px; min-height: 30px; padding-right: 8px; border-radius: 7px; font: 12.5px var(--mono); letter-spacing: -0.01em; white-space: nowrap; cursor: pointer; outline: none; }
.qt-cnode:hover { background: var(--hover); }
.qt-cnode:focus-visible { box-shadow: inset 0 0 0 1px var(--accent); }
.qt-cnode.sel { background: color-mix(in srgb, var(--accent) 10%, transparent); }
.qt-cnode.sel::before { content: ""; position: absolute; left: 0; top: 4px; bottom: 4px; width: 2px; border-radius: 2px; background: var(--accent); }
.qt-cnode .caret { display: grid; place-items: center; width: 14px; height: 18px; flex: none; font-size: 8px; color: var(--text-3); }
.qt-cnode .caret:disabled { cursor: inherit; }
.qt-cnode .tag { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
.qt-cnode .tag .angle { color: var(--text-3); }
.qt-cnode .tag.comp { color: var(--comp); }
.qt-cnode .tag.host { color: var(--text-2); }
.qt-cnode .tag.code { color: var(--val); }
.qt-cnode .tag .attr, .qt-cnode .tag .text { color: var(--attr); }
.qt-cnode.quiet .tag, .qt-cnode.quiet .tag .angle { opacity: 0.55; }
.qt-cnode .badge { flex: none; margin-left: auto; height: 22px; padding: 0 9px; border-radius: 999px; font: 550 11.5px Inter, ui-sans-serif, system-ui, sans-serif; line-height: 22px; letter-spacing: 0; }
.qt-cnode .badge.poor { color: var(--poor); background: color-mix(in srgb, var(--poor) 11%, transparent); }
.qt-cnode .badge.needs-improvement { color: var(--warn); background: color-mix(in srgb, var(--warn) 13%, transparent); }
.qt-cnode .badge.checking { color: var(--accent); background: color-mix(in srgb, var(--accent) 12%, transparent); }
.qt-ctree-legend { position: sticky; bottom: 0; display: flex; gap: 14px; margin: auto -6px 0; padding: 8px 14px; border-top: 1px solid var(--border); background: var(--bg); font-size: 11px; color: var(--text-3); }
.qt-ctree-legend span { display: inline-flex; align-items: center; gap: 6px; }
.qt-ctree-legend i { width: 6px; height: 6px; border-radius: 50%; }
.qt-ctree-legend i.poor { background: var(--poor); }
.qt-ctree-legend i.needs-improvement { background: var(--warn); }
.qt-ctree-legend i.checking { background: var(--accent); }
`
