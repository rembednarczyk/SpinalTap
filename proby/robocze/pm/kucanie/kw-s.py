import json,sys
P='/tmp/claude-0/s/999399459739/scratchpad/pm/kucanie/'
b=json.load(open(P+'kw-main-seki.json'))
for n in sys.argv[1:]:
    d=json.load(open(P+'kw-%s.json'%n)); g={}
    for k in d: w=k.split('|'); g.setdefault((w[1],w[4],w[2]),[]).append(k)
    out=[];s=0;c=0;h=0
    for q,ks in g.items():
        B=[v for k,v in b.items() if k.startswith('60|%s|%s|'%(q[0],q[2])) and '|%s|'%q[1] in k]
        r=max(d[k][0] for k in ks)/max(v[0] for v in B); s+=r; c+=r>1.1
        h=max(h,max(d[k][1] for k in ks)/max(v[1] for v in B))
        if r>1.1: out.append('%s%s%s %.2f'%(q[0],q[1][0],q[2],r))
    print(n,'śr %.3f ponad %d/%d biodra %.2f'%(s/len(g),c,len(g),h),' '.join(out))
