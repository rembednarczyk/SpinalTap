import json,sys,statistics as st
S='/tmp/claude-0/s/999399459739/scratchpad/'
K=lambda r:(r['route'],r['s'],r['seed'],r['dens'],r.get('next'),r.get('wreck'),r.get('her'))
def L(fs):
    d={}
    for f in fs.split(','):
        for l in open(S+f):
            r=json.loads(l)
            if r.get('none'): print('none',f,K(r)); continue
            if K(r) in d and d[K(r)]['h']!=r['h']: print('dup inny hash',f,K(r))
            d[K(r)]=r
    return d
A,B=L(sys.argv[1]),L(sys.argv[2])
ks=[k for k in A if k in B]; print('wspolne',len(ks),'A',len(A),'B',len(B))
def sm(d,ks):
    u=[x for k in ks for x in d[k]['units']]
    arr=[x['arr'] for x in u if x['arr']>=0]; h=[(x,k) for k in ks for x in d[k]['hits']]
    kind=lambda w:'ruch' if isinstance(w,dict) else w
    o={}
    for x,k in h:
        e=o.setdefault(kind(x['who']),[0,0]); e[0]+=1; e[1]=max(e[1],x['kJ'])
    return dict(jedn=len(u),dojazd=len(arr),med=st.median(arr) if arr else None,suma=round(sum(arr),1),post60=sum(x['longest']>60 for x in u),najdl=max([x['longest'] for x in u] or [0]),poza=round(sum(x['off'] for x in u),1),hits=o)
print('A',sm(A,ks)); print('B',sm(B,ks)); print('identyczne',sum(A[k]['h']==B[k]['h'] for k in ks))
if len(sys.argv)>3:
    import collections
    g=collections.defaultdict(list)
    for k in ks: g[(k[0],k[1],k[4],k[5])].append(k)
    for q,v in g.items(): print(q,len(v),'id',sum(A[k]['h']==B[k]['h'] for k in v)); print('   A',sm(A,v)); print('   B',sm(B,v))
if len(sys.argv)>4:
    for k in ks:
        if A[k]['h']==B[k]['h']: continue
        f=lambda d:[(x['arr'],x['longest'],x['off']) for x in d[k]['units']]
        g=lambda d:[(('ruch' if isinstance(h['who'],dict) else h['who']),h['kJ'],h['S'],h['stage']) for h in d[k]['hits']]
        print(k,'A',f(A),g(A),'B',f(B),g(B))
