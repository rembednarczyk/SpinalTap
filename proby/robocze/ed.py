import re
def ed(p,prs):
    s=open(p).read()
    for a,b in prs:
        assert s.count(a)==1,(p,s.count(a),a[:80]); s=s.replace(a,b)
    open(p,'w').write(s)
N='packages/engine/src/npr/'
ed(N+'koi-pond.ts',[
 ("for the wet street that mirrors it, along the wall, the wall's face, its foot and top; and how much more light its water gives there: the panes seen edge on are darker than the bar's light was. */","for the wet street that mirrors it, along the wall, the wall's face, its foot and top; how much more light its water gives there, for the panes seen edge on are darker than the bar's light was, and how much of its colour it loses: at full it outshone the bar. */"),
 ("y: [1, 4.1], gain: 0.6 }","y: [1, 4.1], gain: 0.35, pale: 0.25 }")])
ed(N+'wet-mirror.ts',[
 ("  /** On a phone: a pane's light over the colour of its middle, and","  /** On a phone: a pane's light over the colour of its middle, the brush's bands as they are there, and"),
 ("lite: { pane: 0.8, streaks","lite: { pane: 0.8, bands: { dark: 0.74, more: 0.52 }, streaks"),
 ("how bright a dark one is, and how much more a bright one. */\n  bands: { from: 0.42, dark: 0.74, more: 0.52 },","how bright a dark one is, and how much more a bright one: they tear the panes of a front near the eye into strokes. */\n  bands: { from: 0.42, dark: 0.5, more: 0.62 },"),
 ("  lit: 0.88,","  lit: 0.84,"),
 ("  /** The hard circle of a street lamp's light, over what is mirrored: its radius (m), how much brighter","  /** The circle of a street lamp's light, over what is mirrored: its radius (m) and over how much of it its edge goes out, how much brighter"),
 ("circle: { radius: 2.25, under","circle: { radius: 2.25, edge: 0.4, under"),
 ("gain: 0.075, most: 0.38, clear: 1 },","gain: 0.075, most: 0.38, clear: 1 },\n  /** And over whatever is mirrored so many times that light in the brightest of the brush's bands, from and to which roll on: faint strokes across the whole street, whose middle mirrors but dark walls and the sky. */\n  faint: { more: 1.5, from: [0.5, 0.72] },"),
 ("/** The hard circles of the street lamps, on the screen's colour. */","/** The circles of the street lamps, on the screen's colour. */"),
 ("float wetCircle(float d, float under, float soft) {\n  float e = 0.03 + min(soft, 0.3);\n","float wetCircle(float d, float under) {\n"),
 ("(1.0 - smoothstep(${f(L.circle.radius)} - e, ${f(L.circle.radius)} + e, d)) * (${f(L.circle.inner)} + ${f(1 - L.circle.inner)} * (1.0 - smoothstep(${f(L.circle.radius * 0.55)} - e, ${f(L.circle.radius * 0.55)} + e, d)));","(1.0 - smoothstep(${f(L.circle.radius * (1 - L.circle.edge))}, ${f(L.circle.radius)}, d)) * (${f(L.circle.inner)} + ${f(1 - L.circle.inner)} * (1.0 - smoothstep(0.0, ${f(L.circle.radius * (1 - L.circle.edge))}, d)));"),
 ("wetCircle(far, a.y, dist * dist * 0.0006)","wetCircle(far, a.y)"),
 ("lamps[i].y - p.y, away * texel.y / max(-ray.y / away, 0.05)))","lamps[i].y - p.y))"),
 ("gleams.rgb) * (${f(L.bands.dark)} + ${f(L.bands.more)} * smooth","gleams.rgb) * (${f(L.lite.bands.dark)} + ${f(L.lite.bands.more)} * smooth"),
 ("/** How much more the street takes of the water in Neon Koi's windows (`POND.street`) at `at`: of what is turquoise there, not of the lantern before them. */","/** How much of \\`c\\` the street mirrors at \\`at\\` is the water in Neon Koi's windows (\\`POND.street\\`): what is turquoise there, not the lantern before them. */"),
 ("float pondGain(","float pondOn("),
 ("return ${f(POND.street.gain)} * on *","return on *"),
 ("float wetBand(vec2 at, float away","float wetBand(vec2 at, float away"),
 ("vec3 none = mix(sky.rgb, wetGlow(sky.rgb), sky.a)${grid ? ` + wetGrid(p, r) * sky.a` : \"\"};","vec3 none = mix(sky.rgb, wetGlow(sky.rgb), sky.a);${grid ? `\n  vec3 air = wetGrid(p, r) * sky.a;\n  none += air;` : \"\"}"),
 ("    seen *= 1.0 + pondGain(p + r * hit, seen) * sky.a;\n","    float pond = pondOn(p + r * hit, seen) * sky.a;\n    seen = mix(seen, vec3(dot(seen, ${EYE})), ${f(POND.street.pale)} * pond) * (1.0 + ${f(POND.street.gain)} * pond);\n"),
 ("step(${f(L.bands.from)}, roll)), held);\n  }\n","step(${f(L.bands.from)}, roll)), held);\n  }\n${grid ? `  light += air * ${f(L.faint.more)} * smoothstep(${L.faint.from.map(f).join(\", \")}, roll);\n` : \"\"}"),
])
ed(N+'neon-field.ts',[
 ("venue: 11, shop: 2.4","venue: 5, shop: 2.4"),("venue: [0.4, 4.6],","venue: [0, 5],")])
ed(N+'neon-air.ts',[
 ('more: 1.24, warm: 0.62, hue: "#e8934a"','more: 1.3, warm: 0.62, hue: "#f08c66"'),
 ('light: 0.6, held: 0.35, own: "#b09a8e", least: 0.4 }','light: 0.84, held: 0.35, own: "#cc976c", least: 0.56 }'),
 ("phone: { much: 0.36, tint: [1, 0.84, 1.2] }","phone: { much: 0.35, tint: [1, 0.96, 1.2] }"),
 ("  float rim = abs(card.x);\n","  float rim = abs(card.x + 0.9 * (n - 0.5));\n"),
 ("(1.0 - smoothstep(0.3, 1.0, rim)) *","(1.0 - smoothstep(0.55, 1.0, abs(card.x))) *"),
])
