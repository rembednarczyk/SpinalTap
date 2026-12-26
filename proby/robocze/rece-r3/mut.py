import json,subprocess,sys,os
W=sys.argv[1]; out=sys.argv[2]; part=int(sys.argv[3]); of=int(sys.argv[4])
only=sys.argv[5].split('|') if len(sys.argv)>5 else None
ms=json.load(open(W+'/docs/mutacje/rece-w-ciele.json'))['mutacje'][-43:]
def pat(n):
    if n.startswith('JOGS'): return 'of the way in'
    if n.startswith('LIMPS') or n.startswith('ranny idzie') or n.startswith('ranny biegnie'): return 'limping'
    if n.startswith('przeład'): return 'reloading'
    if n.startswith('JOG_EASE'): return 'setting off'
    if 'pistolet' in n: return 'pistol'
    if n.startswith('ranny staje'): return 'coming to a stand'
    return '^(?!.*(limping)).*'
for i,m in enumerate(ms):
    if i%of!=part or (only and m['nazwa'] not in only): continue
    f=W+'/'+m['plik']; src=open(f).read(); assert src.count(m['tekst'])==1,m['nazwa']
    open(f,'w').write(src.replace(m['tekst'],m['zamiana']))
    try:
        r=subprocess.run(['pnpm','exec','vitest','run',*m['testy'],'--bail','1','-t',pat(m['nazwa'])],cwd=W,capture_output=True,text=True,env={**os.environ,'VITEST_MAX_WORKERS':'1'},timeout=900)
        t=r.stdout+r.stderr
        a=[l.strip()[:150] for l in t.split('\n') if 'AssertionError' in l or 'TypeError' in l or 'timed out' in l][:1]
        n=[l.strip() for l in t.split('\n') if '×' in l][:1]
        print('PADA' if r.returncode else 'PRZECHODZI',m['nazwa'],n,a,file=open(out,'a'),flush=True)
    finally: open(f,'w').write(src)
print('KONIEC',file=open(out,'a'))
