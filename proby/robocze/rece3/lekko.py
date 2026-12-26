import json,subprocess,sys,time
W='/home/user/SpinalTap/.claude/worktrees/rece'
ms=json.load(open(W+'/docs/mutacje/rece-w-ciele.json'))['mutacje']; t0=time.time()
for n in sys.argv[1].split('|'):
    if time.time()-t0>500: print('CZAS',n); continue
    m=next(m for m in ms if m['nazwa']==n); f=W+'/'+m['plik']; s=open(f).read(); assert s.count(m['tekst'])==1
    try:
        open(f,'w').write(s.replace(m['tekst'],m['zamiana'])); r=subprocess.run(['pnpm','exec','vitest','run','--bail','1',*m['testy']],cwd=W,capture_output=True,text=True)
    finally: open(f,'w').write(s)
    print(n,'przechodzi' if r.returncode==0 else 'pada' if 'AssertionError' in r.stdout+r.stderr else 'BLAD',flush=True)
