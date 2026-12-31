import json,struct,sys
S='/tmp/claude-0/s/999399459739/scratchpad/'; P=S+'v-obsada2-t/packages/app/public/models/'
M=json.load(open(P+'manifest.json'))
def names(who):
    u=(M['ganger'] if who=='ganger' else M['cast'][who])['url'].split('/')[-1]
    d=open(P+u,'rb').read(); n=struct.unpack('<I',d[12:16])[0]; j=json.loads(d[20:20+n]); N=j['nodes']; o=[]
    def w(i):
        if 'J_Bip_' in N[i].get('name',''): o.append(N[i]['name'].split('J_Bip_')[1])
        for c in N[i].get('children',[]): w(c)
    for r in j['scenes'][0]['nodes']: w(r)
    return o
b=json.load(open(sys.argv[1]))
fr={'powalony':125,'ogluszony':100,'stopbieg':30,'chod':25,'bieg':25}
for k in sys.argv[2].split(','):
    w,t=k.split('.'); x=b[f'{w} {t}']; n=fr[t]; m=len(x)//n; nm=names(w)
    print(k,'wezly',m//3,'nazwy',len(nm))
    if m//3!=len(nm): nm=[str(i) for i in range(m//3)]
    lo=sorted((min((x[f*m+j*3+1],f) for f in range(n)),nm[j]) for j in range(m//3))[:6]; print('  najnizej',[(round(a[0]*1000),a[1],q) for a,q in lo])
    under=[f for f in range(n) if min(x[f*m+j*3+1] for j in range(m//3))<-0.03]; print('  klatki ponizej -30 mm',under[:1],under[-1:],len(under))
    d=lambda f,j:sum((x[(f+1)*m+j*3+c]-x[f*m+j*3+c])**2 for c in range(3))**.5
    sp=sorted(((d(f,j)-max(d(f-1,j),d(f+1,j)),f,nm[j]) for j in range(m//3) for f in range(1,n-2)),reverse=True)[:7]; print('  szpilki',[(round(a*1000),f,q) for a,f,q in sp])
