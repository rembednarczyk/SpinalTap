import collections,sys
S='/tmp/claude-0/s/999399459739/scratchpad/v-nogi4-'
n,a,b=sys.argv[1:4]
rd=lambda w:{tuple(l.split('|')[:4]):l.strip().split('|')[4:] for l in open(S+n+'-'+w+'.txt') if l.count('|')>=10}
A,B=rd(a),rd(b); g=collections.defaultdict(list)
for k in A:
    if k in B: g[(k[0],k[1].split(' 4+')[0].split(' 3+')[0].rstrip('0123456789 '))].append((float(A[k][1]),float(B[k][1]),float(A[k][2]),float(B[k][2]),float(A[k][0]),float(B[k][0]),A[k][6],k))
print(a,'/',b)
for c,v in g.items(): print(c,len(v),'puszcz %.1f/%.1f po %.1f/%.1f glowa %.1f/%.1f'%tuple(max(x[i] for x in v) for i in range(6)),'>15 po',sum(x[2]>15 for x in v),sum(x[3]>15 for x in v),'gorsze >15 o 1cm',sum(x[3]>max(15,x[2]+1) for x in v),sorted({x[6] for x in v}))
