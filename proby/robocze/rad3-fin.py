import json,statistics as st
S='/tmp/claude-0/s/999399459739/scratchpad/'
K=lambda r:(r['route'],r['s'],r['seed'],r['dens'],r.get('next'),r.get('wreck'))
def rd(*fs):
    d={}
    for f in fs:
        for l in open(S+f): r=json.loads(l); d.setdefault(K(r),r)
    return d
sets=[('podstawowy','rad2-n-base.out','rad3-fn.out'),('drugie wezw','rad2-p-base.out','rad3-fp.out'),('dodatkowe','rad2-n2-base.out','rad3-fq.out'),('wrak','rad2-q-base.out','rad3-fq.out'),('kontroli 104','v-rad2-all-base.out','rad3-fs.out'),('Grafa 220 x24','rad3-gr-base.out','rad3-fs.out')]
B={};P={}
def row(n,b,p):
    ks=[k for k in b if k in p]
    def s(c):
        u=[x for k in ks for x in c[k]['units']]; h=[x for k in ks for x in c[k]['hits'] if x['stage']=='respond']
        tr=[x['kJ'] for x in h if isinstance(x['who'],dict)]; sd=[(x['kJ'],x['who']['as'],x['who']['r']) for x in h if isinstance(x['who'],dict) and x['who']['v']<1]; w=[x['kJ'] for x in h if x['who']=='wall']; q=[x['kJ'] for x in h if x['who']=='?']
        return f"przej {len(u)} doj {sum(x['arr']>=0 for x in u)} >60 {sum(x['longest']>60 for x in u)} ruch {len(tr)}/{max(tr or [0])} stoj {len(sd)} sciana {len(w)}/{max(w or [0])} ? {len(q)}/{max(q or [0])} off {sum(x['off'] for x in u):.1f}"
    A=[(x['arr'],y['arr']) for k in ks for x,y in zip(b[k]['units'],p[k]['units']) if x['arr']>=0 and y['arr']>=0]
    a,c=[x for x,_ in A],[y for _,y in A]
    print(n,len(ks)); print('  przed',s(b)); print('  po   ',s(p)); print('  med %d: %.1f -> %.1f %+.1f%% suma %+.1f%%'%(len(A),st.median(a),st.median(c),100*(st.median(c)/st.median(a)-1),100*(sum(c)/sum(a)-1)))
for n,x,y in sets:
    b,p=rd(x),rd(y); row(n,b,p)
    for k in b:
        if k in p: B.setdefault(k,b[k]);P.setdefault(k,p[k])
    if n=='wrak': row('AUTOR RAZEM',B,P)
row('WSZYSTKO',B,P)
ks=list(B)
print('ruch po:'); 
for k in ks:
    for h in P[k]['hits']:
        if h['stage']=='respond' and isinstance(h['who'],dict): print('  ',k,h['t'],h['S'],h['kJ'],h['who'],h.get('fwd'),h.get('right'))
for k in ks:
    for x,y in zip(B[k]['units'],P[k]['units']):
        if (x['arr']>=0)!=(y['arr']>=0) or y['longest']>60: print('  doj',k,x['arr'],y['arr'],'stal',x['longest'],y['longest'],y['where'] and y['where']['S'])
for rt in sorted({k[0] for k in ks}):
    A=[(x['arr'],y['arr']) for k in ks if k[0]==rt for x,y in zip(B[k]['units'],P[k]['units']) if x['arr']>=0 and y['arr']>=0]
    print('trasa',rt,len(A),'%.1f -> %.1f'%(st.median(a for a,_ in A),st.median(c for _,c in A)))
r=lambda c:[h['kJ'] for k in ks for h in c[k]['hits'] if h['stage']=='return']
print('powroty',len(r(B)),max(r(B) or [0]),len(r(P)),max(r(P) or [0]))
