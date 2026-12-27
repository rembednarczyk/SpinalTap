import collections,sys
S='/tmp/claude-0/s/999399459739/scratchpad/v-nogi3-'
T=sys.argv[2:];h=sys.argv[1]
rd=lambda n:{tuple(l.split('|')[1:5]):l.split('|') for l in open(S+n+'-'+h+'.znow')}
R=[rd(w) for w in T]; g=collections.defaultdict(list)
for k in R[0]: g[(k[0],k[1])].append([(float(r[k][8]),float(r[k][6]),int(r[k][7]),k) for r in R])
print('noga po ponownym wychyleniu:',' / '.join(T)); tot=[0]*len(T); worse=0; n=0
for c,v in g.items():
    o=[sum(x[j][0]>15 for x in v) for j in range(len(T))]; tot=[a+b for a,b in zip(tot,o)]; n+=len(v)
    w=sum(x[-1][0]>max(15,x[0][0]+2) for x in v); worse+=w; whole=sum(x[-1][1]>x[0][1] for x in v)
    if o[-1] or w: m=max(v,key=lambda x:x[-1][0]); print(*c,len(v),'>15:','/'.join(map(str,o)),'max','/'.join(f"{max(x[j][0] for x in v):.1f}" for j in range(len(T))),'galaz gorsza niz main w tej samej fazie',w,'caly przebieg gorszy',whole,'| najgorszy',m[-1][3][2:],m[0][0],'->',m[-1][0])
print('razem',n,'ponad 15:',tot,'gorszych od main i >15:',worse)
