import type { IssueKind, Severity } from '@quicktrace/core'

/** On-page highlight colours (canvas). The panel itself stays neutral. */
export const KIND_COLOR: Record<IssueKind, string> = {
  'slow-interaction': '#f2555a',
  'layout-shift': '#8e7cf0',
  'slow-lcp': '#3e93f0',
  'long-frame': '#e5940f',
  'forced-reflow': '#e45ca0',
  'heavy-resource': '#12a594',
  'oversized-image': '#0d9fc9',
  'render-blocking': '#7c8597',
  'slow-render': '#0d9fc9',
}

export const SEVERITY_COLOR: Record<Severity, string> = {
  'needs-improvement': '#f5a524',
  poor: '#f2555a',
}

export const RATING_COLOR = {
  good: '#30a46c',
  'needs-improvement': '#f5a524',
  poor: '#f2555a',
} as const

/** Inspector cursor outline on the canvas. */
export const ACCENT = '#14a394'

export type Theme = 'system' | 'light' | 'dark'

const DARK = `
  /* Quicktrace: warm graphite, bone text, a teal signal (the mascot's antenna) and brass keys (its goggle). */
  --bg: #1d1c1a;
  --bg-2: #181715;
  --hover: rgb(255 248 235 / 0.05);
  --active: rgb(255 248 235 / 0.09);
  --border: #2f2d2a;
  --border-2: #403d38;
  --text: #f1ede6;
  --text-2: #b3ada3;
  --text-3: #858077;
  --dimmest: #4a4640;
  --accent: #3cc5b8;
  --accent-text: #0f1a19;
  --sel: #ece7de;
  --sel-text: #1b1a18;
  --comp: #5fd4c6;
  --attr: #c8a978;
  --val: #d7dde6;
  --poor: #ff6b6b;
  --warn: #f0a93b;
  --good: #46c98a;
  --inverse: #ece7de;
  --inverse-text: #1b1a18;
  --hit: rgb(255 107 107 / 0.12);
  --edge: #34322e;
  --shadow: 0 2px 4px rgb(0 0 0 / 0.3), 0 18px 44px -10px rgb(0 0 0 / 0.6);
  --rim: drop-shadow(0 0 1px rgb(255 240 220 / 0.5)) drop-shadow(0 8px 12px rgb(0 0 0 / 0.45));
  --panel-edge: rgb(255 248 235 / 0.1);
  --panel-shadow: 0 1px 2px rgb(0 0 0 / 0.3), 0 18px 44px -16px rgb(0 0 0 / 0.6);
  --float-edge: rgb(255 248 235 / 0.09);
  --float-shadow: 0 1px 2px rgb(0 0 0 / 0.25), 0 10px 24px -10px rgb(0 0 0 / 0.5);
  --tr-ink: #3a3834;
  --tr-ink-solid: #1d1c1a;
  --tr-rim: rgb(255 248 235 / 0.26);
  --tr-bone: #ece7de;
  --tr-brass: #c8a978;
  color-scheme: dark;
`

const LIGHT = `
  --bg: #ffffff;
  --bg-2: #f8f7f4;
  --hover: rgb(40 30 10 / 0.035);
  --active: rgb(40 30 10 / 0.07);
  --border: #ebe8e2;
  --border-2: #dcd8d0;
  --text: #1b1a18;
  --text-2: #5f5a52;
  --text-3: #959087;
  --dimmest: #d6d2ca;
  --accent: #0d8478;
  --accent-text: #ffffff;
  --sel: #1d1c1a;
  --sel-text: #f6f3ee;
  --comp: #0b7a6f;
  --attr: #94703c;
  --val: #2d3e63;
  --poor: #d93f3f;
  --warn: #c2770a;
  --good: #22855a;
  --inverse: #1d1c1a;
  --inverse-text: #ffffff;
  --hit: rgb(217 63 63 / 0.07);
  --edge: #dedad2;
  --shadow: 0 1px 2px rgb(30 20 0 / 0.05), 0 14px 36px -10px rgb(30 20 0 / 0.2);
  --rim: drop-shadow(0 6px 10px rgb(0 0 0 / 0.18));
  --panel-edge: rgb(30 20 0 / 0.08);
  --panel-shadow: 0 1px 2px rgb(30 20 0 / 0.04), 0 14px 36px -14px rgb(30 20 0 / 0.16);
  --float-edge: rgb(30 20 0 / 0.07);
  --float-shadow: 0 1px 2px rgb(30 20 0 / 0.04), 0 8px 22px -8px rgb(30 20 0 / 0.12);
  --tr-ink: #1d1c1a;
  --tr-ink-solid: #1d1c1a;
  --tr-rim: transparent;
  --tr-bone: #ece7de;
  --tr-brass: #94703c;
  color-scheme: light;
`

export const CSS = /* css */ `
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

/* ─────────────── Mascot: the Tracer ─────────────── */
/* A flat SVG blob with one lens-eye. Its iris and trace are the status light. */
.qt-mascot-art { position: relative; display: block; flex: none; }
.qt-mascot-art svg { display: block; overflow: visible; }
.qt-tracer { --tr-status: var(--accent); }
.qt-tracer.light-warn { --tr-status: var(--warn); }
.qt-tracer.light-poor { --tr-status: var(--poor); }
.qt-tracer.mood-sleeping { --tr-status: var(--text-3); }

.qt-tr-shell, .qt-tr-foot { fill: var(--tr-ink); }
.qt-tr-shell { stroke: var(--tr-rim); stroke-width: 1.2; }
.qt-tr-shine { fill: none; stroke: #fff; stroke-width: 2.4; stroke-linecap: round; opacity: 0.12; }
.qt-tr-sclera { fill: var(--tr-bone); }
.qt-tr-iris { fill: var(--tr-status); transition: fill 300ms ease; }
.qt-tr-pupil { fill: var(--tr-ink-solid); }
.qt-tr-glint { fill: #fff; }
.qt-tr-lid { fill: var(--tr-ink); transform: scaleY(0); transform-box: fill-box; transform-origin: 50% 0%; }
.qt-tr-closed, .qt-tr-happy { fill: none; stroke: var(--tr-bone); stroke-width: 2.6; stroke-linecap: round; stroke-linejoin: round; opacity: 0; }
.qt-tr-happy { stroke-width: 3.4; }
.qt-tr-trail circle { fill: var(--tr-status); transition: fill 300ms ease; }
.qt-tr-dash { fill: none; stroke: var(--tr-status); stroke-width: 3; stroke-dasharray: 1 5; stroke-linecap: round; opacity: 0.85; transition: stroke 300ms ease; }

.qt-body { transform-box: fill-box; transform-origin: 50% 100%; animation: qt-breathe 4.2s ease-in-out infinite; }
.qt-tr-look { transform-box: view-box; animation: qt-glance 7s ease-in-out infinite; }
.qt-tr-lid { animation: qt-blink 5.5s ease-in-out infinite; }

/* Scanning: the eye darts and the trace runs. */
.mood-scanning .qt-tr-look { animation: qt-dart 1.3s ease-in-out infinite; }
.mood-scanning .qt-tr-dash, .mood-inspecting .qt-tr-dash { animation: qt-trace 0.9s linear infinite; }
/* Alert: a hop and a "!". Severe: a jitter, eye darting. */
.mood-alert .qt-body { animation: qt-hop 700ms var(--ease) 1, qt-breathe 4.2s ease-in-out 700ms infinite; }
.mood-severe .qt-body { animation: qt-shudder 600ms ease-in-out 1, qt-breathe 3s ease-in-out 600ms infinite; }
.mood-severe .qt-tr-look { animation: qt-dart 0.9s ease-in-out infinite; }
/* Inspecting: the lens zooms in. */
.qt-tr-eye { transform-box: fill-box; transform-origin: center; transition: transform 300ms var(--ease-spring); }
.mood-inspecting .qt-tr-eye { transform: scale(1.12); }
.mood-inspecting .qt-tr-look { animation: none; }
/* Celebrating: a happy eye and a bounce. Sleeping: eye closed, slow breathing. */
.mood-celebrating .qt-tr-eye, .mood-sleeping .qt-tr-eye { opacity: 0; }
.mood-celebrating .qt-tr-happy { opacity: 1; }
.mood-celebrating .qt-body { animation: qt-cheer 900ms var(--ease-spring) 2; }
.mood-sleeping .qt-tr-closed { opacity: 1; }
.mood-sleeping .qt-body { animation: qt-doze 4.8s ease-in-out infinite; }
.mood-sleeping .qt-tr-dash { opacity: 0.4; }

/* Effects, flat and in the palette. */
.qt-fx { opacity: 0; pointer-events: none; transform-box: fill-box; transform-origin: center; }
.qt-fx-alert circle { fill: var(--warn); }
.qt-fx-alert path { stroke: var(--inverse-text); stroke-width: 2.6; stroke-linecap: round; }
.qt-fx-alert .dot { fill: var(--inverse-text); }
.mood-alert .qt-fx-alert { animation: qt-pop 520ms var(--ease-spring) both, qt-bob 1.6s ease-in-out 520ms infinite; }
.qt-fx-sparkle { fill: var(--accent); }
.qt-fx-sparkle:nth-of-type(even) { fill: var(--tr-brass); }
.mood-celebrating .qt-fx-sparkle { animation: qt-twinkle 1.2s var(--ease) both infinite; }
.qt-fx-zzz text { font: 700 11px/1 "Inter", system-ui, sans-serif; fill: var(--text-3); opacity: 0; }
.qt-fx-zzz text:nth-child(2) { font-size: 13px; }
.qt-fx-zzz text:nth-child(3) { font-size: 15px; }
.mood-sleeping .qt-fx-zzz { opacity: 1; }
.mood-sleeping .qt-fx-zzz text { animation: qt-zzz 3s ease-in-out infinite; }
.mood-sleeping .qt-fx-zzz text:nth-child(2) { animation-delay: 1s; }
.mood-sleeping .qt-fx-zzz text:nth-child(3) { animation-delay: 2s; }

@keyframes qt-breathe { 0%, 100% { transform: scale(1, 1); } 50% { transform: scale(1.025, 0.975); } }
@keyframes qt-glance { 0%, 38%, 100% { transform: translate(0, 0); } 45%, 70% { transform: translate(-2.4px, 0.6px); } 76%, 92% { transform: translate(1px, -0.6px); } }
@keyframes qt-dart { 0%, 100% { transform: translate(-3px, 0); } 50% { transform: translate(2.5px, 0.4px); } }
@keyframes qt-blink { 0%, 93%, 100% { transform: scaleY(0); } 96% { transform: scaleY(1); } }
@keyframes qt-trace { to { stroke-dashoffset: -12; } }
@keyframes qt-hop { 35% { transform: translateY(-12%) scale(0.96, 1.05); } 65% { transform: translateY(0) scale(1.05, 0.94); } 85% { transform: scale(0.99, 1.01); } }
@keyframes qt-shudder { 20%, 60% { transform: translateX(-3%) rotate(-3deg); } 40%, 80% { transform: translateX(3%) rotate(3deg); } }
@keyframes qt-pop { 0% { opacity: 0; transform: translateY(30%) scale(0.2); } 100% { opacity: 1; transform: none; } }
@keyframes qt-bob { 0%, 100% { opacity: 1; transform: translateY(0) rotate(-6deg); } 50% { opacity: 1; transform: translateY(-10%) rotate(6deg); } }
@keyframes qt-twinkle { 0% { opacity: 0; transform: scale(0.2) rotate(0deg); } 40% { opacity: 1; transform: scale(1.15) rotate(25deg); } 100% { opacity: 0; transform: scale(0.6) rotate(60deg); } }
@keyframes qt-cheer { 30% { transform: translateY(-14%) scale(1.04, 0.98); } 60% { transform: translateY(0) scale(1.04, 0.96); } }
@keyframes qt-zzz { 0% { opacity: 0; transform: translate(0, 0) scale(0.6); } 25% { opacity: 1; } 100% { opacity: 0; transform: translate(40%, -120%) scale(1.1); } }
@keyframes qt-doze { 0%, 100% { transform: translateY(0.5px) scale(1, 1); } 50% { transform: translateY(1.5px) scale(1.02, 0.97); } }

/* ─────────────── Dock ─────────────── */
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

/* ─────────────── Panel ─────────────── */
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

/* ─────────────── Detail ─────────────── */
@keyframes qt-grow { from { transform: scaleX(0); } }

.qt-where { display: flex; align-items: center; gap: 8px; min-width: 0; font-size: 12.5px; }
.qt-where .comp { color: var(--text-2); }

.qt-link { display: inline-flex; align-items: center; gap: 5px; max-width: 100%; color: var(--text); text-decoration: none; }
.qt-link span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; text-decoration: underline; text-decoration-color: var(--border-2); text-underline-offset: 3px; transition: text-decoration-color 120ms ease; }
.qt-link svg { flex: none; color: var(--text-3); }
.qt-link:hover span { text-decoration-color: currentColor; }

.qt-code { margin: 10px 0 0; padding: 6px 0; border-radius: 8px; background: var(--bg-2); box-shadow: inset 0 0 0 1px var(--border); overflow-x: auto; scrollbar-width: thin; font-size: 11.5px; }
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
.qt-findings code, .qt-advice code { font-family: var(--mono); font-size: 11.5px; padding: 1px 4px; border-radius: 4px; background: var(--active); color: var(--text); overflow-wrap: anywhere; }
.qt-advice p { margin: 0 0 8px; color: var(--text-2); font-size: 12.5px; line-height: 1.55; }
.qt-advice ul { margin: 0; padding: 0; list-style: none; display: flex; flex-direction: column; gap: 5px; font-size: 12.5px; line-height: 1.5; }
.qt-advice li { position: relative; padding-left: 14px; }
.qt-advice li::before { content: ""; position: absolute; left: 3px; top: 0.62em; width: 4px; height: 4px; border-radius: 50%; background: var(--text-3); }
.qt-advice code { font-family: var(--mono); font-size: 11.5px; padding: 1px 4px; border-radius: 4px; background: var(--active); }






/* ─────────────── Tooltips & references ─────────────── */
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

/* ─────────────── Inspector ─────────────── */
.qt-inspect-card { position: fixed; pointer-events: none; width: max-content; max-width: 320px; border-radius: 10px; padding: 10px 12px; animation: qt-card-in 120ms var(--ease) both; font-size: 12.5px; }
@keyframes qt-card-in { from { opacity: 0; transform: translateY(2px); } }
.qt-ic-top { display: flex; align-items: baseline; gap: 10px; }
.qt-ic-comp { font-weight: 550; }
.qt-ic-tag { color: var(--text-2); }
.qt-ic-size { margin-left: auto; color: var(--text-3); }
.qt-ic-file { color: var(--text-3); margin-top: 2px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.qt-ic-issues { margin-top: 8px; padding-top: 8px; border-top: 1px solid var(--border); display: flex; flex-direction: column; gap: 5px; }
.qt-ic-issue { display: flex; align-items: center; gap: 8px; }
.qt-ic-issue .t { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.qt-ic-issue .v { color: var(--text-2); }
.qt-ic-ok { color: var(--text-2); display: flex; align-items: center; gap: 6px; }
.qt-ic-hint { margin-top: 8px; color: var(--text-3); font-size: 11.5px; display: flex; gap: 12px; }
kbd { font: 500 10.5px/1 "Inter", system-ui, sans-serif; padding: 2px 5px; border-radius: 4px; box-shadow: inset 0 0 0 1px var(--border-2); color: var(--text-2); }
.qt-inspect-banner { position: fixed; top: 12px; left: 50%; translate: -50% 0; pointer-events: auto; display: flex; align-items: center; gap: 10px; height: 36px; padding: 0 4px 0 12px; border-radius: 10px; font-size: 12.5px; animation: qt-banner-in 180ms var(--ease) both; }
.qt-inspect-banner .live { width: 6px; height: 6px; border-radius: 50%; background: var(--good); --c: var(--good); animation: qt-ping 1.6s ease-out infinite; }
@keyframes qt-banner-in { from { opacity: 0; translate: -50% -8px; } }

/* ─────────────── DevTools layout ─────────────── */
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
.qt-divider { flex: none; width: 1px; background: var(--border); position: relative; cursor: ew-resize; touch-action: none; }
.qt-divider::after { content: ""; position: absolute; inset: 0 -4px; }
.qt-divider:hover, .qt-divider:active { background: var(--accent); }

/* Tree */
.qt-tree { flex: 1; overflow: auto; padding: 2px 0 6px; outline: none; scrollbar-width: thin; scrollbar-color: var(--border-2) transparent; }
.qt-none, .qt-nothing { padding: 20px 16px; color: var(--text-3); font-size: 12px; text-align: center; }
.qt-nothing { margin: auto; }

/* Tree: buckets with a tinted tile, severity pips, an indent guide and budget gauges. */
.qt-treehead { display: flex; align-items: center; gap: 8px; height: 38px; padding: 0 8px 0 14px; flex: none; border-bottom: 1px solid var(--border); font-size: 11px; color: var(--text-3); }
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

/* Status bar */
.qt-status { display: flex; align-items: center; gap: 4px; height: 34px; padding: 0 8px; flex: none; background: var(--bg); border-top: 1px solid var(--border); font-size: 12px; }
.qt-status .qt-vital { display: inline-flex; align-items: center; gap: 6px; height: 24px; padding: 0 8px; border-radius: 6px; font-size: 12px; cursor: help; }
.qt-status .qt-vital:hover { background: var(--hover); }
.qt-status .qt-vital .name { color: var(--text-3); font-size: 10.5px; font-weight: 500; }
.qt-status .count { color: var(--text-3); padding: 0 6px; }
.qt-status .qt-badge { height: 20px; padding: 0 7px; margin: 0; border-radius: 5px; font-size: 11px; }

/* Inspector */
.qt-inspector { flex: 1; min-height: 0; display: flex; flex-direction: column; }
.qt-ihead { display: flex; align-items: center; gap: 2px; height: 40px; padding: 0 6px 0 14px; flex: none; border-bottom: 1px solid var(--border); }
.stack .qt-ihead { padding-left: 4px; }
.qt-ihead .iname { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 12px; font-weight: 600; color: var(--text); }
.qt-ihead .iname.comp { color: var(--comp); }
.tb-copy { display: inline-flex; align-items: center; gap: 6px; height: 28px; margin-left: 6px; padding: 0 11px; border-radius: 8px; font-size: 12px; font-weight: 550; color: var(--accent-text); background: var(--accent); transition: filter 100ms ease, transform 100ms ease; }
.tb-copy:active { transform: scale(0.97); }
.tb-copy:hover { filter: brightness(1.08); }
.tb-copy svg { width: 13px; height: 13px; }
.qt-ititle { padding: 12px 12px 10px; }
.qt-ititle .kind { display: flex; align-items: center; gap: 6px; font-size: 11px; color: var(--text-3); }
.qt-ititle .kind svg { width: 13px; height: 13px; }
.qt-ititle h3 { margin: 5px 0 0; font-size: 13.5px; font-weight: 550; letter-spacing: -0.01em; line-height: 1.4; text-wrap: balance; }

.qt-section { padding: 14px 16px 16px; border-top: 1px solid var(--border); }
.qt-section h4 { margin: 0 0 10px; font-size: 12px; font-weight: 550; color: var(--text); }

.qt-kv { display: flex; flex-direction: column; font-size: 11.5px; line-height: 20px; }
.qt-kv > div { display: flex; gap: 0; min-width: 0; padding-left: 0; }
.qt-kv .k { color: var(--attr); flex: none; }
.qt-kv .colon { color: var(--text); margin-right: 6px; }
.qt-kv .v { color: var(--val); min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.qt-kv .v-poor { color: var(--poor); }
.qt-kv .v-needs-improvement { color: var(--warn); }
.qt-kv .rating { display: inline-flex; align-items: center; gap: 6px; }

.qt-nrow { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; column-gap: 10px; padding: 3px 0; }
.qt-nrow .n { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 11.5px; color: var(--text); line-height: 20px; }
.qt-nrow .n.comp { color: var(--comp); }
.qt-nrow .n.lib { color: var(--text-3); }
.qt-nrow .tag { margin-left: 6px; padding: 0 5px; border-radius: 4px; font: 500 10px var(--mono); color: var(--accent); background: color-mix(in srgb, var(--accent) 12%, transparent); vertical-align: 1px; }
.qt-nrow .nv { font-size: 11px; color: var(--text-2); }
.qt-nrow .nloc { grid-column: 1 / -1; display: flex; gap: 8px; min-width: 0; font-size: 10.5px; color: var(--text-3); overflow: hidden; white-space: nowrap; }
.qt-nrow .nloc .note { color: var(--text-3); }
.qt-nrow .nloc .qt-link { color: var(--text-3); font-size: 10.5px; }
.qt-nrow .nbar { grid-column: 1 / -1; height: 2px; margin: 3px 0 2px; background: var(--border); }
.qt-nrow .nbar span { display: block; height: 100%; background: var(--dimmest); transform-origin: left; animation: qt-grow 500ms var(--ease) both; }
.qt-nrow:first-of-type .nbar span { background: var(--text-3); }
.qt-nrow + .qt-nrow { border-top: 1px solid color-mix(in srgb, var(--border) 60%, transparent); }

/* Inside the inspector the prose sections use the denser type. */
.qt-inspector .qt-findings, .qt-inspector .qt-advice p, .qt-inspector .qt-advice ul { font-size: 12.5px; line-height: 1.6; }
.qt-inspector .qt-where { font-size: 12.5px; }
.qt-inspector .qt-where .comp { color: var(--comp); font-weight: 500; }
.qt-inspector .qt-code { border-radius: 8px; font-size: 11.5px; }
.qt-inspector .qt-line { line-height: 17px; }
.qt-inspector .qt-finding-items { border-radius: 8px; }
.qt-inspector .qt-docs { margin: 0 -6px; }
.qt-inspector .qt-doc { height: 34px; border-radius: 7px; font-size: 12.5px; }
.qt-story h4 { text-transform: none; }

/* Warm, product-like inspector: the answer first, raw data last. */
.qt-ihead .ikind { display: inline-flex; align-items: center; gap: 7px; font-size: 12.5px; font-weight: 550; color: var(--text); }
.qt-ihead .ikind svg { width: 15px; height: 15px; color: var(--k); }
.qt-hero { padding: 18px 16px 16px; }
.qt-hero h3 { margin: 0; font-size: 15.5px; font-weight: 600; line-height: 1.35; letter-spacing: -0.015em; text-wrap: balance; }
.qt-measure { display: flex; align-items: baseline; gap: 8px; margin-top: 14px; flex-wrap: wrap; }
.qt-measure .big { font-size: 26px; font-weight: 600; letter-spacing: -0.03em; line-height: 1; }
.qt-measure .big .unit { font-size: 14px; font-weight: 450; margin-left: 2px; }
.qt-measure .over { font-size: 12.5px; font-weight: 550; }
.qt-measure .over.poor { color: var(--poor); }
.qt-measure .over.needs-improvement { color: var(--warn); }
.qt-measure .budget { font-size: 12.5px; color: var(--text-3); }
.qt-meter { position: relative; height: 4px; margin-top: 12px; border-radius: 2px; background: var(--active); }
.qt-meter .fill { position: absolute; inset: 0 auto 0 0; border-radius: 2px; transform-origin: left; animation: qt-grow 700ms var(--ease) both; }
.qt-meter .fill.poor { background: var(--poor); }
.qt-meter .fill.needs-improvement { background: var(--warn); }
.qt-meter .tick { position: absolute; top: -3px; width: 2px; height: 10px; border-radius: 1px; background: var(--text-2); }
.qt-meta { display: flex; flex-wrap: wrap; gap: 4px 14px; margin-top: 12px; font-size: 12px; color: var(--text-3); }
.qt-meta .comp { color: var(--comp); font-weight: 500; }

.qt-raw { border-top: 1px solid var(--border); }
.qt-raw summary { display: flex; align-items: center; gap: 7px; height: 44px; padding: 0 16px; list-style: none; cursor: pointer; font-size: 12px; font-weight: 550; color: var(--text); }
.qt-raw summary::-webkit-details-marker { display: none; }
.qt-raw summary:hover { background: var(--hover); }
.qt-raw summary svg { width: 14px; height: 14px; color: var(--text-3); transition: transform 160ms var(--ease); }
.qt-raw[open] summary svg { transform: rotate(90deg); }
.qt-raw summary .meta { font-weight: 400; color: var(--text-3); }
.qt-raw .raw-block { padding: 4px 16px 14px 37px; }
.qt-raw h5 { margin: 0 0 6px; font-size: 11px; font-weight: 500; color: var(--text-3); }
.qt-story h4 { margin-bottom: 12px; }

/* Element view: one element measured live. */
.qt-element .qt-hero h3.comp { color: var(--comp); }
.qt-live { display: flex; align-items: center; gap: 8px; margin-top: 12px; padding: 7px 10px; border-radius: 8px; font-size: 12px; color: var(--text-2); background: color-mix(in srgb, var(--accent) 8%, transparent); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--accent) 22%, transparent); }
.qt-live i { width: 7px; height: 7px; flex: none; border-radius: 50%; background: var(--accent); animation: qt-live 1.6s ease-in-out infinite; }
.qt-live.gone { background: var(--active); box-shadow: none; }
.qt-live.gone i { background: var(--text-3); animation: none; }
@keyframes qt-live { 0%, 100% { box-shadow: 0 0 0 0 color-mix(in srgb, var(--accent) 50%, transparent); } 50% { box-shadow: 0 0 0 4px transparent; } }
.qt-stat { display: flex; align-items: baseline; gap: 10px; flex-wrap: wrap; margin-bottom: 8px; }
.qt-stat .big { font-size: 22px; font-weight: 600; letter-spacing: -0.02em; }
.qt-stat .label { font-size: 12px; color: var(--text-3); }
.v-good { color: var(--good); }
.qt-stat .v-poor { color: var(--poor); }
.qt-stat .v-needs-improvement { color: var(--warn); }
.qt-hint { margin: 0; font-size: 12.5px; line-height: 1.55; color: var(--text-3); }
.qt-hint + .qt-hint, .qt-nrow + .qt-hint { margin-top: 8px; }
.qt-elissue { display: grid; grid-template-columns: 16px minmax(0, 1fr) auto; align-items: center; gap: 8px; width: calc(100% + 12px); margin: 0 -6px; padding: 6px; border-radius: 7px; font-size: 12.5px; }
.qt-elissue:hover { background: var(--hover); }
.qt-elissue .kicon { display: grid; color: var(--k); }
.qt-elissue .kicon svg { width: 14px; height: 14px; }
.qt-elissue .t { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.qt-elissue .v { display: inline-flex; align-items: center; gap: 6px; font-size: 12px; color: var(--text-2); }

.qt-crumbs { display: flex; flex-wrap: wrap; align-items: center; gap: 2px 3px; margin-top: 10px; font-size: 11.5px; }
.qt-crumbs .sep { color: var(--text-3); }
.qt-crumbs .crumb { display: inline-flex; align-items: center; gap: 5px; height: 22px; padding: 0 6px; border-radius: 5px; color: var(--text-2); }
.qt-crumbs .crumb:hover:not(:disabled) { background: var(--hover); color: var(--text); }
.qt-crumbs .crumb.on { background: color-mix(in srgb, var(--accent) 12%, transparent); color: var(--text); cursor: default; }
.qt-crumbs .crumb .comp { color: var(--comp); font-weight: 500; }
.qt-crumbs .crumb .mono { font-size: 11px; }

/* ── Story: "What happened" ─────────────────────────────── */
.qt-story { --bad: var(--poor); --mid: color-mix(in srgb, var(--text-3) 55%, transparent); --quiet: var(--active); }
.qt-story.needs-improvement { --bad: var(--warn); }
.qt-story code { font-family: var(--mono); font-size: 11px; padding: 0 3px; border-radius: 3px; background: var(--active); color: var(--text); }
.qt-story strong { color: var(--text); font-weight: 550; }

.qt-track-wrap { margin: 2px 0 4px; }
.qt-track-wrap:has(.budget) { padding-top: 12px; }
.qt-track { position: relative; display: flex; gap: 2px; height: 22px; }
.qt-track .seg { position: relative; min-width: 3px; border-radius: 4px; overflow: hidden; transform-origin: left; animation: qt-grow 520ms var(--ease) both; }
.qt-track .seg.bad { background: var(--bad); }
.qt-track .seg.mid { background: var(--mid); }
.qt-track .seg.quiet { background: var(--quiet); box-shadow: inset 0 0 0 1px var(--border); }
.seg-label { position: absolute; inset: 0 6px; display: flex; align-items: center; font-size: 10.5px; font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; color: var(--text-2); }
.seg.bad > .seg-label, .part.bad > .seg-label { color: #fff; }
/* Amber needs dark text to stay readable. */
.qt-story.needs-improvement .seg.bad > .seg-label, .qt-story.needs-improvement .part.bad > .seg-label { color: #1d2025; }
.qt-track .budget { position: absolute; top: -4px; bottom: -4px; width: 0; border-left: 1px dashed var(--text-2); }
.qt-track .budget span { position: absolute; top: -13px; left: 3px; font-size: 9.5px; color: var(--text-3); white-space: nowrap; }
.qt-track-ends { display: flex; justify-content: space-between; gap: 8px; margin-top: 5px; font-size: 10.5px; color: var(--text-3); }
.qt-track-ends .legend-wasted { color: var(--bad); }

.qt-steps { list-style: none; margin: 12px 0 0; padding: 0; display: flex; flex-direction: column; }
.qt-steps li { position: relative; display: flex; gap: 10px; justify-content: space-between; padding: 0 0 9px 16px; font-size: 12px; line-height: 1.5; color: var(--text-2); }
.qt-steps li:last-child { padding-bottom: 0; }
.qt-steps li::before { content: ""; position: absolute; left: 1px; top: 0.5em; width: 6px; height: 6px; border-radius: 50%; background: var(--bg); box-shadow: inset 0 0 0 1.5px var(--text-3); }
.qt-steps li:not(:last-child)::after { content: ""; position: absolute; left: 3.5px; top: calc(0.5em + 8px); bottom: 1px; width: 1px; background: var(--border-2); }
.qt-steps li.bad::before { background: var(--bad); box-shadow: none; }
.qt-steps li.mid::before { box-shadow: inset 0 0 0 1.5px var(--text-2); }
.qt-steps li.bad .text { color: var(--text); }
.qt-steps .at { flex: none; font-size: 11px; color: var(--text-3); }
.qt-steps li.bad .at { color: var(--bad); }

/* Long task: frames on a 60fps grid */
.qt-frames { display: flex; gap: 2px; height: 26px; align-items: stretch; }
.qt-frames .frame { flex: 0 1 auto; min-width: 0; border-radius: 3px; background: var(--quiet); box-shadow: inset 0 0 0 1px var(--border); }
.qt-frames .frame.long { display: flex; gap: 1px; padding: 0; overflow: hidden; background: none; box-shadow: none; transform-origin: left; animation: qt-grow 600ms var(--ease) both; }
.qt-frames .part { position: relative; min-width: 2px; border-radius: 3px; }
.qt-frames .part.bad { background: var(--bad); }
.qt-frames .part.mid { background: var(--mid); }
.qt-frames .part.quiet { background: var(--quiet); }
/* 16.7ms ticks over the long frame: each gap is a frame that never drew */
.qt-frames .frame.long { position: relative; }
.qt-frames .frame.long::after { content: ""; position: absolute; inset: 0; pointer-events: none; background: repeating-linear-gradient(90deg, transparent 0 calc(var(--tick, 16px) - 1px), rgb(255 255 255 / 0.28) calc(var(--tick, 16px) - 1px) var(--tick, 16px)); mix-blend-mode: overlay; }

/* Render: trigger → components */
.qt-cascade { display: flex; align-items: center; gap: 8px; }
.qt-cascade .chip { flex: none; padding: 3px 7px; border-radius: 6px; font: 500 11px var(--mono); color: var(--text); background: var(--bg-2); box-shadow: inset 0 0 0 1px var(--border-2); white-space: nowrap; max-width: 40%; overflow: hidden; text-overflow: ellipsis; }
.qt-cascade .arrow, .qt-shift .arrow { flex: none; width: 18px; height: 1px; background: var(--text-3); position: relative; }
.qt-cascade .arrow::after, .qt-shift .arrow::after { content: ""; position: absolute; right: 0; top: -3px; border: 3.5px solid transparent; border-left: 5px solid var(--text-3); border-right: 0; }
.qt-dots { flex: 1; display: grid; grid-template-columns: repeat(auto-fill, 7px); gap: 3px; }
.qt-dots i { width: 7px; height: 7px; border-radius: 2px; background: var(--mid); animation: qt-dot-in 300ms var(--ease) both; }
.qt-dots i.wasted { background: var(--bad); }
.qt-dots i.mount { background: var(--text-3); opacity: 0.55; }
@keyframes qt-dot-in { from { opacity: 0; transform: scale(0.3); } }
.qt-story .qt-track-wrap { margin-top: 12px; }

/* Forced reflow: write / read sawtooth */
.qt-saw { display: flex; flex-direction: column; gap: 6px; }
.qt-saw .row { display: flex; align-items: center; gap: 8px; }
.qt-saw .row-label { flex: none; width: 50px; font-size: 10.5px; color: var(--text-3); }
.qt-saw .cells { display: flex; align-items: center; gap: 2px; min-width: 0; }
.qt-saw .cells > span:not(.more):not(.dots) { display: grid; place-items: center; width: 16px; height: 18px; border-radius: 3px; font: 600 9px var(--mono); animation: qt-dot-in 260ms var(--ease) both; }
.qt-saw .w { background: var(--quiet); color: var(--text-2); box-shadow: inset 0 0 0 1px var(--border-2); }
.qt-saw .l { background: var(--bad); color: #fff; margin-right: 4px; }
.qt-saw .r { background: var(--mid); color: var(--text); }
.qt-saw .dots { padding: 0 2px; color: var(--text-3); font-size: 11px; }
.qt-saw .more { margin-left: 6px; font-size: 11px; color: var(--text-2); white-space: nowrap; }
.qt-saw-legend { display: flex; gap: 14px; margin-top: 8px; font-size: 10.5px; color: var(--text-3); }
.qt-saw-legend i { display: inline-block; width: 8px; height: 8px; border-radius: 2px; margin-right: 5px; vertical-align: -1px; }
.qt-saw-legend i.w { background: var(--quiet); box-shadow: inset 0 0 0 1px var(--border-2); }
.qt-saw-legend i.l { background: var(--bad); }

/* Layout shift: before / after */
.qt-shift { display: flex; align-items: center; gap: 10px; }
.qt-shift figure { flex: 1; margin: 0; min-width: 0; }
.qt-shift .screen { height: 92px; padding: 6px; border-radius: 6px; background: var(--bg-2); box-shadow: inset 0 0 0 1px var(--border-2); display: flex; flex-direction: column; gap: 4px; overflow: hidden; }
.qt-shift .bar { height: 6px; width: 45%; border-radius: 2px; background: var(--active); }
.qt-shift .block { display: flex; align-items: center; padding: 0 6px; height: 26px; flex: none; border-radius: 3px; background: var(--active); font: 500 10px var(--mono); color: var(--text-2); white-space: nowrap; overflow: hidden; }
.qt-shift .block.moved { background: var(--mid); color: var(--text); }
.qt-shift .block.inserted { background: var(--bad); color: #fff; animation: qt-insert 520ms var(--ease) 200ms both; }
.qt-shift .block.shifted { box-shadow: 0 -6px 0 -4px color-mix(in srgb, var(--bad) 40%, transparent); }
@keyframes qt-insert { from { height: 0 !important; opacity: 0; } }
.qt-shift figcaption { margin-top: 5px; font-size: 10.5px; color: var(--text-3); }

/* Oversized image: pixels downloaded vs shown */
.qt-pixels { display: flex; gap: 12px; align-items: flex-end; }
.qt-pixels svg { flex: none; width: 46%; max-height: 110px; overflow: visible; }
.qt-pixels .natural { fill: var(--quiet); stroke: var(--border-2); stroke-width: 0.6; }
.qt-pixels rect.shown { fill: var(--bad); }
.qt-pixels-legend { display: flex; flex-direction: column; gap: 6px; font-size: 11px; color: var(--text-2); }
.qt-pixels-legend b { font-weight: 550; color: var(--text); }
.qt-pixels-legend i { display: inline-block; width: 8px; height: 8px; border-radius: 2px; margin-right: 6px; vertical-align: -1px; }
.qt-pixels-legend i.natural { background: var(--quiet); box-shadow: inset 0 0 0 1px var(--border-2); }
.qt-pixels-legend i.shown { background: var(--bad); }

/* Render-blocking: blank until the file arrives */
.qt-blank { display: flex; gap: 2px; height: 22px; }
.qt-blank .blank { position: relative; border-radius: 4px; background: repeating-linear-gradient(-45deg, color-mix(in srgb, var(--bad) 22%, transparent) 0 4px, color-mix(in srgb, var(--bad) 10%, transparent) 4px 8px); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--bad) 45%, transparent); transform-origin: left; animation: qt-grow 600ms var(--ease) both; }
.qt-blank .blank .seg-label { color: var(--bad); }
.qt-blank .painted { position: relative; flex: 1; border-radius: 4px; background: var(--quiet); box-shadow: inset 0 0 0 1px var(--border); }

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation-duration: 1ms !important; animation-iteration-count: 1 !important; transition-duration: 1ms !important; }
}
`
