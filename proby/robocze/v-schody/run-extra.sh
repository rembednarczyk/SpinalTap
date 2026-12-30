cd /tmp/claude-0/s/999399459739/scratchpad/v-schody-wt
python3 -I - <<P
import re
for n in (1,3):
  t=open('/tmp/claude-0/s/999399459739/scratchpad/v-schody/v-schody-s%d.ts'%n).read()
  a=t.index('  const e = new MapEntries()'); b=t.index('  const quads:')
  t=t[:a]+'  const e = mapGround(WORLD_SCENERY as any);\n'+t[b:]
  a=t.index('  for (const c of LUBLIN_CHUNKS'); b=t.index('    const f = flights.length')
  t=t[:a]+'''  for (const [id, g] of [...e.grounds.entries()] as any) {
    if (g.surface !== "steps" || g.marking) continue; const ring = g.ring; const c = { id: g.deck ? "deck" : "teren" };
    const s = new MeshSink(); planGround(s, new MeshSink(), e, id);
'''+t[b:]
  t=t.replace('for (let q = 0; q + 3 < s.vertexCount; q += 4) quads.push','for (let q = 0; q + 3 < s.vertexCount; q += 4) if ([9, 10, 11].includes(s.uvs2[q * 2]!)) quads.push')
  t=t.replace('if (![9, 10, 11].includes(s.uvs2[0]!)) continue;','')
  t='import { WORLD_SCENERY } from "@seki/sim/src/content/world-map";\nimport { mapGround } from "/tmp/claude-0/s/999399459739/scratchpad/v-schody-wt/tools/glitch-scan/test/deck-paint";\n'+t
  if n==1:
    i=t.index('  const rays = {')
    t=t[:i]+'''  const grid = (v: any) => Array.from({ length: 27 }, (_, j) => Array.from({ length: 48 }, (_, i) => { const h = cast(v[0], v[1], v[2], i * 20 + 10, j * 20 + 10)[0]; return h ? String.fromCharCode(65 + (h.f % 26)) + (h.code === 9 ? "t" : h.code === 10 ? "r" : "#") : "  "; }).join(""));
  return { n: flights.length, g: grid(inne), r: [[480, 46], [525, 100], [460, 20], [560, 135]].map(([x, y]) => cast(...inne, x!, y!)), fl: flights.map(({ b, ...r }) => r).filter((r) => r.chunk === "deck") };
};
'''
  open('/tmp/claude-0/s/999399459739/scratchpad/v-schody/v-schody-m%d.ts'%n,'w').write(t)
P
for n in 1 3; do timeout 150 pnpm -s sonda /tmp/claude-0/s/999399459739/scratchpad/v-schody/v-schody-m$n.ts --out /tmp/claude-0/s/999399459739/scratchpad/v-schody/m$n --no-lock 2>&1 | cut -c1-300; done
