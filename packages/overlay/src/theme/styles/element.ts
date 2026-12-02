/** Element view: one element measured live. */
export const element = /* css */ `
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
`
