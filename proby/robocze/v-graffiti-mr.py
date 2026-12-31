import json,subprocess,re,time
S='/tmp/claude-0/s/999399459739/scratchpad/'; W=S+'v-graffiti-wt/'
for m in json.load(open(S+'v-graffiti-mut.json'))['mutacje'][2:]:
    p=W+m['plik']; t=open(p).read(); assert t.count(m['tekst'])==1
    open(p,'w').write(t.replace(m['tekst'],m['zamiana']))
    tests=['packages/engine/test/wall-graffiti.test.ts','packages/engine/test/decal-models.test.ts'] if 'engine' in m['plik'] else ['tools/osm-import/test/graffiti-plan.test.ts','tools/osm-import/test/graffiti-hand.test.ts','tools/osm-import/test/graffiti-view.test.ts']
    try: r=subprocess.run(['/home/user/bin/seki-heavy','timeout','200','pnpm','exec','vitest','run',*tests],cwd=W,capture_output=True,text=True)
    finally: open(p,'w').write(t)
    o=re.sub(r'\x1b\[[0-9;]*m','',r.stdout+r.stderr); print(m['nazwa'],'|', 'pada' if r.returncode else 'przechodzi','|',re.findall(r'Tests .*',o),re.findall(r'FAIL .*',o)[:2],flush=True)
print('KONIEC')
