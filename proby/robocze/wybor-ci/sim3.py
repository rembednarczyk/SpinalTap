import json,re,subprocess
W='/home/user/SpinalTap/.claude/worktrees/wybor/'
S='/tmp/claude-0/s/999399459739/scratchpad/wybor-ci/'
T=json.load(open(W+'tools/test-time/data/file-times.json'))['files']; t=lambda f:T.get(f,1300)/1000
RD=json.load(open(W+'tools/test-related/data/readers.json'))
R=re.compile(r'expect\([^\n]*(?:[tT]ri(?:angle)?s?\b|[tT]riangles|[vV]ert(?:ice|ex)|drawCalls|[bB]udget)[^\n]*\)\.toBeLess')
fs=[f for f in subprocess.check_output(['git','ls-files','packages/engine/test'],text=True,cwd=W).split() if f.endswith('.test.ts')]
MESH={f for f in fs if R.search(open(W+f).read())}
load=lambda p:json.load(open(p))
def pol(d,B=250,fill=.3,fillB=30,readers=True,guards=True,mesh=True,meshmax=1e9,readmax=1e9):
    ch=set(d['must'])|{f for f in d['tests'] if d['dist'][f]==0}
    al=set(d.get('all',[]))
    if readers: ch|={x for r in RD['readers'] if any(re.search(r['reads'],c) for c in d['changed']) for x in r['tests'] if x in al and t(x)<=readmax}
    if guards: ch|={f for f in d['tests'] if f in RD['guards']}
    if mesh: ch|={f for f in d['tests'] if f in MESH and t(f)<=meshmax}
    s=0
    for f in sorted((f for f in d['tests'] if f not in ch),key=lambda f:(d['dist'][f],t(f))):
        if s+t(f)>B: continue
        s+=t(f); ch.add(f)
    ex=0
    for f in sorted(d['far'],key=lambda f:(t(f),d['far'][f])):
        if f in ch or t(f)>fill or ex+t(f)>fillB: continue
        ex+=t(f); ch.add(f)
    return ch
def report(L,C,F,**k):
    miss=[x['file'].split('/')[-1][:16]+('!' if x['file'] in C[x['sha'][:9]]['chosen'] else '') for x in F if x['file'] not in pol(C[x['sha'][:9]],**k)]
    new=sum(1 for x in F if x['file'] not in C[x['sha'][:9]]['chosen'])
    tot=lambda D:(sum(sum(map(t,d['chosen'])) for d in D),sum(sum(map(t,pol(d,**k))) for d in D))
    l5=list(L.values())[:5]; A=tot(l5);Al=tot(L.values());Ac=tot(C.values())
    print(k,'red',len(F),'old missed',new,'now missed',len(miss),'last5 %+.0f%% last11 %+.0f%% ci %+.0f%%'%tuple(100*(y/x-1) for x,y in (A,Al,Ac)),' '.join('%d->%d'%tot([d]) for d in l5),'n',[len(pol(d,**k)) for d in l5],'|',' '.join(miss))
