/** The floating panel: placement, open animation, resize handles, menus. */
export const panelShell = /* css */ `
.qt-panel-wrap { position: fixed; pointer-events: none; width: min(var(--qt-w, 720px), calc(100vw - 24px)); }
/* The mascot always rides the panel's top edge, on the side of its corner. */
/* The mascot peeks over the panel's top edge: it sits behind the panel, whose
   opaque surface hides its lower half, so it reads as leaning on the panel. */
.qt-perch { position: absolute; bottom: calc(100% - 26px); left: 22px; z-index: 0; pointer-events: auto; cursor: pointer; }
.qt-perch .qt-mascot-art { transition: transform 260ms var(--ease); }
.qt-perch:hover .qt-mascot-art { transform: translateY(-6px) rotate(-3deg); }
.qt-perch.flying .qt-mascot-art { transform: none; transition: none; }
.qt-perch.flying .qt-body { animation: none; }
.right .qt-perch { left: auto; right: 22px; }
.qt-perch .qt-body { animation: qt-peek 5s ease-in-out infinite; }
@keyframes qt-peek { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-1.5px); } }

.qt-panel {
  position: relative; z-index: 1; pointer-events: auto; display: flex; flex-direction: column;
  height: var(--qt-h, min(460px, calc(100vh - 120px))); max-height: var(--qt-hmax, min(560px, calc(100vh - 120px))); border-radius: 12px; overflow: hidden;
  transform-origin: var(--origin, left bottom);
  animation: qt-panel-in 180ms var(--ease) both;
}
.qt-panel.closing { animation: qt-panel-out 120ms cubic-bezier(0.4, 0, 1, 1) both; }
/* Open from the docked corner: a short fade and a slight scale, no overshoot. */
@keyframes qt-panel-in { from { opacity: 0; transform: translateY(var(--dy, 6px)) scale(0.97); } }
@keyframes qt-panel-out { to { opacity: 0; transform: translateY(var(--dy, 6px)) scale(0.98); } }

.qt-panel-wrap.unseen { visibility: hidden; }
.qt-panel.resting { position: absolute; inset: 0; visibility: hidden; animation: none; }
.qt-panel-wrap.unseen .qt-panel.resting { position: relative; }

/* The panel in its own frame: the page keeps the box, shadow and animation; the frame fills it. */
.qt-panel-iframe { display: block; width: 100%; height: 100%; border: 0; background: transparent; color-scheme: normal; }

.qt-scroll { overflow-y: auto; overscroll-behavior: contain; min-height: 0; flex: 1; scrollbar-width: thin; scrollbar-color: var(--border-2) transparent; }

/* Resize handles: they straddle the free edges, so they never cover the header's buttons. */
.qt-resize { position: absolute; z-index: 3; pointer-events: auto; touch-action: none; outline: none; }
.qt-resize.edge.x { top: 14px; bottom: 14px; width: 10px; cursor: ew-resize; }
.qt-resize.edge.x.right { right: -5px; }
.qt-resize.edge.x.left { left: -5px; }
.qt-resize.edge.y { left: 14px; right: 14px; height: 10px; cursor: ns-resize; }
.qt-resize.edge.y.top { top: -5px; }
.qt-resize.edge.y.bottom { bottom: -5px; }
/* A small pill appears on the edge you're about to grab. */
.qt-resize.edge::after { content: ""; position: absolute; border-radius: 3px; background: var(--text-3); opacity: 0; transition: opacity 140ms ease, transform 200ms var(--ease); }
.qt-resize.edge.x::after { top: 50%; left: 3px; width: 4px; height: 36px; translate: 0 -50%; transform: scaleY(0.6); }
.qt-resize.edge.y::after { left: 50%; top: 3px; width: 36px; height: 4px; translate: -50% 0; transform: scaleX(0.6); }
.qt-resize.edge:hover::after, .qt-resize.edge:focus-visible::after, .resizing .qt-resize.edge:active::after { opacity: 0.9; transform: none; }
/* The corner grip: a bracket that follows the panel's rounded corner. */
.qt-resize.grip { width: 18px; height: 18px; }
.qt-resize.grip.top-right { top: -6px; right: -6px; cursor: nesw-resize; }
.qt-resize.grip.top-left { top: -6px; left: -6px; cursor: nwse-resize; }
.qt-resize.grip.bottom-right { bottom: -6px; right: -6px; cursor: nwse-resize; }
.qt-resize.grip.bottom-left { bottom: -6px; left: -6px; cursor: nesw-resize; }
.qt-resize.grip::after { content: ""; position: absolute; inset: 5px; border: 2px solid var(--text-3); border-radius: 0; opacity: 0; transition: opacity 140ms ease; }
.qt-resize.grip.top-right::after { border-left: 0; border-bottom: 0; border-top-right-radius: 12px; }
.qt-resize.grip.top-left::after { border-right: 0; border-bottom: 0; border-top-left-radius: 12px; }
.qt-resize.grip.bottom-right::after { border-left: 0; border-top: 0; border-bottom-right-radius: 12px; }
.qt-resize.grip.bottom-left::after { border-right: 0; border-top: 0; border-bottom-left-radius: 12px; }
.qt-resize.grip:hover::after, .qt-resize.grip:focus-visible::after { opacity: 0.9; }
.resizing .qt-panel { transition: none; }
.resizing .qt-panel * { pointer-events: none; }

.qt-anchor { position: relative; }
.qt-routebtn { display: inline-flex; align-items: center; gap: 4px; height: 28px; padding: 0 8px; border-radius: 6px; color: var(--text); font-weight: 500; transition: background 120ms ease; }
.qt-routebtn:hover, .qt-routebtn[aria-expanded="true"] { background: var(--hover); }
.qt-routebtn .path { font-size: 12.5px; max-width: 220px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.qt-routebtn svg { color: var(--text-3); }

.qt-badge { height: 20px; padding: 0 7px; margin-left: 4px; border-radius: 5px; font-size: 11px; font-weight: 500; color: var(--text-2); box-shadow: inset 0 0 0 1px var(--border-2); cursor: help; }
.qt-badge.dev { color: var(--warn); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--warn) 40%, transparent); }

/* Menus */
.qt-menu { border-color: var(--float-edge) !important; box-shadow: var(--float-shadow) !important; position: fixed; left: 0; top: 0; z-index: 9; min-width: 240px; overflow: auto; padding: 4px; border-radius: 10px; animation: qt-menu-in 140ms var(--ease) both; }
/* Floating elements stay hidden until Floating UI has placed them: no flash at 0,0. */
.qt-menu:not([data-side]), .qt-tip:not([data-side]) { visibility: hidden; }
.qt-menu[data-side="top"] { --menu-y: 3px; }
@keyframes qt-menu-in { from { opacity: 0; transform: translateY(var(--menu-y, -3px)); } }
.qt-menu > button { display: flex; align-items: center; gap: 8px; width: 100%; height: 30px; padding: 0 8px 0 4px; border-radius: 6px; font-size: 12.5px; }
.qt-menu > button:hover { background: var(--hover); }
.qt-menu .tick { width: 16px; flex: none; display: grid; place-items: center; color: var(--text); }
.qt-menu .label { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.qt-menu .note { font-size: 11px; color: var(--text-3); }
.qt-menu .counts { display: inline-flex; gap: 8px; font-size: 12px; color: var(--text-2); }
.qt-menu .counts > span { display: inline-flex; align-items: center; gap: 4px; }
.qt-menu hr { border: 0; height: 1px; background: var(--border); margin: 4px -4px; }
.qt-menu-label { padding: 6px 8px 4px 28px; font-size: 11px; color: var(--text-3); }
.qt-menu-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding-right: 6px; }
.qt-menu-row .qt-seg { margin-top: 2px; }
.qt-menu-keys { display: flex; justify-content: space-between; gap: 12px; padding: 6px 8px 4px 28px; font-size: 11.5px; color: var(--text-3); }
.qt-menu-keys span { display: inline-flex; align-items: center; gap: 6px; }

/* Corner picker: a tiny screen with four positions. */
.qt-corners { display: grid; grid-template-columns: repeat(2, 30px); grid-template-rows: repeat(2, 22px); gap: 4px; margin: 2px 0 6px 28px; padding: 4px; width: max-content; border-radius: 7px; box-shadow: inset 0 0 0 1px var(--border-2); }
.qt-corners .corner { position: relative; border-radius: 4px; transition: background 120ms ease; }
.qt-corners .corner:hover { background: var(--hover); }
.qt-corners .corner i { position: absolute; width: 8px; height: 6px; border-radius: 2px; background: var(--border-2); transition: background 120ms ease; }
.qt-corners .corner.top-left i { top: 3px; left: 3px; }
.qt-corners .corner.top-right i { top: 3px; right: 3px; }
.qt-corners .corner.bottom-left i { bottom: 3px; left: 3px; }
.qt-corners .corner.bottom-right i { bottom: 3px; right: 3px; }
.qt-corners .corner[aria-pressed="true"] i { background: var(--text); }


.unit { color: var(--text-3); margin-left: 1px; }

.qt-empty { display: flex; flex-direction: column; align-items: center; text-align: center; padding: 28px 24px; gap: 2px; }
.qt-empty .qt-mascot-art { margin-bottom: 10px; }
.qt-empty .t { font-weight: 500; }
.qt-empty p { margin: 2px 0 0; max-width: 240px; font-size: 12.5px; color: var(--text-2); }
`
