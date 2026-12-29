import numpy as np, sys
from scipy.ndimage import label, find_objects, map_coordinates
T=np.fromfile('pattern512.bin',np.uint8).reshape(512,512,4)/255.
def tex(u,v,c):
    x=(u%1)*512-.5; y=(v%1)*512-.5
    return map_coordinates(T[:,:,c],[y,x],order=1,mode='grid-wrap')
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def wall(L,floors,seed,thr,place=.14,w=(.66,.28,.06),st=3.2,shop=False,d=.05):
    h=seed*.137; g=st*1.25; H=g+floors*st; n=max(1,round(L/2.8)); bay=L/n
    x,y=np.meshgrid(np.arange(d/2,L,d),np.arange(.55+d/2,H,d))
    fe=np.minimum(x,L-x); top=H-y
    c=1-ss(.15,.95,fe); e=1-ss(.15,1.15,top); f=1-ss(.55,2.1,y)
    low=y<g; high=np.where(low,g,st); fy=np.where(low,y/g,(y-g)/st)%1
    side=(abs((x/bay)%1-.5)-.2)*bay; under=(.24-fy)*high; op=np.maximum(side,np.maximum(under,(fy-.8)*high))
    sill=np.where((under>0)&(under<.7),(1-ss(.1,.45,abs(side)))*(1-ss(.2,.7,under)),0)
    pl=np.maximum.reduce([c,.78*e,f,.6*sill])
    no=w[0]*tex(x/11+h,y/11+h,0)+w[1]*tex(x/2.7+h,y/2.7+h,1)+w[2]*tex(x/.9+h,y/.9+h,1)
    ins=np.minimum(no+place*pl-thr,.6*(op-.17)); off=ins>0
    lab,k=label(off); big=sum(max(s[0].stop-s[0].start,s[1].stop-s[1].start)*d>=.8 for s in find_objects(lab))
    return off.sum()/(op>0.13).sum()*100,big
if __name__=='__main__':
  rng=np.random.default_rng(1)
  C=[(rng.uniform(12,30),int(rng.integers(2,5)),int(s)) for s in rng.integers(0,256,80)]
  for t in [.951,.94,.92,.9,.882,.87,.86,.85,.84,.83,.815,.80]:
    r=np.array([wall(L,f,s,t) for L,f,s in C]); print(t,'srednio %.1f%% p10 %.1f p50 %.1f p90 %.1f; lat>=0.8: p10 %.0f p50 %.0f, <2 lat: %.0f%%'%(r[:,0].mean(),*np.percentile(r[:,0],[10,50,90]),*np.percentile(r[:,1],[10,50]),(r[:,1]<2).mean()*100))
