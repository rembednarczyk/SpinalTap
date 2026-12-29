import json,subprocess
S='/tmp/claude-0/s/999399459739/scratchpad'
for x in [None]+json.load(open(S+'/poscig-r2.json'))['mutacje']:
    if x:
        o=open(x['plik']).read(); assert o.count(x['tekst'])==1,x
        open(x['plik'],'w').write(o.replace(x['tekst'],x['zamiana']))
    try:
        r=subprocess.run("/home/user/bin/seki-heavy timeout 120 pnpm exec vitest run packages/sim/test/police-turn-by-her.test.ts packages/sim/test/police-parked-cars.test.ts",shell=True,capture_output=True,text=True)
    finally:
        if x: open(x['plik'],'w').write(o)
    print(x and x['nazwa'],r.returncode,[l.strip()[:110] for l in r.stdout.splitlines() if '×' in l],flush=True)
