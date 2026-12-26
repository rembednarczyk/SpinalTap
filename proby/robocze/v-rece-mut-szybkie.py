import json,subprocess,re,sys
S='/tmp/claude-0/s/999399459739/scratchpad/'; R=S+'v-rece-po/'
for n in (1,2,3):
    d=json.load(open(S+f'v-rece-mut{n}.json'))
    for i,m in enumerate(d['mutacje']):
        if n==1 and i==0: continue
        p=R+m['plik']; s=open(p).read(); assert s.count(m['tekst'])==1
        open(p,'w').write(s.replace(m['tekst'],m['zamiana']))
        try:
            r=subprocess.run(['timeout','280','npx','vitest','run',*(m.get('testy') or d['testy'])],cwd=R,capture_output=True,text=True)
        finally: open(p,'w').write(s)
        o=r.stdout+r.stderr; t=re.findall(r'Tests\s+(.*)',o)
        print(n,m['nazwa'],'=>','pada' if r.returncode==1 and 'failed' in ''.join(t) else 'PRZECHODZI' if r.returncode==0 else f'kod {r.returncode}',t,flush=True)
