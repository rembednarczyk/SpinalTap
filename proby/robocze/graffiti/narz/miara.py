import json,re,math,collections,sys
S='/tmp/claude-0/s/999399459739/scratchpad/graffiti/';R='/home/user/SpinalTap/.claude/worktrees/graffiti/'
T=[(n,k,float(a)) for n,k,a in re.findall(r'name: "([^"]+)", kind: "(\w+)", aspect: ([\d.]+)',open(R+'packages/core/src/world/decals.ts').read())]
tr=[p for w in json.load(open(S+'trasy.json')).values() for p in w]
G=[]
for i in json.load(open(S+'narz/plan.json')):
  v=i['variant'];d=v&63;w=((v>>6)&127)/10
  G.append(dict(i,n=T[d][0],k=T[d][1],w=w,h=w/T[d][2],lift=((v>>15)&511)/10,age=v>>25&3,hue=v>>27&7,layer=v>>13&3,glow=v>>30&1,u=0))
def tp(g): return min(math.dist((g['x'],g['z']),p) for p in tr)
if __name__=='__main__':
  C=collections.Counter
  print(len(G),C(g['k'] for g in G),'wiek',C(g['age'] for g in G),'warstwy',C(g['layer'] for g in G),'swieci',sum(g['glow'] for g in G))
  D=C(g['W'].split(':')[0] for g in G);print('domy',len(D),'z jednym',sum(v==1 for v in D.values()),'sciany >=5:',sorted((v for v in C(g['W'] for g in G).values() if v>=5),reverse=True))
  par=0;og=collections.Counter()
  for i,a in enumerate(G):
    for b in G[i+1:]:
      if a['W']==b['W'] and math.dist((a['x'],a['z']),(b['x'],b['z']))<(a['w']+b['w'])/2:
        y=min(a['y']+a['lift']+a['h'],b['y']+b['lift']+b['h'])-max(a['y']+a['lift'],b['y']+b['lift'])
        if y>0.03: par+=1;og[a['W']]+=1
  print('nakladan',par,og.most_common(20))
  for g in G:
    if g['n'] in('remur','nana','akira','tag-remur','tag-nana','tag-akira') and g['age']==0 or g['k'] in('mural','roller'): print(g['n'],g['x'],g['z'],'yaw',g['yaw'],'w',g['w'],'lift',g['lift'],'L',round(g['L'],1),'udzial',round(g['w']/g['L'],2),g['zone'],'trasa',round(tp(g)),'wiek',g['age'])
  h=[g for g in G if g['k'] in('tag','stencil','hebi','poster')];print('srodek wys.',sorted(round(g['lift']+g['h']/2,1) for g in h)[::max(1,len(h)//12)])
  m=sorted((math.dist((a['x'],a['z']),(b['x'],b['z'])),a['n']) for i,a in enumerate(G) for b in G[i+1:] if a['n']==b['n']);print('najblizej',m[:3])
