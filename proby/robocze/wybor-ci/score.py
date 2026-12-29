import json,re,collections
S='/tmp/claude-0/s/999399459739/scratchpad/'
T=json.load(open('/home/user/SpinalTap/.claude/worktrees/wybor/tools/test-time/data/file-times.json'))['files'];t=lambda f:T.get(f,1292)/1000
su=lambda l:sum(map(t,l))
L=json.load(open(S+'wybor-ci/real-last.json'))
def tim(D,ks,keys=('gate','g200','g300')):
    b=sum(su(D[k]['old']) for k in ks); return b,{g:'%+.0f%%'%(100*(sum(su(D[k][g]) for k in ks)/b-1)) for g in keys}
ks=list(L)
print('last5',tim(L,ks[:5]),'last11',tim(L,ks)); 
for k in ks: print(k,len(L[k]['old']),round(su(L[k]['old'])),{g:(len(L[k][g]),round(su(L[k][g]))) for g in ('gate','g200','g300')},L[k]['ms'])
for d in ('wybor-ci','wybor-ci2'):
    try: R=json.load(open(S+d+('/real-ci.json' if d=='wybor-ci' else '/../wybor-ci/real-ci2.json')))
    except Exception as e: print(e); continue
    F=[x for x in json.load(open(S+d+'/fails.json')) if not x['timeout']]
    print(d,'pairs',len(F),{g:sum(x['file'] in R[x['sha'][:9]][g] for x in F) for g in ('old','g200','gate','g300')},tim(R,list(R)))
    pr=lambda x:re.search(r'\(#(\d+)\) on base',x['title']).group(1)
    U={}
    for x in F: U.setdefault((pr(x),x['file']),[]).append(x)
    print(' unique PR x file',len(U),{g:sum(any(x['file'] in R[x['sha'][:9]][g] for x in v) for v in U.values()) for g in ('old','g200','gate','g300')})
    om=[x for x in F if x['file'] not in R[x['sha'][:9]]['old']]
    print(' old missed',len(om),'now caught',sum(x['file'] in R[x['sha'][:9]]['gate'] for x in om),'lost',[(x['sha'][:7],x['file']) for x in F if x['file'] in R[x['sha'][:9]]['old'] and x['file'] not in R[x['sha'][:9]]['gate']])
    for (p,f),v in U.items():
        if not any(f in R[x['sha'][:9]]['gate'] for x in v): print('   still missed',p,f,t(f))
