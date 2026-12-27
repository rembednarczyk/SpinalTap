import json,sys,statistics as st,collections
S='/tmp/claude-0/s/999399459739/scratchpad/'
K=lambda r:(r['route'],r['s'],r['seed'],r['dens'],r.get('wreck'))
n=sys.argv[1]
b,p=[{K(json.loads(l)):json.loads(l) for l in open(S+f'v-rad3-{n}-{v}.out')} for v in('base','head')]
def s(c,ks):
    u=[x for k in ks for x in c[k]['units']]; h=[x for k in ks for x in c[k]['hits'] if x['stage']=='respond']
    tr=[x['kJ'] for x in h if isinstance(x['who'],dict)];sd=[x['kJ'] for x in h if isinstance(x['who'],dict) and x['who']['v']<1];w=[x['kJ'] for x in h if x['who']=='wall'];q=[x['kJ'] for x in h if x['who'] in('?','unit','car')]
    return f"przej {len(u)} doj {sum(x['arr']>=0 for x in u)} >60 {sum(x['longest']>60 for x in u)} ruch {len(tr)}/{max(tr or [0])} stoj {len(sd)}/{max(sd or [0])} sciana {len(w)}/{max(w or [0])} inne {len(q)}/{max(q or [0])} off {sum(x['off'] for x in u):.1f} bezciala {sum(x['arr']>=0 and x['body']<1 for x in u)}"
def row(t,ks):
    A=[(x['arr'],y['arr']) for k in ks for x,y in zip(b[k]['units'],p[k]['units']) if x['arr']>=0 and y['arr']>=0]
    print(t,len(ks));print('   przed',s(b,ks));print('   po   ',s(p,ks))
    if A: a,c=[x for x,_ in A],[y for _,y in A];print('   med %d: %.1f -> %.1f (%+.1f%%) suma %+.1f%%'%(len(A),st.median(a),st.median(c),100*(st.median(c)/st.median(a)-1),100*(sum(c)/sum(a)-1)))
ks=[k for k in b if k in p]
row('RAZEM '+n,ks)
for r in sorted({k[:2] for k in ks}): row(f'trasa {r}',[k for k in ks if k[:2]==r])
for nm,c in(('PRZED',b),('PO',p)):
    print(nm)
    for k in ks:
        for h in c[k]['hits']: print('  ',k,h['stage'],'t',h['t'],'S',h['S'],h['kJ'],h['who'],'v',h['v'],h.get('fwd'),h.get('right'),'as',h['aside'],'lat',h['lat'])
print('ROZNICE')
for k in ks:
    for x,y in zip(b[k]['units'],p[k]['units']):
        if (x['arr']>=0)!=(y['arr']>=0) or y['longest']>60 or x['longest']>60 or y['off']>1 or abs(x['arr']-y['arr'])>8: print('  ',k,'arr',x['arr'],y['arr'],'stal',x['longest'],y['longest'],y['where'] and y['where']['S'],'off',x['off'],y['off'],y['offs'][:2])
    if len(b[k]['units'])!=len(p[k]['units']): print('  LICZBA',k,len(b[k]['units']),len(p[k]['units']))
