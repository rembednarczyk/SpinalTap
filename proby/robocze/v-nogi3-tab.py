import sys,collections
S='/tmp/claude-0/s/999399459739/scratchpad/v-nogi3-'
def rd(n): return {tuple(l.split('|')[:5]):list(map(float,l.split('|')[5:])) for l in open(S+n+'.txt') if l.count('|')==12}
t=sys.argv[1]; trees=sys.argv[2:]
R=[rd(w+'-'+t) for w in trees]; g=collections.defaultdict(list)
for k in R[0]:
    if all(k in r for r in R): g[(k[1],k[2],'seki' if k[3][:4]=='seki' else 'man')].append([r[k] for r in R]+[k])
print(' / '.join(trees),'; ponad15 = biegi z noga albo glowa >15 cm; slizg mediana i max; droga kostek')
for c,v in g.items():
    m=lambda i:'/'.join(f"{max(x[j][i] for x in v):.0f}" if i!=0 and i!=1 else f"{max(x[j][i] for x in v):.1f}" for j in range(len(R)))
    med=lambda i:'/'.join(f"{sorted(x[j][i] for x in v)[len(v)//2]:.0f}" for j in range(len(R)))
    ov='/'.join(str(sum(max(x[j][0],x[j][1])>15 for x in v)) for j in range(len(R)))
    print(f"{' '.join(c):34} n{len(v)} >15: {ov:9} glowa {m(0):10} noga {m(1):10} ramie {m(3):7} slizg {med(4)} max {m(4):8} ziemia {m(5)} droga {med(6)} koniec {m(7)}")
