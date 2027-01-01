import sys
p='/tmp/claude-0/s/999399459739/scratchpad/rondo/exp/packages/sim/src/systems/traffic-yield.ts';t=open(p).read()
a,b=sys.argv[1].split(',')[5:7]
k="""    if (o === self || outOfReach(self, o, far, slack)) continue;
"""
assert k in t
t=t.replace(k,k+"""    const TR = (globalThis as any).TR; const IDS = [%s, %s]; const tr = TR && IDS.includes(self.id %% 1000000) && IDS.includes(o.id %% 1000000);
    if (tr) { const m1 = bodiesMeet(self, reach, o, CROSS_LOOK), m2 = bodiesMeet(self, reach, o, reachOf(o)); const al = Math.sin(o.yaw) * pose.tx + Math.cos(o.yaw) * pose.tz;
      const y = yieldAtCrossing(self, o, pose, Math.sin(o.yaw), Math.cos(o.yaw));
      TR.push(`${TR.t} #${self.id %% 1000000} s${st.s.toFixed(1)} v${st.v.toFixed(1)} al${al.toFixed(2)} reach${reach.toFixed(1)} CL ${m1 ? m1.a.toFixed(1) + "/" + m1.b.toFixed(1) + " first" + goesFirst(self, m1.a, o, m1.b) : "-"} R ${m2 ? m2.a.toFixed(1) + "/" + m2.b.toFixed(1) + " first" + goesFirst(self, m2.a, o, m2.b) : "-"} cross ${y.toFixed(1)} hAC ${heldAtCrossing(o, self)} sFB ${standsForBody(o, self, reach)} before ${out.allowed.toFixed(1)}`); }
"""%(a,b))
open(p,'w').write(t)
