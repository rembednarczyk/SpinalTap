import sys;sys.path.insert(0,sys.argv[1])
from topo_osm import *
k=821985787;print(ways[k][1],[tuple(round(c,1) for c in nodes[n]) for n in ways[k][0]])
import runpy
b=runpy.run_path(sys.argv[1]+'/topo-b.py',run_name='x')
for r in routes:
    if r['street']=='Cerkiewna' and r.get('then'):
        l=line(r['id']);print(r['id'],[(round(x,1),round(z,1)) for x,z in l if abs(x-908)<15 and abs(z-340)<16])
# 12 koncow
for nm,x,z in [("Kowalska",568,160),("Plac Zamkowy",740,281),("Podwale",760,-3),("Wodopojna",349,-47),("Zeslancow",-94,230),("Leczynska",2659,94),("Kalinow",2361,431),("Zolnierzy",-123,49),("Kosciuszki",12,-189),("Niecala",84,309),("Bajkowskiego",401,27)]:
    print('\n##',nm,x,z)
    for k,(d,c) in b['near']((x,z),None,18).items():
        t=hw[k][1];ps=[nodes[n] for n in hw[k][0]];print('  ',d,k,tg(t),[tuple(round(c) for c in p) for p in (ps[0],ps[-1])])
    for n in byn:
        if n in nodes and math.hypot(nodes[n][0]-x,nodes[n][1]-z)<18 and len([1 for k in byn[n] if hw[k][1]['highway'] not in('footway','path','steps','cycleway')])>1: print('   wezel',n,tuple(round(c) for c in nodes[n]),byn[n],ntags.get(n))
    for i,r in enumerate(routes):
        if r['use']!='cars': continue
        l=line(r['id']);c=b['cum'](l);m=min((segd((x,z),p,q),j) for j,(p,q) in enumerate(zip(l,l[1:])))
        if m[0]<25:
            p,q=l[m[1]],l[m[1]+1];print('   trasa',i,r['id'][-60:],'d',round(m[0],1),'s',round(c[m[1]]),'/',round(c[-1]),'kier',round(q[0]-p[0],1),round(q[1]-p[1],1),'koniec',tuple(round(v) for v in l[-1]),'start',tuple(round(v) for v in l[0]),'then' if r.get('then') else '')
