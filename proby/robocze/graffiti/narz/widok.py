import math,sys
from miejsca import G,bud,seg
from kamery import kam
def przec(a,b,c,d):
  f=lambda p,q,r:(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0])
  return f(a,b,c)*f(a,b,d)<0 and f(c,d,a)*f(c,d,b)<0
def wolne(g,d,bok=0):
  k=kam(g,d,bok);o=(k['oko']['x'],k['oko']['z']);nx,nz=math.sin(g['yaw']),math.cos(g['yaw']);c=(g['x']+nx*.3,g['z']+nz*.3)
  for i,x,z,q,l in bud:
    if abs(x-o[0])>120 or abs(z-o[1])>120: continue
    if any(przec(o,c,q[j],q[j-1]) for j in range(len(q))): return False
    s=False
    for j in range(len(q)):
      a,b=q[j],q[j-1]
      if (a[1]>o[1])!=(b[1]>o[1]) and o[0]<(b[0]-a[0])*(o[1]-a[1])/(b[1]-a[1])+a[0]: s=not s
    if s: return False
  return True
if __name__=='__main__':
  for w in sys.argv[1:]:
    for g in sorted([g for g in G if g['n']==w or g['k']==w],key=lambda g:g['lift']):
      print(w,g['n'],g['x'],g['z'],'lift',g['lift'],'w',g['w'],'wiek',g['age'],'hue',g['hue'],'sw',g['glow'],g['dz'],'wolne',[d for d in (3,6,10,15,20,30) if wolne(g,d)],[d for d in (10,15,20,30) if wolne(g,d,d*.6)],[d for d in (10,15,20,30) if wolne(g,d,-d*.6)])
