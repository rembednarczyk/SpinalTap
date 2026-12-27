import sys,collections
S='/tmp/claude-0/s/999399459739/scratchpad/v-nogi4-'
n,a,b=sys.argv[1:4]
nk=4
rd=lambda w:{tuple(l.split('|')[:nk]):l.strip().split('|')[nk:] for l in open(S+n+'-'+w+'.txt') if l.count('|')>=10}
A,B=rd(a),rd(b); g=collections.defaultdict(list); f=float
for k in A:
    if k in B: g[(k[0],'man' if k[2][:3]=='man' else k[2] if n[:3]=='gra' else 'seki',k[1])].append((k,A[k],B[k]))
tot=collections.defaultdict(lambda:[0,0,0,0,0,0,0])
print('kolumny: glowa | noga caly | noga po ruszeniu | slizg ;',a,'/',b)
for c,v in g.items():
    mx=lambda i:f"{max(f(x[1][i]) for x in v):.1f}/{max(f(x[2][i]) for x in v):.1f}"
    o=[sum(max(f(x[j][0]),f(x[j][1]))>15 for x in v) for j in (1,2)]
    w=[x for x in v if max(f(x[2][0]),f(x[2][1]))>max(15,max(f(x[1][0]),f(x[1][1]))+1)]
    lw=[x for x in v if f(x[2][2])>max(15,f(x[1][2])+1)]; lo=[sum(f(x[j][2])>15 for x in v) for j in (1,2)]
    t=tot[c[:2]]; t[4]+=lo[0]; t[5]+=lo[1]; t[6]+=len(lw); t[0]+=len(v); t[1]+=o[0]; t[2]+=o[1]; t[3]+=len(w)
    if '-v' in sys.argv or o[1] or lw: 
        m=max(v,key=lambda x:max(f(x[2][0]),f(x[2][1]))); print(*c,'n',len(v),'>15:',*o,'gorsze',len(w),mx(0),mx(1),mx(2),mx(5),'| najg.',m[0][2:],m[1][:4],'->',m[2][:4])
print()
for c,t in tot.items(): print(c,'n',t[0],'ponad 15:',t[1],'/',t[2],'gorsze od',a,t[3],'| po ruszeniu:',t[4],'/',t[5],'gorsze',t[6])
