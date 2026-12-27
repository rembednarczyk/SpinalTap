import sys
def ed(p,*rs):
    s=open(p).read()
    for a,b,*n in rs:
        assert s.count(a)==(n[0] if n else 1),(p,s.count(a),a[:80]); s=s.replace(a,b)
    open(p,'w').write(s)
B='packages/engine/src/npr/'
ed(B+'neon-look.ts',
("max(max(mix(","max(mix("),
(", (1.0 - red) * ${f(L.glow.cold.hue)} * neon * smoothstep(${L.glow.cold.near.map(f).join(\", \")}, near)), mix(",", mix("),
(", cold: { hue: 0.72, near: [0.1, 0.35] } },",", cold: [0.35, 0.7] },"),
(", and a `cold` house all the way in light of these strengths.",", and on a house that is neither violet nor wine by `cold`: a front's pink light goes into the sign's over it."),
("smoothstep(${L.glow.clear.map(f).join(\", \")}, 1.0 - min(l.r, min(l.g, l.b)) / max(bright, 0.0001))","smoothstep(mix(${f(L.glow.cold[0])}, ${f(L.glow.clear[0])}, red), mix(${f(L.glow.cold[1])}, ${f(L.glow.clear[1])}, red), 1.0 - min(l.r, min(l.g, l.b)) / max(bright, 0.0001))"))
ed(B+'neon-field.ts',('"lamp" | "own";','"lamp" | "own" | "venue";'),
("/** A shop front, a street lamp or a sign of the game's own;","/** A shop front, a cyan one of a venue, a street lamp or a sign of the game's own;"),
("a sign of the game's own (it is five times as strong), a shop front and","a sign of the game's own (it is five times as strong), a venue's cyan front, any other front and"),
("neon: { street: 3, air: 1.8 }, own: { street: 1.1, air: 1.4 },","neon: { street: 4.5, air: 1.8 }, own: { street: 1.9, air: 1.4 }, venue: { street: 1.3, air: 1.4 },"),
('s.by !== undefined && r','(s.by === "shop" || s.by === "lamp") && r'))
ed('packages/engine/src/renderer/mapcity/neon-sources.ts',('? { by: "own" as const } : {','? { by: "venue" as const } : {'))
ed(B+'neon-air.ts',("strong: 0.65, clear: 1.6, dark: 0.75","strong: 0.6, clear: 1.6, dark: 1.1, knee: 5"),
("how dark it lies between the lights and","how light it lies between the lights (its brightness times `dark`, less and less of it by `knee`: the point lights' pools go flat) and"),
("light: 0.0032 * 16,","light: 0.0032 * 30,"),("  held: 0.6,","  held: 1.5,"),
("  vec3 dark = mix(color, ${hueOf(A.street.violet)} * dot(color, ${vec3s(SEEN)}), ${f(A.street.night)} * known);\n","  float seen = dot(color, ${vec3s(SEEN)}) * ${f(A.street.dark)};\n  vec3 dark = mix(color, mix(color * ${f(A.street.dark)}, ${hueOf(A.street.violet)} * seen, ${f(A.street.night)}) / (1.0 + ${f(A.street.knee)} * seen), known);\n"),
("pow(max(dark, 0.0) * mix(1.0, ${f(A.street.dark)}, known), ","pow(max(dark, 0.0), "))
