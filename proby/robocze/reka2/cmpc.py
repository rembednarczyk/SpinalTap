import json,sys
R='/tmp/claude-0/s/999399459739/scratchpad/reka2/'
a=json.load(open(R+sys.argv[1]));b=json.load(open(R+'out2-b-1.json'));z=json.load(open(R+'out2-b-0.json'));D=lambda p,q:sum((x-y)**2 for x,y in zip(p,q))**.5
for k in a:
    v=[(round((p['d'][i]-q['d'][i])*1000,1),'LPlp'[i],p['i']) for p,q in zip(a[k],b[k]) for i in range(4)]
    f=lambda d:max(D(p['w'][h],q['w'][h]) for p,q in zip(d[k],d[k][1:]) for h in(0,1) if q['seg']==1)*100
    print(k,max(v),'klatek',sum(x[0]>3 for x in v),'low %.1f krok %.1f byl %.1f'%(min(min(p['low']) for p in a[k] if p['seg']==1)*100,f(a),f(z)))
