cd /home/user/SpinalTap/.claude/worktrees/karp
cat > packages/engine/test/zz-karp-tmp.test.ts <<'E'
import { writeFileSync } from "node:fs";
import { it } from "vitest";
import { FLIGHT, NODE_STEP, flightAt, spineAt } from "../src/renderer/koi-carp/carp-flight";
import { planHologram } from "../src/renderer/koi-carp/carp-hologram";
it("tor", () => { const p = planHologram().position, out: number[][] = [];
  for (let q = 1333; q < 1348; q += 0.25) { const f = flightAt(q, false); if (!f || f.t < 0.5 || f.t > FLIGHT.swim - 1) continue; const n = spineAt(f.nose, f.t);
    for (let i = 0; i < p.length; i += 9) { const s = p[i]! / NODE_STEP, a = Math.max(0, Math.min(15, Math.floor(s))), k = s - a; out.push([f.t, ...[0, 1, 2].map((c) => { const m = (key: "p" | "up" | "out") => n[a]![key][c]! * (1 - k) + n[a + 1]![key][c]! * k; return m("p") + m("up") * p[i + 1]! + m("out") * p[i + 2]!; }), i]); } }
  writeFileSync("/tmp/claude-0/s/999399459739/scratchpad/pm/koi2/robocze/tor.json", JSON.stringify(out)); });
E
/home/user/bin/seki-heavy timeout 100 env VITEST_MAX_WORKERS=2 pnpm exec vitest run packages/engine/test/zz-karp-tmp.test.ts 2>&1 | grep -E 'Tests|rror'; rm packages/engine/test/zz-karp-tmp.test.ts
cd /tmp/claude-0/s/999399459739/scratchpad/pm/koi2/robocze; python3 -I - <<'E'
import json,numpy as np
t=json.load(open('tor.json'))
for n in ['woks-full-elewacje.npy','woks-full.npy']:
    d=np.load(n); v={}
    for T,x,y,z,k in t:
        i=(int((x-280)*4),int((y-5)*4),int((z+97)*4))
        if all(0<=a<b for a,b in zip(i,d.shape)): v.setdefault(round(T,1),[]).append((round(float(d[i]),2),round(x,1),round(y,1),round(z,1)))
    print(n,'styki',[(T,sum(a[0]<.2 for a in q),min(q)[1:]) for T,q in v.items() if min(q)[0]<.2],'najmniej',sorted(min(q)[0] for q in v.values())[:3])
g=np.load('woks-full-elewacje.npy')<.01
print('gzyms/szczyt: gora wg x przy z -95..-93.2',[(x,5+.25*(np.nonzero(g[int((x-280)*4),:,8:15].any(1))[0].max()+1)) for x in range(314,327)])
E
