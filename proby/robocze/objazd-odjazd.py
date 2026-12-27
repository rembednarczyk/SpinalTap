import sys
p=sys.argv[1]; s=open(p).read()
a='    sim.step(); t = i / 60;\n'
assert s.count(a)==1
s=s.replace(a,a+'''    // B, its call over, is off the street: with no way back to its beat from here it would stand for ever in her sight.
    if (env.LEAVES && b.stage === "remount" && b.left <= 1) {
      const [units, k] = [sim.session.police.units as any[], (sim.session.police.units as any[]).findIndex((x) => x.id === b.id)];
      if (k >= 0) { units.splice(k, 1); const e2 = [...sim.world].find((x) => x.id === b.id); if (e2) sim.world.remove(e2); bGone = t; }
    }
''')
s=s.replace('let t = 0;\n','let t = 0, bGone = -1;\n',1)
s=s.replace('return { seed, kind, at, watch,','return { bGone, seed, kind, at, watch,',1)
open(p,'w').write(s)
