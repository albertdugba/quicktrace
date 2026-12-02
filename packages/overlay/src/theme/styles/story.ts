/** "What happened": the illustrated story per issue kind. */
export const story = /* css */ `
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
`
