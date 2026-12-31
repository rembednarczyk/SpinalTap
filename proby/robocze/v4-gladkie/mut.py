import subprocess,re,time
W='/tmp/claude-0/s/999399459739/scratchpad/v4-gl-wt/'; R=W+'packages/engine/src/renderer/mapcity/'; T='packages/engine/test/'
M=[('bez zmian','detail-tiles.ts','','','tree-grown detail-tiles clinic-trees plants-grown'),
('A kolejnosc rest/trees w pliku','detail-tiles.ts','...group.trees, ...group.rest, ...group.far)','...group.rest, ...group.trees, ...group.far)','tree-grown detail-tiles'),
('B prog 170->400','detail-tiles.ts','FAR_REACH = 170','FAR_REACH = 400','tree-grown detail-tiles'),
('C bryly nie siegaja kep','tree-grown.ts','reach: 0.8, over: 0.38','reach: 0.8, over: 0.1','tree-grown detail-tiles'),
('D bez pnia','tree-grown.ts','  tube(sink, knots[0]!, fork, r, BARK, 4, r * 0.7);\n','','tree-grown detail-tiles'),
('E liscie konca 0,3 m przed rdzeniem','plants-grown.ts','END_LIFT = 0.03','END_LIFT = 0.3','plants-grown'),
('F liscie konca 0,4 m','plants-grown.ts','END_LEAF = 0.16','END_LEAF = 0.4','plants-grown'),
('G noc: karty bez swiatla','tree-plan.ts','leaf: LEAF * 4, lit: true','leaf: LEAF * 4','tree-grown detail-tiles')]
for n,f,a,b,t in M:
    o=open(R+f).read()
    if a: assert o.count(a)==1,(n,o.count(a))
    try:
        open(R+f,'w').write(o.replace(a,b) if a else o); s=time.time()
        r=subprocess.run('VITEST_MAX_WORKERS=1 SEKI_COVERAGE=off timeout 500 node_modules/.bin/vitest run '+' '.join(T+x+'.test.ts' for x in t.split()),shell=True,capture_output=True,text=True,cwd=W)
        out=re.sub(r'\x1b\[[0-9;]*m','',r.stdout+r.stderr); print(n,'|',re.findall(r'Tests .*',out),re.findall(r'FAIL .*',out)[:4],round(time.time()-s),flush=True)
    finally: open(R+f,'w').write(o)
print('KONIEC',flush=True)
