import re,json
R='/home/user/SpinalTap/.claude/worktrees/malunek/'
E='packages/engine/'
T=lambda *n:[E+'test/'+x+'.test.ts' for x in n]
SH=T('wall-wear','wall-stucco','wall-coat','wall-net','wall-inserts','wall-spots')
PL=T('facade2077-inserts','facade2077-room','wall-inserts','wall-net','wall-spots')
NAMES={}
muts=[]
def fmt(x):
    s=('%.8f'%x).rstrip('0').rstrip('.')
    return s if s not in('-0','') else '0'
def uniq(src,a,b):
    """najkrótszy wycinek wokół [a,b) występujący raz"""
    l,r=a,b
    while src.count(src[l:r])!=1:
        l=max(0,l-1); 
        if src.count(src[l:r])==1: break
        r=min(len(src),r+1)
    # do granic słowa
    while l>0 and re.match(r'[\w.]',src[l-1]): l-=1
    while r<len(src) and re.match(r'[\w.]',src[r]): r+=1
    return l,r
def num(path,src,a,b,label,tests,facs=(0.5,3)):
    v=float(src[a:b]); l,r=uniq(src,a,b)
    for k in facs:
        n=v*k if v!=0 else (-1 if k<1 else 1)
        if v!=0 and v==int(v) and '.' not in src[a:b] and k==0.5: n=int(-(-v//2)) if v!=1 else 0
        if n==v: continue
        muts.append(dict(nazwa=f"{label} ×{k}" if v!=0 else f"{label} {'-1' if k<1 else '1'}",plik=path,tekst=src[l:r],zamiana=src[l:a]+fmt(n)+src[b:r],oczekiwanie='pada',testy=tests))
def table(fn,name,tests,skip=()):
    path=E+'src/'+fn; src=open(R+path).read()
    m=re.search(r'export const '+name+r' = \{',src); i=m.end(); d=1; j=i
    while d: d+={'{':1,'}':-1}.get(src[j],0); j+=1
    seg=src[i:j-1]
    clean=re.sub(r'/\*[\s\S]*?\*/|"[^"]*"',lambda m:' '*len(m.group(0)),seg)
    stack=[];key='';idx=0;depth=0
    for m in re.finditer(r'(\w+)\s*:|(\{)|(\})|(\[)|(\])|(-?\d+\.?\d*)',clean):
        if m.group(1): key=m.group(1); idx=0
        elif m.group(2): stack.append(key)
        elif m.group(3): stack and stack.pop()
        elif m.group(4): depth=1; idx=0
        elif m.group(5): depth=0
        else:
            lab='.'.join(stack+[key])+(f'[{idx}]' if depth else ''); idx+=1
            if lab in skip: continue
            num(path,src,i+m.start(),i+m.end(),f'{name}.{lab}',tests)
def nums(fn,anchor,tests,label,which=None,facs=(0.5,3)):
    """liczby w jednym wycinku źródła (anchor występuje raz)"""
    path=E+'src/'+fn; src=open(R+path).read()
    assert src.count(anchor)==1,(fn,anchor,src.count(anchor))
    o=src.index(anchor)
    for n,m in enumerate(re.finditer(r'(?<![\w.#])\d+\.?\d*(?![\w.])',anchor)):
        if which is not None and n not in which: continue
        num(path,src,o+m.start(),o+m.end(),f'{label} #{n} ({m.group(0)})',tests,facs)
def sub(fn,a,b,label,tests,exp='pada'):
    path=E+'src/'+fn; src=open(R+path).read()
    assert src.count(a)==1,(fn,a,src.count(a))
    muts.append(dict(nazwa=label,plik=path,tekst=a,zamiana=b,oczekiwanie=exp,testy=tests))
exec(open('/tmp/claude-0/s/999399459739/scratchpad/p3a3a-fz-lista.py').read())
seen=set();out=[]
for m in muts:
    if m['nazwa'] in seen: m['nazwa']+=' (2)'
    assert m['nazwa'] not in seen,m['nazwa']
    seen.add(m['nazwa']); out.append(m)
json.dump(dict(opis='ADR-0143 P3a-3 porcja a: ściany centrum (zużycie, pędzel, sieć w polach, bonie, wstawki elektroniczne), progi z obu stron i miejsca podłączenia',testy=SH+T('facade2077-inserts','facade2077-room','facade2077','city-look-wiring','wall-worn-pixel'),mutacje=out),open('/tmp/claude-0/s/999399459739/scratchpad/p3a3a-fz-gen.json','w'),ensure_ascii=False,indent=1)
open('/tmp/claude-0/s/999399459739/scratchpad/p3a3a-fz-gen.json','a').write('\n')
print(len(out))
