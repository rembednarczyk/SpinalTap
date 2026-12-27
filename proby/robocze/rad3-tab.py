import json,sys,statistics as st
S='/tmp/claude-0/s/999399459739/scratchpad/'
K=lambda r:(r['route'],r['s'],r['seed'],r['dens'],r.get('next'),r.get('wreck'))
def rd(fs):
    d={}
    for f in fs:
        for l in open(S+f):
            r=json.loads(l); d.setdefault(K(r),r)
    return d
def row(b,p,name,verbose=True):
    ks=[k for k in b if k in p]; A=[];B=[]
    o={}
    for n,c in(('przed',b),('po',p)):
        u=[x for k in ks for x in c[k]['units']]
        h=[(k,x) for k in ks for x in c[k]['hits'] if x['stage']=='respond']
        tr=[(k,x) for k,x in h if isinstance(x['who'],dict)]; w=[(k,x) for k,x in h if not isinstance(x['who'],dict)]
        o[n]=(len(u),sum(x['arr']>=0 for x in u),sum(x['longest']>60 for x in u),len(tr),max([x['kJ'] for _,x in tr] or [0]),sum(x['who']['v']<1 for _,x in tr),len(w),max([x['kJ'] for _,x in w] or [0]),round(sum(x['off'] for x in u),1))
        if verbose and n=='po':
            for k,x in tr: print('   ruch',k,x['S'],x['kJ'],x['who'],'as',x['aside'],'lat',x['lat'],'fwd',x.get('fwd'),x.get('right'))
            for k in ks:
                for x,y in zip(b[k]['units'],p[k]['units']):
                    if (x['arr']>=0)!=(y['arr']>=0) : print('   dojazd',k,x['arr'],y['arr'],y['longest'],y['where'] and y['where']['S'])
    for k in ks:
        for x,y in zip(b[k]['units'],p[k]['units']):
            if x['arr']>=0 and y['arr']>=0: A.append(x['arr']);B.append(y['arr'])
    print(name,len(ks),'przej/dojazd/>60/ruch/max/stoj/sciany/max/off'); print('  przed',o['przed']); print('  po   ',o['po'])
    if A: print('  mediana %d par: %.2f -> %.2f (%.1f%%), suma %.0f -> %.0f'%(len(A),st.median(A),st.median(B),100*(st.median(B)/st.median(A)-1),sum(A),sum(B)))
if __name__=='__main__':
    b=rd(sys.argv[2].split(','));p=rd(sys.argv[3].split(',')); row(b,p,sys.argv[1])
