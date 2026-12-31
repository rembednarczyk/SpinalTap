p='packages/sim/test/barriers-by-steps.test.ts'
s=open(p).read()
a='''    expect(kept(() => 12)).toEqual(kept());
'''
assert s.count(a)==1
s=s.replace(a,a+'''    // Its sides level, no step between them: still its own ground's.
    const level = (t?: () => number) => barrierPieces("retaining-wall", 2, at, () => 9, "plain", () => true, t);
    expect(level(() => 12)).toEqual(level());
    // The terrace falls along the line, and a shallow cut: the top 2 m over the terrace at the piece's middle.
    const falls = (x: number) => 40 - 0.1 * x;
    for (const p of barrierPieces("wall", 2, at, (x) => falls(x) - 1, "plain", () => false, falls)) expect(p.y + barrierLayout(p.variant).height).toBeGreaterThanOrEqual(falls(p.x - 2) + 2 - 1e-6);
    for (const p of barrierPieces("wall", 2, at, (x) => falls(x) - 0.3, "plain", () => false, falls)) expect(p.y + barrierLayout(p.variant).height).toBeCloseTo(falls(p.x) + 2, 1);
    for (const p of barrierPieces("gate", 2, at, (x) => falls(x) - 0.3, "plain", () => false, falls)) expect(p.y).toBeCloseTo(falls(p.x) - 0.3, 2);
''')
open(p,'w').write(s)
import json
q='/tmp/claude-0/s/999399459739/scratchpad/schody3r2/lok.json'
j=json.load(open(q)); j['mutacje']=[m for m in j['mutacje'] if m['nazwa'] in('112sides','114p','118sides','118x')]; json.dump(j,open(q.replace('lok','lok2'),'w'))
