/** Tooltips and inline references. */
export const tooltips = /* css */ `
.qt-tip { position: fixed; left: 0; top: 0; z-index: 10; pointer-events: none; animation: qt-tip-in 140ms var(--ease) both; }
.qt-tip[data-side="top"] { --tip-y: 3px; }
.qt-tip[data-side="bottom"] { --tip-y: -3px; }
.qt-tip.card { width: 288px; padding: 10px 12px 11px; border-radius: 10px; font-size: 12.5px; border-color: var(--float-edge); box-shadow: var(--float-shadow); }
.qt-tip.label { padding: 4px 8px; border-radius: 6px; font-size: 11.5px; font-weight: 500; white-space: nowrap; background: var(--inverse); color: var(--inverse-text); }
.qt-tip.interactive { pointer-events: auto; }
@keyframes qt-tip-in { from { opacity: 0; transform: translateY(var(--tip-y, 0)) scale(0.98); } }
.qt-tip-source { display: flex; align-items: center; gap: 6px; font-size: 11px; color: var(--text-3); margin-bottom: 6px; }
.qt-srcmark { position: relative; display: block; width: 20px; height: 20px; flex: none; border-radius: 5px; overflow: hidden; }
.qt-srcmark img { display: block; width: 100%; height: 100%; object-fit: cover; }
.qt-tip-source .qt-srcmark { width: 18px; height: 18px; }
.qt-tip-title { font-weight: 550; }
.qt-tip-text { margin: 4px 0 0; color: var(--text-2); line-height: 1.5; }
.qt-tip-url { margin-top: 8px; font-size: 11px; color: var(--text-3); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.qt-tip-thresholds { display: flex; gap: 14px; margin-top: 10px; font-size: 12px; color: var(--text-2); }
.qt-tip-thresholds > span { display: inline-flex; align-items: center; gap: 5px; }
.qt-tip-links { display: flex; flex-direction: column; margin: 10px -6px -5px; padding-top: 6px; border-top: 1px solid var(--border); }
.qt-tip-links a { display: flex; align-items: center; gap: 8px; height: 32px; padding: 0 6px; border-radius: 6px; color: var(--text); text-decoration: none; }
.qt-tip-links a:hover { background: var(--hover); }
.qt-tip-links a svg { margin-left: auto; color: var(--text-3); }
.qt-tip-links .src, .qt-doc .src { width: 46px; flex: none; font-size: 11.5px; color: var(--text-3); }


.qt-metric .label { cursor: help; text-decoration: underline dotted var(--border-2); text-underline-offset: 3px; border-radius: 4px; }
.qt-metric .label:hover { color: var(--text-2); text-decoration-color: var(--text-3); }

.qt-docs { display: flex; flex-direction: column; margin: -2px -8px 0; }
.qt-doc { display: flex; align-items: center; gap: 8px; height: 34px; padding: 0 8px; border-radius: 6px; color: var(--text); text-decoration: none; font-size: 12.5px; transition: background 120ms ease; }
.qt-doc:hover { background: var(--hover); }
.qt-doc .title { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.qt-doc svg { flex: none; color: var(--text-3); transition: color 120ms ease, transform 160ms var(--ease); }
.qt-doc:hover svg { color: var(--text); transform: translate(1px, -1px); }
`
