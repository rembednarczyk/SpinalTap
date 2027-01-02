import json,sys
P='/tmp/claude-0/s/999399459739/scratchpad/pm/kucanie/'
b=json.load(open(P+sys.argv[1]));ro=json.load(open(P+'ro-nowe.json'))
for n in sys.argv[2:]:
    d=json.load(open(P+n)); g={}
    for k in d: w=k.split('|'); g.setdefault((w[0],w[1],w[4],w[2]),[]).append(k)
    A=B=H=0;o=[]; top=0;hip=0
    for q,ks in g.items():
        m=max(b[k][0] for k in ks); hm=max(b[k][1] for k in ks); v=max(d[k][0] for k in ks); h=max(d[k][1] for k in ks)
        s=max([x[0] for k,x in ro.items() if k.split()[0]==q[1] and float(k.split()[2])<=float(q[3])+.01]+[0])
        A+=v>1.1*m; B+=v>1.1*max(m,s); H+=h>1.1*hm; top=max(top,v);hip=max(hip,h)
        if v>1.1*max(m,s): o.append((round(v/m,2),'%s/%s%s%s %.1f main %.1f'%(q[0],q[1],q[2][0],q[3],v,m)))
    print(n,len(g),'kolano>1,1 main:',A,'; > też własny równy krok:',B,'; biodra:',H,'maks kol %.1f bio %.1f'%(top,hip)); print('   ',sorted(o,reverse=True)[:14])
