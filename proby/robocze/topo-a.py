import sys;sys.path.insert(0,sys.argv[1])
from topo_osm import *
print(len(hw),'highways; restrictions:')
for k,(mem,t) in restr.items(): print(k,t.get('restriction'),mem,t.get('except'))
for l in open('/tmp/claude-0/s/999399459739/scratchpad/skrety/kurator-41.txt'):
    m=re.match(r'(\d+)\. (.*?) \((-?\d+); (-?\d+)\) → (.*?), (.*?), promień ([\d.]+).*OSM (\d+) → (\d+)',l)
    if not m: continue
    i,a,x,z,b,how,r,wa,wb=m.groups();p=(int(x),int(z));wa=int(wa);wb=int(wb)
    print(f'\n== {i}. {a} {p} -> {b} {how} r{r}')
    for w_ in (wa,wb):
        print('  ',w_,tg(ways[w_][1]) if w_ in ways else 'BRAK W DANYCH', round(wd(p,w_),1) if w_ in ways else '')
    if wa in ways and wb in ways:
        sh=set(ways[wa][0])&set(ways[wb][0])
        print('   wspolne wezly',[(n,tuple(round(c) for c in nodes[n]),ntags.get(n,{}).get('highway')) for n in sh])
    na=sorted((round(math.hypot(nodes[n][0]-p[0],nodes[n][1]-p[1]),1),n,sorted({(k,hw[k][1].get('name',hw[k][1]['highway'])) for k in byn[n]})) for n in byn if n in nodes and len(byn[n])>1 and math.hypot(nodes[n][0]-p[0],nodes[n][1]-p[1])<16 and sum(hw[k][1]['highway'] not in('footway','path','steps','cycleway') for k in byn[n])>1)
    for q in na[:3]: print('   wezel',q)
