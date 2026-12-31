S=/tmp/claude-0/s/999399459739/scratchpad; cd $S/v-gp-wt2
one(){ /home/user/bin/seki-heavy timeout 900 pnpm -s osm:props >/dev/null 2>&1; echo "$1 kod $?"; python3 - "$1" <<'P'
import json,glob,sys
S='/tmp/claude-0/s/999399459739/scratchpad/'
def L(ps): return {tuple(g[i:i+5]) for p in ps for g in [p.get('graffiti',[])] for i in range(0,len(g),5)}
N=L([p for f in glob.glob(S+'v-gp-wt2/packages/app/public/map/*.props.json') for p in json.load(open(f))['props'].values()])
A={(g['x'],g['y'],g['z'],g['yaw'],g['v']) for g in json.load(open(S+'v-gp-G0.json'))};B={(g['x'],g['y'],g['z'],g['yaw'],g['v']) for g in json.load(open(S+'v-gp-G1.json'))}
print(sys.argv[1],'ile',len(N),'wspólne ze starymi',len(N&A),'z nowymi',len(N&B))
near=lambda s:sorted((t[0],t[2],t[4]&63,((t[4]>>6)&127)/10) for t in s if abs(t[0])<12 and abs(t[2]+262)<8)
print(' ściana0',near(N))
P
git checkout -- packages/app/public/map; }
git show 36c2d855a:packages/core/src/world/decals.ts > packages/core/src/world/decals.ts; one stara-tabela; git checkout -- packages/core/src/world/decals.ts
python3 - <<'P'
f='tools/osm-import/src/props-decals.ts';s=open(f).read();i=s.index('  const looks = Math.ceil(');j=s.index('  if (w.boards.some',i)
s=s[:i]+'''  for (const u of [u0, u1]) for (const yy of [bottom, top]) { const p = pointOn(w, u, 0.05); const n = w.neighbourTop(p.x, p.z); if (n !== null && n > yy) return "neighbour"; }
'''+s[j:];open(f,'w').write(s)
P
one stary-sasiad; git checkout -- tools
echo KONIEC; git status --short
