import json,glob,os,statistics as st
S='/tmp/claude-0/s/999399459739/scratchpad/'
def load(p):
    d={}
    for l in open(S+p):
        r=json.loads(l); d[(r['route'],r['s'],r.get('next') and str(r['next']),r.get('wreck'),r['seed'],r['dens'])]=r
    return d
def cmp(a,b,show=False):
    A,B=load(a),load(b); ks=[k for k in A if k in B]
    print('##',a,b,len(A),len(B),'par',len(ks))
    gs=dict.fromkeys((k[:4]) for k in ks)
    for g in gs:
        kk=[k for k in ks if k[:4]==g]
        o=[]
        for D in (A,B):
            for i in range(max(len(D[k]['units']) for k in kk)):
                v=[D[k]['units'][i]['arr'] for k in kk if len(D[k]['units'])>i]; ok=[x for x in v if x>=0]
                o.append(f"u{i} {len(ok)}/{len(v)} med {st.median(ok) if ok else None} sum {sum(ok):.1f} aside {max(D[k]['units'][i].get('asideMax',0) for k in kk if len(D[k]['units'])>i)} >60 {sum(D[k]['units'][i]['longest']>60 for k in kk if len(D[k]['units'])>i)}")
            o.append(f"off {sum(u['off'] for k in kk for u in D[k]['units']):.1f} hits {sum(len(D[k]['hits']) for k in kk)} maxkJ {max([h['kJ'] for k in kk for h in D[k]['hits']] or [0])}")
        n=len(o)//2
        print(g,'\n   A',' | '.join(o[:n]),'\n   B',' | '.join(o[n:]))
        if show: print('   ',[(k[4],[u['arr'] for u in A[k]['units']],[u['arr'] for u in B[k]['units']]) for k in kk])
    for i in range(3):
        for n,D in(('A',A),('B',B)):
            v=[D[k]['units'][i]['arr'] for k in ks if len(D[k]['units'])>i and D[k]['units'][i]['arr']>=0]
            if v: print('RAZEM',n,'u',i,len(v),'med',round(st.median(v),2),'sum',round(sum(v),1))
import sys
for a in sys.argv[1:]:
    x,y=a.split(','); cmp(x,y,True)
