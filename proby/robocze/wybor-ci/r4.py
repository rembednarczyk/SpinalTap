import sys,re,collections; sys.path.insert(0,'/tmp/claude-0/s/999399459739/scratchpad/wybor-ci')
from sim3 import *
S2='/tmp/claude-0/s/999399459739/scratchpad/wybor-ci2/'
L=load(S+'dump-last.json');C1=load(S+'dump-ci.json');C2=load(S+'dump-ci2.json')
pr=lambda x:re.search(r'\(#(\d+)\) on base',x['title']).group(1)
F1=[x for x in load(S+'fails.json') if not x['timeout']];F2=[x for x in load(S2+'fails.json') if not x['timeout']]
allF=[(pr(x),x['file']) for x in F1+F2+[y for y in load(S+'fails.json')+load(S2+'fails.json') if y['timeout']]]
prs=collections.defaultdict(set)
for p,f in allF: prs[f].add(p)
def pol2(d,p,B=250,minred=1,boost='dist',redB=0):
    red={f for f,ps in prs.items() if len(ps-{p})>=minred}
    al=set(d['all'])
    ch=set(d['must'])|{f for f in d['tests'] if d['dist'][f]==0}
    ch|={x for r in RD['readers'] if any(re.search(r['reads'],c) for c in d['changed']) for x in r['tests'] if x in al}
    ch|={f for f in d['tests'] if f in RD['guards']}
    s=0
    if redB:
        for f in sorted((f for f in d['far'] if f in red and f not in ch),key=lambda f:(d['dist'].get(f,9),t(f))):
            if s+t(f)>redB: continue
            s+=t(f); ch.add(f)
        s=0
    k={'dist':lambda f:(d['dist'][f],f not in red,t(f)),'none':lambda f:(d['dist'][f],t(f)),'half':lambda f:(d['dist'][f],t(f)/(3 if f in red else 1))}[boost]
    for f in sorted((f for f in d['tests'] if f not in ch),key=k):
        if s+t(f)>B: continue
        s+=t(f); ch.add(f)
    ex=0
    for f in sorted(d['far'],key=lambda f:(t(f),d['far'][f])):
        if f in ch or t(f)>.3 or ex+t(f)>30: continue
        ex+=t(f); ch.add(f)
    return ch
def rep(**k):
    o=[]
    for n,C,F in (('A',C1,F1),('B',C2,F2)):
        U=collections.defaultdict(list)
        for x in F: U[(pr(x),x['file'])].append(x)
        got=sum(x['file'] in pol2(C[x['sha'][:9]],pr(x),**k) for x in F); u=sum(any(x['file'] in pol2(C[x['sha'][:9]],pr(x),**k) for x in v) for v in U.values())
        lost=sum(x['file'] in C[x['sha'][:9]]['chosen'] and x['file'] not in pol2(C[x['sha'][:9]],pr(x),**k) for x in F)
        o.append(f'{n}: {got}/{len(F)} uniq {u}/{len(U)} lost {lost}')
    l5=list(L.values())[:5]; f=lambda D:100*(sum(sum(map(t,pol2(d,'x',**k))) for d in D)/sum(sum(map(t,d['chosen'])) for d in D)-1)
    print(k,o,'last5 %+.0f%% last11 %+.0f%% A %+.0f%% B %+.0f%%'%(f(l5),f(L.values()),f(C1.values()),f(C2.values())))
print(len(prs),'red files', sorted([(len(v),f.split('/')[-1],round(t(f))) for f,v in prs.items() if len(v)>1],reverse=True))
rep(boost='none'); rep(); rep(boost='half'); rep(boost='dist',B=200); rep(minred=2)
for b in (30,60,100): rep(boost='none',redB=b,B=200); rep(boost='none',redB=b,B=250); 
