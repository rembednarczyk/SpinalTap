import json,statistics as st,sys
S='/tmp/claude-0/s/999399459739/scratchpad/'
L=lambda p:{(r['route'],r['s'],r.get('next'),r.get('wreck'),r['seed']):r for r in map(json.loads,open(S+p)) if not r.get('none')}
def cell(D,kk):
    u1=[D[k]['units'][0]['arr'] for k in kk if D[k]['units']];ok=[x for x in u1 if x>=0]
    u2=[u['arr'] for k in kk for u in D[k]['units'][1:]];ok2=[x for x in u2 if x>=0]
    h=[(x['who'] if isinstance(x['who'],str) else 'ruch',x['kJ'],x['S'],x['stage'][:3]) for k in kk for x in D[k]['hits']]
    return f"doj {len(ok)}/{len(u1)} med {round(st.median(ok),2) if ok else None} sum {sum(ok):.1f} II {len(ok2)}/{len(u2)} med {round(st.median(ok2),2) if ok2 else None} sum {sum(ok2):.1f} poza {sum(u['off'] for k in kk for u in D[k]['units']):.1f} >60 {sum(u['longest']>60 for k in kk for u in D[k]['units'])} uderz {len(h)}: {h} aside {max([abs(u.get('asideMax',0)) for k in kk for u in D[k]['units']] or [0])}"
for a in sys.argv[1:]:
    x,y=a.split(',');A,B=L(x),L(y);ks=[k for k in A if k in B]
    print('##',x,y,len(A),len(B),'par',len(ks))
    for g in dict.fromkeys(k[:4] for k in ks):
        kk=[k for k in ks if k[:4]==g]
        print(g,len(kk),'\n  A',cell(A,kk),'\n  B',cell(B,kk),'\n   ',[(k[4],[u['arr'] for u in A[k]['units']],[u['arr'] for u in B[k]['units']]) for k in kk])
    if ks: print('RAZEM\n  A',cell(A,ks),'\n  B',cell(B,ks))
