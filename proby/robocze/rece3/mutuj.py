# mutuj.py <od> <do>: mutacje z pliku na kopii rece3-foto, vitest --bail 1
import json,subprocess,sys,time
W='/tmp/claude-0/s/999399459739/scratchpad/rece3-foto'; S='/tmp/claude-0/s/999399459739/scratchpad/rece3/'
ms=json.load(open(W+'/docs/mutacje/rece-w-ciele.json'))['mutacje']; a,b=int(sys.argv[1]),int(sys.argv[2]); t0=time.time()
for i,m in list(enumerate(ms))[a:b]:
    f=W+'/'+m['plik']; s=open(f).read(); assert s.count(m['tekst'])==1,m['nazwa']
    t=time.time()
    try:
        open(f,'w').write(s.replace(m['tekst'],m['zamiana']))
        r=subprocess.run(['pnpm','exec','vitest','run','--bail','1',*m['testy']],cwd=W,capture_output=True,text=True)
    finally: open(f,'w').write(s)
    o=r.stdout+r.stderr; pad='AssertionError' in o; ok=(r.returncode==0)
    w='pada' if pad and not ok else 'przechodzi' if ok else 'BLAD'
    open(S+'mutuj.txt','a').write(f"{i}\t{w}\t{m.get('oczekiwanie','pada')}\t{m['nazwa']}\t{time.time()-t:.0f}s\n")
