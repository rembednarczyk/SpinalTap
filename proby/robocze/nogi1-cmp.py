import sys
S='/tmp/claude-0/s/999399459739/scratchpad/'
a=open(S+sys.argv[1]).read().split('\n');b=open(S+sys.argv[2]).read().split('\n')
m=[]
for x,y in zip(a,b):
    x=x.split(' ');y=y.split(' ')
    m.append((max(abs(float(p)-float(q)) for u,v in zip(x[4:],y[4:]) for p,q in zip(u.split(','),v.split(','))),' '.join(x[:4])))
m.sort(reverse=True);print(len(a),len(b),m[:6],sum(1 for q in m if q[0]>0.11))
