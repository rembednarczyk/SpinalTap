"""Pomiar miejsc graffiti z kafli mapy (graffiti od nowa, 31.12)."""
import json,glob,re,math,collections,sys
R='/home/user/SpinalTap/.claude/worktrees/graffiti/'
T=[(n,k,float(a)) for n,k,a in re.findall(r'name: "([^"]+)", kind: "(\w+)", aspect: ([\d.]+)',open(glob.glob(R+'packages/core/src/world/graffiti-table.generated.ts')[0]).read())] if glob.glob(R+'packages/core/src/world/graffiti-table.generated.ts') else [(n,k,float(a)) for n,k,a in re.findall(r'name: "([^"]+)", kind: "(\w+)", aspect: ([\d.]+)',open(R+'packages/core/src/world/decals.ts').read())]
bud=[];dz={}
for f in glob.glob(R+'packages/app/public/map/*.chunks.json'):
  for c in json.load(open(f))['chunks']:
    dz[c['id']]=c['district']
    for b in c['buildings']:
      o=b['outline'];bud.append((b['id'],b['x'],b['z'],[(b['x']+o[i],b['z']+o[i+1]) for i in range(0,len(o),2)],b.get('listed')))
def seg(p,a,b):
  dx,dz_=b[0]-a[0],b[1]-a[1];l=dx*dx+dz_*dz_ or 1
  t=max(0,min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dz_)/l));return math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dz_)
def dom(p):
  best=(9,None,None)
  for i,x,z,o,l in bud:
    if abs(x-p[0])>90 or abs(z-p[1])>90: continue
    d=min(seg(p,o[k],o[k-1]) for k in range(len(o)))
    if d<best[0]: best=(d,i,l)
  return best
G=[]
for f in sorted(glob.glob(R+'packages/app/public/map/*.props.json')):
  for ch,p in json.load(open(f))['props'].items():
    g=p.get('graffiti',[])
    for i in range(0,len(g),5):
      x,y,z,yaw,v=g[i:i+5];d=v&63
      G.append(dict(ch=ch,dz=dz.get(ch),x=x,y=y,z=z,yaw=yaw,n=T[d][0],k=T[d][1],w=((v>>6)&127)/10,h=((v>>6)&127)/10/T[d][2],lift=((v>>15)&511)/10,band=v>>24&1,age=v>>25&3,hue=v>>27&7,glow=v>>30&1))
if __name__=='__main__':
  print('razem',len(G),collections.Counter(g['dz'] for g in G))
  print(collections.Counter(g['k'] for g in G));print(sorted(collections.Counter(g['n'] for g in G).items(),key=lambda t:-t[1]))
  print('wiek',collections.Counter(g['age'] for g in G),'swieci',sum(g['glow'] for g in G))
  m=[(math.dist((a['x'],a['z']),(b['x'],b['z'])),a['n']) for i,a in enumerate(G) for b in G[i+1:] if a['n']==b['n']]
  print('najblizej ten sam',sorted(m)[:4])
  r=json.load(open(R+'data/nid/register.json'));ids={h['id'] for h in r['houses']};wat={h['id'] for h in r['doubtful']}
  zle=collections.Counter()
  for g in G:
    d,i,l=dom((g['x'],g['z']));g['dom']=i;b=(i or '').split('/')[0]
    if i is None: zle['bez domu']+=1
    if b in ids: zle['rejestr']+=1;print(g['n'],i,d)
    if b in wat: zle['watpliwe']+=1
    if l: zle['listed']+=1
  print('domy z rejestru',len(ids),'watpliwe',len(wat),'listed w kaflach',sum(1 for b in bud if b[4]),'na nich:',dict(zle), 'domow z graffiti',len({g['dom'] for g in G}))
  for n in ('remur','nana','akira','tag-remur','tag-nana','tag-akira','zuraw','karp','zgrzyt'):
    print(n,[(g['x'],g['y'],g['z'],round(g['yaw'],2),g['w'],g['lift'],g['age'],g['dz'],g['dom']) for g in G if g['n']==n][:6])
