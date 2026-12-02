# Builds the bat concept page with every SVG inlined (no script needed to view it).
import sys

def eyes(open_=True):
    if not open_:
        return ('<path d="M37 49 q5 4 10 0" stroke="var(--bone)" stroke-width="2.2" fill="none" stroke-linecap="round"/>'
                '<path d="M53 49 q5 4 10 0" stroke="var(--bone)" stroke-width="2.2" fill="none" stroke-linecap="round"/>')
    eye = lambda cx: (f'<ellipse cx="{cx}" cy="48" rx="6.2" ry="6.8" fill="var(--bone)"/>'
                      f'<circle class="pupil" cx="{cx + 1}" cy="49" r="3.3" fill="var(--ink)"/>'
                      f'<circle cx="{cx + 2.4}" cy="46.6" r="1.25" fill="#fff"/>')
    return f'<g class="eyes">{eye(42)}{eye(58)}<rect class="lid" x="34" y="40" width="32" height="16" rx="8" fill="var(--ink)"/></g>'

def rings(cx=50, cy=50):
    return ''.join(
        f'<circle class="ring r{i}" cx="{cx}" cy="{cy}" r="30" fill="none" stroke="var(--glow)" stroke-width="2.4"/>' for i in range(3))

def bat(size, mood='clear', with_rings=True, extra_cls=''):
    """Front-facing bat, wings spread. Status = sonar rings + inner ears."""
    return f'''<svg class="bat {extra_cls}" width="{size}" height="{size}" viewBox="0 0 100 100" aria-hidden="true">
  {rings() if with_rings else ''}
  <g class="body">
    <g class="wing wl"><path d="M33 52 C24 42 12 40 3 47 C9 49 10 55 8 60 C14 57 19 60 19 66 C24 61 29 62 33 65 Z" fill="var(--ink)" stroke="var(--rim)" stroke-width="1.2"/>
      <path d="M8 60 C14 56 22 55 30 58 M19 66 C22 61 27 59 33 60" stroke="var(--vein)" stroke-width="1" fill="none"/></g>
    <g class="wing wr"><path d="M67 52 C76 42 88 40 97 47 C91 49 90 55 92 60 C86 57 81 60 81 66 C76 61 71 62 67 65 Z" fill="var(--ink)" stroke="var(--rim)" stroke-width="1.2"/>
      <path d="M92 60 C86 56 78 55 70 58 M81 66 C78 61 73 59 67 60" stroke="var(--vein)" stroke-width="1" fill="none"/></g>
    <g class="ear el"><path d="M33 40 L29 13 Q42 19 46 33 Z" fill="var(--ink)" stroke="var(--rim)" stroke-width="1.2" stroke-linejoin="round"/><path d="M35 35 L33 20 Q40 25 42 33 Z" fill="var(--glow)" opacity=".55"/></g>
    <g class="ear er"><path d="M67 40 L71 13 Q58 19 54 33 Z" fill="var(--ink)" stroke="var(--rim)" stroke-width="1.2" stroke-linejoin="round"/><path d="M65 35 L67 20 Q60 25 58 33 Z" fill="var(--glow)" opacity=".55"/></g>
    <ellipse cx="50" cy="54" rx="20" ry="19" fill="var(--ink)" stroke="var(--rim)" stroke-width="1.2"/>
    <ellipse cx="50" cy="63" rx="9" ry="7" fill="var(--belly)"/>
    {eyes(mood != 'sleep')}
    <path d="M47.5 56.5 L50 59 L52.5 56.5" stroke="var(--bone)" stroke-width="1.6" fill="none" stroke-linecap="round" stroke-linejoin="round" opacity=".7"/>
    <path d="M45.5 60 l1.2 3 l1.2 -3 Z M52.1 60 l1.2 3 l1.2 -3 Z" fill="var(--bone)"/>
    <path d="M44 72 l-2 4 M56 72 l2 4" stroke="var(--ink)" stroke-width="2" stroke-linecap="round"/>
  </g>
</svg>'''

def hanging(size):
    """Asleep: hanging upside down from a bar, wrapped in its wings."""
    return f'''<svg class="bat hang" width="{size}" height="{size}" viewBox="0 0 100 100" aria-hidden="true">
  <path d="M22 10 H78" stroke="var(--bar)" stroke-width="3" stroke-linecap="round"/>
  <path d="M45 10 v6 M55 10 v6" stroke="var(--ink)" stroke-width="2.2" stroke-linecap="round"/>
  <g class="sway">
    <path d="M50 16 C66 16 72 32 70 50 C68 66 60 76 50 78 C40 76 32 66 30 50 C28 32 34 16 50 16 Z" fill="var(--ink)" stroke="var(--rim)" stroke-width="1.2"/>
    <path d="M50 18 C58 30 60 50 50 74 M50 18 C42 30 40 50 50 74" stroke="var(--vein)" stroke-width="1.1" fill="none"/>
    <path d="M38 74 L35 92 Q44 87 47 79 Z M62 74 L65 92 Q56 87 53 79 Z" fill="var(--ink)" stroke="var(--rim)" stroke-width="1.2" stroke-linejoin="round"/>
    <path d="M42 66 q4 -3 8 0 M50 66 q4 -3 8 0" stroke="var(--bone)" stroke-width="2" fill="none" stroke-linecap="round" transform="translate(-4 0)"/>
  </g>
  <text class="z" x="74" y="40">z</text><text class="z z2" x="80" y="30">z</text>
</svg>'''

def claws():
    return '''<svg class="claws" width="96" height="14" viewBox="0 0 96 14" aria-hidden="true">
  <path d="M30 2 q-3 4 -1 9 M35 2 q-2 4 0 9 M61 2 q2 4 0 9 M66 2 q3 4 1 9" stroke="var(--ink)" stroke-width="3" fill="none" stroke-linecap="round"/>
</svg>'''

MOODS = [('clear', 'Clear'), ('warn', 'Needs work'), ('poor', 'Poor'), ('sleep', 'Asleep')]

def mood_cell(cls, name):
    art = hanging(60) if cls == 'sleep' else bat(60, cls)
    return f'<div class="mood {cls}">{art}<span>{name}</span></div>'

def peek(theme, cls):
    return f'''<div class="stage {theme} {cls}">
  <div class="critter">{bat(104, cls, with_rings=False)}</div>
  <div class="panel"></div>
  <div class="claw-wrap">{claws()}</div>
</div>'''

def ping(theme, cls):
    return f'''<div class="pingstage {theme} {cls}">
  <div class="mock"><span></span><span></span><span class="target">Save</span><span></span></div>
  <div class="pinger">{bat(60, cls, with_rings=False)}</div>
  <svg class="sonar" viewBox="0 0 200 120" aria-hidden="true">
    <path class="arc a0" d="M58 50 q14 10 0 20" />
    <path class="arc a1" d="M66 44 q22 16 0 32" />
    <path class="arc a2" d="M74 38 q30 22 0 44" />
  </svg>
</div>'''

CSS = r'''
:root { --ink:#1d1c1a; --bone:#ece7de; --paper:#fff; --paper-2:#f8f7f4; --line:#e3dfd7; --text:#1b1a18; --muted:#8a857c;
  --teal:#3cc5b8; --amber:#f0a93b; --red:#ff6b6b; --rim:transparent; --vein:rgba(255,248,235,.14); --belly:#34322e; --bar:#cfc9bf;
  font:14px/1.5 Inter, ui-sans-serif, system-ui, -apple-system, sans-serif; color:var(--text); background:var(--paper-2); }
body { margin:0; padding:40px 48px 64px; }
h1 { margin:0 0 4px; font-size:22px; font-weight:600; letter-spacing:-.02em; }
.lead { margin:0 0 24px; color:var(--muted); max-width:760px; }
.grid { display:grid; grid-template-columns: 1.1fr 1fr; gap:20px; align-items:start; }
.card { background:var(--paper); border:1px solid var(--line); border-radius:16px; padding:20px; }
.label { margin:0 0 10px; font-size:11.5px; font-weight:500; color:var(--muted); }
.label + * { margin-bottom:18px; }
.hero { display:grid; grid-template-columns:1fr 1fr; gap:12px; }
.hero > div { display:grid; place-items:center; height:240px; border-radius:12px; }
.hero .l { background:var(--paper-2); }
.hero .d { background:#121110; }
.moods { display:grid; grid-template-columns:repeat(4,1fr); gap:8px; }
.mood { display:grid; justify-items:center; gap:4px; padding:12px 0 8px; border-radius:10px; background:var(--paper-2); font-size:11px; color:var(--muted); }
.peeks, .pings { display:grid; grid-template-columns:1fr 1fr; gap:8px; }
.stage, .pingstage { position:relative; height:160px; border-radius:12px; overflow:hidden; }
.light { background:#f1efe9; --panel:#fff; --panel-line:#dedad2; --panel-bar:#ece9e3; }
.dark, .d { background:#121110; --panel:#1d1c1a; --panel-line:#34322e; --panel-bar:#2a2825; --ink:#3a3834; --rim:rgba(255,248,235,.26); --vein:rgba(255,248,235,.16); --belly:#4a4741; --bar:#4a4640; }
.stage .critter { position:absolute; left:40px; top:30px; z-index:0; }
.stage .panel { position:absolute; left:14px; right:14px; top:96px; bottom:-10px; z-index:1; border-radius:10px; background:var(--panel); border:1px solid var(--panel-line); }
.stage .panel::before { content:""; position:absolute; left:12px; top:14px; width:46%; height:7px; border-radius:4px; background:var(--panel-bar); }
.stage .panel::after { content:""; position:absolute; left:12px; top:30px; width:70%; height:7px; border-radius:4px; background:var(--panel-bar); }
.stage .claw-wrap { position:absolute; left:44px; top:90px; z-index:2; }
.pingstage .mock { position:absolute; right:14px; top:24px; width:124px; display:grid; gap:7px; padding:12px; border-radius:10px; background:var(--panel); border:1px solid var(--panel-line); }
.pingstage .mock span { height:9px; border-radius:4px; background:var(--panel-bar); }
.pingstage .mock .target { height:auto; padding:5px 0; text-align:center; font-size:11px; font-weight:600; color:var(--text); background:transparent; border-radius:6px; box-shadow:0 0 0 2px var(--glow); }
.dark .pingstage .mock .target, .pingstage.dark .mock .target { color:#ece7de; }
.pingstage .pinger { position:absolute; left:4px; top:48px; }
.pingstage .sonar { position:absolute; left:0; top:20px; width:200px; height:120px; overflow:visible; }
.sonar .arc { fill:none; stroke:var(--glow); stroke-width:2.6; stroke-linecap:round; }
.sizes { display:flex; align-items:center; gap:14px; }
.chip { display:grid; place-items:center; border-radius:10px; }
.chip.l { background:#fff; border:1px solid var(--line); }
.chip.d { background:#1d1c1a; }
.s64 { width:78px; height:78px; } .s32 { width:44px; height:44px; }
.note { font-size:13px; line-height:1.6; color:var(--text); }
.note p { margin:0 0 10px; }
.note b { font-weight:600; }
svg { display:block; overflow:visible; }
.hang .z { font:600 13px Inter, system-ui, sans-serif; fill:var(--muted); }
.clear { --glow:var(--teal); } .warn { --glow:var(--amber); } .poor { --glow:var(--red); } .sleep { --glow:#8a857c; }
.bat .ring { opacity:0; transform-box:fill-box; transform-origin:center; }
.bat .lid { transform:scaleY(0); transform-box:fill-box; transform-origin:50% 0%; }
@media (prefers-reduced-motion: no-preference) {
  .bat .ring { animation: ping 2.4s ease-out infinite; }
  .bat .ring.r1 { animation-delay:.8s; } .bat .ring.r2 { animation-delay:1.6s; }
  .poor .bat .ring { animation-duration:1.1s; } .poor .bat .ring.r1 { animation-delay:.37s; } .poor .bat .ring.r2 { animation-delay:.73s; }
  .bat .wl { animation: flapL 2.8s ease-in-out infinite; transform-box:fill-box; transform-origin:100% 40%; }
  .bat .wr { animation: flapR 2.8s ease-in-out infinite; transform-box:fill-box; transform-origin:0% 40%; }
  .poor .bat .wl, .poor .bat .wr { animation-duration:.9s; }
  .bat .el { animation: twitchL 6s ease-in-out infinite; transform-box:fill-box; transform-origin:70% 100%; }
  .bat .er { animation: twitchR 6s ease-in-out 1.5s infinite; transform-box:fill-box; transform-origin:30% 100%; }
  .bat .body { animation: bob 3.2s ease-in-out infinite; }
  .bat .lid { animation: blink 5.2s ease-in-out infinite; }
  .hang .sway { animation: sway 4s ease-in-out infinite; transform-box:view-box; transform-origin:50% 10%; }
  .hang .z { animation: zz 3s ease-in-out infinite; } .hang .z2 { animation-delay:1.5s; }
  .sonar .arc { animation: arc 1.8s ease-out infinite; opacity:0; }
  .sonar .a1 { animation-delay:.3s; } .sonar .a2 { animation-delay:.6s; }
  .pingstage .mock .target { animation: hit 1.8s ease-out infinite; }
}
@keyframes ping { 0% { opacity:.55; transform:scale(.55); } 100% { opacity:0; transform:scale(1.55); } }
@keyframes flapL { 50% { transform:rotate(7deg); } }
@keyframes flapR { 50% { transform:rotate(-7deg); } }
@keyframes twitchL { 0%, 88%, 100% { transform:rotate(0); } 92% { transform:rotate(-9deg); } }
@keyframes twitchR { 0%, 88%, 100% { transform:rotate(0); } 92% { transform:rotate(9deg); } }
@keyframes bob { 50% { transform:translateY(-2px); } }
@keyframes blink { 0%, 93%, 100% { transform:scaleY(0); } 96% { transform:scaleY(1); } }
@keyframes sway { 50% { transform:rotate(4deg); } }
@keyframes zz { 0% { opacity:0; transform:translate(0,4px); } 30% { opacity:1; } 100% { opacity:0; transform:translate(6px,-8px); } }
@keyframes arc { 0% { opacity:0; transform:translateX(0); } 20% { opacity:1; } 100% { opacity:0; transform:translateX(60px); } }
@keyframes hit { 0%, 55% { box-shadow:0 0 0 2px var(--glow); } 70% { box-shadow:0 0 0 6px color-mix(in srgb, var(--glow) 25%, transparent), 0 0 0 2px var(--glow); } 100% { box-shadow:0 0 0 2px var(--glow); } }
'''

html = f'''<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Quicktrace mascot: the bat</title><style>{CSS}</style></head>
<body>
<h1>The bat</h1>
<p class="lead">A bat finds things in the dark by sending out a ping and timing the echo. That is performance measurement: send an input, time the response. Its sonar rings carry the status colour.</p>
<div class="grid">
  <section class="card">
    <div class="label">Idle, pinging</div>
    <div class="hero"><div class="l clear">{bat(190, 'clear')}</div><div class="d clear">{bat(190, 'clear')}</div></div>
    <div class="label">Moods</div>
    <div class="moods">{''.join(mood_cell(c, n) for c, n in MOODS)}</div>
    <div class="label">Dock sizes</div>
    <div class="sizes">
      <div class="chip l s64 clear">{bat(64, 'clear')}</div><div class="chip l s32 poor">{bat(32, 'poor', with_rings=False)}</div>
      <div class="chip d s64 warn">{bat(64, 'warn')}</div><div class="chip d s32 clear">{bat(32, 'clear', with_rings=False)}</div>
    </div>
  </section>
  <section class="card">
    <div class="label">Clinging to the panel edge</div>
    <div class="peeks">{peek('light', 'clear')}{peek('dark', 'warn')}</div>
    <div class="label">Pinging a slow element on the page</div>
    <div class="pings">{ping('light', 'poor')}{ping('dark', 'warn')}</div>
    <div class="note">
      <p><b>Why it fits.</b> Echolocation is timing: the bat measures how long the world takes to answer, like INP measures how long the page takes to answer you.</p>
      <p><b>Signature moments.</b> Rings ripple calmly while measuring, quicken and turn red when something is slow, and land on the element at fault. Asleep, it hangs upside down wrapped in its wings.</p>
    </div>
  </section>
</div>
</body></html>'''
open(sys.argv[1], 'w').write(html)
print('ok')
