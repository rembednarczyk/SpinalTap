exec(open('/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/ed.py').read().split("N='packages")[0])
T='packages/engine/test/'
ed(T+'wet-look.ts',[
 ('''/** The circle of a street lamp's light: 2.25 m, 70% of it outside of 1.2375 m, from a lamp 3.4 m up; none from one under 3 m. */
export const circle = (d: number, under: number, soft: number): number => {
  const e = 0.03 + Math.min(soft, 0.3);
  return ease(3, 3.4, under) * (1 - ease(2.25 - e, 2.25 + e, d)) * (0.7 + 0.3 * (1 - ease(1.2375 - e, 1.2375 + e, d)));
};
''','''/** The circle of a street lamp's light: 2.25 m, going out over the last 40% of that, brightest under the lamp and 70% of it from 1.35 m, from a lamp 3.4 m up; none from one under 3 m. */
export const circle = (d: number, under: number): number => ease(3, 3.4, under) * (1 - ease(1.35, 2.25, d)) * (0.7 + 0.3 * (1 - ease(0, 1.35, d)));
'''),
 ("/** A place of the street in so much of a circle. */","/** How bright the brush leaves a band of what is mirrored: a dark one and a bright one. */\nexport const strip = (roll: number): number => (roll > 0.42 ? 1.1 : 0.55);\n/** A place of the street in so much of a circle. */"),
 ("88% of a light 1.36","76% of a light 1.36"),("coloured) * 0.88 *","coloured) * 0.76 *"),
])
ed(T+'wet-mirror.test.ts',[
 ("is 88% of the light itself","is 76% of the light itself"),
 ("toBeCloseTo(0.88 * (0.2126","toBeCloseTo(0.76 * (0.2126"),("toBeCloseTo(0.88 * 0.32 * 1.61","toBeCloseTo(0.76 * 0.32 * 1.61"),("toBeLessThan(0.88 * 0.32)","toBeLessThan(0.76 * 0.32)"),
 ('describe("the hard circle of a lamp\'s light"','describe("the circle of a lamp\'s light"'),
 ('''  it("is 2.25 m wide, brighter to 1.24 m, of a lamp that hangs higher than 3 m and wholly from 3.4", () => {
    for (const d of [0, 1.2, 1.23, 1.25, 1.3, 2, 2.2, 2.24, 2.26, 2.3, 3]) for (const under of [2.9, 3.1, 3.3, 3.5, 6]) for (const soft of [0, 0.1, 0.5]) expect(last.call("wetCircle", [d, under, soft]).value).toBeCloseTo(circle(d, under, soft), 9);
    const at = (d: number, under = 6): number => last.call("wetCircle", [d, under, 0]).value as number;
    expect([at(1.2), at(1.28), at(2.21), at(2.29), at(0, 2.99), at(0, 3.41)]).toEqual([1, 0.7, 0.7, 0, 0, 1].map((v) => near(v)));
''','''  it("is 2.25 m wide without a rim, going out from 1.35 m on, of a lamp that hangs higher than 3 m and wholly from 3.4", () => {
    for (const d of [0, 0.7, 1.34, 1.36, 1.5, 1.8, 2, 2.2, 2.24, 2.26, 3]) for (const under of [2.9, 3.1, 3.3, 3.5, 6]) expect(last.call("wetCircle", [d, under]).value).toBeCloseTo(circle(d, under), 9);
    const at = (d: number, under = 6): number => last.call("wetCircle", [d, under]).value as number;
    expect([at(0), at(1.35), at(1.8), at(2.25), at(0, 2.99), at(0, 3.41)]).toEqual([1, 0.7, 0.35, 0, 0, 1].map((v) => near(v)));
    // Nowhere does it fall by more than an eighth of it in ten centimetres: the brown disc with a rim is gone.
    for (let d = 0; d < 2.4; d += 0.05) expect(at(d) - at(d + 0.1)).toBeLessThan(0.125);
'''),
])
s=open(T+'wet-mix.test.ts').read()
i=s.index('  it("are as soft at the edge as a pixel is wide'); j=s.rindex('});')
s=s[:i].rstrip()+'\n'+s[j:]
s=s.replace('describe("the hard circles','describe("the circles').replace('circle(off, y, away / 360 / Math.max(down, 0.05))','circle(off, y)').replace('circle(0, 6, away / 360 / down)','circle(0, 6)')
s=s.replace('const { lit, plain, away, down } = at(off','const { lit, plain } = at(off').replace('const { lit, plain, away, down } = at(0','const { lit, plain } = at(0')
s=s.replace('.slice(0, 3), ...place(scene([]), u, v) };','.slice(0, 3) };')
open(T+'wet-mix.test.ts','w').write(s)
s=open(T+'wet-ground.test.ts').read()
s=s.replace(', d * d * 0.0006)',')').replace('has the hard circle of every lamp','has the circle of every lamp')
s=s.replace('''    const p: V3 = [0.5, 0, 9];
    const { d } = ray(p);
''','''    const p: V3 = [0.5, 0, 9];
''')
open(T+'wet-ground.test.ts','w').write(s)
ed(T+'koi-pond.test.ts',[
 ('import { band','import { strip, band') if False else ("y: [y0, y1], z, gain }","y: [y0, y1], z, gain, pale }"),
 ('trace.call("pondGain"','trace.call("pondOn"'),
 ("[0, gain, gain, 0].map","[0, 1, 1, 0].map"),
 ("more(mid, [r, 0.9, 1]) / gain","more(mid, [r, 0.9, 1])"),
 (".now))))).toBeCloseTo(gain, 6)",".now))))).toBeCloseTo(1, 6)"),
 ("        const bright = band([p[0], p[2]], Math.hypot(1.6, p[2] - at + 12), 1.6) > 0.42 ? 1.26 : 0.74;\n        return traced(scene, 0.5, 0.204)![1]! / bright;","        const bright = strip(band([p[0], p[2]], Math.hypot(1.6, p[2] - at + 12), 1.6));\n        return dot(traced(scene, 0.5, 0.204)!, EYES) / bright;"),
])
ed(T+'wet-trace.test.ts',[
 ('import { band, film, glow }','import { band, film, glow, strip }'),
 ("/ all / (roll > 0.42 ? 1.26 : 0.74)","/ all / strip(roll)")])
ed(T+'wet-light.test.ts',[
 ("venue: 11, shop","venue: 5, shop"),("of a venue's from 0.4 to 4.6","of a venue's from its foot to 4.4"),("fades(0.4, 4.6, flat)","fades(0, 4.4, flat)"),
 ("lamp(\"venue\", { power: 3 / 11 /","lamp(\"venue\", { power: 3 / 5 /"),
 ("has 1.24 of it, 62% of that amber","has 1.3 of it, 62% of that amber"),('hexOf("#e8934a")','hexOf("#f08c66")'),("* 0.62) * 1.24 - 1)","* 0.62) * 1.3 - 1)"),
 ("is on a phone 36% of that and leans to violet: less green, more blue","is on a phone 35% of that and leans to violet: a little less green, more blue"),("* 0.36);","* 0.35);"),("[1, 0.84, 1.2].map","[1, 0.96, 1.2].map"),
])
