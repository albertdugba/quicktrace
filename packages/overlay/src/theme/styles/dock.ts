/** The docked Tracer and its readout pill. */
export const dock = /* css */ `
.qt-dock { position: fixed; display: flex; align-items: flex-end; gap: 0; pointer-events: none; }
.qt-dock.right { flex-direction: row-reverse; }
.qt-dock.top { align-items: flex-start; }
.qt-mascot-btn { pointer-events: auto; position: relative; z-index: 2; touch-action: none; border-radius: 40%; transition: transform 200ms var(--ease); }
.qt-mascot-btn .qt-mascot-art { filter: none; }
.qt-mascot-btn:hover { transform: translateY(-2px); }
.qt-mascot-btn:active { transform: scale(0.96); }
.dragging .qt-mascot-btn { transform: scale(1.06) rotate(-6deg); cursor: grabbing; }
.qt-mascot-btn.away { opacity: 0; pointer-events: none; transform: none; transition: none; }

.qt-bubble {
  /* The readout is part of the Tracer: the same ink as its body, starting
     square under it (no inner edge shows), rounded only at the outer end. */
  pointer-events: auto; position: relative; z-index: 1; margin: 0 0 14px -26px;
  display: flex; align-items: center; gap: 2px; height: 32px; padding: 3px 4px 3px 30px;
  border-radius: 0 999px 999px 0; background: var(--tr-ink); color: var(--tr-bone);
  animation: qt-bubble-in 240ms var(--ease) both; --bubble-from: -14px;
}
/* One silhouette: no outline where the body meets its readout. */
.qt-mascot-btn .qt-tr-shell { stroke: none; }
.qt-bubble .qt-summary { height: 26px; border-radius: 999px; }
.qt-bubble .qt-summary:hover, .qt-bubble .btn-icon:hover { background: rgb(236 231 222 / 0.1); color: var(--tr-bone); }
.qt-bubble .btn-icon { width: 26px; height: 26px; border-radius: 999px; color: rgb(236 231 222 / 0.7); }
.qt-bubble .btn-icon[aria-pressed="true"] { color: var(--accent); background: rgb(236 231 222 / 0.1); }
.qt-bubble .qt-summary .route { color: rgb(236 231 222 / 0.55); }
.qt-bubble .qt-vsep { background: rgb(236 231 222 / 0.18); }
.right .qt-bubble { margin: 0 -26px 14px 0; padding: 3px 30px 3px 4px; border-radius: 999px 0 0 999px; --bubble-from: 14px; }
.top .qt-bubble { margin-bottom: 0; margin-top: 19px; }
/* On the right, the Tracer faces its pill and its trace trails outward. */
.right .qt-mascot-btn .qt-tracer svg, .right .qt-perch .qt-tracer svg { transform: scaleX(-1); }
@keyframes qt-bubble-in { from { opacity: 0; transform: translateX(var(--bubble-from, -14px)); } }
.qt-summary { display: flex; align-items: center; gap: 10px; height: 28px; padding: 0 8px; border-radius: 6px; transition: background 120ms ease; }
.qt-summary:hover { background: var(--hover); }
.qt-count { display: inline-flex; align-items: center; gap: 6px; font-size: 12.5px; font-weight: 500; }
.qt-summary .route { color: var(--text-3); max-width: 150px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.qt-vsep { width: 1px; height: 16px; background: var(--border-2); margin: 0 4px; flex: none; }
.qt-toast { position: absolute; left: 0; bottom: calc(100% + 8px); display: flex; align-items: center; gap: 6px; height: 28px; padding: 0 10px; border-radius: 8px; font-size: 12px; color: var(--text-2); white-space: nowrap; pointer-events: none; animation: qt-toast 2.8s var(--ease) both; }
.top .qt-toast { bottom: auto; top: calc(100% + 8px); }
.qt-toast b { color: var(--text); font-weight: 500; }
@keyframes qt-toast { 0% { opacity: 0; transform: translateY(4px); } 10%, 85% { opacity: 1; transform: none; } 100% { opacity: 0; } }
`
