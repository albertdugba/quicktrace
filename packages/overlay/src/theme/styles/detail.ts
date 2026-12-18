/** Findings and their item rows. */
export const detail = /* css */ `
@keyframes qt-grow { from { transform: scaleX(0); } }

.qt-where { display: flex; align-items: center; gap: 8px; min-width: 0; font-size: 12.5px; }
.qt-where .comp { color: var(--text-2); }

.qt-link { display: inline-flex; align-items: center; gap: 5px; max-width: 100%; color: var(--text); text-decoration: none; }
.qt-link span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; text-decoration: underline; text-decoration-color: var(--border-2); text-underline-offset: 3px; transition: text-decoration-color 120ms ease; }
.qt-link svg { flex: none; color: var(--text-3); }
.qt-link:hover span { text-decoration-color: currentColor; }

.qt-code { margin: 10px 0 0; padding: 6px 0; border-radius: 8px; background: var(--bg-2); box-shadow: inset 0 0 0 1px var(--border); overflow-x: auto; scrollbar-width: thin; scrollbar-color: var(--border-2) transparent; font-size: 11.5px; }
.qt-line { display: flex; white-space: pre; line-height: 19px; padding-right: 12px; min-width: max-content; }
.qt-line .ln { width: 36px; flex: none; padding-right: 12px; text-align: right; color: var(--text-3); user-select: none; }
.qt-line .tx { color: var(--text-2); }
.qt-line.hit { background: var(--hit); box-shadow: inset 2px 0 0 var(--poor); }
.qt-line.hit .tx, .qt-line.hit .ln { color: var(--text); }

.qt-findings { margin: 0; padding: 0; list-style: none; display: flex; flex-direction: column; gap: 8px; font-size: 12.5px; line-height: 1.55; color: var(--text-2); }
.qt-findings li { position: relative; padding-left: 14px; }
.qt-findings li::before { content: ""; position: absolute; left: 3px; top: 0.62em; width: 4px; height: 4px; border-radius: 50%; background: var(--text-2); }
.qt-findings strong { color: var(--text); font-weight: 550; }
/* Item rows under a finding: one per function or component, hairline-separated. */
.qt-finding-items { list-style: none; margin: 6px 0 0; padding: 0; border-radius: 8px; box-shadow: inset 0 0 0 1px var(--border); overflow: hidden; }
.qt-finding-items li { padding: 6px 10px; font-size: 12px; color: var(--text-2); }
.qt-finding-items li::before { display: none; }
.qt-finding-items li + li { border-top: 1px solid var(--border); }
.qt-findings code, .qt-advice code { font-family: var(--mono); font-size: 11.5px; padding: 1px 4px; border-radius: 4px; background: var(--active); color: var(--text); overflow-wrap: anywhere; -webkit-box-decoration-break: clone; box-decoration-break: clone; }
.qt-advice p { margin: 0 0 8px; color: var(--text-2); font-size: 12.5px; line-height: 1.55; }
.qt-advice ul { margin: 0; padding: 0; list-style: none; display: flex; flex-direction: column; gap: 5px; font-size: 12.5px; line-height: 1.5; }
.qt-advice li { position: relative; padding-left: 14px; }
.qt-advice li::before { content: ""; position: absolute; left: 3px; top: 0.62em; width: 4px; height: 4px; border-radius: 50%; background: var(--text-3); }
.qt-advice code { font-family: var(--mono); font-size: 11.5px; padding: 1px 4px; border-radius: 4px; background: var(--active); }
`
