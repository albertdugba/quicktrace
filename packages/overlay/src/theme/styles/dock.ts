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
  /* The readout is the sheriff's capsule: the same ink as the head, which sits
     on its rounded start with the face on the capsule's centre line and the hat
     rising above it. In the 64px art the head spans x 22–57 and its face's
     centre is 23px up from the bottom, so the capsule starts at x 20. */
  pointer-events: auto; position: relative; z-index: 1; margin: 0 0 3px -44px;
  display: flex; align-items: center; gap: 2px; height: 40px; padding: 0 6px 0 42px;
  border-radius: 999px; background: var(--tr-ink); color: var(--tr-bone);
  box-shadow: 0 0 0 1px var(--tr-rim), var(--float-shadow);
  animation: qt-bubble-in 240ms var(--ease) backwards; --bubble-from: -14px;
  transition: opacity 140ms ease;
}
.qt-bubble.away { opacity: 0; visibility: hidden; transition: none; }
/* One silhouette: no outline where the head meets its capsule; the star carries the status. */
.qt-mascot-btn .qt-tr-shell { stroke: none; }
.qt-bubble .qt-summary { height: 30px; gap: 12px; padding: 0 10px; border-radius: 999px; }
.qt-bubble .qt-count { font-size: 13px; font-weight: 600; font-variant-numeric: tabular-nums; }
.qt-bubble .qt-summary:hover, .qt-bubble .btn-icon:hover { background: rgb(236 231 222 / 0.1); color: var(--tr-bone); }
.qt-bubble .btn-icon { width: 30px; height: 30px; border-radius: 999px; color: rgb(236 231 222 / 0.7); }
.qt-bubble .btn-icon[aria-pressed="true"] { color: var(--accent); background: rgb(236 231 222 / 0.1); }
.qt-bubble .qt-summary .route { color: rgb(236 231 222 / 0.55); font-family: inherit; font-size: 12.5px; }
.qt-bubble .qt-vsep { background: rgb(236 231 222 / 0.18); }
.right .qt-bubble { margin: 0 -44px 3px 0; padding: 0 42px 0 6px; --bubble-from: 14px; }
.top .qt-bubble { margin-bottom: 0; margin-top: 21px; }
/* On the right, the Tracer faces its pill. */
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
