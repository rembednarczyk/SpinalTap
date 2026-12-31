import subprocess,re,time
W='/tmp/claude-0/s/999399459739/scratchpad/v5-gl-wt/'; R=W+'packages/engine/src/renderer/mapcity/'; T='packages/engine/test/'
M=[('bez zmian','detail-tiles.ts','',''),
('A kolejnosc','detail-tiles.ts','...group.trees, ...group.rest, ...group.far)','...group.rest, ...group.trees, ...group.far)'),
('B karty poza brylami','tree-grown.ts','Math.min(1, 0.85 / out(by))','1'),
('C bryly tylko stykaja sie (0,35 -> 0)','tree-grown.ts','LUMPS_IN = 0.35','LUMPS_IN = 0'),
('D prog 170 -> 183','detail-tiles.ts','FAR_REACH = 170','FAR_REACH = 183'),
('E patyk do korony usuniety','tree-grown.ts','  tube(sink, fork, joined[0]!.mid, r * 0.7, BARK, 4, r * 0.3);\n','')]
for n,f,a,b in M:
    o=open(R+f).read()
    if a: assert o.count(a)==1,(n,o.count(a))
    try:
        open(R+f,'w').write(o.replace(a,b) if a else o); s=time.time()
        r=subprocess.run('VITEST_MAX_WORKERS=1 SEKI_COVERAGE=off timeout 200 node_modules/.bin/vitest run '+T+'tree-grown.test.ts '+T+'detail-tiles.test.ts',shell=True,capture_output=True,text=True,cwd=W)
        out=re.sub(r'\x1b\[[0-9;]*m','',r.stdout+r.stderr); print(n,'|',re.findall(r'Tests  .*',out),[x[-110:] for x in re.findall(r'FAIL .*',out)[:3]],round(time.time()-s),flush=True)
    finally: open(R+f,'w').write(o)
print('KONIEC',flush=True)
