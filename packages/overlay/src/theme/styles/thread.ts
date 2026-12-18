/** The main-thread flame chart: recent long frames, the work inside them and the layout they forced. */
export const thread = /* css */ `
.qt-thread {
  --script: #e0a526; --render: #8e7cf0; --forced: #e45ca0;
  --row-task: 18px; --row-work: 14px; --row-forced: 10px; --row-gap: 3px;
  container-type: inline-size; flex: none; padding: 12px 12px 9px; background: var(--bg-2); border-bottom: 1px solid var(--border);
}
.th-body { display: grid; grid-template-columns: 58px minmax(0, 1fr); align-items: start; }

/* Row names on the left, each beside its lane. */
.th-gutter { display: flex; flex-direction: column; gap: var(--row-gap); font-size: 10px; color: var(--text-3); white-space: nowrap; }
.th-gutter span { display: flex; align-items: center; gap: 5px; height: var(--row-work); }
.th-gutter span:first-child { height: var(--row-task); font-weight: 500; color: var(--text-2); }
.th-gutter span:last-child { height: var(--row-forced); }
.th-gutter i { width: 6px; height: 6px; border-radius: 2px; }
.th-gutter i.script { background: var(--script); }
.th-gutter i.forced { background: var(--forced); }

.th-track { position: relative; display: flex; align-items: flex-start; height: calc(var(--row-task) + var(--row-work) + var(--row-forced) + 2 * var(--row-gap)); }
/* Hairlines under each row, so empty rows still read as rows. */
.th-lane { position: absolute; left: 0; right: 0; border-bottom: 1px solid var(--border); pointer-events: none; }
.th-lane.task { top: 0; height: var(--row-task); }
.th-lane.work { top: calc(var(--row-task) + var(--row-gap)); height: var(--row-work); }
.th-lane.forced { top: calc(var(--row-task) + var(--row-work) + 2 * var(--row-gap)); height: var(--row-forced); }
.th-frames { position: relative; height: 100%; min-width: 0; }

/* One frame: a task bar, then its scripts and rendering, then the layout those scripts forced. */
.th-frame { --tone: var(--text-3); position: absolute; top: 0; bottom: 0; box-sizing: border-box; padding: 0 1px; display: flex; flex-direction: column; gap: var(--row-gap); border: 0; background: none; font: inherit; color: inherit; text-align: left; animation: th-in 260ms cubic-bezier(0.2, 0.8, 0.2, 1) both; transform-origin: top; }
.th-frame.slow { --tone: var(--poor); cursor: pointer; }
.th-frame.selected { --tone: var(--poor); cursor: pointer; }
.th-frame.quiet { opacity: 0.6; }
.th-frame:focus-visible { outline: none; }

.th-task, .th-row i { container-type: inline-size; overflow: hidden; }
.th-task, .th-row b { display: flex; align-items: center; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.th-task {
  --flat: color-mix(in srgb, var(--text) 13%, var(--bg-2));
  height: var(--row-task); box-sizing: border-box; border-radius: 2px;
  background: repeating-linear-gradient(-45deg, color-mix(in srgb, var(--tone) 55%, transparent) 0 1px, transparent 0 4px) right / var(--over, 0%) 100% no-repeat, var(--flat);
}
.th-task b { display: block; min-width: 0; max-width: calc(100% - 4px); box-sizing: border-box; margin-left: 2px; border-radius: 2px; background: var(--flat); line-height: 14px; padding: 0 4px; font-size: 10px; font-weight: 600; font-variant-numeric: tabular-nums; color: var(--text); }
.th-frame.quiet .th-task b { font-weight: 500; color: var(--text-2); }
.th-frame.slow:hover .th-task, .th-frame.selected:hover .th-task { --flat: color-mix(in srgb, var(--text) 20%, var(--bg-2)); }
/* The selected issue's frames get a solid accent underline. */
.th-frame.selected .th-task { box-shadow: inset 0 -2px 0 var(--accent); }
.th-frame:focus-visible .th-task { box-shadow: 0 0 0 2px var(--accent); }

.th-row { position: relative; display: block; height: var(--row-work); }
.th-row.forced { height: var(--row-forced); }
.th-row i { position: absolute; top: 0; bottom: 0; min-width: 2px; box-sizing: border-box; border-radius: 1px; border-right: 1px solid var(--bg-2); font-style: normal; }
.th-row b { height: 100%; padding: 0 5px; font-size: 9.5px; font-weight: 500; color: var(--text); }
.th-row i.script { background: color-mix(in srgb, var(--script) 55%, var(--bg-2)); }
.th-row i.render { background: color-mix(in srgb, var(--render) 45%, var(--bg-2)); }
/* Forced layout is interleaved through its script, so it's drawn as stripes whose density is its share of the script. */
.th-row.forced i { border-radius: 2px; background: repeating-linear-gradient(90deg, var(--forced) 0 calc(4px * var(--share, 1)), color-mix(in srgb, var(--forced) 18%, var(--bg-2)) 0 4px); }
.th-row.forced b { display: none; }
@container (max-width: 42px) { .th-frame b { display: none; } }

/* Where a long idle gap was squeezed out: a faint tick at the row's foot. */
.after-break::before { content: ""; position: absolute; left: -3px; bottom: 0; height: 4px; border-left: 1px solid var(--border-2); }

.th-head { position: absolute; z-index: 1; top: -5px; bottom: -3px; width: 1px; margin-left: -0.5px; background: var(--accent); opacity: 0; pointer-events: none; transition: left 380ms cubic-bezier(0.2, 0.8, 0.2, 1), opacity 160ms ease; }
.th-head::before { content: ""; position: absolute; top: -1px; left: -3.5px; border: 4px solid transparent; border-top: 5px solid var(--accent); border-bottom: 0; }
.th-head.on { opacity: 1; }

.th-idle { flex: 1; min-width: 0; height: var(--row-task); margin-left: 8px; background: linear-gradient(90deg, var(--border-2) 50%, transparent 0) left center / 4px 1px repeat-x; }

.th-foot { display: flex; justify-content: space-between; align-items: center; gap: 12px; margin-top: 9px; padding-left: 58px; font-size: 11px; color: var(--text-3); }
.th-label { font-size: 10px; letter-spacing: 0.04em; text-transform: uppercase; color: var(--text-3); }

@container (max-width: 380px) {
  .th-body { grid-template-columns: minmax(0, 1fr); }
  .th-gutter { display: none; }
  .th-foot { padding-left: 0; }
  .th-label { display: none; }
}

@keyframes th-in { from { opacity: 0; transform: scaleY(0.6); } }
`
