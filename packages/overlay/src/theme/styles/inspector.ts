/** Status bar and the issue inspector. */
export const inspector = /* css */ `
/* Status bar */
.qt-status { display: flex; align-items: center; gap: 4px; height: 34px; padding: 0 8px; flex: none; background: var(--bg); border-top: 1px solid var(--border); font-size: 12px; }
.qt-status .qt-vital { display: inline-flex; align-items: center; gap: 6px; height: 24px; padding: 0 8px; border-radius: 6px; font-size: 12px; cursor: help; }
.qt-status .qt-vital:hover { background: var(--hover); }
.qt-status .qt-vital .name { color: var(--text-3); font-size: 10.5px; font-weight: 500; }
.qt-status .count { color: var(--text-3); padding: 0 6px; }
.qt-status .qt-badge { height: 20px; padding: 0 7px; margin: 0; border-radius: 5px; font-size: 11px; }

/* Inspector */
.qt-inspector { flex: 1; min-height: 0; display: flex; flex-direction: column; }
.qt-ihead { display: flex; align-items: center; gap: 2px; height: var(--bar); padding: 0 6px 0 14px; flex: none; border-bottom: 1px solid var(--border); }
.stack .qt-ihead { padding-left: 4px; }
.qt-ihead .iname { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 12px; font-weight: 600; color: var(--text); }
.qt-ihead .iname.comp { color: var(--comp); }
.tb-copy { flex: none; white-space: nowrap; display: inline-flex; align-items: center; gap: 6px; height: 28px; margin-left: 6px; padding: 0 11px; border-radius: 8px; font-size: 12px; font-weight: 550; color: var(--accent-text); background: var(--accent); transition: filter 100ms ease, transform 100ms ease; }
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
.qt-ihead .ikind { min-width: 0; overflow: hidden; white-space: nowrap; display: inline-flex; align-items: center; gap: 7px; font-size: 12.5px; font-weight: 550; color: var(--text); }
.qt-ihead .ikind svg { flex: none; width: 15px; height: 15px; color: var(--k); }

/* Narrow inspector: the header keeps one line, so Copy prompt drops its label and keeps its icon. */
.qt-pane.inspector { container-type: inline-size; }
@container (max-width: 400px) {
  .tb-copy { padding: 0 8px; }
  .tb-copy .label { display: none; }
  .qt-hero { padding-inline: 14px; }
}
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
`
