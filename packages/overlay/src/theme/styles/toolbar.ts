/** DevTools layout: panel frame and toolbar. */
export const toolbar = /* css */ `
.qt-panel { font-size: 12px; border-radius: 10px; border-color: var(--panel-edge); box-shadow: var(--panel-shadow); }
.qt-panel.split { min-height: 320px; }
.qt-toolbar { display: flex; align-items: center; gap: 2px; height: 40px; padding: 0 6px; flex: none; background: var(--bg); border-bottom: 1px solid var(--border); }
.tb-btn { display: inline-grid; place-items: center; width: 28px; height: 28px; border-radius: 7px; color: var(--text-2); transition: background 100ms ease, color 100ms ease; }
.tb-btn:hover { background: var(--hover); color: var(--text); }
.tb-btn:disabled { opacity: 0.35; cursor: default; background: none; }
.tb-btn[aria-pressed="true"] { color: var(--accent); background: color-mix(in srgb, var(--accent) 12%, transparent); }
.tb-btn svg { width: 15px; height: 15px; }
.tb-sep { width: 1px; height: 16px; margin: 0 4px; background: var(--border); flex: none; }
.tb-search { flex: 1; min-width: 60px; display: flex; align-items: center; gap: 7px; height: 28px; padding: 0 8px; border-radius: 7px; color: var(--text-3); }
.tb-search:focus-within { background: var(--bg); box-shadow: inset 0 0 0 1px var(--accent), 0 0 0 3px color-mix(in srgb, var(--accent) 15%, transparent); }
.tb-search input { flex: 1; min-width: 0; border: 0; outline: 0; background: none; color: var(--text); font: inherit; font-size: 12.5px; }
.tb-search input::placeholder { color: var(--text-3); }
.tb-search input::-webkit-search-cancel-button { filter: grayscale(1); opacity: 0.6; }
.qt-toolbar .qt-routebtn { height: 28px; padding: 0 8px; border-radius: 7px; font-weight: 500; }
.qt-toolbar .qt-routebtn .path { font-size: 12.5px; max-width: 160px; font-family: inherit; }
.qt-toolbar .btn-icon { width: 26px; height: 24px; border-radius: 4px; color: var(--text-2); }

.qt-panes { flex: 1; min-height: 0; display: flex; }
.qt-pane { min-width: 0; min-height: 0; display: flex; flex-direction: column; overflow: hidden; }
.qt-pane.inspector { flex: 1; }
.stack .qt-pane { flex: 1; }
.qt-divider { flex: none; width: 1px; background: var(--divider); position: relative; cursor: ew-resize; touch-action: none; }
.qt-divider::after { content: ""; position: absolute; inset: 0 -4px; }
.qt-divider:hover, .qt-divider:active { background: var(--accent); }
`
