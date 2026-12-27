import sys
def ed(p,*rs):
    s=open(p).read()
    for a,b,*n in rs:
        assert s.count(a)==(n[0] if n else 1),(p,s.count(a),a[:80]); s=s.replace(a,b)
    open(p,'w').write(s)
B='packages/engine/src/npr/'
T='packages/engine/test/'
ed(T+'neon-look.test.ts',
("is up to 70% brighter if tan and 15% darker if not, from a light of 0.12 to one of 0.95","is up to 70% brighter if tan and 10% darker if not, from a light of 0.12 to one of 0.8"),
("[0.119, 0.535, 0.951, 3].map((l) => gain(WARM, l))).toEqual([1, 0.925, 0.85, 0.85]","[0.119, 0.46, 0.801, 3].map((l) => gain(WARM, l))).toEqual([1, 0.95, 0.9, 0.9]"),
("expect(gain(WARM, 0.85)).toBeGreaterThan(0.8505);","expect(gain(WARM, 0.72)).toBeGreaterThan(0.9005);"),
("{ known: 0.5 })).toBeCloseTo(0.925, 4)","{ known: 0.5 })).toBeCloseTo(0.95, 4)"),
("toBeCloseTo(0.85 / 1.18, 3)","toBeCloseTo(0.9 / 1.28, 3)"),
("to the sign's colour by 42% close by","to the sign's colour by 55% close by"),
('PINK, 1)).toBeCloseTo(0.42, 3)','PINK, 1)).toBeCloseTo(0.55, 3)'),
("undefined, 0.5)).toBeCloseTo(0.21, 3)","undefined, 0.5)).toBeCloseTo(0.275, 3)"),
("pale, 1, lilac)).toBeCloseTo(0.42, 3)","pale, 1, lilac)).toBeCloseTo(0.55, 3)"),
("/ seenOf(pink) - c) * 0.42)","/ seenOf(pink) - c) * 0.55)"),
("bright(MAUVE, 0.05) / 0.05).toBeCloseTo(1.18, 4)","bright(MAUVE, 0.05) / 0.05).toBeCloseTo(1.28, 4)"))
ed(T+'neon-sources.test.ts',
("reach: 8, n: [wall.nx, 0, wall.nz] });",'reach: 8, n: [wall.nx, 0, wall.nz], by: expect.stringMatching(/^(shop|venue)$/) as string });'),
("reach: 11, n: [0, 0, -1] });",'reach: 11, n: [0, 0, -1], by: "own" });'),
("color: orange, power: 0.9, reach: 14 }","color: orange, power: 0.9, reach: 14, by: \"lamp\" }"),
("1, 0], power: 0.9, reach: 14 }","1, 0], power: 0.9, reach: 14, by: \"lamp\" }"))
ed(T+'neon-wiring.test.ts',
('import { NEON_AIR, NEON_AIR_SAMPLER } from','import { NEON_AIR, NEON_AIR_SAMPLER, NEON_STREET_SAMPLER } from'),
("expect([defines.includes(NEON), samplers.includes(NEON_SAMPLER)], preset)","expect([defines.includes(NEON), samplers.includes(NEON_STREET_SAMPLER)], preset)"),
("  it(\"writes for so many milliseconds a frame\", () => {","  it(\"writes for so many milliseconds a frame, two and a half times as many till the light is up\", () => {"),
("    expect(field.pending).toBe(256 - 5);\n","    expect(field.pending).toBe(256 - 13);\n    neon.update(9, { x: 0, z: 0 }, 0, 1e9, () => ms++);\n    field.give(\"a\", [lamp(8, 8)]);\n    neon.update(0.1, { x: 0, z: 0 }, 0, 5, () => ms++);\n    expect(field.pending).toBe(9 - 5);\n"),
("are written for 3 ms a frame, and","are written for 3 ms a frame, 7.5 till they are up, and"),
("    expect(field.pending).toBe(256 - 3);\n    expect(city.waiting).toBe(256 - 3);","    expect(field.pending).toBe(256 - 8);\n    expect(city.waiting).toBe(256 - 8);"))
