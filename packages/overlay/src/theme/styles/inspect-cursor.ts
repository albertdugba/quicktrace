/** Inspect mode. */
export const inspectCursor = /* css */ `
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
`
