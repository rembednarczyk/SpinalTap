import json,glob
D='/tmp/claude-0/s/999399459739/scratchpad/radiowoz/dom/'
N={}
for fn in glob.glob(D+'r2po/*-[0-9].jsonl'):
    for x in open(fn):
        if x[0]=='{': d=json.loads(x); N[d['name']]=d
P={d['name']:d for d in json.load(open(D+'../przed.json'))['biegi']}
try: O={d['name']:d for d in json.load(open(D+'r2/po-r1.json'))['biegi']}
except FileNotFoundError: O={d['name']:d for d in json.load(open(D+'../po.json'))['biegi']}
def st(X,n): return dict(doj=sum(X[k]['arr']>=0 for k in n),bieg_ud=sum(bool(X[k]['hits']) for k in n),ud2=sum(h[0]>2000 for k in n for h in X[k]['hits']))
for s in ['put','turn','traf','herd','kap','calls','slow','hunt']:
    n=[k for k in N if N[k]['set']==s]
    if not n: continue
    print(s,len(n),*(st(X,n) for X in (P,O,N)),'\n   utr',[k for k in n if P[k]['arr']>=0>N[k]['arr']],'zysk',[k for k in n if N[k]['arr']>=0>P[k]['arr']],'\n   inne niż po r1',[(k,O[k]['arr'],N[k]['arr'],[h[0] for h in O[k]['hits']],[h[0] for h in N[k]['hits']]) for k in n if (O[k]['arr'],O[k]['hits'],O[k].get('push',0))!=(N[k]['arr'],N[k]['hits'],N[k].get('push',0))])
n=[k for k in N if N[k]['set']!='hunt']; print('razem bez pościgu',len(n),*(st(X,n) for X in (P,O,N)))
b=[k for k in n if P[k]['arr']>=0<=N[k]['arr']]; print('czas wspólnych',len(b),sum(P[k]['arr'] for k in b)/len(b),sum(N[k]['arr'] for k in b)/len(b))
print('pchnięcia put+: >0.3 poza bryłą',[sum(X[k].get('push',0)>.3 for k in n if not X[k].get('inBody')) for X in (P,O,N)],'put razem',[sum(X[k].get('push',0)>.3 for k in n if X[k]['set']=='put') for X in (P,O,N)],'cofanie max',[max(X[k].get('rev',0) for k in n) for X in (P,O,N)])
