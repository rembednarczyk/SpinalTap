import json,re,sys
T=json.load(open('/home/user/SpinalTap/.claude/worktrees/wybor/tools/test-time/data/file-times.json'))['files']
t=lambda f:T.get(f,1300)/1000
L=json.load(open('dump-last.json')); C=json.load(open('dump-ci.json'))
F=[x for x in json.load(open('fails.json')) if not x['timeout']]
DIRS=[(r'^(packages|tools)/[^/]+/(src|test)/',['tools/mapa/test/mapa.test.ts','tools/test-related/test/select.test.ts']),(r'^tools/[^/]+\.py$|^tools/garments/',['tools/mesh-tools/test/python-selftests.test.ts'])]
def dirs(d): return {x for r,ts in DIRS if any(re.search(r,c) for c in d['changed']) for x in ts}
def pol(d,near,far,budget=1e9,share=None,D=True):
    ch=set(d['chosen']); base=sum(map(t,ch))
    if D: ch|=dirs(d)
    ex=0
    lim=budget if share is None else max(share*base,budget)
    for f in d['tests']:
        if f in ch or t(f)>near: continue
        if ex+t(f)>lim: continue
        ex+=t(f); ch.add(f)
    for f in sorted(d['far'],key=lambda f:(t(f),d['far'][f])):
        if f in ch or t(f)>far: continue
        if ex+t(f)>lim: break
        ex+=t(f); ch.add(f)
    return ch
def run(name,*a,**k):
    miss=[]
    for x in F:
        d=C[x['sha'][:9]]
        if x['file'] not in pol(d,*a,**k): miss.append(x['file'].split('/')[-1][:18])
    r=[]; b5=n5=0
    for i,d in enumerate(L.values()):
        b=sum(map(t,d['chosen'])); n=sum(map(t,pol(d,*a,**k))); r.append('%d->%d(%+d%%)'%(b,n,100*(n/b-1)))
        if i<5: b5+=b;n5+=n
    cb=sum(sum(map(t,d['chosen'])) for d in C.values()); cn=sum(sum(map(t,pol(d,*a,**k))) for d in C.values())
    print(name,a,k,'caught',len(F)-len(miss),'/',len(F),'last5 %+.0f%% ci %+.0f%%'%(100*(n5/b5-1),100*(cn/cb-1)),' '.join(r[:5]),'| miss',' '.join(miss))
if __name__=='__main__':
    run('old',0,0,D=False)
    run('dirs',0,0)
    for n,f in [(1,0),(3,0),(5,0),(5,.1),(5,.3),(5,.5),(10,.3),(15,.3)]: run('p',n,f)
    for b in (60,100,150): run('b',5,.3,b); run('b',15,.3,b)
