import json,glob
A='/tmp/claude-0/s/999399459739/scratchpad/radiowoz-zawracanie/'
R=lambda k:{(s,r['name']):r for s in ['stay','new','calls','put','turn','traf','slow','kap'] for f in glob.glob(A+k+'/'+s+'-*.jsonl') for r in map(json.loads,open(f)) if isinstance(r,dict)}
a,b=R('przed'),R('po3'); json.dump(list(a.values()),open(A+'przed.json','w')); json.dump(list(b.values()),open(A+'po3-czesc.json','w'))
n=[k for k in a if k in b]
def st(x,ks): return dict(n=len(ks),doj=sum(x[k]['arr']>=0 for k in ks),p20=sum(x[k]['most']>20 for k in ks),pch=sum(x[k]['push']>.3 for k in ks),ud=sum(bool(x[k]['hits']) for k in ks),kJ05=sum(any(h[0]>=500 for h in x[k]['hits']) for k in ks),kJ2=sum(any(h[0]>=2000 for h in x[k]['hits']) for k in ks))
for s in ['stay','new','calls','put','turn','traf','slow','kap']:
    ks=[k for k in n if k[0]==s]; print(s,'PRZED',st(a,ks),'PO',st(b,ks))
print('RAZEM PRZED',st(a,n),'PO',st(b,n))
c=[k for k in n if a[k]['arr']>=0<=b[k]['arr']]; print('czas wspolnych',len(c),round(sum(a[k]['arr'] for k in c)/len(c),2),round(sum(b[k]['arr'] for k in c)/len(c),2))
print('utracone',[k for k in n if a[k]['arr']>=0>b[k]['arr']]); print('zyskane',len([k for k in n if a[k]['arr']<0<=b[k]['arr']]))
print('dluzej >3 s',[(k[1],a[k]['arr'],b[k]['arr']) for k in c if b[k]['arr']>a[k]['arr']+3][:12])
print('nowe pchniecia',[(k[1],a[k]['push'],b[k]['push']) for k in n if b[k]['push']>.3>=a[k]['push']][:8])
print('postoj >20 po',[(k[0]+':'+k[1],b[k].get('end')) for k in n if b[k]['most']>20 and k[0]!='stay'][:12]); print('stay >20 po',[k[1] for k in n if b[k]['most']>20 and k[0]=='stay'])
print('otarcia po',[(k[1],[(h[0],h[3],h[4],h[5]) for h in b[k]['hits']][:2]) for k in n if any(h[0]>=500 for h in b[k]['hits'])][:14])
