import json,math,numpy as np
O='/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/'
a=np.array(json.load(open(O+'siatka-przed/topo-siatka-przed.json'))['g']); b=np.array(json.load(open(O+'siatka-po/topo-siatka-po.json'))['g'])
A={(r[0],r[1]):r for r in a}; B={(r[0],r[1]):r for r in b}
K=[k for k in A if k in B]; P=np.array([A[k] for k in K]); Q=np.array([B[k] for k in K])
print(len(A),len(B),len(K),'raw rozne',(abs(P[:,3]-Q[:,3])>0.002).sum(),'maska schodow rozna',(P[:,4]!=Q[:,4]).sum())
d=Q[:,2]-P[:,2]; ch=abs(d)>0.02
print('pow. zmieniona >2cm m2',ch.sum()/16,'na stopniach',(ch&(Q[:,4]==1)).sum()/16,' >0.3:',(abs(d)>.3).sum()/16)
from scipy.spatial import cKDTree
t=cKDTree(Q[Q[:,4]==1][:,:2]); ds,_=t.query(Q[:,:2])
for lim in (1.1,1.5,2,3): print('zmiana >5cm dalej niz',lim,'m od stopni:',((abs(d)>.05)&(ds>lim)).sum()/16)
off=lambda X:abs(X[:,2]-X[:,3])
for n,m in (('stopnie',Q[:,4]==1),('do 1 m obok',(Q[:,4]==0)&(ds<=1.1))):
  mm=m&ch&(Q[:,3]<900)
  print(n,'|odchylka od NMT| w zmienionych: przed sr %.3f max %.2f  po sr %.3f max %.2f'%(off(P)[mm].mean(),off(P)[mm].max(),off(Q)[mm].mean(),off(Q)[mm].max()))
runs=json.load(open('/tmp/claude-0/s/999399459739/scratchpad/schody3/runs.json'))
T=cKDTree(Q[:,:2]); rows=[]
for r in runs:
  ax,az,bx,bz=r['run']; L=math.hypot(bx-ax,bz-az); ux,uz=(bx-ax)/L,(bz-az)/L
  t_=(Q[:,0]-ax)*ux+(Q[:,1]-az)*uz; v=(Q[:,1]-az)*ux-(Q[:,0]-ax)*uz
  m=(t_>-1.2)&(t_<L+1.2)&(abs(v)<3)
  mm=m&ch
  if not mm.any(): continue
  h=lambda X,x,z:X[T.query([x,z])[1],2]
  rows.append((abs(d[mm]).max(),r['id'],round((ax+bx)/2,1),round((az+bz)/2,1),round(L,1),'dmin %.2f dmax %.2f'%(d[mm].min(),d[mm].max()),'NMT konce %.2f %.2f'%(Q[T.query([ax,az])[1],3],Q[T.query([bx,bz])[1],3]),'przed %.2f %.2f'%(h(P,ax,az),h(P,bx,bz)),'po %.2f %.2f'%(h(Q,ax,az),h(Q,bx,bz)),'maxodch NMT %.2f -> %.2f'%(off(P)[mm].max(),off(Q)[mm].max())))
rows.sort(reverse=True); print(len(rows))
for r in rows[:45]: print('%.2f'%r[0],*r[1:])
print('=====KLASTRY')
def clus(m,name,w):
  pts=np.where(m)[0]; seen={}
  from collections import defaultdict
  g=defaultdict(list)
  for i in pts: g[(int(Q[i,0]//6),int(Q[i,1]//6))].append(i)
  L=sorted(g.values(),key=lambda I:-len(I)*1.0)
  print(name)
  for I in L[:w]:
    j=max(I,key=lambda i:abs(d[i])); print('  %.1f m2 max %.2f @(%.1f;%.1f) przed %.2f po %.2f NMT %.2f odl %.2f'%(len(I)/16,d[j],Q[j,0],Q[j,1],P[j,2],Q[j,2],Q[j,3],ds[j]))
clus((abs(d)>.05)&(ds>1.5),'zmiana >5cm dalej niz 1.5m',22)
def prof(name,ax,az,bx,bz,off_=(0,)):
  L=math.hypot(bx-ax,bz-az);ux,uz=(bx-ax)/L,(bz-az)/L; print(name)
  for v in off_:
    for lab,X,c in (('NMT ',Q,3),('main',P,2),('po  ',Q,2)):
      print(' v=%+.1f %s'%(v,lab),' '.join('%.2f'%X[T.query([ax+ux*t-uz*v,az+uz*t+ux*v])[1],c] for t in np.arange(-2,L+2.01,max(.5,L/14))))
R={r['id']:r['run'] for r in runs}
for i in ('w1306444444/0','w888479969/0','w888479969/1','w888479969/2','w888479969/3','w174897217/0','w174897217/1','w66258168/0','w66258168/1','w293370649/0','w66335060/0','w179264862/0'): prof(i,*R[i],off_=(-2.5,-1.3,0,1.3,2.5))
print('=====PLOT')
def line(name,pts,step=.5):
  print(name)
  for (ax,az),(bx,bz) in zip(pts,pts[1:]):
    L=math.hypot(bx-ax,bz-az)
    for t in np.arange(0,L,step):
      i=T.query([ax+(bx-ax)*t/L,az+(bz-az)*t/L]); 
      if i[0]>.3: continue
      i=i[1]; print('   (%.1f;%.1f) NMT %.2f main %.2f po %.2f  %+.2f'%(Q[i,0],Q[i,1],Q[i,3],P[i,2],Q[i,2],d[i]))
line('w232362989',[(762.8,-144.2),(757.7,-147.1),(754.5,-149.0),(753.7,-149.5),(752.8,-150.0),(750.0,-151.7)],.4)
print('=====GRA')
line('plot w grze',[(762.9,-143.8),(762.3,-143.8),(761.6,-144.1),(760,-145),(754,-148.7)],.4)
line('plot 2',[(752.7,-149.8),(752.4,-150.3),(750,-151.7)],.4)
line('taras 0.75 m za plotem',[(761.2,-143.5),(759.6,-144.4),(753.6,-148.1)],.6)
print('=====BUD')
import glob
out=[]
for f in glob.glob('/home/user/SpinalTap/.claude/worktrees/schody3/packages/app/public/map/*.chunks.json'):
  for c in (lambda j: j if isinstance(j,list) else j.get('chunks',[j]))(json.load(open(f))):
    for b in c.get('buildings',[]):
      o=b['outline']; pts=[(o[i]+b['x'],o[i+1]+b['z']) for i in range(0,len(o)-1,2)]; w=None
      for (ax,az),(bx,bz) in zip(pts,pts[1:]+pts[:1]):
        L=math.hypot(bx-ax,bz-az)
        for t in np.arange(0,L+.01,.5):
          q=T.query([ax+(bx-ax)*t/max(L,.01),az+(bz-az)*t/max(L,.01)])
          if q[0]<.3 and d[q[1]]<-.15 and (w is None or d[q[1]]<w[0]): w=(d[q[1]],round(Q[q[1],0],1),round(Q[q[1],1],1),round(Q[q[1],2],2))
      if w: out.append((round(w[0],2),*w[1:],b['id'],b.get('name'),'y',b.get('y')))
for r in sorted(out,key=lambda r:r[0])[:15]: print(*r)
