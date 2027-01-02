import json,sys
# kw-gr.py main stare nowe: grupy, kolano i biodra main|stare|nowe
P='/tmp/claude-0/s/999399459739/scratchpad/pm/kucanie/'
b,o,n=[json.load(open(P+f)) for f in sys.argv[1:4]];g={}
for k in [k for k in n if k in b and k in o]: w=k.split('|'); g.setdefault((w[0],w[1],w[4],w[2]),[]).append(k)
S=lambda d,ks,i:max(d[k][i] for k in ks)
for q,ks in sorted(g.items(),key=lambda x:(x[0][2],x[0][3],int(x[0][1]))): print('/'.join(q).ljust(18),'kol %.1f %.1f %.1f x%.2f>x%.2f'%(*[S(d,ks,0) for d in (b,o,n)],S(o,ks,0)/S(b,ks,0),S(n,ks,0)/S(b,ks,0)),'bio %.1f %.1f %.1f'%tuple(S(d,ks,1) for d in (b,o,n)),'kost %.1f %.1f %.1f'%tuple(S(d,ks,2) for d in (b,o,n)),'szarp %.1f %.1f %.1f'%tuple(S(d,ks,5) for d in (b,o,n)))
print('kolano >1,1:',*[sum(S(d,ks,0)>1.1*S(b,ks,0) for ks in g.values()) for d in (o,n)],'biodra >1,1:',*[sum(S(d,ks,1)>1.1*S(b,ks,1) for ks in g.values()) for d in (o,n)],'z',len(g),'maks kol',*[max(S(d,ks,0) for ks in g.values()) for d in (b,o,n)],'ponad main bezwzgl. cm',*[round(max(S(d,ks,0)-S(b,ks,0) for ks in g.values()),1) for d in (o,n)])
