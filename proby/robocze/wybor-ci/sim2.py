import json,re,sys,math
T=json.load(open('/home/user/SpinalTap/.claude/worktrees/wybor/tools/test-time/data/file-times.json'))['files']
t=lambda f:T.get(f,1300)/1000
load=lambda p:json.load(open(p))
L=load('dump-last.json'); C=load('dump-ci.json')
F=[x for x in load('fails.json') if not x['timeout']]
from sim import dirs
def pol(d,B,fill=0.3,fillB=60,key='time',floor=0,D=True):
    ch=set(d['must'])|{f for f in d['tests'] if d['dist'][f]==0}
    if D: ch|=dirs(d)
    keyf={'time':lambda f:(d['dist'][f],t(f)),'cls':lambda f:(math.floor(d['dist'][f]),t(f)),'score':lambda f:(t(f)**.5*(1+d['dist'][f])),'old':lambda f:0}[key]
    s=0; n=0
    for f in sorted((f for f in d['tests'] if f not in ch),key=keyf):
        if s+t(f)>B and n>=floor: continue
        s+=t(f); n+=1; ch.add(f)
    ex=0
    for f in sorted(d['far'],key=lambda f:(t(f),d['far'][f])):
        if f in ch or t(f)>fill or ex+t(f)>fillB: continue
        ex+=t(f); ch.add(f)
    return ch
def run(*a,**k):
    miss=[x['file'].split('/')[-1][:14]+('!' if x['file'] in C[x['sha'][:9]]['chosen'] else '') for x in F if x['file'] not in pol(C[x['sha'][:9]],*a,**k)]
    tot=lambda D:(sum(sum(map(t,d['chosen'])) for d in D),sum(sum(map(t,pol(d,*a,**k))) for d in D))
    l5=list(L.values())[:5]; A=tot(l5);Al=tot(L.values());Ac=tot(C.values())
    print(a,k,'caught',len(F)-len(miss),'last5 %+.0f%% last11 %+.0f%% ci %+.0f%%'%tuple(100*(y/x-1) for x,y in (A,Al,Ac)),' '.join('%d->%d'%tot([d]) for d in l5),'n',[len(pol(d,*a,**k)) for d in l5],'|',' '.join(miss))
