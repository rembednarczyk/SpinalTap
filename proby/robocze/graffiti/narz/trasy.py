"""Przybliżona trasa głównych zadań: najkrótsza droga po siatce 4 m chodników i ulic, bez budynków."""
import json,glob,math,heapq,sys
from PIL import Image,ImageDraw
R='/home/user/SpinalTap/.claude/worktrees/graffiti/packages/app/public/map/'
X0,Z0,X1,Z1,C=0,-300,1100,700,2
W,H=(X1-X0)//C,(Z1-Z0)//C
im=Image.new('L',(W,H),0);d=ImageDraw.Draw(im);f=lambda x,z:((x-X0)/C,(z-Z0)/C)
Bs=[]
for p in glob.glob(R+'*.chunks.json'):
  for c in json.load(open(p))['chunks']:
    for g in c['ground']:
      if g['surface'] in('sidewalk','road','crossing','plaza','paving','path','cobble','pedestrian') or 1:
        o=g['outline'];w={'sidewalk':255,'crossing':255,'road':90}.get(g['surface'],160)
        if len(o)>=6: d.polygon([f(o[i],o[i+1]) for i in range(0,len(o),2)],fill=w)
    for b in c['buildings']:
      if 'soffit' in b: continue
      Bs.append([f(b['x']+b['outline'][i],b['z']+b['outline'][i+1]) for i in range(0,len(b['outline']),2)])
    for q in c['footWays']:
      pass
for b in Bs: d.polygon(b,fill=0)
px=im.load();cost=lambda v:1.0 if v==255 else 1.6 if v==160 else 2.2 if v==90 else 8
def near(p):
  i,j=[int(t) for t in f(*p)]
  return min(((a,b) for a in range(i-12,i+13) for b in range(j-12,j+13) if 0<=a<W and 0<=b<H and px[a,b]),key=lambda t:math.hypot(t[0]-i,t[1]-j))
def droga(a,b):
  a,b=near(a),near(b);D={a:0};P={};q=[(0,a)]
  while q:
    c,u=heapq.heappop(q)
    if u==b: break
    if c>D[u]: continue
    for dx in(-1,0,1):
      for dy in(-1,0,1):
        v=(u[0]+dx,u[1]+dy)
        if v==u or not(0<=v[0]<W and 0<=v[1]<H) or not px[v]: continue
        n=c+math.hypot(dx,dy)*cost(px[v])
        if n<D.get(v,1e9): D[v]=n;P[v]=u;heapq.heappush(q,(n,v))
  o=[b]
  while o[-1]!=a: o.append(P[o[-1]])
  return [(X0+x*C,Z0+z*C) for x,z in o[::-1]]
M=dict(klinika=(326,-76),koi=(int(sys.argv[1]) if len(sys.argv)>1 else 300,int(sys.argv[2]) if len(sys.argv)>2 else -80),myjnia=(405,-25),alchemia=(430,8),hol=(449,105),zamek=(905,232))
E=[('klinika','koi'),('koi','myjnia'),('koi','alchemia'),('alchemia','hol'),('hol','zamek')]
out={}
for a,b in E:
  w=droga(M[a],M[b]);k=[w[0]]
  for p in w:
    if math.dist(p,k[-1])>=20: k.append(p)
  k.append(w[-1]);out[a+'-'+b]=k;print(a,b,len(w)*C,k)
json.dump(out,open('/tmp/claude-0/s/999399459739/scratchpad/graffiti/trasy.json','w'))
