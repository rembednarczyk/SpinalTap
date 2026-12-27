import json
p='packages/engine/test/coat-flaps.test.ts'; s=open(p).read()
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a); s=s.replace(a,b)
r("/** As the film the user passed had it (27.12). */\nconst PASSED","/** As the last film of the trial had it (27.12), whose picture still awaits the user's word. */\nconst FILMED")
r("PASSED[mood]","FILMED[mood]")
r("lie where the passed film had them","lie where the last film had them")
r("""  const SIXTIETH = 1 / 60;
  /** Millimetres by which a pass draws the left flap's edge back when it is `gap` metres from its place beside the other's and slips off at `slips` m/s; then how much of it becomes speed. */
  const drawn = (gap: number, slips = 0): [number, number] => {
    const [low, high] = [flapNet(0), flapNet(1)];
""","""  /** Millimetres by which a pass draws the left flap's edge back when it is `gap` metres from its place beside the other's and slips off at `slips` m/s, in a step of `step` seconds; then how much of it becomes speed. */
  const drawn = (gap: number, slips = 0, step = 1 / 60): [number, number] => {
    const [low, high] = [flapNet(0), flapNet(1)];
    inner(low).took = step;
""")
r("scale(slips * SIXTIETH)","scale(slips * step)")
r("""  it("let go of each other when one slips off at more than 1.2 m/s", () => {
    const whole = drawn(0.1)[0];
    expect(drawn(0.1, 0.6)[0] / whole).toBeCloseTo(0.5, 6);
    expect(drawn(0.1, 1.19)[0]).toBeGreaterThan(0);
    expect(drawn(0.1, 1.21)[0]).toBe(0);
  });
""","""  // 145 pictures a second take one step each, 45 two of a ninetieth: a way of the same length is another speed there.
  it.each([60, 90, 145])("let go of each other when one slips off at more than 1.2 m/s, in steps of 1/%i s", (steps) => {
    const whole = drawn(0.1, 0, 1 / steps)[0];
    expect(drawn(0.1, 0.6, 1 / steps)[0] / whole).toBeCloseTo(0.5, 6);
    expect(drawn(0.1, 1.19, 1 / steps)[0]).toBeGreaterThan(0);
    expect(drawn(0.1, 1.21, 1 / steps)[0]).toBe(0);
  });
""")
r("""  it("loses speed to still air the faster it goes, a coat 3 a second and 4 more for each m/s", () => {
    /** The share of its speed that is left to a point after a sixtieth of a second, thrown sideways at `speed`. */""","""  it.each([60, 90, 145])("loses speed to still air the faster it goes, a coat 4 a second for each m/s, in steps of 1/%i s", (steps) => {
    /** The share of its speed that is left to a point after a step, thrown sideways at `speed`. */""")
r("const all = inner(net) as unknown as { slowed(h: number): void; before: Float64Array };","const all = inner(net) as Inner & { slowed(h: number): void };\n      all.took = 1 / steps;")
r("net.points[i]! - speed / 60;","net.points[i]! - speed / steps;")
r("all.slowed(1 / 60);","all.slowed(1 / steps);")
r("all.before[30]!) * 60) / speed","all.before[30]!) * steps) / speed")
r("Math.exp(-4 / 60)","Math.exp(-4 / steps)"); r("Math.exp(-12 / 60)","Math.exp(-12 / steps)")
open(p,'w').write(s)
p='docs/mutacje/adr0132-e3f-plaszcz.json'; raw=open(p).read(); d=json.loads(raw)
N="packages/engine/src/renderer/sheet-net.ts"; src=open(N).read()
for n,t,z in [("poślizg brzegu liczony ze stałego kroku 1/60","Math.sqrt(slips) / this.took / SLIPS","Math.sqrt(slips) / STEP / SLIPS"),
 ("opór powietrza liczony ze stałego kroku 1/60","dist3(points, before, i) * h) / this.took)","dist3(points, before, i) * h) / STEP)")]:
    assert src.count(t)==1
    d['mutacje'].append(dict(nazwa=n,plik=N,tekst=t,zamiana=z,oczekiwanie="pada"))
out=json.dumps(d,ensure_ascii=False,indent=2)+("\n" if raw.endswith("\n") else "")
assert out.startswith(raw.rstrip()[:-8].rstrip()[:2000])
open(p,'w').write(out)
import glob
p=glob.glob('docs/adr/0132*.md')[0]; s=open(p).read()
r("**Pomiar na kadrach przyjętego filmu** (oba","**Pomiar na kadrach ostatniego filmu** (oba")
r("w pozostałych do 2,48 (próg 2,5), najdłuższa","w pozostałych do 2,48 (próg 2,5, więc w tym jednym niespełniony), najdłuższa")
r("Obraz został z tym przyjęty.","**Próg niespełniony, czeka na decyzję użytkownika.**")
open(p,'w').write(s)
