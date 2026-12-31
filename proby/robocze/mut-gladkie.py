import subprocess,os,re
W='/home/user/SpinalTap/.claude/worktrees/gladkie/'
M='packages/engine/src/renderer/mapcity/'
T=['packages/engine/test/tree-grown.test.ts','packages/engine/test/detail-tiles.test.ts']
def run():
    e=dict(os.environ,VITEST_MAX_WORKERS='1',SEKI_COVERAGE='off')
    r=subprocess.run(['node_modules/.bin/vitest','run',*T],cwd=W,env=e,capture_output=True,text=True,timeout=200)
    m=re.search(r'Tests\s+(.*)',r.stdout); return m.group(1) if m else r.stdout[-300:]
print('bez zmian',run(),flush=True)
for n,f,a,b in [
 ('bryly osobno','tree-grown.ts','const joined = joinLumps(lumps, fork);','const joined = lumps;'),
 ('karty poza brylami','tree-grown.ts','Math.min(1, 0.85 / out(by))','1'),
 ('kolejnosc w kaflu','detail-tiles.ts','...group.trees, ...group.rest, ...group.far','...group.rest, ...group.trees, ...group.far'),
 ('prog 400 m','detail-tiles.ts','FAR_REACH = 170','FAR_REACH = 400'),
 ('karty bez swiatla','tree-plan.ts','FAR_LEAVES',None),
 ('bez pnia','tree-grown.ts','  tube(sink, knots[0]!, fork, r, BARK, 4, r * 0.7);\n',''),
]:
    p=W+M+f; t=open(p).read()
    if b is None:
        i=t.index('FAR_LEAVES'); j=t.index(', lit: true',i); u=t[:j]+t[j+11:]
    else:
        assert t.count(a)==1,(n,t.count(a)); u=t.replace(a,b)
    open(p,'w').write(u)
    try: print(n,run(),flush=True)
    finally: open(p,'w').write(t)
