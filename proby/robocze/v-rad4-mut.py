import json,subprocess,re
S='/tmp/claude-0/s/999399459739/scratchpad/';R=S+'v-rad4-mt/'
T=['packages/sim/test/'+x+'.test.ts' for x in('traffic-parked-bend','police-keep-line','police-comes-on')]
def go(n):
    r=subprocess.run(['pnpm','exec','vitest','run',*T],cwd=R,capture_output=True,text=True,timeout=400);o=re.sub(r'\x1b\[[0-9;]*m','',r.stdout+r.stderr)
    print('##',n,'rc',r.returncode,[l.strip() for l in o.split('\n') if 'FAIL' in l or l.strip().startswith('Tests')],flush=True)
go('bez zmian')
for m in json.load(open(S+'v-rad4-mut.json')):
    f=R+m['plik'];t=open(f).read();open(f,'w').write(t.replace(m['tekst'],m['zamiana'],1))
    try: go(m['nazwa'])
    finally: open(f,'w').write(t)
