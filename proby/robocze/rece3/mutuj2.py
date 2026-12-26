# mutuj2.py: bierze kolejne mutacje bez wyniku, konczy sam przed limitem, po sygnale oddaje plik
import json,subprocess,signal,sys,time
W='/tmp/claude-0/s/999399459739/scratchpad/rece3-foto'; OUT='/tmp/claude-0/s/999399459739/scratchpad/rece3/mutuj2.txt'
signal.signal(signal.SIGTERM,lambda *a: sys.exit(143))
ms=json.load(open(W+'/docs/mutacje/rece-w-ciele.json'))['mutacje']; todo=[*range(100),123,124,111,147]; t0=time.time()
dirty=lambda: subprocess.run(['git','diff','--name-only'],cwd=W,capture_output=True,text=True).stdout.strip()
run=lambda tests: subprocess.run(['pnpm','exec','vitest','run','--bail','1',*tests],cwd=W,capture_output=True,text=True)
try: done={int(l.split('\t')[0]) for l in open(OUT)}
except FileNotFoundError: done=set()
if -1 not in done:
    r=run(sorted({t for m in ms for t in m['testy']})); open(OUT,'a').write(f"{-1 if r.returncode==0 else -2}\tbaza kod {r.returncode}\t\t\n")
    if r.returncode: sys.exit(5)
for i in todo:
    if i in done: continue
    if time.time()-t0>1000: break
    assert not dirty(),dirty()
    m=ms[i]; f=W+'/'+m['plik']; s=open(f).read(); assert s.count(m['tekst'])==1,m['nazwa']; t=time.time()
    try: open(f,'w').write(s.replace(m['tekst'],m['zamiana'])); r=run(m['testy'])
    finally: open(f,'w').write(s)
    o=r.stdout+r.stderr; w='przechodzi' if r.returncode==0 else 'pada' if 'AssertionError' in o else 'pada-wyjatek' if ' FAIL ' in o else 'BLAD'
    open(OUT,'a').write(f"{i}\t{w}\t{m.get('oczekiwanie','pada')}\t{m['nazwa']}\t{time.time()-t:.0f}s\n")
else: sys.exit(0)
sys.exit(7)
