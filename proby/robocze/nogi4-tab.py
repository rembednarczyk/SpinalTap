import glob,collections
S='/tmp/claude-0/s/999399459739/scratchpad/nogi4-'
V=['main','stare','wt']
rd=lambda w,h,p:{tuple(l.split('|')[1:5]):l.split('|') for l in open(f'{S}{w}-{h}-{p}.znow')}
def full(w,h,p):
    try: return len(rd(w,h,p))==882
    except FileNotFoundError: return False
for h in ['nothing','fists','baton']:
  for grp,ps in [('seki',['seki0','seki1']),('man',[f'man{i}' for i in range(5)])]:
    ps=[p for p in ps if all(full(w,h,p) for w in V)]
    if not ps: continue
    R=[{**{k:v for p in ps for k,v in rd(w,h,p).items()}} for w in V]
    print(f'== {h} {grp} {ps}')
    g=collections.defaultdict(list)
    for k in R[0]: g[k[1]].append(k)
    for c,ks in g.items():
        f=lambda i,col:[float(R[i][k][col]) for k in ks]
        o=lambda i:sum(x>15 for x in f(i,8))
        worse=[(float(R[2][k][8]),float(R[0][k][8]),k) for k in ks if float(R[2][k][8])>max(15,float(R[0][k][8])+1)]
        print(f"{c:9} n{len(ks)} noga(start) "+' / '.join(f'{max(f(i,8)):.1f}' for i in range(3))+' >15: '+'/'.join(str(o(i)) for i in range(3))+' glowa '+' / '.join(f'{max(f(i,5)):.1f}' for i in range(3))+' cala noga '+' / '.join(f'{max(f(i,6)):.1f}' for i in range(3))+' slizg '+' / '.join(f'{max(f(i,9)):.0f}' for i in range(3))+' srednio '+' / '.join(f'{sum(f(i,9))/len(ks):.0f}' for i in range(3))+(f' GORSZE {len(worse)} {max(worse)[0]} vs {max(worse)[1]} {max(worse)[2][2:]}' if worse else ''))
