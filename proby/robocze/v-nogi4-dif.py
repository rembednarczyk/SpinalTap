import sys,collections
S='/tmp/claude-0/s/999399459739/scratchpad/v-nogi4-'
n=sys.argv[1]
rd=lambda w:{tuple(l.split('|')[:5]):list(map(float,l.strip().split('|')[5:])) for l in open(S+n+'-'+w+'.txt') if l.count('|')==12}
A,B=rd('old'),rd('wt'); K=[k for k in A if k in B]
d=[k for k in K if A[k]!=B[k]]; print(n,'wspolnych',len(K),'roznych',len(d))
g=collections.defaultdict(list)
for k in d: g[(k[1],k[2],k[3][:3])].append((A[k],B[k]))
for c,v in g.items():
    m=lambda i:'%.1f/%.1f'%(max(x[0][i] for x in v),max(x[1][i] for x in v))
    print(*c,len(v),'glowa',m(0),'noga',m(1),'slizg',m(4),'sr %.0f/%.0f'%(sum(x[0][4] for x in v)/len(v),sum(x[1][4] for x in v)/len(v)),'>15',sum(max(x[0][:2])>15 for x in v),sum(max(x[1][:2])>15 for x in v))
w=[k for k in K if max(B[k][:2])>max(15,max(A[k][:2])+1)]; print('gorsze >15:',len(w),w[:6],[(A[k][:2],B[k][:2]) for k in w[:6]])
