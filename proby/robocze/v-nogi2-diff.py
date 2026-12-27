import json,subprocess,os
S='/tmp/claude-0/s/999399459739/scratchpad/';W=S+'v-nogi2-wt/';D=S+'v-nogi2-diff/';os.makedirs(D,exist_ok=True)
if os.path.exists(D+'baza.json'): os.remove(D+'baza.json')
M=json.load(open(S+'v-nogi2-mut.json'))['mutacje']
def run(n):
    r=subprocess.run(['pnpm','exec','vitest','run','packages/engine/test/v-nogi2-diff.test.ts'],cwd=W,env={**os.environ,'V_DIR':S+'v-nogi2-diff','V_NAME':n,'VITEST_MAX_WORKERS':'1','NODE_OPTIONS':'--max-old-space-size=5000'},capture_output=True,text=True,timeout=250)
    L=[l for l in r.stdout.split('\n') if 'Error' in l]
    print(n,'|',(L or [r.returncode])[:2],flush=True)
run('baza')
for i in (4,5,6,7,8,9,12,14):
    m=M[i-1];p=W+m['plik'];t=open(p).read();assert t.count(m['tekst'])==1
    open(p,'w').write(t.replace(m['tekst'],m['zamiana']))
    try: run(f"{i} {m['nazwa']}")
    finally: open(p,'w').write(t)
