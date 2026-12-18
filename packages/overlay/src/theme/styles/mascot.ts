/** The Tracer: a flat SVG sheriff's head; the star on its hat and its trace are the status light. */
export const mascot = /* css */ `
.qt-mascot-art { position: relative; display: block; flex: none; }
.qt-mascot-art svg { display: block; overflow: visible; }
.qt-tracer { --tr-status: var(--accent); }
.qt-tracer.light-warn { --tr-status: var(--warn); }
.qt-tracer.light-poor { --tr-status: var(--poor); }
.qt-tracer.mood-sleeping { --tr-status: var(--text-3); }

.qt-tr-shell { fill: var(--tr-ink); stroke: var(--tr-rim); stroke-width: 1.2; }
.qt-tr-stache { fill: var(--tr-bone); opacity: 0.9; }
.qt-tr-crown, .qt-tr-brim { fill: var(--tr-brass); stroke: var(--tr-ink-solid); stroke-width: 1.4; stroke-linejoin: round; }
.qt-tr-band { fill: var(--tr-ink); }
.qt-tr-badge { fill: var(--tr-status); stroke: var(--tr-ink-solid); stroke-width: 1.2; stroke-linejoin: round; transition: fill 300ms ease; }
.qt-tr-sclera { fill: var(--tr-bone); }
.qt-tr-pupil { fill: var(--tr-ink-solid); }
.qt-tr-glint { fill: #fff; }
.qt-tr-lid { fill: var(--tr-ink); transform: scaleY(0); transform-box: fill-box; transform-origin: 50% 0%; }
.qt-tr-closed, .qt-tr-happy { fill: none; stroke: var(--tr-bone); stroke-width: 2.4; stroke-linecap: round; stroke-linejoin: round; opacity: 0; }
.qt-tr-happy { stroke-width: 2.8; }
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
/* Inspecting: the eyes narrow on a suspect and the hat tips down. */
.qt-tr-eye { transform-box: fill-box; transform-origin: center; transition: transform 300ms var(--ease-spring); }
.mood-inspecting .qt-tr-eye { transform: scaleY(0.6); }
.qt-tr-hat { transform-box: fill-box; transform-origin: 50% 100%; transition: transform 300ms var(--ease-spring); }
.mood-inspecting .qt-tr-hat { transform: translateY(4%) rotate(-4deg); }
/* Celebrating: the hat lifts in a tip. */
.mood-celebrating .qt-tr-hat { animation: qt-tip 900ms var(--ease-spring) 2; }
.mood-inspecting .qt-tr-look { animation: none; }
/* Celebrating: a happy eye and a bounce. Sleeping: eye closed, slow breathing. */
.mood-celebrating .qt-tr-eye, .mood-sleeping .qt-tr-eye { opacity: 0; }
.mood-celebrating .qt-tr-happy { opacity: 1; }
.mood-celebrating .qt-body { animation: qt-cheer 900ms var(--ease-spring) 2; }
.mood-sleeping .qt-tr-closed { opacity: 1; }
.mood-sleeping .qt-body { animation: qt-doze 4.8s ease-in-out infinite; }
.mood-sleeping .qt-tr-dash { opacity: 0.4; }
.mood-sleeping .qt-tr-hat { transform: translateY(9%) rotate(-5deg); }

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
@keyframes qt-tip { 35% { transform: translateY(-18%) rotate(-8deg); } 70% { transform: none; } }
@keyframes qt-doze { 0%, 100% { transform: translateY(0.5px) scale(1, 1); } 50% { transform: translateY(1.5px) scale(1.02, 0.97); } }
`
