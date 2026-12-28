import re,sys,json
S='/tmp/claude-0/s/999399459739/scratchpad/'
n=sys.argv[1]
runs=[];last=1e9
for l in open(S+'rad6-%s.tr'%n):
    t=float(l.split()[0])
    if t<last-1: runs.append([])
    last=t; runs[-1].append((t,l.rstrip()))
for a in sys.argv[2:]:
    p=a.split(',');i=int(p[0]);st=int(p[3]) if len(p)>3 else 2
    print('--- run',i)
    for k,(t,l) in enumerate([x for x in runs[i] if float(p[1])<=x[0]<=float(p[2])]):
        if k%st==0: print(l if len(p)>4 else re.sub(r' \|.*','',l).replace(' besP Infinity',''))
