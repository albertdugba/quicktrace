import { DARK, LIGHT } from '../palette'

/** Host reset, type, buttons and shared utilities. */
export const base = /* css */ `
:host {
  all: initial;
  position: fixed; inset: 0;
  width: 100vw; height: 100vh; max-width: none; max-height: none;
  margin: 0; padding: 0; border: 0; overflow: visible;
  background: transparent; pointer-events: none;
  z-index: 2147483647;
  ${DARK}
  --ease: cubic-bezier(0.23, 1, 0.32, 1);
  --ease-spring: cubic-bezier(0.34, 1.36, 0.64, 1);
  /* Every bar that sits beside another (pane heads, tab strips) shares this height, so their rules line up across a splitter. */
  --bar: 40px;
  --mono: "Geist Mono", "JetBrains Mono", "SF Mono", ui-monospace, Menlo, monospace;
  color: var(--text);
  font: 400 13px/1.45 "Inter", ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif;
  letter-spacing: -0.006em;
  -webkit-font-smoothing: antialiased;
  font-feature-settings: "cv11", "ss03";
}
@media (prefers-color-scheme: light) { :host(:not([data-theme="dark"])) { ${LIGHT} } }
:host([data-theme="light"]) { ${LIGHT} }

* { box-sizing: border-box; }
button { font: inherit; color: inherit; cursor: pointer; border: 0; background: none; padding: 0; letter-spacing: inherit; text-align: inherit; }
button:focus-visible { outline: 2px solid var(--text-3); outline-offset: 1px; border-radius: 6px; }
.mono { font-family: var(--mono); font-size: 12px; letter-spacing: -0.01em; }
.num { font-variant-numeric: tabular-nums; }
.muted { color: var(--text-3); }
.surface { background: var(--bg); border: 1px solid var(--edge); box-shadow: var(--shadow); background-clip: padding-box; }
.spacer { flex: 1; }

.dot { display: inline-block; width: 6px; height: 6px; border-radius: 50%; flex: none; background: var(--text-3); }
.dot.poor { background: var(--poor); }
.dot.needs-improvement, .dot.warn { background: var(--warn); }
.dot.good { background: var(--good); }

.btn-icon { display: inline-grid; place-items: center; width: 28px; height: 28px; border-radius: 6px; color: var(--text-3); transition: background 120ms ease, color 120ms ease; }
.btn-icon:hover { background: var(--hover); color: var(--text); }
.btn-icon[aria-pressed="true"] { background: var(--active); color: var(--text); }
.btn-text { display: inline-flex; align-items: center; gap: 4px; height: 28px; padding: 0 8px; border-radius: 6px; font-size: 12px; color: var(--text-2); transition: background 120ms ease, color 120ms ease; }
.btn-text:hover { background: var(--hover); color: var(--text); }
.btn { display: inline-flex; align-items: center; gap: 6px; height: 30px; padding: 0 12px; border-radius: 7px; font-size: 12.5px; font-weight: 500; transition: background 120ms ease, transform 100ms ease, opacity 120ms ease; }
.btn:active { transform: scale(0.98); }
.btn.primary { background: var(--inverse); color: var(--inverse-text); }
.btn.primary:hover { opacity: 0.88; }
.btn.secondary { box-shadow: inset 0 0 0 1px var(--border-2); color: var(--text); }
.btn.secondary:hover { background: var(--hover); }



canvas.qt-highlights { position: fixed; inset: 0; width: 100vw; height: 100vh; pointer-events: none; }
`
