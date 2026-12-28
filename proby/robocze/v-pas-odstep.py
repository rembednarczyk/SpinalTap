import json,math,sys
from collections import defaultdict
S='/tmp/claude-0/s/999399459739/scratchpad/'
def seg(px,pz,a,b):
  dx,dz=b[0]-a[0],b[1]-a[1];L=dx*dx+dz*dz
  t=0 if L==0 else max(0,min(1,((px-a[0])*dx+(pz-a[1])*dz)/L))
  return math.hypot(a[0]+t*dx-px,a[1]+t*dz-pz)
def poly(px,pz,P):
  n=len(P);sg=None;ins=True;m=1e9
  for i in range(n):
    a,b=P[i],P[(i+1)%n];m=min(m,seg(px,pz,a,b))
    c=(b[0]-a[0])*(pz-a[1])-(b[1]-a[1])*(px-a[0])
    if abs(c)>1e-9:
      if sg is None: sg=c>0
      elif (c>0)!=sg: ins=False
  return 0 if ins else m
def run(d):
  D=json.load(open(S+'v-pas-solids-%s.json'%d));grid=defaultdict(list);n=0
  for s in D['solids']:
    ps=s.get('prisms') or [{'pts':[(s['box'][u]['x'],s['box'][v]['z']) for u,v in (('min','min'),('max','min'),('max','max'),('min','max'))],'b':s['box']['min']['y'],'t':s['box']['max']['y']}]
    for p in ps:
      xs=[q[0] for q in p['pts']];zs=[q[1] for q in p['pts']];o=(s,p);n+=1
      for i in range(int((min(xs)-1.4)//8),int((max(xs)+1.4)//8)+1):
        for k in range(int((min(zs)-1.4)//8),int((max(zs)+1.4)//8)+1): grid[i,k].append(o)
  best={}
  for a in D['ax']:
    for s,x,z,y in a['p']:
      for so,p in grid.get((int(x//8),int(z//8)),()):
        if p['t']<=y+0.25 or p['b']>=y+1.5: continue
        r=poly(x,z,p['pts'])
        if r<1.35:
          k=(a['id'],so['id'])
          if k not in best or r<best[k][0]: best[k]=(r,s,x,z,so['what'],so['chunk'],so['slope'])
  return D,best,n
for d in ('base','wt'):
  D,b,n=run(d)
  print('==',d,'solids',len(D['solids']),'prisms',n,'axes',len(D['ax']))
  for lim in (1.12,1.20,1.35): print(' <%.2f'%lim,'routes',len({k[0] for k,v in b.items() if v[0]<lim and k[0][0]=='r'}),'links',len({k[0] for k,v in b.items() if v[0]<lim and k[0][0]=='l'}),'solids',sum(v[0]<lim for v in b.values()))
  g=defaultdict(list)
  for (a,i),v in b.items():
    if v[0]<1.12: g[a].append(v)
  for a in sorted(g): print('  ',a[:85],len(g[a]),['%.2f S%.1f (%.1f,%.1f) %s'%v[:5] for v in sorted(g[a])[:4 if a[0]=='l' or 'cars' in a else 1]])
