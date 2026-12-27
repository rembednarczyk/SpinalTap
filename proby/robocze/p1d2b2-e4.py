import sys
def ed(p,*rs):
    s=open(p).read()
    for a,b,*n in rs:
        assert s.count(a)==(n[0] if n else 1),(p,s.count(a),a[:80]); s=s.replace(a,b)
    open(p,'w').write(s)
B='packages/engine/src/npr/'
ed(B+'neon-field.ts',("shop: { street: 0.9,","shop: { street: 0.45,"),("lamp: { street: 0.6,","lamp: { street: 0.7,"),("  amber: 0.5,","  amber: 0.6,"))
ed(B+'neon-air.ts',("gain: 1, strong: 0.85","gain: 1, strong: 0.65"))
ed(B+'neon-look.ts',('to: 0.95, gain: [0.2, 0.7], hue: [0.62, 0.66]','to: 0.8, gain: [0, 0.7], hue: [0.66, 0.66]'))
ed('packages/engine/src/renderer/mapcity/prop-halo.ts',
("const fragment = (glow: string) =>","const fragment = (glow: string, pool = \"vColor\") =>"),
("  gl_FragColor = vec4(vColor * a, a);","  vec3 c = vKind < 0.5 ? vColor : ${pool};\n  gl_FragColor = vec4(c * a, a);"),
("const HALO = { soft: 0.3, core: 0.7 };","const HALO = { soft: 0.3, core: 0.7 };\n/** And its pool on the street this much, so far over to a pale violet: the light of the signs is what tells there (`neon-air.ts`). */\nconst POOL = { left: 0.45, pale: 0.75 };"),
("+ ${HALO.core} * pow(k, 9.0)` :","+ ${HALO.core} * pow(k, 9.0)` : "[:-1]+":"),
)
p='packages/engine/src/renderer/mapcity/prop-halo.ts'
ed(p,('"pow(k, 2.2) * 0.85 + pow(k, 9.0) * 0.7") }','"pow(k, 2.2) * 0.85 + pow(k, 9.0) * 0.7", soft ? `mix(vColor, vec3(0.62, 0.54, 0.86) * max(vColor.r, vColor.g), ${POOL.pale}) * ${POOL.left}` : "vColor") }'))
p='packages/engine/src/renderer/mapcity/neon-sources.ts'
ed(p,('/** The light of the shop fronts over the street before them, each in the front\'s own colour; none from a shutter. */','/** The light of the shop fronts over the street before them, each in the front\'s own colour; none from a shutter. A cyan one is a venue\'s and tells there as its neon does. */'),
('by: "shop" as const };','...(light[2] > light[1] && light[1] > light[0] ? {} : { by: "shop" as const }) };'))
