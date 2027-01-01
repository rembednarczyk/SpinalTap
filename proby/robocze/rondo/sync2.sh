R=/tmp/claude-0/s/999399459739/scratchpad/rondo; bash $R/sync.sh; f=$R/exp/packages/sim/src/systems/traffic-yield.ts
python3 -I - $f <<'E'
import sys
p=sys.argv[1];t=open(p).read()
a="hold(out, giveWayToBody(self, o, reach, false, turnsOut(self, reach) ? Math.max(CROSS_LOOK, o.vehicle.v * TURN_OUT_GAP) : CROSS_LOOK));"
assert a in t
t=t.replace(a,"const V = process.env.VAR ?? ''; hold(out, giveWayToBody(self, o, V.includes('s') ? Math.max(reach, CROSS_LOOK) : reach, false, turnsOut(self, reach) ? Math.max(CROSS_LOOK, o.vehicle.v * TURN_OUT_GAP) : CROSS_LOOK, V.includes('w') ? () => heldAtCrossing(o, self) : undefined));")
b="""      if (held) hold(out, crossing);
      hold(out, giveWayToBody("""
assert b in t
t=t.replace(b,"""      if (held) hold(out, crossing);
      if (V.includes('h') || !held) hold(out, giveWayToBody(""")
open(p,'w').write(t)
E
