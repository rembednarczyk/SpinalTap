import sys
def ed(p,*rs):
    s=open(p).read()
    for a,b,*n in rs:
        assert s.count(a)==(n[0] if n else 1),(p,s.count(a),a[:80]); s=s.replace(a,b)
    open(p,'w').write(s)
B='packages/engine/src/npr/'
ed(B+'neon-field.ts',("  readonly by?: \"shop\" | \"lamp\";","  readonly by?: \"shop\" | \"lamp\" | \"own\";"),
("/** A shop front or a street lamp; every other is a neon (`NEON_FIELD.share`). */","/** A shop front, a street lamp or a sign of the game's own; every other is a neon of the map (`NEON_FIELD.share`). */"),
("How much of what it gives the walls a neon, a shop front and a street lamp give","How much of what it gives the walls a neon, a sign of the game's own (it is five times as strong), a shop front and a street lamp give"),
("share: { neon: { street: 1.9, air: 1.8 },","share: { neon: { street: 3, air: 1.8 }, own: { street: 1.1, air: 1.4 },"))
ed('packages/engine/src/renderer/mapcity/neon-sources.ts',
("power, reach: P.own.reach, n };\n    return [board, { ...board, power: power * P.close.own","power, reach: P.own.reach, n, by: \"own\" };\n    return [board, { ...board, power: power * P.close.own"),
("? {} : { by: \"shop\" as const })","? { by: \"own\" as const } : { by: \"shop\" as const })"))
ed(B+'neon-air.ts',("clear: 1.4, dark: 0.45","clear: 1.6, dark: 0.75"),('stone: "#6a6486"','stone: "#6d6878"'),
("light: 0.0032 * 11.5,","light: 0.0032 * 16,"),("  held: 0.25,\n","  held: 0.6,\n  /** How much clearer its colour is than the mix of all the light on the way. */\n  clear: 1.4,\n"),
("  return sum * ${f(A.light)} * neonAir.z;","  float top = max(max(sum.r, max(sum.g, sum.b)), 0.0001);\n  return pow(sum / top, vec3(${f(A.clear)})) * top * ${f(A.light)} * neonAir.z;"))
ed(B+'neon-look.ts',
(" * warm) * max(mix("," * warm) * max(max(mix("),
(", wine) * neon, mix("," , wine) * neon, (1.0 - red) * ${f(L.glow.cold.hue)} * neon * smoothstep(${L.glow.cold.near.map(f).join(\", \")}, near)), mix(".replace(" ,",",")),
("lilac: \"#e29cff\" },","lilac: \"#e29cff\", cold: { hue: 0.72, near: [0.1, 0.35] } },"),
("told by how clear its colour is (`clear`: a street lamp's is pale).","told by how clear its colour is (`clear`: a street lamp's is pale), and a `cold` house all the way in light of these strengths."))
