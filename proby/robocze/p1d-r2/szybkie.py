# szybkie mutacje w miejscu, przywracane po każdej: python3 szybkie.py od do
import json,subprocess,sys,re
W='/home/user/SpinalTap/.claude/worktrees/farba/'
m=json.load(open(W+'docs/mutacje/adr0143-p1d-farba.json'))['mutacje'][int(sys.argv[1]):int(sys.argv[2])]
for x in m:
    p=W+x['plik']; s=open(p).read(); assert s.count(x['tekst'])==1,x['nazwa']
    try:
        open(p,'w').write(s.replace(x['tekst'],x['zamiana']))
        r=subprocess.run(['timeout','120','pnpm','exec','vitest','run','--maxWorkers=1',*x['testy']],cwd=W,capture_output=True,text=True)
    finally: open(p,'w').write(s)
    f=re.search(r'Tests .*',r.stdout); 
    if r.returncode==0: print('PRZECHODZI',x['nazwa'],flush=True)
    elif not f or 'failed' not in f[0]: print('BEZ TESTU?',x['nazwa'],f and f[0],flush=True)
print('koniec',sys.argv[1:],flush=True)
