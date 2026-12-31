"""Z ilu miejsc na ziemi widać malunek (3D, nad niższymi domami)."""
import math,json,glob
from miejsca import G,R
B=[]
for f in glob.glob(R+'packages/app/public/map/*.chunks.json'):
  for c in json.load(open(f))['chunks']:
    for b in c['buildings']:
      o=b['outline'];q=[(b['x']+o[i],b['z']+o[i+1]) for i in range(0,len(o),2)];xs=[p[0] for p in q];zs=[p[1] for p in q]
      B.append((min(xs),max(xs),min(zs),max(zs),q,b['y']+b['height']+b.get('plinth',0)))
def wsrod(q,p):
  s=False
  for j in range(len(q)):
    a,b=q[j],q[j-1]
    if (a[1]>p[1])!=(b[1]>p[1]) and p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0]: s=not s
  return s
def tnie(a,c,q):
  """najmniejsze t przecięć odcinka a->c z obrysem"""
  T=[];dx,dz=c[0]-a[0],c[1]-a[1]
  for j in range(len(q)):
    p,r=q[j],q[j-1];ex,ez=r[0]-p[0],r[1]-p[1];D=dx*ez-dz*ex
    if abs(D)<1e-9: continue
    t=((p[0]-a[0])*ez-(p[1]-a[1])*ex)/D;u=((p[0]-a[0])*dz-(p[1]-a[1])*dx)/D
    if 0<t<1 and 0<=u<=1: T.append(t)
  return T
def widok(g,D=(6,10,15,20,30,40,55),K=(-65,-50,-35,-20,0,20,35,50,65)):
  nx,nz=math.sin(g['yaw']),math.cos(g['yaw']);c=(g['x']+nx*.3,g['z']+nz*.3);cy=g['y']+g['lift']+g['h']/2;out=[]
  N=[b for b in B if b[0]<c[0]+60 and b[1]>c[0]-60 and b[2]<c[1]+60 and b[3]>c[1]-60]
  for d in D:
    for k in K:
      a=g['yaw']+math.radians(k);o=(c[0]+math.sin(a)*d,c[1]+math.cos(a)*d)
      if any(b[0]<o[0]<b[1] and b[2]<o[1]<b[3] and wsrod(b[4],o) for b in N): continue
      ey=g['y']+1.65
      if all(b[5]<ey+(cy-ey)*t for b in N for t in tnie(o,c,b[4])): out.append((d,k,o))
  return out
if __name__=='__main__':
  import collections
  zero=collections.Counter();n=0
  for g in G:
    w=widok(g)
    if g['k'] in('mural','roller','wild') or g['n'] in('remur','nana','akira','kabel','mzyk'): print(g['n'],g['x'],g['z'],'lift',g['lift'],g['dz'],len(w),[(d,k) for d,k,_ in w][:8])
    if not w: zero[g['k']]+=1
  print('niewidoczne',sum(zero.values()),zero)
